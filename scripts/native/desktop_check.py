"""Disposable HTTP/UI checks of desktop sessions; no Keychain, model, mic or audio.

Only --serve keeps this fixture available to an isolated browser. The fixture
never launches the real backend and is not a normal/native owner launcher.
"""
import argparse
import json
import os
import re
from pathlib import Path
import secrets
import subprocess
import sys
import tempfile
import time
import urllib.request
from uuid import uuid4
sys.path.insert(0,str(Path(__file__).resolve().parents[2]))
from scripts.acceptance.i02_local_check import _free_local_port
ROOT=Path(__file__).resolve().parents[2]

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--serve', action='store_true')
    parser.add_argument('--browser-session', default='mosaic-cleanup-20261207')
    args = parser.parse_args()
    if not re.fullmatch(r'[a-z0-9][a-z0-9-]{0,63}', args.browser_session):
        parser.error('browser session must be a short lowercase name')
    backend,front=_free_local_port(),_free_local_port();origin=f'http://127.0.0.1:{front}'
    token,session=secrets.token_hex(40),secrets.token_hex(32)
    env={**os.environ,'PYTHONPATH':str(ROOT/'backend')+os.pathsep+str(ROOT),
        'MOSAIC_I02_FIXTURE_TOKEN':token,'MOSAIC_API_TOKEN':token,
        'MOSAIC_CHAT_UNLOCK':secrets.token_hex(32),'MOSAIC_PRODUCTIVITY_UNLOCK':secrets.token_hex(32),
        'MOSAIC_FRONTEND_ORIGIN':origin,'MOSAIC_BACKEND_ORIGIN':f'http://127.0.0.1:{backend}',
        'MOSAIC_NATIVE_MODE':'real','MOSAIC_NATIVE_DESKTOP_SESSION':session,
        'MOSAIC_NATIVE_SESSION_EXPIRES':str(int(time.time()*1000)+60*60_000),
        'MOSAIC_NATIVE_CSP':'1','MOSAIC_NATIVE_VOICE_ACCEPTANCE':'0','NEXT_TELEMETRY_DISABLED':'1'}
    children=[]
    def request(path,scope='chat',data=None,grant='',cookie=True):
        headers={'X-Mosaic-Client':'i02' if scope=='chat' else 'i05','Origin':origin,'Content-Type':'application/json',
                 **({'Cookie':f'mosaic_desktop={session}'} if cookie else {}),'X-Mosaic-Session':grant}
        req=urllib.request.Request(origin+path,headers=headers,data=None if data is None else json.dumps(data).encode())
        with urllib.request.urlopen(req,timeout=15) as response:return json.load(response)
    with tempfile.TemporaryFile() as logs:
        try:
            children.append(subprocess.Popen([sys.executable,'-m','uvicorn','scripts.acceptance.i02_backend_fixture:app','--host','127.0.0.1','--port',str(backend),'--no-access-log','--log-level','warning'],cwd=ROOT,env=env,stdout=logs,stderr=logs))
            children.append(subprocess.Popen(['/opt/homebrew/bin/node','node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port',str(front)],cwd=ROOT/'frontend/particle-preview',env=env,stdout=logs,stderr=logs))
            for _ in range(100):
                try:
                    with urllib.request.urlopen(origin,timeout=1):break
                except OSError:time.sleep(.1)
            for _ in range(100):
                try:
                    with urllib.request.urlopen(f'http://127.0.0.1:{backend}/health',timeout=1):break
                except OSError:time.sleep(.1)
            else:raise RuntimeError('fixture_backend_unavailable')
            chat=request('/api/chat/session');product=request('/api/productivity/session',scope='productivity')
            assert chat['unlocked'] and product['unlocked'] and chat['session']!=product['session']
            assert 'session' not in request('/api/chat/session',cookie=False)
            assert request('/api/chat/session')['session']==chat['session']
            def operation(op,**values):return request('/api/productivity/operation',scope='productivity',data={'op':op,'requestId':str(uuid4()),**values},grant=product['session'])
            note=operation('createNote',data={'title':'Disposable cleanup note','content':'Fixture only','category':None,'subject_id':None,'tags':[],'archived':False})
            operation('updateNote',id=note['id'],data={'title':'Disposable edit','content':'Updated fixture','category':None,'subject_id':None,'tags':[],'archived':False,'revision':note['revision']})
            assert len(operation('noteRevisions',id=note['id'])['revisions'])==2
            assert operation('exportNote',id=note['id'])['markdown']
            task=operation('createTask',data={'title':'Disposable task','description':'','note_id':None,'priority':'normal'})
            operation('completeTask',id=task['id'],data={'revision':task['revision']})
            memory=operation('createMemory',data={'text':'Disposable memory','category':None,'source':'manual','enabled':True,'importance':None})
            operation('deleteMemory',id=memory['id'],confirmed=True)
            for kind in ['projects','plugins','automations']:assert kind in operation(kind)
            print('PASS: native cookie scopes, refresh, unauthenticated rejection, disposable notes/revisions/export, task completion, memory deletion, collection lists',flush=True)
            if not args.serve:
                request('/api/chat/session',data={'lock':True},grant=chat['session'])
                assert not request('/api/chat/session')['unlocked']
                assert not request('/api/productivity/session',scope='productivity')['unlocked']
                print('PASS: desktop lock revokes both scopes across refresh',flush=True)
            if args.serve:
                # Only this disposable fixture cookie is installed; not an owner credential.
                browser=['agent-browser','--session',args.browser_session,'--no-auto-connect','--no-webmcp','--allowed-domains','127.0.0.1','--executable-path','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
                subprocess.run(browser+['open',origin+'/native'],check=True,stdout=subprocess.DEVNULL)
                subprocess.run(browser+['cookies','set','mosaic_desktop',session,'--url',origin,'--httpOnly','--path','/api'],check=True,stdout=subprocess.DEVNULL)
                subprocess.run(browser+['open',origin+'/native'],check=True,stdout=subprocess.DEVNULL)
                print('FIXTURE_ORIGIN '+origin,flush=True)
                while True:time.sleep(1)
        finally:
            for child in reversed(children):
                child.terminate()
                try:child.wait(timeout=7)
                except subprocess.TimeoutExpired:child.kill();child.wait()
if __name__=='__main__':
    try:main()
    except KeyboardInterrupt:pass
