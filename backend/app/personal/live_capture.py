"""Live CaptureSession bridge with durable ownership and explicit immutable handoff."""
import asyncio
from concurrent.futures import TimeoutError as FutureTimeout
from dataclasses import asdict
from pathlib import Path
import threading
import time
import shutil
from uuid import uuid4
from app.capture import CaptureError
from app.capture_session import CaptureSession
from app.capture_processing import read_source
from app.knowledge.types import KnowledgeError
from app.voice.ownership import MicrophoneOwnership, device_root

class LiveCapture:
    def __init__(self, state, root: Path, factory=CaptureSession) -> None:
        self.state,self.root,self.factory=state,root,factory
        self.owner=MicrophoneOwnership(device_root())
        self.session=None;self.lease=None;self.guard=threading.RLock();self.finalized=False
        self.staged_id: str | None=None

    def admission(self) -> None:
        resources=self.state.resources
        if not resources.budgets.enabled:raise CaptureError('capture_resource_policy_required')
        sample=resources.monitor.read()
        if shutil.disk_usage(self.root.parent).free<resources.budgets.min_disk_mb*1024**2:
            raise CaptureError('capture_storage_deferred')
        if sample.memory_pressure!='normal' or resources.memory_reason(sample) is not None:
            raise CaptureError('capture_resource_deferred')

    def start(self, loop, minutes: int=30, retain_source_audio: bool=False) -> dict:
        with self.guard:
            if not self.state.settings.capture_enabled:raise KnowledgeError('capture_disabled',403)
            if self.session and not self.finalized:raise KnowledgeError('microphone_busy',409)
            if not self.state.stt.ready:raise KnowledgeError('capture_whisper_unavailable',503)
            self.admission()
            resources=self.state.resources
            if resources.memory_reason(resources.monitor.read(),resources.budgets.voice_mb*1024**2) is not None:
                raise CaptureError('capture_resource_deferred')
            self.root.mkdir(mode=0o700,exist_ok=True)
            from app.personal.capture_recovery import private_directory
            private_directory(self.root)
            active=self.root/'.active';active.mkdir(mode=0o700,exist_ok=True);private_directory(active)
            lease=self.owner.acquire(str(uuid4()),'capture')
            self.session=None;self.finalized=False;self.staged_id=None
            def transcribe(audio, cancelled):
                ended=threading.Event()
                async def run():
                    try:
                        async with self.state.voice_lock:
                            async with self.state.resources.transcription():
                                vocabulary=getattr(self.state.stt,'supports_vocabulary',False)
                                if vocabulary:
                                    result=await self.state.stt.transcribe(audio,'en',vocabulary=(
                                        'containerization','container image','Docker Compose','host operating system kernel','checksum',
                                    ))
                                else:
                                    result=await self.state.stt.transcribe(audio,'en')
                                if self.state.policy.secret_data([result.text,*[row.text for row in result.segments]]):raise CaptureError('capture_transcript_rejected')
                                return {'text':result.text,'language':result.language,
                                    'segments':[asdict(row) for row in result.segments], 'validation':{'accepted':True}}
                    finally:ended.set()
                future=asyncio.run_coroutine_threadsafe(run(),loop)
                while True:
                    if cancelled.is_set():
                        future.cancel()
                        if not ended.wait(10):raise CaptureError('capture_transcription_cleanup_unverified')
                        raise CaptureError('capture_cancelled')
                    try:return future.result(timeout=.05)
                    except FutureTimeout:continue
                    except KnowledgeError as error:
                        raise CaptureError('capture_resource_deferred' if error.code.startswith('resource_') else 'capture_transcription_failed') from None
            try:
                session=self.factory(active/str(uuid4()),transcribe,admission=self.admission,max_seconds=minutes*60,
                                     window_seconds=12,overlap_seconds=1.5,retain_source_audio=retain_source_audio)
                session.supervisor.worker_python=self.state.settings.neural_python
                session.supervisor.microphone_owner=self.owner
                session.supervisor.microphone_lease=lease
                session.supervisor.externally_leased=True
                self.session,self.lease,self.finalized=session,lease,False
                session._append({'kind':'provider_metadata','provider':'whisper.cpp','model_file':Path(self.state.settings.whisper_model).name or 'unconfigured','language':'en'})
                session.start()
            except Exception:
                # No takeover if start might have opened the device.
                if self.session is not None and self.session.started is None:
                    self.session.close_unstarted();self.session=None
                if self.session is None:self.owner.release(lease['session'],lease['id'],lease['secret'],cleanup_verified=True)
                raise
            return self.status()

    def _handoff(self) -> None:
        session=self.session
        if not session or not session.finished.is_set() or self.finalized:return
        snapshot=session.snapshot()
        if not snapshot['worker_reaped'] or snapshot['category']=='capture_transcription_cleanup_unverified':return
        destination=self.root/session.id
        if self.staged_id!=session.id:
            if destination.exists():raise KnowledgeError('capture_handoff_conflict',409)
            session.directory.rename(destination)
            self.staged_id=session.id
        self.owner.release(self.lease['session'],self.lease['id'],self.lease['secret'],cleanup_verified=True)
        self.finalized=True

    def finalize_if_ready(self) -> None:
        with self.guard:
            self._handoff()

    def status(self, cursor: int=0) -> dict:
        with self.guard:
            if not self.state.settings.capture_enabled:return {'session':None,'ownership':{'owner':None,'blocked':True},'ready':False}
            self._handoff()
            if not self.session:
                if self.owner.reconcile() and (self.root/'.active').exists():
                    from app.personal.capture_recovery import private_directory
                    private_directory(self.root);private_directory(self.root/'.active')
                    for directory in list((self.root/'.active').iterdir())[:100]:
                        try:
                            private_directory(directory)
                            source=read_source(directory,self.state.policy)
                            from uuid import UUID
                            identity=str(UUID(source.session_id))
                            destination=self.root/identity
                            if not destination.exists():directory.rename(destination)
                        except (OSError,ValueError,CaptureError):continue
                return {'session':None,'ownership':self.owner.status(),'ready':self.state.stt.ready}
            session=self.session
            with session.lock:
                raw=list(session.preview)
                if self.state.policy.secret_data(raw):raise KnowledgeError('capture_source_policy_blocked',422)
                return {'session':{'id':session.id,**session.snapshot(),**session.events_after(cursor),
                    'elapsed_seconds':(session.events[-1].elapsed_seconds if session.finished.is_set() and session.events else max(0,time.monotonic()-session.started)) if session.started else 0,
                    'category':session.error or ('capture_cleanup_unverified' if session.finished.is_set() and not self.finalized else None),
                    'control_revision':session.transitions,'levels':list(session.levels),'checkpoints':raw,'review_ready':self.finalized,'linguistic_completeness':'unverified'},
                    'ownership':self.owner.status(),'ready':self.state.stt.ready}

    def control(self, identity: str, action: str, revision: int) -> dict:
        with self.guard:
            if not self.session or self.session.id!=identity or self.finalized:raise KnowledgeError('capture_session_stale',409)
            if revision!=self.session.transitions:raise KnowledgeError('capture_control_stale',409)
            if self.lease is None:raise KnowledgeError('microphone_lease_stale',409)
            with self.owner.locked():self.owner.validate(self.lease['session'],self.lease['id'],self.lease['secret'])
            getattr(self.session,action)()
            return self.status()

    async def close(self) -> None:
        session=self.session
        if session and not session.finished.is_set():
            # Stop input and drain checkpoints already received from the device.
            # A session already stopping, draining or cancelling keeps its current transition.
            try:session.stop()
            except CaptureError:pass
            await asyncio.to_thread(session.wait,15)
        self.finalize_if_ready()
