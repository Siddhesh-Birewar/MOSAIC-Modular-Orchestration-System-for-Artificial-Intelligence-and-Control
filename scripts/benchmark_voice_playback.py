"""Opt-in playback-policy probe. Device timing is simulated; never opens mic/speaker.

Default uses deterministic providers. --real uses existing local Ollama/Kokoro assets,
an in-memory database and synthetic prompts. No downloads or personal records.
"""

import argparse
import asyncio
import json
from pathlib import Path
import secrets
import sys
import time

if __package__ in {None,''}:
    sys.path.insert(0,str(Path(__file__).resolve().parents[1]))

from backend.tests.client import TestClient
from app.core.config import Settings
from app.main import create_app
from app.models.ollama_client import StreamEvent
from app.voice.audio import encode_wav
from scripts.chat import MosaicCLI
from scripts.voice import VoiceSession


class SyntheticModel:
    async def list_models(self):return [{'name':'gpt-oss:20b'}]
    async def running_models(self):return []
    async def thinking_levels(self,model):return ['low']
    async def stream_chat(self,*args,**kwargs):
        for text in ['Cache keeps nearby data ready. ','Small local lookups reduce waiting. ','Memory still has limits. ']:
            await asyncio.sleep(.12)
            yield StreamEvent(content=text)
        yield StreamEvent(done=True)


class SilentDevice:
    def __init__(self, scale: float = 1.0):
        self.scale=scale
    def play_sequence(self,packets,emit):
        for index,packet in enumerate(packets):
            if index==0:emit('playback_started',playback_seconds=0)
            # Simulated consumption is explicit; it is not a physical audio clock.
            time.sleep(packet.audio.duration*self.scale)


def probe(mode: str, real: bool, scale: float = 1.0) -> dict:
    token=secrets.token_urlsafe(32)
    app=create_app(Settings(api_token=token,tts_provider='kokoro'),None if real else SyntheticModel())
    with TestClient(app) as client:
        if not real:
            async def synthesize(*args,**kwargs):
                await asyncio.sleep(.03)
                return encode_wav(b'\0\0'*4800,24000)
            app.state.voice_engine.synthesize=synthesize
        cli=MosaicCLI('http://localhost',token=token,client=client,output_fn=lambda s:None,write_fn=lambda s:None)
        cli._new_conversation()
        if real:
            client.post('/voice/warmup',headers=cli._auth_headers()).raise_for_status()
        session=VoiceSession(cli,SilentDevice(scale));session.tools=False;session.playback_mode=mode
        session.reasoning='low';session.prebuffer_seconds=.4;session.prebuffer_segments=2
        session.eos=time.monotonic()
        session._reply('Explain CPU cache in three short complete sentences.','en')
        result=dict(session.metrics)
        result['mode']=mode
        result['providers']='real_local' if real else 'deterministic_synthetic'
        result['clock_origin']='synthetic text submission, not microphone end'
        result['device_stream']='simulated; no physical playback'
        result['consumption_scale']=scale
        result['neural_warmup_excluded']=real
        result['physical_device_underruns']=None
        result['physical_audible_latency_seconds']=None
        return result


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--real',action='store_true',help='Explicitly load existing local models; backend worker must be idle/stopped')
    parser.add_argument('--playback-scale',type=float,default=1.0,help='Simulated audio-duration multiplier, 0.05–1 (1 is normal-rate consumption)')
    args=parser.parse_args()
    if not .05<=args.playback_scale<=1:parser.error('Playback scale must be 0.05–1')
    for mode in ['stable','fast','balanced']:
        print(json.dumps(probe(mode,args.real,args.playback_scale),sort_keys=True),flush=True)
