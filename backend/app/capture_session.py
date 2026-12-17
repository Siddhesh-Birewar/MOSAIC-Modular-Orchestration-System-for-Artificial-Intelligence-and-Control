"""UI-independent continuous Capture controller and durable private transcript journal."""
from collections import deque
from collections.abc import Callable
from dataclasses import asdict, dataclass
import hashlib
import json
import math
import os
from pathlib import Path
import queue
import threading
import time
from uuid import uuid4

from app.capture import CaptureError, RATE
from app.capture_overlap import overlap_view, timed_segments
from app.voice.audio import encode_wav, VoiceError
from app.voice.continuous import ContinuousSupervisor
from app.voice.language import language_issue

TERMINAL = frozenset({'completed','cancelled','failed'})

@dataclass(frozen=True)
class CaptureEvent:
    version: int
    session_id: str
    sequence: int
    kind: str
    elapsed_seconds: float
    data: dict

@dataclass(frozen=True)
class AudioJob:
    sequence: int
    epoch: int
    start: int
    end: int
    wall_start: float
    path: Path
    prefix_hash: str
    tail_hash: str
    overlap_frames: int


class CaptureSession:
    """One explicit session. Controls return pending state; worker acknowledgments confirm it."""
    def __init__(self, directory: Path, transcribe: Callable[[bytes,threading.Event],dict], *,
                 admission: Callable[[],None], supervisor: ContinuousSupervisor | None = None,
                 microphone: int | None = None, max_seconds: float = 1800,
                 window_seconds: float = 8, retain_pending_audio: bool = False, drain_seconds: float = 30,
                 overlap_seconds: float = .5, retain_source_audio: bool = False,
                 event_sink: Callable[[CaptureEvent],None] | None = None) -> None:
        if (not all(math.isfinite(v) for v in (max_seconds,window_seconds,drain_seconds)) or not .1<=max_seconds<=1800
            or not .1<=drain_seconds<=90
            or not .5<=overlap_seconds<=2 or not 5<=window_seconds<=28 or (microphone is not None and (type(microphone) is not int or microphone<0))):
            raise CaptureError('invalid_capture_session_configuration')
        self.id=str(uuid4());self.directory=directory;self.transcribe=transcribe;self.admission=admission
        self.supervisor=supervisor or ContinuousSupervisor();self.microphone=microphone;self.limit=max_seconds
        self.window=int(window_seconds*RATE);self.overlap=int(overlap_seconds*RATE);self.retain=retain_pending_audio;self.retain_source=retain_source_audio;self.sink=event_sink
        self.drain_seconds=drain_seconds
        self.lock=threading.RLock();self.commands=queue.Queue(maxsize=16);self.jobs=queue.Queue(maxsize=4)
        self.cancelled=threading.Event();self.halt=threading.Event();self.recording_done=threading.Event();self.finished=threading.Event()
        self.events=deque(maxlen=256);self.sequence=0;self.record_sequence=0;self.state='idle';self.error=None
        self.started=None;self.captured=0;self.covered=0;self.chunks=0;self.job_sequence=0;self.transitions=0
        self.buffer=bytearray();self.buffer_start=0;self.buffer_wall=0.0;self.epoch=0;self.last_job_end=0
        self.levels=deque(maxlen=24)
        self.preview=deque(maxlen=12)
        self.pending={};self.capture_thread=None;self.transcript_thread=None
        try:
            directory.mkdir(mode=0o700)
            self.audio_dir=directory/'pending-audio';self.audio_dir.mkdir(mode=0o700)
            fd=os.open(directory/'transcript.jsonl',os.O_WRONLY|os.O_CREAT|os.O_EXCL|os.O_NOFOLLOW,0o600)
            self.journal=os.fdopen(fd,'w',encoding='utf-8')
            self._append({'kind':'session','version':1,'session_id':self.id,'language':'en',
                'started_at_unix':time.time(),'maximum_seconds':max_seconds,'sample_rate':RATE,
                'window_frames':self.window,'overlap_frames':self.overlap,'retain_pending_audio':self.retain,'retain_source_audio':self.retain_source})
        except OSError:raise CaptureError('capture_session_directory_unavailable') from None

    def _append(self, record: dict) -> int:
        with self.lock:
            self.record_sequence+=1
            try:
                self.journal.write(json.dumps({**record,'record_sequence':self.record_sequence},ensure_ascii=False)+'\n')
                self.journal.flush();os.fsync(self.journal.fileno())
            except OSError:raise CaptureError('capture_checkpoint_failed') from None
            return self.record_sequence

    def _event(self, kind: str, **data) -> None:
        with self.lock:
            self.sequence+=1
            event=CaptureEvent(1,self.id,self.sequence,kind,round(time.monotonic()-self.started,6) if self.started else 0,data)
            self._append({'kind':'event','event':asdict(event)});self.events.append(event)
        if self.sink:
            try:self.sink(event)
            except Exception:pass  # UI callbacks cannot break microphone cleanup.

    def _state(self, state: str) -> None:
        with self.lock:self.state=state
        self._event('state',state=state)

    def snapshot(self) -> dict:
        with self.lock:
            return {'version':1,'session_id':self.id,'state':self.state,'category':self.error,
                'captured_frames':self.captured,'transcribed_through_frame':self.covered,'chunks':self.chunks,
                'pending_chunks':len(self.pending),'last_event_sequence':self.sequence,
                'audio_coverage_complete':self.captured==self.covered and self.captured>0 and self.state=='completed',
                'linguistic_completeness':'unverified','worker_reaped':self.supervisor.metrics.get('worker_reaped',False)}

    def events_after(self, cursor: int) -> dict:
        with self.lock:
            return {'version':1,'events':[asdict(e) for e in self.events if e.sequence>cursor],
                'history_truncated':bool(self.events and cursor<self.events[0].sequence-1)}

    def start(self) -> dict:
        with self.lock:
            if self.state!='idle':raise CaptureError('capture_already_started')
            self.admission();self.started=time.monotonic();self._append({'kind':'start','started_at_unix':time.time()})
            self._state('starting')
            self.transcript_thread=threading.Thread(target=self._process,daemon=True)
            self.capture_thread=threading.Thread(target=self._run,daemon=True)
            self.transcript_thread.start();self.capture_thread.start()
        return self.snapshot()

    def close_unstarted(self) -> None:
        with self.lock:
            if self.state!='idle':raise CaptureError('capture_already_started')
            self.state='cancelled'
            self._append({'kind':'summary',**self.snapshot()})
            self.journal.close();self.finished.set()

    def _control(self, command: str) -> dict:
        with self.lock:
            valid={'pause':{'recording'},'resume':{'paused'},'stop':{'starting','recording','pausing','paused','resuming'},
                'cancel':{'starting','recording','pausing','paused','resuming','stopping','draining','cancelling'}}
            if self.state not in valid[command]:raise CaptureError('capture_invalid_transition')
            if command=='resume':self.admission()
            self.transitions+=1
            if self.transitions>128 and command not in {'stop','cancel'}:raise CaptureError('capture_transition_limit')
            if command=='cancel':self.cancelled.set();self.halt.set()
            self._state({'pause':'pausing','resume':'resuming','stop':'stopping','cancel':'cancelling'}[command])
            try:self.commands.put_nowait(command)
            except queue.Full:raise CaptureError('capture_control_busy') from None
        return self.snapshot()

    def pause(self) -> dict:return self._control('pause')
    def resume(self) -> dict:return self._control('resume')
    def stop(self) -> dict:return self._control('stop')
    def cancel(self) -> dict:
        with self.lock:
            if self.state=='idle':
                self.close_unstarted();return self.snapshot()
        return self._control('cancel')
    def wait(self, timeout: float | None = None) -> bool:return self.finished.wait(timeout)

    def _failure(self, category: str) -> None:
        with self.lock:
            if self.error is None:self.error=category
        self.halt.set()
        try:self.commands.put_nowait('cancel')
        except queue.Full:pass

    def _publish(self, *, submit: bool = True) -> None:
        end=self.buffer_start+len(self.buffer)//2
        if not self.buffer or end<=self.last_job_end:return
        self.job_sequence+=1;path=self.audio_dir/f'{self.job_sequence:04d}.wav'
        raw=bytes(self.buffer);overlap=max(0,self.last_job_end-self.buffer_start)
        job=AudioJob(self.job_sequence,self.epoch,self.buffer_start,end,self.buffer_wall,path,
            hashlib.sha256(raw[:overlap*2]).hexdigest(),hashlib.sha256(raw[-self.overlap*2:]).hexdigest(),overlap)
        try:
            fd=os.open(path,os.O_WRONLY|os.O_CREAT|os.O_EXCL|os.O_NOFOLLOW,0o600)
            with os.fdopen(fd,'wb') as output:output.write(encode_wav(raw));output.flush();os.fsync(output.fileno())
        except OSError:raise CaptureError('capture_spool_failed') from None
        with self.lock:self.pending[job.sequence]=job
        self.last_job_end=end
        self._append({'kind':'audio_checkpoint','chunk':job.sequence,'epoch':job.epoch,'start_frame':job.start,
            'end_frame':job.end,'wall_start_seconds':job.wall_start,'wall_end_seconds':job.wall_start+(job.end-job.start)/RATE,
            'audio_file':path.name})
        if submit:
            try:self.jobs.put_nowait(job)
            except queue.Full:raise CaptureError('capture_backpressure') from None

    def _packet(self, packet: dict) -> None:
        if packet['kind']=='state':
            if packet['state']=='paused':
                self._publish(submit=not self.halt.is_set());self.buffer.clear()
            self.epoch=packet['epoch']
            if self.state not in {'stopping','cancelling'}:self._state(packet['state'])
            return
        if packet['kind']!='pcm':return
        with self.lock:
            self.captured=packet['start_frame']+packet['frames']
            samples=memoryview(packet['pcm']).cast('h')[::64]
            if samples:
                self.levels.append(round(min(1, math.sqrt(sum(n*n for n in samples)/len(samples))/32768),4))
        if not self.buffer:
            self.buffer_start=packet['start_frame'];self.buffer_wall=packet['wall_start']
        self.buffer.extend(packet['pcm'])
        self._event('audio_progress',captured_frames=self.captured,epoch=self.epoch)
        if not self.halt.is_set():self.admission()
        if not self.halt.is_set() and len(self.buffer)>=self.window*2:
            # IPC adds at most one second. Split precisely at the configured window.
            tail=self.buffer[self.window*2:];self.buffer=self.buffer[:self.window*2]
            self._publish()
            self.buffer=bytearray(self.buffer[-self.overlap*2:])+tail
            self.buffer_start+=self.window-self.overlap;self.buffer_wall+=(self.window-self.overlap)/RATE

    def _process(self) -> None:
        previous=None;old_spans=()
        try:
            while not self.halt.is_set():
                try:job=self.jobs.get(timeout=.05)
                except queue.Empty:
                    if self.recording_done.is_set():break
                    continue
                audio=job.path.read_bytes()
                # Only exact digital silence skips inference. Quiet/nonzero speech is retained.
                silent=not any(audio[44:])
                payload={'text':'','language':'en','validation':{'accepted':True},'segments':[]} if silent else self.transcribe(audio,self.halt)
                if self.halt.is_set():break
                raw=payload.get('text') if isinstance(payload,dict) else None
                if not isinstance(raw,str) or len(raw)>20000:raise CaptureError('capture_transcript_rejected')
                validation=payload.get('validation',{})
                non_speech=validation.get('category')=='non_speech_audio'
                issue=language_issue(raw,'en',payload.get('language'))
                if (validation.get('accepted') is not True and not non_speech) or issue and issue!='non_speech_audio':
                    raise CaptureError('capture_transcript_rejected')
                spans=timed_segments(payload,job.start,job.end)
                shared_end=min(job.end,previous.end) if previous and previous.epoch==job.epoch else job.start
                verified=bool(previous and previous.epoch==job.epoch and job.overlap_frames==self.overlap
                              and previous.tail_hash==job.prefix_hash)
                view,removed=overlap_view(raw,spans,old_spans,job.start,shared_end,verified_audio=verified)
                sparse=not silent and (job.end-job.start)/RATE>=5 and len(raw.split())<(job.end-job.start)/RATE*.5
                checkpoint={'kind':'raw_transcript','chunk':job.sequence,'epoch':job.epoch,
                    'start_frame':job.start,'end_frame':job.end,'wall_start_seconds':job.wall_start,
                    'wall_end_seconds':job.wall_start+(job.end-job.start)/RATE,
                    'text':raw,'segments':payload.get('segments',[]),'display_text':view,
                    'deduplicated_prefix_segments':removed,'review_required':True,
                    'digital_silence':silent,'non_speech_annotation':non_speech,
                    'warnings':(['sparse_transcript'] if sparse else [])+(['overlap_uncertain'] if verified and not removed and raw else [])}
                record_sequence=self._append(checkpoint)
                with self.lock:
                    self.preview.append({**checkpoint,'record_sequence':record_sequence})
                    self.chunks+=1;self.covered=job.end
                    if not self.retain_source:job.path.unlink()
                    del self.pending[job.sequence]
                self._event('transcript_checkpoint',chunk=job.sequence,covered_frames=self.covered,
                    removed_prefix_segments=removed,review_required=True)
                previous,old_spans=job,spans
        except CaptureError as exc:self._failure(str(exc))
        except Exception:self._failure('capture_transcription_failed')

    def _run(self) -> None:
        try:
            self.supervisor.stream({'mode':'continuous','microphone':self.microphone,'max_seconds':self.limit},self.commands,self._packet)
        except CaptureError as exc:self._failure(str(exc))
        except VoiceError as exc:
            code=str(exc)
            self._failure(code if code in {'capture_session_deadline','capture_worker_stalled','capture_shutdown_timeout','capture_worker_unclean_exit','invalid_capture_worker_response'} else 'capture_microphone_failed')
        except Exception:self._failure('capture_microphone_failed')
        finally:
            try:
                self._publish(submit=not self.halt.is_set());self.buffer.clear()
            except Exception:self._failure('capture_spool_failed')
            self.recording_done.set()
            try:self._state('cancelling' if self.cancelled.is_set() else 'draining')
            except Exception:self._failure('capture_checkpoint_failed')
            drain_deadline=time.monotonic()+self.drain_seconds
            while self.transcript_thread.is_alive():
                if time.monotonic()>drain_deadline:self._failure('capture_drain_timeout')
                self.transcript_thread.join(.05)
            try:
                if not self.supervisor.metrics.get('worker_reaped'):
                    self.error='capture_microphone_releasing'
                    self._state('releasing')
                else:
                    with self.lock:
                        retained=0
                        for job in list(self.pending.values()):
                            if self.retain or self.retain_source:retained+=1
                            else:job.path.unlink(missing_ok=True)
                        self._append({'kind':'audio_cleanup','retained_pending_files':retained,'policy':'explicit_opt_in' if self.retain else 'delete_on_shutdown'})
                    final='cancelled' if self.cancelled.is_set() else 'failed' if self.error else 'completed'
                    self._state(final);self._append({'kind':'summary',**self.snapshot()})
                    self._event('finished',state=final,linguistic_completeness='unverified')
            except Exception:
                self.state='failed';self.error='capture_checkpoint_failed'
            finally:
                try:self.journal.close()
                finally:self.finished.set()


def inspect_session(directory: Path) -> dict:
    """Read completed journal lines after interruption. Never rewrite or delete artifacts."""
    records=[];truncated=False;total=0
    try:
        with (directory/'transcript.jsonl').open('rb') as saved:
            for line in iter(lambda:saved.readline(200001),b''):
                total+=len(line)
                if total>16*1024*1024 or len(line)>200000:raise CaptureError('capture_journal_limit')
                if not line.endswith(b'\n'):
                    truncated=True;break
                record=json.loads(line)
                if not isinstance(record,dict) or record.get('record_sequence')!=len(records)+1:
                    raise CaptureError('capture_journal_invalid')
                records.append(record)
    except (OSError,ValueError):raise CaptureError('capture_journal_unavailable') from None
    if not records or records[0].get('kind')!='session':raise CaptureError('capture_journal_invalid')
    summaries=[r for r in records if r['kind']=='summary']
    chunks=[r for r in records if r['kind']=='raw_transcript']
    return {'version':1,'session_id':records[0]['session_id'],'records':records,
        'status':summaries[-1]['state'] if summaries else 'interrupted',
        'partial_last_record':truncated,'durable_transcript_chunks':len(chunks),
        'linguistic_completeness':'unverified'}
