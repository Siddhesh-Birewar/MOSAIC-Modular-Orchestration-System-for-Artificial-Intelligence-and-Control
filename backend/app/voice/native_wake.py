"""App-owned passive microphone and bounded, one-shot wake command handoff."""
import asyncio
from collections import deque
from contextlib import asynccontextmanager, suppress
from pathlib import Path
from queue import Queue
import re
import time
import unicodedata
from uuid import uuid4

import numpy as np

from app.knowledge.types import KnowledgeError
from app.voice.audio import VoiceError, encode_wav
from app.voice.continuous import ContinuousSupervisor
from app.voice.core_audio import InputRoute, input_route
from app.voice.ownership import MicrophoneOwnership, device_root
from app.voice.wake_profile import (
    MAX_ENROLLMENT_FRAMES, MIN_ENROLLMENT_FRAMES, WakePreferences, WakeProfile,
    accepts, distance, features, read_profile, write_profile,
)

MICROPHONE_OFF_COMMANDS = frozenset({
    'stop listening completely', 'turn off your microphone', 'disable hey mosaic',
    'stop wake detection', 'turn off voice detection', 'turn off the microphone', 'माइक्रोफ़ोन बंद करो', 'mic band karo',
})
PHRASE = re.compile(
    r'^(?:hey|हे)[\s,.:!?।–—-]+(?:mosaic|mozaic|मोज़ेक|मोजेक|मोज़ाइक|मोजाइक)'
    r'(?:[\s,.:!?।–—-]+(.*))?$', re.I,
)


def wake_instruction(transcript: str) -> str | None:
    """Recognize narrowly reviewed spellings at the start and preserve the command."""
    normalized = ' '.join(unicodedata.normalize('NFKC', transcript).split()).strip(' "“”')
    match = PHRASE.fullmatch(normalized)
    return (match[1] or '').strip() if match else None


def is_microphone_off_command(text: str) -> bool:
    normalized = ' '.join(unicodedata.normalize('NFKC', text).lower().split()).rstrip('.!?।')
    return normalized in MICROPHONE_OFF_COMMANDS


class WakeCapture(ContinuousSupervisor):
    lease_owner = 'native_wake'


async def utterance(packets: asyncio.Queue, seconds: float, *, max_blocks: int = 45) -> bytes:
    """100 ms blocks with 300 ms lookback and a 500 ms quiet endpoint."""
    lookback: deque[bytes] = deque(maxlen=3)
    blocks: list[bytes] = []
    quiet = 0
    deadline = time.monotonic() + seconds
    while len(blocks) < max_blocks:
        remaining = deadline-time.monotonic()
        if remaining <= 0:
            break
        try:
            packet = await asyncio.wait_for(packets.get(),remaining)
        except TimeoutError:
            break
        if packet is None:
            raise VoiceError('wake_microphone_unavailable')
        pcm = packet
        samples=np.frombuffer(pcm,dtype='<i2').astype(np.float32)
        voiced = float(np.mean(samples*samples)) > (32768*.012)**2
        if not blocks:
            lookback.append(pcm)
            if voiced:
                blocks.extend(lookback)
            continue
        blocks.append(pcm)
        quiet = 0 if voiced else quiet+1
        if quiet >= 5:
            break
    return b''.join(blocks)


