"""Read-only, content-free component sampling; never loads or unloads a model.

Use while the owner exercises one visible app mode. RSS is diagnostic only and
must not be added to host available memory or Ollama unified-memory residency.
"""
import argparse
from dataclasses import asdict
import json
from pathlib import Path
import sys
import time

ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'backend'))
sys.path.insert(0,str(ROOT))
import psutil
from app.resources import HostMonitor
from scripts.acceptance.i02_owner import _vm_stat


def sample(seconds: int = 4) -> dict:
    monitor=HostMonitor(str(ROOT));monitor.read()
    processes=[]
    for process in psutil.process_iter(['pid','name']):
        try:
            name=process.info['name'].lower()
            # Labels only: never output command lines, environment, paths or window titles.
            if 'mosaic-native' in name:kind='native-shell'
            elif name in {'ollama','ollama runner'}:kind='ollama-runtime'
            elif 'whisper' in name:kind='whisper'
            elif name.startswith('next-server'):kind='nextjs'
            elif 'python' in name or name=='node':
                args=' '.join(process.cmdline())
                if 'neural_worker' in args:kind='kokoro-worker'
                elif 'uvicorn' in args and ('i11_native' in args or 'i02_backend_fixture' in args):kind='fastapi'
                elif 'native-server.mjs' in args or 'next-server' in name:kind='nextjs'
                else:continue
            else:continue
            process.cpu_percent(None);processes.append((kind,process))
        except (psutil.Error,OSError):continue
    before=_vm_stat();time.sleep(seconds);host=asdict(monitor.read());after=_vm_stat();rows=[]
    for kind,process in processes:
        try:rows.append({'component':kind,'cpu_percent':process.cpu_percent(None),'rss_bytes':process.memory_info().rss})
        except psutil.Error:continue
    return {'window_seconds':seconds,'host':host,'vm':after,
            'swapout_delta':None if before['swapouts'] is None or after['swapouts'] is None else after['swapouts']-before['swapouts'],
            'pageout_delta':None if before['pageouts'] is None or after['pageouts'] is None else after['pageouts']-before['pageouts'],
            'components':rows,'webview_gpu_attribution':'not measured','model_residency':'not measured here; use the existing owner calibration harness',
            'interpretation':'point sample; no before/after or memory savings claim; overlapping allocations must not be summed'}

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--seconds',type=int,default=4,choices=range(2,61));args=parser.parse_args()
    print(json.dumps(sample(args.seconds),indent=2))
