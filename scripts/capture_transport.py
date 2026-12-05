"""Local-only cancellable Capture transport; no credentials/content in diagnostics."""
import asyncio
import json
from pathlib import Path
import shutil
import threading

import httpx

from app.capture import CaptureError
from app.resources import HostMonitor, MIB
from app.voice.audio import require_loopback
from app.security.local_service import local_http_url


class CaptureTransport:
    def __init__(self, backend: str, token: str) -> None:
        require_loopback(backend)
        if not token:raise CaptureError('capture_authentication_required')
        try:self.backend=local_http_url(backend)
        except ValueError:raise CaptureError('capture_local_origin_required') from None
        self.token=token
        self.reserve=4*1024*MIB;self.disk=2048*MIB;self.voice=1536*MIB;self.monitor=HostMonitor()

    def preflight(self, directory: Path) -> None:
        """Read existing owner-only contracts, not models or configuration mutations."""
        try:
            with httpx.Client(trust_env=False,follow_redirects=False,timeout=5) as client:
                auth={'Authorization':'Bearer '+self.token}
                resources=client.get(self.backend+'/resources',headers=auth)
                voice=client.get(self.backend+'/voice/status',headers=auth)
            if resources.status_code==401 or voice.status_code==401:raise CaptureError('capture_authentication_failed')
            if resources.status_code!=200 or voice.status_code!=200:raise CaptureError('capture_backend_unavailable')
            values=resources.json()['policy']
            # Never lower local safety defaults based on a remote-provided integer.
            for name,attribute in (('reserve_bytes','reserve'),('minimum_storage_bytes','disk'),('local_voice_budget_bytes','voice')):
                value=values.get(name)
                if type(value) is int and 0<value<=262144*MIB:setattr(self,attribute,max(value,getattr(self,attribute)))
            if voice.json().get('stt_ready') is not True:raise CaptureError('capture_whisper_unavailable')
            sample=self.monitor.read()
            if sample.memory_pressure!='normal' or sample.available_bytes is None or sample.available_bytes<self.reserve+self.voice:
                raise CaptureError('capture_resource_deferred')
            self.check(directory)
        except (httpx.HTTPError,ValueError,KeyError,TypeError):raise CaptureError('capture_backend_unavailable') from None

    def check(self, directory: Path) -> None:
        sample=self.monitor.read()
        if sample.memory_pressure not in {'normal','warning'} or sample.available_bytes is None or sample.available_bytes<self.reserve+8*MIB:
            raise CaptureError('capture_resource_deferred')
        try:
            if shutil.disk_usage(directory).free<self.disk:raise CaptureError('capture_storage_deferred')
        except OSError:raise CaptureError('capture_storage_unavailable') from None

    async def _request(self, audio: bytes) -> dict:
        async with asyncio.timeout(90):
            async with httpx.AsyncClient(trust_env=False,follow_redirects=False,
                timeout=httpx.Timeout(90,connect=5,write=10,pool=5)) as client:
                async with client.stream('POST',self.backend+'/voice/transcribe',params={'language':'en'},
                    headers={'Authorization':'Bearer '+self.token,'Content-Type':'audio/wav'},content=audio) as result:
                    if result.status_code!=200:
                        raise CaptureError('capture_authentication_failed' if result.status_code==401 else
                            'capture_backend_deferred' if result.status_code in {429,503} else 'capture_transcription_failed')
                    data=bytearray()
                    async for block in result.aiter_bytes(chunk_size=8192):
                        data.extend(block)
                        if len(data)>200000:raise CaptureError('capture_response_limit')
                    payload=json.loads(data)
                    if self.token in json.dumps(payload,ensure_ascii=False):raise CaptureError('capture_transcript_rejected')
                    return payload

    async def _transcribe(self, audio: bytes, cancelled: threading.Event) -> dict:
        if cancelled.is_set():raise CaptureError('capture_cancelled')
        task=asyncio.create_task(self._request(audio))
        try:
            while not task.done():
                if cancelled.is_set():raise CaptureError('capture_cancelled')
                await asyncio.sleep(.025)
            return await task
        except (httpx.HTTPError,TimeoutError,ValueError):raise CaptureError('capture_transport_failed') from None
        finally:
            if not task.done():task.cancel()
            await asyncio.gather(task,return_exceptions=True)

    def transcribe(self, audio: bytes, cancelled: threading.Event) -> dict:
        return asyncio.run(self._transcribe(audio,cancelled))