class NativeWake:
    def __init__(self, state, path: Path, expiry: float) -> None:
        self.state,self.path,self.expiry = state,path,expiry
        self.profile=WakeProfile()
        self.shutdown_id=str(uuid4())
        self.shutdown_saved=False
        self.phase='disabled'
        self.error: str | None = None
        self.activation=0
        self.last_detected: float | None = None
        self.restored=False
        self.requested=False
        self.visible=True
        self.holds: set[str]=set()
        self.borrowers=0
        self.pending: tuple[str,float] | None=None
        self.response: str | None=None
        self.response_deadline=0.0
        self.hold_deadline=0.0
        self.generation=0
        self.monitor: asyncio.Task | None=None
        self.attempt: asyncio.Task | None=None
        self.mutex=asyncio.Lock()
        self.owner=MicrophoneOwnership(device_root())
        self.input_route: InputRoute | None=None
        self.route_check_at=0.0
        self.route_resume_at=0.0
        self.attempt_purpose: str | None=None

    def status(self) -> dict:
        lease=self.owner.status()
        return {
            'preferences': {key:getattr(self.profile,key) for key in WakePreferences.model_fields},
            'master_off':self.profile.microphone_off,
            'master_off_saved':self.shutdown_saved,
            'shutdown_id':self.shutdown_id if self.profile.microphone_off else None,
            'examples': len(self.profile.examples), 'phase':self.phase, 'error':self.error,
            'activation':self.activation, 'last_detected':self.last_detected,
            'command_ready':bool(self.pending and self.pending[1]>time.monotonic()),
            'shutdown_ready':bool(self.pending and self.pending[1]>time.monotonic()
                                  and is_microphone_off_command(self.pending[0])),
            'microphone_owner':lease['owner'],
            'microphone_released':not lease['blocked'],
            'microphone_active':self.phase in {'armed','checking','listening','training','testing'},
        }

    def armed_requested(self) -> bool:
        return (self.restored and not self.profile.microphone_off and self.requested and self.profile.enabled and len(self.profile.examples)==2
                and self.expiry>time.time() and (self.visible or self.profile.background))

    async def _interrupt(self, *, clear: bool = True) -> None:
        self.generation+=1
        if clear:
            self.pending=None
            self.response=None
        if self.attempt:
            self.attempt.cancel()
            await asyncio.gather(self.attempt, return_exceptions=True)
            self.attempt=None
            self.attempt_purpose=None

    def _finalize_recording(self) -> None:
        capture=getattr(self.state,'live_capture',None)
        if capture is not None:
            capture.finalize_if_ready()

    @asynccontextmanager
    async def borrow(self):
        async with self.mutex:
            if (self.profile.microphone_off or
                (not self.restored and read_profile(self.path).microphone_off)):
                raise KnowledgeError('microphone_master_off',409)
            self._finalize_recording()
            self.borrowers+=1
            try:
                await self._interrupt()
                self.phase='paused' if self.requested else 'disabled'
            except BaseException:
                self.borrowers-=1
                raise
        try:
            yield
        finally:
            self.borrowers-=1

    async def control(self, action: str, *, preferences: WakePreferences | None=None,
                      consent: bool=False, visible: bool=True, response: str | None=None) -> dict:
        async with self.mutex:
            if action=='restore':
                if not self.restored:
                    self.profile=read_profile(self.path)
                    self.shutdown_saved=self.profile.microphone_off
                    self.requested=self.profile.enabled and self.profile.startup
                    self.restored=True
                self.visible=visible
                if self.monitor is None:
                    self.monitor=asyncio.create_task(self._monitor())
            elif action=='preferences' and preferences:
                previous=self.profile
                if previous.microphone_off and (preferences.enabled or preferences.continuous):
                    raise KnowledgeError('microphone_master_off',409)
                updated=WakeProfile(**preferences.model_dump(), examples=previous.examples,
                                    microphone_off=previous.microphone_off)
                write_profile(self.path,updated)
                self.profile=updated
                if not updated.enabled or not previous.enabled:
                    self.requested=updated.enabled
                    if not updated.enabled:
                        await self._interrupt()
                        self.phase='disabled'
            elif action=='master_off':
                self.requested=False
                if not self.restored:
                    self.profile=read_profile(self.path)
                    self.restored=True
                    self.monitor=asyncio.create_task(self._monitor())
                self.phase='stopping'
                self.shutdown_id=str(uuid4())
                self.profile=self.profile.model_copy(update={'enabled':False,'continuous':False,'microphone_off':True})
                self.shutdown_saved=False
                try:
                    write_profile(self.path,self.profile)
                    self.shutdown_saved=True
                finally:
                    await self._interrupt()
                    voice_tasks={task for tasks in getattr(self.state,'voice_requests',{}).values() for task in tasks}
                    for task in voice_tasks:
                        task.cancel()
                    capture=getattr(self.state,'live_capture',None)
                    if capture is not None:
                        await capture.close()
                    if voice_tasks:
                        await asyncio.gather(*voice_tasks,return_exceptions=True)
                    self.phase='disabled'
                return self.status()
            elif action=='reactivate':
                self._finalize_recording()
                if not self.profile.microphone_off or response!=self.shutdown_id or self.owner.status()['blocked']:
                    raise KnowledgeError('microphone_reactivation_unavailable',409)
                updated=self.profile.model_copy(update={'microphone_off':False})
                write_profile(self.path,updated)
                self.profile=updated
                self.shutdown_saved=False
                self.error=None
            elif action=='cleanup_status':
                self._finalize_recording()
                return self.status()
            elif action=='visibility':
                if self.profile.microphone_off:
                    self._finalize_recording()
                self.visible=visible
                if not visible and not self.profile.background:
                    await self._interrupt()
            elif action in {'disable_session','disarm','delete','retrain'}:
                self.requested=False
                self.error=None
                if action in {'delete','retrain'}:
                    blank=self.profile.model_copy(update={'enabled':self.profile.enabled if action=='retrain' else False,'examples':[]})
                    write_profile(self.path,blank)
                    self.profile=blank
                await self._interrupt()
                self.phase='disabled'
            elif action=='arm':
                if self.profile.microphone_off:
                    raise KnowledgeError('microphone_master_off',409)
                if not self.profile.enabled or len(self.profile.examples)!=2:
                    raise KnowledgeError('wake_setup_required',409)
                self.requested=True
                self.error=None
            elif action in {'train','test'}:
                if self.profile.microphone_off:
                    raise KnowledgeError('microphone_master_off',409)
                if action=='train' and (not consent or len(self.profile.examples)>=2):
                    raise KnowledgeError('wake_enrollment_consent_required',409)
                if action=='test' and len(self.profile.examples)!=2:
                    raise KnowledgeError('wake_setup_required',409)
                if self.holds or self.borrowers or self.response:
                    raise KnowledgeError('wake_microphone_busy',409)
                self.requested=False if action=='train' else self.requested
                await self._interrupt()
                self.error=None
                self.phase='starting'
                self.attempt_purpose=action
                self.attempt=asyncio.create_task(self._listen(action,self.generation))
            elif action=='hold' and not self.profile.microphone_off:
                self.holds.add('playback')
                self.hold_deadline=time.monotonic()+180
                await self._interrupt(clear=False)
                self.phase='paused'
            elif action=='release':
                self.holds.discard('playback')
            elif action=='done' and response and self.response==response:
                self.response=None
            elif action in {'take','take_shutdown'}:
                if not self.armed_requested() or not self.pending or self.pending[1]<=time.monotonic():
                    return self.status()
                command,_=self.pending
                if action=='take_shutdown' and not is_microphone_off_command(command):
                    return self.status()
                self.pending=None
                self.response=str(uuid4())
                self.response_deadline=time.monotonic()+240
                self.phase='responding'
                return {**self.status(),'command':command,'response':self.response}
            return self.status()

    async def _check_input_route(self, now: float) -> bool:
        """Restart passive capture only after a supported route change has settled."""
        if now>=self.route_check_at:
            self.route_check_at=now+1
            route=await asyncio.to_thread(input_route)
            if route!=self.input_route:
                async with self.mutex:
                    if not self.armed_requested():
                        return False
                    self.input_route=route
                    self.route_resume_at=now+1 if self.attempt or self.phase in {'armed','audio_paused'} else now
                    if self.attempt and self.attempt_purpose=='passive':
                        await self._interrupt()
        paused=(self.input_route is not None and not self.input_route.available) or now<self.route_resume_at
        if paused and self.attempt is None and not self.pending and not self.response and not self.borrowers and not self.holds:
            self.phase='audio_paused'
        return not paused

    async def _monitor(self) -> None:
        while True:
            if self.response and self.response_deadline<=time.monotonic():
                self.response=None
            if self.holds and self.hold_deadline<=time.monotonic():
                self.holds.clear()
            if self.pending and self.pending[1]<=time.monotonic():
                self.pending=None
            if self.attempt and self.attempt.done():
                completed=self.attempt
                await asyncio.gather(completed,return_exceptions=True)
                if self.attempt is completed:
                    self.attempt=None
                    self.attempt_purpose=None
            if (self.pending and is_microphone_off_command(self.pending[0])
                    and self.attempt is None and self.armed_requested()):
                # The detector has closed. Finish the privacy command even if the WebView is hidden.
                try:
                    await self.control('master_off')
                except (KnowledgeError, OSError, ValueError):
                    self.error='microphone_shutdown_unverified'
            if self.expiry<=time.time() and self.attempt:
                async with self.mutex:
                    await self._interrupt()
            route_ready=not self.armed_requested() or await self._check_input_route(time.monotonic())
            if self.attempt is None and not self.pending and not self.response:
                if not self.armed_requested():
                    if self.phase not in {'error','tested','enrolled','stopping'}:
                        self.phase='disabled'
                elif self.holds or self.borrowers:
                    self.phase='paused'
                elif route_ready:
                    try:
                        self._finalize_recording()
                        self.owner.reconcile()
                        if self.owner.status()['blocked']:
                            self.phase='paused'
                        else:
                            self.attempt_purpose='passive'
                            self.attempt=asyncio.create_task(self._listen('passive',self.generation))
                    except (KnowledgeError,OSError):
                        self.requested=False
                        self.phase='error'
                        self.error='wake_microphone_cleanup_unverified'
            await asyncio.sleep(.25 if self.requested or self.attempt else 1)

    async def _text(self, pcm: bytes, language: str) -> str:
        async with self.state.voice_lock:
            async with self.state.resources.transcription():
                result=await self.state.stt.transcribe(encode_wav(pcm),language)
        if self.state.policy.secret_data(result.text):
            return ''
        return ' '.join(result.text.split()).strip()

    async def _listen(self, purpose: str, generation: int) -> None:
        if not self.state.stt.ready:
            self.phase,self.error,self.requested='error','wake_transcription_unavailable',False
            return
        supervisor=WakeCapture()
        supervisor.worker_python=self.state.settings.neural_python
        supervisor.microphone_owner=self.owner
        loop=asyncio.get_running_loop()
        packets: asyncio.Queue=asyncio.Queue(maxsize=100)
        commands: Queue=Queue(maxsize=2)
        dropping=False

        def offer(packet):
            nonlocal dropping
            if packet.get('kind')=='state' and generation==self.generation:
                self.phase={'passive':'armed','train':'training','test':'testing'}[purpose]
            if packet.get('kind')=='pcm':
                if packets.full():
                    dropping=True
                    packets.get_nowait()
                packets.put_nowait(packet['pcm'])

        def stream():
            try:
                supervisor.stream({'mode':'continuous','microphone':None,'max_seconds':1800,'wake_blocks':True},
                                  commands,lambda p:loop.call_soon_threadsafe(offer,p))
            finally:
                loop.call_soon_threadsafe(eof)

        def eof():
            if packets.full():
                packets.get_nowait()
            packets.put_nowait(None)

        worker=asyncio.create_task(asyncio.to_thread(stream))
        command=''
        stage='starting'
        self.phase=stage
        try:
            while generation==self.generation:
                pcm=await utterance(packets,12 if purpose!='passive' else 20,max_blocks=45 if purpose=='passive' else 30)
                if not pcm:
                    if purpose=='passive':
                        continue
                    raise VoiceError('wake_phrase_not_heard')
                sample=features(pcm)
                if purpose!='train' and not accepts(self.profile,sample):
                    if purpose=='test':
                        raise VoiceError('wake_sample_mismatch')
                    continue
                self.phase='checking'
                language='auto' if purpose=='passive' and self.profile.language!='en' else 'en'
                heard=await self._text(pcm,language)
                instruction=wake_instruction(heard)
                if dropping or instruction is None:
                    if purpose!='passive':
                        raise VoiceError('wake_audio_overrun' if dropping else
                                         'wake_phrase_not_recognized' if heard else 'wake_phrase_not_heard')
                    dropping=False
                    self.phase='armed'
                    continue
                if purpose=='train':
                    if instruction:
                        raise VoiceError('wake_phrase_has_instruction')
                    if not MIN_ENROLLMENT_FRAMES<=len(sample)<=MAX_ENROLLMENT_FRAMES:
                        raise VoiceError('wake_sample_duration')
                    examples=self.profile.examples
                    if examples and distance(np.asarray(examples[0]),sample)>.58:
                        raise VoiceError('wake_examples_differ')
                    updated=self.profile.model_copy(update={'examples':[*examples,sample.tolist()]})
                    write_profile(self.path,updated)
                    self.profile=updated
                    self.requested=updated.enabled and len(updated.examples)==2
                    stage='enrolled'
                    break
                self.last_detected=time.time()
                if purpose=='test':
                    stage='tested'
                    break
                self.activation+=1
                command=instruction
                if not command:
                    self.phase='listening'
                    follow=await utterance(packets,6,max_blocks=60)
                    command=await self._text(follow,self.profile.language) if follow and not dropping else ''
                stage='armed'
                break
        except asyncio.CancelledError:
            raise
        except (VoiceError,KnowledgeError,OSError,ValueError) as exc:
            stage='armed' if purpose=='passive' and supervisor.metrics.get('outcome')=='stop' else 'error'
            code=getattr(exc,'code',None) or str(exc)
            self.error=None if stage=='armed' else code if code in {
                'wake_phrase_not_heard','wake_sample_mismatch','wake_examples_differ',
                'wake_phrase_not_recognized','wake_phrase_has_instruction','wake_sample_duration','wake_audio_overrun',
                'resource_voice_memory','resource_memory_budget','resource_memory_pressure',
            } else 'wake_microphone_unavailable'
        finally:
            with suppress(Exception):
                commands.put_nowait('cancel')
            cleanup=asyncio.gather(worker,return_exceptions=True)
            try:
                result=await asyncio.shield(cleanup)
            except asyncio.CancelledError:
                await asyncio.shield(cleanup)
                raise
            if result and isinstance(result[0],KnowledgeError) and result[0].code=='microphone_busy':
                stage='paused'
            elif result and isinstance(result[0],Exception) and generation==self.generation:
                stage='error'
                self.error='wake_microphone_unavailable'
            if generation==self.generation:
                self.phase=stage
                if stage=='error':
                    observed_route=None
                    if purpose=='passive' and self.error=='wake_microphone_unavailable':
                        observed_route=await asyncio.to_thread(input_route)
                    if observed_route is not None and observed_route!=self.input_route:
                        self.phase='audio_paused'
                        self.error=None
                        self.route_check_at=0.0
                    else:
                        self.requested=False
                if command and len(command)<=400 and stage=='armed':
                    self.pending=(command,time.monotonic()+12)
                    self.phase='command_ready'

    async def close(self) -> None:
        async with self.mutex:
            self.requested=False
            await self._interrupt()
            if self.monitor:
                self.monitor.cancel()
                await asyncio.gather(self.monitor,return_exceptions=True)
                self.monitor=None
