"""MOSAIC Capture: explicit local WAV → English chunk transcripts, never chat/tools."""
import argparse
import json
import os
from pathlib import Path
import sys
import time

if __package__ in {None,''}:
    root=Path(__file__).resolve().parents[1]
    sys.path[:0]=[str(root/'backend'),str(root)]

import httpx
from app.capture import CaptureError,capture
from app.voice.audio import require_loopback,VoiceError


def run_capture(backend: str, source: Path, output: Path, token: str, *, client=None) -> dict:
    require_loopback(backend)
    if not token:raise CaptureError('capture_authentication_required')
    owns=client is None
    connection=client or httpx.Client(trust_env=False,follow_redirects=False,
                                      timeout=httpx.Timeout(90,connect=5,write=10,pool=5))
    def transcribe(audio: bytes) -> dict:
        try:
            deadline=time.monotonic()+90
            with connection.stream('POST',backend.rstrip('/')+'/voice/transcribe',params={'language':'en'},
                headers={'Authorization':'Bearer '+token,'Content-Type':'audio/wav'},content=audio,follow_redirects=False) as result:
                if result.status_code != 200:
                    category='capture_authentication_failed' if result.status_code==401 else 'capture_backend_deferred' if result.status_code==503 else 'capture_transcription_failed'
                    raise CaptureError(category)
                data=bytearray()
                for block in result.iter_bytes(chunk_size=8192):
                    if time.monotonic()>deadline:raise CaptureError('capture_transport_deadline')
                    data.extend(block)
                    if len(data)>200000:raise CaptureError('capture_response_limit')
                payload=json.loads(data)
                if isinstance(payload,dict) and isinstance(payload.get('text'),str) and token in payload['text']:
                    raise CaptureError('capture_transcript_rejected')
                return payload
        except (httpx.HTTPError,ValueError):
            raise CaptureError('capture_transport_failed') from None
    try:return capture(source,output,transcribe)
    finally:
        if owns:connection.close()


def main() -> int:
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--backend',required=True,help='Explicit localhost backend; existing voice authentication applies')
    parser.add_argument('--audio',required=True,type=Path,help='Existing mono 16 kHz PCM16 WAV, at most 30 minutes')
    parser.add_argument('--output',required=True,type=Path,help='New private JSONL artifact; existing files are never overwritten')
    args=parser.parse_args()
    try:
        result=run_capture(args.backend,args.audio,args.output,os.getenv('MOSAIC_API_TOKEN',''))
        print(f"Capture {result['status']}: {result['chunks']} chunks; audio coverage complete={result['audio_coverage_complete']}. Word accuracy requires review.")
        return 0 if result['status']=='complete' else 1
    except KeyboardInterrupt:
        print('Capture cancelled; completed chunks remain in the private partial artifact.');return 130
    except (CaptureError,VoiceError) as exc:
        print('Capture stopped: '+str(exc));return 1

if __name__=='__main__':raise SystemExit(main())
