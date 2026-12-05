"""Bounded owner checks; never automatically requests inference or touches owner DBs.
--check: actual health/runtime/discovery/telemetry and isolated listener recovery.
--serve --model NAME: owner-supervised text test, requires fresh terminal unlock input.
"""
import argparse
import getpass
import json
import os
from pathlib import Path
import secrets
import socket
import subprocess
import sys
import tempfile
import time
import urllib.request
import urllib.error
ROOT=Path(__file__).resolve().parents[2]

def request(path: str, token: str, port: int=18082) -> tuple[int,dict]:
    try:
        with urllib.request.urlopen(urllib.request.Request(f'http://127.0.0.1:{port}'+path,headers={'Authorization':'Bearer '+token}),timeout=8) as r:return r.status,json.load(r)
    except urllib.error.HTTPError as e:return e.code,{}

def main() -> None:
    parser=argparse.ArgumentParser();parser.add_argument('--serve',action='store_true');parser.add_argument('--model',default='qwen3:8b');args=parser.parse_args()
    from app.security.local_service import local_model_name
    local_model_name(args.model)
    ports=[18082,3140] if args.serve else [18082]
    for port in ports:
        with socket.socket() as sock:
            sock.setsockopt(socket.SOL_SOCKET,socket.SO_REUSEADDR,1)
            sock.bind(('127.0.0.1',port))
    token=secrets.token_urlsafe(40);unlock=''
    if args.serve:
        unlock=getpass.getpass('Choose a NEW chat unlock passphrase (32+ characters; never your backend token): ')
        if not 32<=len(unlock)<=128:raise SystemExit('Unlock must be 32–128 characters')
    env=dict(os.environ,MOSAIC_I02_OWNER_CHECK_TOKEN=token,MOSAIC_API_TOKEN=token,MOSAIC_CHAT_UNLOCK=unlock,MOSAIC_BACKEND_ORIGIN='http://127.0.0.1:18082',MOSAIC_FRONTEND_ORIGIN='http://127.0.0.1:3140',MOSAIC_I02_CHECK_MODEL=args.model,PYTHONPATH=str(ROOT/'backend'),NEXT_TELEMETRY_DISABLED='1')
    # Explicit safe settings; do not inherit owner service configuration or databases.
    code="""from app.main import create_app
from app.core.config import Settings
from app.resources import ResourceBudgets
from dataclasses import replace
import os,uvicorn
model=os.environ['MOSAIC_I02_CHECK_MODEL']
app=create_app(Settings(api_token=os.environ['MOSAIC_I02_OWNER_CHECK_TOKEN'],database_path=':memory:',primary_model=model,allowed_models=(model,),neural_warmup=False,automation_enabled=False,allowed_roots=(),allowed_applications=(),resources=replace(ResourceBudgets.from_env(os.environ),enabled=True,exclusive_ollama=False),max_orchestration_seconds=45,request_timeout=45))
uvicorn.run(app,host='127.0.0.1',port=18082,log_level='warning',access_log=False)
"""
    children=[]
    with tempfile.TemporaryFile() as logs:
        def backend():
            child=subprocess.Popen([sys.executable,'-c',code],cwd=ROOT,env=env,stdout=logs,stderr=logs);children.append(child)
            for _ in range(80):
                try:
                    if request('/health',token)[0]==200:return child
                except OSError:pass
                time.sleep(.1)
            raise RuntimeError('Isolated backend did not start')
        try:
            api=backend();health=request('/health',token);runtime=request('/health/ollama',token);status,models=request('/models',token);auth,resources=request('/resources',token)
            print(json.dumps({'health':health[0],'runtime':runtime[0],'discovery':status,'installed_count':len(models.get('models',[])),'authentication':auth,'telemetry':{k:resources.get('host',{}).get(k) for k in ['total_bytes','available_bytes','cpu_percent','memory_pressure']}}),flush=True)
            if not args.serve:
                api.terminate();api.wait(timeout=10);api=backend();assert request('/health',token)[0]==200;print('Isolated connection recovery passed; no inference requested.',flush=True);return
            if runtime[0]!=200 or args.model not in {v.get('name') for v in models.get('models',[])}:raise RuntimeError('Selected installed model/runtime unavailable; no inference requested')
            child=subprocess.Popen(['node','node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port','3140'],cwd=ROOT/'frontend/particle-preview',env=env,stdout=logs,stderr=logs);children.append(child)
            print('Owner test ready: http://127.0.0.1:3140 — open Chat, unlock, select your model, send ONE bounded text prompt. Resource admission may defer it. Ctrl-C closes only these test services.',flush=True)
            while True:time.sleep(1)
        finally:
            for child in reversed(children):
                if child.poll() is None:
                    child.terminate()
                    try:child.wait(timeout=10)
                    except subprocess.TimeoutExpired:child.kill();child.wait()

if __name__=='__main__':
    try:main()
    except KeyboardInterrupt:pass
