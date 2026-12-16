"""Continuous mode of the supervised microphone worker; no silence endpointing."""
import base64
import json
import math
import os
import queue
import selectors
import subprocess
import threading
import time
from collections.abc import Callable

from app.voice.audio import VoiceError
from app.voice.capture import CaptureSupervisor
from app.voice.core_audio import shared_input_options

RATE = 16000


def native_capture(config: dict, driver, send: Callable[[dict], None]) -> None:
    """Worker-only native I/O. Parent EOF exits even if native read/close hangs."""
    if set(config) not in ({'mode','microphone','max_seconds'}, {'mode','microphone','max_seconds','wake_blocks'}) or config['mode'] != 'continuous':
        raise ValueError('invalid_capture_configuration')
    if type(config.get('wake_blocks', False)) is not bool:
        raise ValueError('invalid_capture_configuration')
    microphone, limit = config['microphone'], config['max_seconds']
    read_frames = 1600 if config.get('wake_blocks') else 320
    if microphone is not None and (type(microphone) is not int or microphone < 0):
        raise ValueError('invalid_capture_configuration')
    if type(limit) not in (int,float) or not math.isfinite(limit) or not .1 <= limit <= 1800:
        raise ValueError('invalid_capture_configuration')
    import sys
    controls = queue.Queue(maxsize=16)
    def receive() -> None:
        while True:
            line = sys.stdin.buffer.readline(1025)
            if not line:
                os._exit(2)  # Parent died; never leave an orphan native recording.
            try:
                packet=json.loads(line)
                command='cancel' if packet=={'cancel':True} else packet['command']
                if packet != {'cancel':True} and set(packet) != {'command'}:raise ValueError()
                if command not in {'pause','resume','stop','cancel'}:raise ValueError()
                controls.put_nowait(command)
            except (ValueError,KeyError,TypeError,queue.Full):
                os._exit(3)
    threading.Thread(target=receive,daemon=True).start()
    started=time.monotonic();stream=None;paused=False;epoch=0;frames=0;sequence=0
    block=bytearray();block_start=0.0
    def flush() -> None:
        nonlocal sequence
        if block:
            sequence+=1
            send({'kind':'pcm','sequence':sequence,'epoch':epoch,'start_frame':frames-len(block)//2,
                  'frames':len(block)//2,'wall_start':block_start,
                  'pcm':base64.b64encode(block).decode('ascii')})
            block.clear()
    def close(reason: str) -> None:
        nonlocal stream
        if stream is not None:
            send({'kind':'releasing','reason':reason})
            try:stream.abort()
            finally:stream.close()
            stream=None
    def open_stream() -> None:
        nonlocal stream
        stream=driver.RawInputStream(samplerate=RATE,channels=1,dtype='int16',device=microphone,
                                     **shared_input_options(driver, read_frames))
        stream.start()
        send({'kind':'state','state':'recording','epoch':epoch})
    try:
        open_stream()
        while True:
            command=None
            try:command=controls.get(timeout=.1 if paused else 0)
            except queue.Empty:pass
            if time.monotonic()-started>=limit:command='stop'
            if command in {'stop','cancel'}:
                flush()
                close(command)
                send({'kind':'done','outcome':command,'frames':frames});return
            if command=='pause' and not paused:
                flush();close('pause');paused=True
                send({'kind':'state','state':'paused','epoch':epoch})
            elif command=='resume' and paused:
                epoch+=1;paused=False;open_stream()
            if paused:
                send({'kind':'heartbeat'});continue
            if not block:block_start=time.monotonic()-started
            data,overflow=stream.read(read_frames)
            if overflow or len(data)!=read_frames*2:raise VoiceError('capture_overflow')
            block.extend(data);frames+=read_frames
            if len(block)>=(3200 if config.get("wake_blocks") else RATE*2):flush()
    finally:
        close('cleanup')


