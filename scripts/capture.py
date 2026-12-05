"""MOSAIC Capture: supervised English microphone/WAV transcripts; no chat/tools."""
import argparse
import json
import os
from pathlib import Path
import sys
import time
import select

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
    source=parser.add_mutually_exclusive_group(required=True)
    source.add_argument('--audio',type=Path,help='Existing mono 16 kHz PCM16 WAV, at most 30 minutes')
    source.add_argument('--microphone',action='store_true',help='Interactive continuous English Capture; explicit start required')
    parser.add_argument('--device',type=int,default=None,help='Existing microphone device index')
    parser.add_argument('--max-minutes',type=float,default=30,help='Wall-session cap including pauses; at most 30')
    parser.add_argument('--retain-pending-audio',action='store_true',help='Keep only untranscribed private spool on failure/cancel; delete manually after recovery')
    parser.add_argument('--output',required=True,type=Path,help='New private session directory for microphone, or new JSONL file for WAV')
    args=parser.parse_args()
    try:
        if args.microphone:return interactive_capture(args.backend,args.output,os.getenv('MOSAIC_API_TOKEN',''),args.device,args.max_minutes,args.retain_pending_audio)
        result=run_capture(args.backend,args.audio,args.output,os.getenv('MOSAIC_API_TOKEN',''))
        print(f"Capture {result['status']}: {result['chunks']} chunks; audio coverage complete={result['audio_coverage_complete']}. Word accuracy requires review.")
        return 0 if result['status']=='complete' else 1
    except KeyboardInterrupt:
        print('Capture cancelled; completed chunks remain in the private partial artifact.');return 130
    except (CaptureError,VoiceError) as exc:
        print('Capture stopped: '+str(exc));return 1

def interactive_capture(backend: str, directory: Path, token: str, microphone: int | None,
                        minutes: float, retain: bool) -> int:
    from app.capture_session import CaptureSession,TERMINAL
    from scripts.capture_transport import CaptureTransport
    from scripts.terminal_input import terminal_input
    from scripts.chat import normalize_cli_line
    if not sys.stdin.isatty():raise CaptureError('capture_interactive_terminal_required')
    transport=CaptureTransport(backend,token)
    # Directory must be new; no microphone is opened by construction or preflight.
    transport.preflight(directory.parent)
    session=CaptureSession(directory,transport.transcribe,admission=lambda:transport.check(directory),
        microphone=microphone,max_seconds=minutes*60,retain_pending_audio=retain)
    print('Capture ready. Commands: start, pause, resume, stop, cancel, status. Silence does not stop recording.')
    print('Raw transcripts are private and require review. Pending audio retention: '+('explicitly enabled' if retain else 'deleted on shutdown'))
    try:
        while not session.finished.is_set():
            if not select.select([sys.stdin],[],[],.2)[0]:continue
            try:command=normalize_cli_line(terminal_input('Capture> ')).strip().lower()
            except (ValueError,UnicodeError):
                print('Enter one Capture command at a time.');continue
            if command=='status':print(json.dumps(session.snapshot()));continue
            if command not in {'start','pause','resume','stop','cancel'}:
                print('Use start, pause, resume, stop, cancel or status.');continue
            try:
                if command=='cancel' and session.state=='idle':
                    session.close_unstarted();return 130
                print(json.dumps(getattr(session,command)()))
            except CaptureError as exc:print('Capture: '+str(exc))
    except (EOFError,KeyboardInterrupt):
        if session.state=='idle':session.close_unstarted();return 130
        if session.state not in TERMINAL and session.state!='releasing':session.cancel()
    finally:
        if session.started is not None:
            try:
                if session.state not in TERMINAL and session.state not in {'releasing','cancelling'}:session.cancel()
                if not session.wait(15):print('Capture is still releasing; keep this process open until cleanup finishes.')
                while not session.wait(.2):pass
            except KeyboardInterrupt:
                while not session.wait(.2):pass
    print(json.dumps(session.snapshot()))
    if session.state=='releasing':print('Microphone release is unresolved; do not start another session.')
    return 0 if session.state=='completed' else 130 if session.state=='cancelled' else 1


if __name__=='__main__':raise SystemExit(main())
