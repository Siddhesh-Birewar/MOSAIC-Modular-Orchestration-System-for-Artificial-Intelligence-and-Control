"""Focused real HTTP transport checks with disposable data and deterministic inference only."""
import argparse
import json
import os
from pathlib import Path
import secrets
import socket
import subprocess
import sys
import tempfile
import threading
import time
import urllib.request
import urllib.error
from uuid import uuid4
ROOT=Path(__file__).resolve().parents[2]
PUBLIC_FIXTURE_UNLOCK='i02-disposable-browser-unlock-not-an-owner-secret-12345'

def _free_local_port() -> int:
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',0))
        return int(sock.getsockname()[1])

def main() -> None:
    parser=argparse.ArgumentParser();parser.add_argument('--serve',action='store_true');args=parser.parse_args()
    backend_port=_free_local_port();frontend_port=_free_local_port()
    while frontend_port==backend_port:frontend_port=_free_local_port()
    frontend_origin=f'http://127.0.0.1:{frontend_port}'
    for port in [backend_port,frontend_port]:
        with socket.socket() as sock:
            sock.setsockopt(socket.SOL_SOCKET,socket.SO_REUSEADDR,1)
            sock.bind(('127.0.0.1',port))
    token=secrets.token_urlsafe(40);unlock=PUBLIC_FIXTURE_UNLOCK if args.serve else secrets.token_urlsafe(40)
    children=[];cap=''
    with tempfile.TemporaryDirectory(prefix='mosaic-i02-') as temp, tempfile.TemporaryFile(mode='w+') as logs:
        marker=Path(temp)/'cancel'
        env=dict(os.environ,PYTHONPATH=str(ROOT/'backend')+os.pathsep+str(ROOT),MOSAIC_I02_FIXTURE_TOKEN=token,MOSAIC_API_TOKEN=token,MOSAIC_CHAT_UNLOCK=unlock,MOSAIC_I02_CANCEL_MARKER=str(marker),MOSAIC_BACKEND_ORIGIN=f'http://127.0.0.1:{backend_port}',MOSAIC_FRONTEND_ORIGIN=frontend_origin,NEXT_TELEMETRY_DISABLED='1')
        def request(path: str, data: dict|None=None, session: str='', origin: str|None=None):
            origin=frontend_origin if origin is None else origin
            h={'X-Mosaic-Client':'i02','Origin':origin,**({'X-Mosaic-Session':session} if session else {})}
            if data is not None:h['Content-Type']='application/json'
            req=urllib.request.Request(frontend_origin+path,data=json.dumps(data).encode() if data is not None else None,headers=h)
            try:
                with urllib.request.urlopen(req,timeout=15) as r:
                    raw=r.read().decode();return r.status,json.loads(raw) if r.headers.get_content_type()=='application/json' else raw
            except urllib.error.HTTPError as e:return e.code,json.load(e)
        def operation(op: str,**data):
            return request('/api/chat/operation',{'op':op,'requestId':str(uuid4()),**data},cap)
        try:
            api=subprocess.Popen([sys.executable,'-m','uvicorn','scripts.acceptance.i02_backend_fixture:app','--host','127.0.0.1','--port',str(backend_port),'--no-access-log','--log-level','warning'],cwd=ROOT,env=env,stdout=logs,stderr=logs);children.append(api)
            for _ in range(100):
                try:
                    with urllib.request.urlopen(f'http://127.0.0.1:{backend_port}/health',timeout=2) as response:
                        if response.status==200:break
                except OSError:pass
                time.sleep(.1)
            else:raise RuntimeError('I02 backend readiness failed')
            web=subprocess.Popen(['node','node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port',str(frontend_port)],cwd=ROOT/'frontend/particle-preview',env=env,stdout=logs,stderr=logs);children.append(web)
            for _ in range(100):
                try:
                    if request('/api/chat/session')[0]==200:break
                except OSError:pass
                time.sleep(.1)
            else:raise RuntimeError('I02 frontend readiness failed')
            connection_request=urllib.request.Request(frontend_origin+'/api/connection',headers={'X-Mosaic-Client':'i01'})
            with urllib.request.urlopen(connection_request,timeout=15) as response:
                snapshot=json.load(response)
            assert snapshot['contract']=='1.0.3' and snapshot['resources']['ok']
            assert snapshot['resources']['data']['admission']['version']==1
            status,lock_state=request('/api/chat/session');assert status==200 and lock_state=={'enabled':True,'unlocked':False}
            assert request('/api/chat/operation',{'op':'list','requestId':str(uuid4())})[0]==401
            status,rejected=request('/api/chat/session',{'code':'incorrect'});assert status==401 and rejected.get('error')=='unlock_rejected'
            status,grant=request('/api/chat/session',{'code':unlock});assert status==200;cap=grant['session']
            assert len(cap)==64 and all(char in '0123456789abcdef' for char in cap)
            status,granted=request('/api/chat/session',None,cap);assert status==200 and granted=={'enabled':True,'unlocked':True}
            # A full page refresh has no in-memory grant reference; the server remains locked to that new page.
            status,refreshed=request('/api/chat/session');assert status==200 and refreshed=={'enabled':True,'unlocked':False}
            assert request('/api/chat/operation',{'op':'list','requestId':str(uuid4())})[0]==401
            assert request('/api/chat/operation',{'op':'list','requestId':str(uuid4())},cap,'http://untrusted.invalid')[0]==403
            status,row=operation('create',model='qwen3:8b');assert status==200,('create_status',status,row.get('error'));identity=row['id']
            status,text=operation('send',id=identity,message='A bounded fixture greeting.',reasoning='default');assert status==200 and 'event: done' in text
            assert token not in text and unlock not in text and 'thinking' not in text
            _,stored=operation('get',id=identity);assert [m['role'] for m in stored['messages']]==['user','assistant']
            assert len(operation('list')[1]['conversations'])==1
            _,changed=operation('model',id=identity,model='gpt-oss:20b');assert changed['model']=='gpt-oss:20b'
            operation('model',id=identity,model='qwen3:8b')
            _,deferred=operation('send',id=identity,message='[defer] Please answer.',reasoning='default');assert 'resource_memory_budget' in deferred and 'event: done' not in deferred
            _,broken=operation('send',id=identity,message='[disconnect] Please answer.',reasoning='default');assert 'backend_unavailable' in broken and 'event: done' not in broken
            assert len(operation('get',id=identity)[1]['messages'])==2
            rid=str(uuid4());result=[]
            def slow():
                try:result.append(request('/api/chat/operation',{'op':'send','id':identity,'message':'[slow] Please answer.','reasoning':'default','requestId':rid},cap))
                except (OSError,ValueError):result.append('interrupted')
            thread=threading.Thread(target=slow);thread.start()
            for _ in range(100):
                if Path(str(marker)+'.started').exists():break
                time.sleep(.05)
            assert Path(str(marker)+'.started').exists()
            assert request('/api/chat/operation',{'op':'stop','requestId':rid},cap)[1]['cancellation_requested']
            thread.join(timeout=8);assert not thread.is_alive()
            for _ in range(100):
                if marker.exists():break
                time.sleep(.05)
            assert marker.exists(),'Cancellation did not close backend producer'
            _,after=operation('send',id=identity,message='One recovery response.',reasoning='default');assert 'event: done' in after
            operation('reset',id=identity);assert operation('get',id=identity)[1]['messages']==[]
            operation('delete',id=identity);assert operation('list')[1]['conversations']==[]
            status,locked=request('/api/chat/session',{'lock':True},cap);assert status==200 and locked=={'unlocked':False}
            status,revoked=request('/api/chat/session',None,cap);assert status==200 and revoked=={'enabled':True,'unlocked':False}
            assert request('/api/chat/operation',{'op':'list','requestId':str(uuid4())},cap)[0]==401
            logs.flush();logs.seek(0);content=logs.read();assert token not in content and unlock not in content
            print('I02 HTTP passed: locked history, unlock, CRUD/model/context, stream completion, deferral, disconnect, cancellation producer close, recovery, no credential logging.',flush=True)
            if args.serve:
                print(f'Synthetic I02 browser fixture ready at {frontend_origin}; no owner models or databases.',flush=True)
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