class ContinuousSupervisor(CaptureSupervisor):
    """Reuse existing bounded terminate/kill/reap, with streaming/heartbeat validation."""
    def __init__(self, *, heartbeat_seconds: float = 4, startup_seconds: float = 10, **kwargs) -> None:
        super().__init__(**kwargs)
        if not all(math.isfinite(v) and v>0 for v in (heartbeat_seconds,startup_seconds)):
            raise ValueError('Invalid continuous capture deadline')
        self.heartbeat_seconds,self.startup_seconds=heartbeat_seconds,startup_seconds

    def stream(self, config: dict, commands: queue.Queue, emit: Callable[[dict], None]) -> None:
        if self.process is not None:raise VoiceError('Microphone worker is still releasing')
        env={k:v for k,v in os.environ.items() if k in {'HOME','PATH','TMPDIR','LANG','LC_ALL'}}
        started=time.monotonic();last=started;releasing=None;ready=False;done=None;frames=sequence=epoch=0;state=None;stamp_at=0.0
        selector=selectors.DefaultSelector();buffer=bytearray();limit_sent=False
        self.metrics={'worker_reaped':False,'outcome':'failed','state':'starting'}
        spawned=False
        try:
            self._acquire_microphone()
            self.process=subprocess.Popen(self._command(),stdin=subprocess.PIPE,stdout=subprocess.PIPE,
                stderr=subprocess.DEVNULL,env=env,start_new_session=True)
            process=self.process
            spawned=True
            self.microphone_owner.attach_worker(self.microphone_lease,process.pid)
            process.stdin.write(json.dumps(config).encode()+b'\n');process.stdin.flush()
            os.set_blocking(process.stdout.fileno(),False);selector.register(process.stdout,selectors.EVENT_READ)
            while True:
                now=time.monotonic()
                if now-started>config['max_seconds']+self.startup_seconds+self.shutdown_seconds:
                    raise VoiceError('capture_session_deadline')
                if now-last>(self.heartbeat_seconds if ready else self.startup_seconds):
                    raise VoiceError('capture_worker_stalled')
                if releasing is not None and now-releasing>self.shutdown_seconds:
                    raise VoiceError('capture_shutdown_timeout')
                try:command=commands.get_nowait()
                except queue.Empty:command=None
                if now-started>=config['max_seconds'] and not limit_sent:
                    command='stop';limit_sent=True
                if command is not None:
                    if command not in {'pause','resume','stop','cancel'}:raise VoiceError('invalid_capture_command')
                    process.stdin.write(json.dumps({'command':command}).encode()+b'\n');process.stdin.flush()
                    # Bound acknowledgment even if native read is stuck before it can close.
                    if command in {'pause','stop','cancel'}:releasing=now
                if not selector.select(.1 if config.get('wake_blocks') else .05):continue
                data=os.read(process.stdout.fileno(),65536)
                if not data:break
                buffer.extend(data)
                if len(buffer)>131072:raise ValueError()
                while b'\n' in buffer:
                    line,_,tail=buffer.partition(b'\n');buffer=bytearray(tail);p=json.loads(line)
                    if not isinstance(p,dict) or done is not None:raise ValueError()
                    last=time.monotonic();kind=p.get('kind')
                    if kind=='state':
                        if p.get('state') not in {'recording','paused'} or type(p.get('epoch')) is not int or p['epoch']<epoch or p['epoch']>epoch+1:raise ValueError()
                        epoch=p['epoch'];state=p['state'];ready=True;releasing=None;emit(p)
                    elif kind=='pcm':
                        n=p.get('frames');start=p.get('start_frame');stamp=p.get('wall_start')
                        if (state!='recording' or type(p.get('sequence')) is not int or type(p.get('epoch')) is not int
                            or type(n) is not int or not 1<=n<=RATE or start!=frames or type(start) is not int
                            or p.get('sequence')!=sequence+1 or p.get('epoch')!=epoch
                            or type(stamp) not in (int,float) or not math.isfinite(stamp) or not stamp_at<=stamp<=config['max_seconds']+self.startup_seconds):raise ValueError()
                        pcm=base64.b64decode(p['pcm'],validate=True)
                        if len(pcm)!=n*2 or frames+n>1800*RATE+RATE:raise ValueError()
                        frames+=n;sequence+=1;stamp_at=stamp;emit({**p,'pcm':pcm})
                    elif kind=='releasing':releasing=releasing or last
                    elif kind=='heartbeat':
                        if state!='paused':raise ValueError()
                    elif kind=='done':
                        if p.get('outcome') not in {'stop','cancel'} or type(p.get('frames')) is not int or p.get('frames')!=frames:raise ValueError()
                        done=p
                    else:raise ValueError()
            if buffer or not self._wait(process,self.shutdown_seconds) or process.returncode!=0 or done is None:
                raise VoiceError('capture_worker_unclean_exit')
            self.metrics['outcome']=done['outcome']
        except (OSError,ValueError,TypeError,KeyError) as exc:
            raise VoiceError('invalid_capture_worker_response') from None
        finally:
            selector.close()
            if self.process is not None:
                process=self.process
                try:
                    self.metrics['escalation']=self._cleanup(process)
                    self.metrics['worker_reaped']=process.poll() is not None
                    self.process=None
                finally:
                    process.stdin.close();process.stdout.close()
            self._release_microphone(bool(self.metrics.get('worker_reaped')) or not spawned)
            self.metrics['total_seconds']=round(time.monotonic()-started,6)
