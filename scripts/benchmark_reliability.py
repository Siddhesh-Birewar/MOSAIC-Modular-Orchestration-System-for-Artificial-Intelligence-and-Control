"""Bounded synthetic local timing. No tool dispatch, microphone, speaker or model unload."""
import argparse
import asyncio
import json
from pathlib import Path
import statistics
import sys
import time

if __package__ in {None, ''}:
    sys.path.insert(0,str(Path(__file__).resolve().parents[1]))

import psutil
from app.core.prompts import build_system_prompt
from app.models.metrics import InferenceMetrics
from app.models.ollama_client import OllamaClient
from app.security.policy import ApplicationPolicy, OutputBuffer
from app.voice.neural import KokoroWorker
from app.voice.text import Segmenter


async def benchmark(repeats: int, tts: bool) -> dict:
    ollama=OllamaClient('http://127.0.0.1:11434',timeout=90)
    rows=[]
    prompt='Explain cache locality in two short sentences.'
    for _ in range(repeats):
        started=time.monotonic();first=None;safe=None;metrics={}
        release=OutputBuffer(ApplicationPolicy(''),prompt)
        segments=Segmenter(language='en')
        stream=ollama.stream_chat('gpt-oss:20b',[{'role':'system','content':build_system_prompt('gpt-oss:20b')},
            {'role':'user','content':prompt}],think='low',keep_alive='5m',tools=[])
        try:
            async for chunk in stream:
                if chunk.content and first is None:first=time.monotonic()-started
                for text in release.feed(chunk.content):
                    if segments.feed_segments(text) and safe is None:safe=time.monotonic()-started
                if chunk.done:metrics=chunk.metrics or {}
            for text in release.feed('',final=True):
                if segments.feed_segments(text,final=True) and safe is None:safe=time.monotonic()-started
        finally:await stream.aclose()
        m=InferenceMetrics.from_ollama(metrics)
        rows.append({'first_model_content_seconds':first,'first_sentence_ready_seconds':safe,
            'total_seconds':time.monotonic()-started,'model_load_seconds':m.model_load_seconds,
            'prompt_processing_seconds':m.prompt_processing_seconds,'model_generation_seconds':m.model_generation_seconds,
            'output_tokens':m.output_tokens})
    result={'model':'gpt-oss:20b','reasoning':'low','keep_alive':'5m','tools':False,
        'llm_runs':rows,'available_bytes':psutil.virtual_memory().available,
        'cold_llm_forced':False,'physical_audible_seconds':None}
    if tts:
        result['tts_runs']=[]
        for _ in range(repeats):
            worker=KokoroWorker('/opt/anaconda3/envs/mosaic-voice/bin/python',warmup=False,timeout=90)
            try:
                t=time.monotonic();await worker.warm();initialization=time.monotonic()-t
                trial={'initialization_seconds':initialization,'available_before_bytes':psutil.virtual_memory().available}
                for condition in ('cold_pipeline','warm_pipeline'):
                    t=time.monotonic();await worker.request({'text':'MOSAIC is ready.','voice':'af_bella','speed':1})
                    trial[condition]={'request_seconds':time.monotonic()-t,**worker.metrics}
                trial['worker_rss_bytes']=worker.status()['rss_bytes']
                result['tts_runs'].append(trial)
            finally:await worker.close()
    def summary(values):return {'median':statistics.median(values),'minimum':min(values),'maximum':max(values)}
    result['llm_summary']={key:summary([r[key] for r in rows if r[key] is not None])
        for key in ('first_model_content_seconds','first_sentence_ready_seconds','total_seconds')}
    return result


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repeats',type=int,choices=range(2,6),default=3)
    parser.add_argument('--tts',action='store_true',help='Use the installed cached worker; fail if its lease is occupied')
    args=parser.parse_args()
    print(json.dumps(asyncio.run(benchmark(args.repeats,args.tts)),indent=2))
