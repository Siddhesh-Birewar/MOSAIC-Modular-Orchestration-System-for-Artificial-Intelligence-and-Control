"""Disposable Phase 8 repository benchmark/demo. No source execution or real GitHub."""
import argparse
import json
import os
from pathlib import Path
import secrets
import subprocess
import sys
import tempfile
import time
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'backend'));sys.path.insert(0,str(ROOT))
from backend.tests.client import TestClient
from starlette.requests import Request
import psutil
from app.core.config import Settings
from app.main import create_app
from app.schemas import ChatRequest
from app.api.intelligence import stream_chat

FILES={
'plants.py':'"""Synthetic greenhouse irrigation."""\nclass Plant:\n    def irrigate(self, moisture):\n        """Water soil below 23 percent moisture."""\n        return moisture < 23\n',
'queue.py':'"""Ordered audio packets."""\ndef reject_duplicates(segment_ids):\n    """Reject repeated audio segment identifiers."""\n    return len(segment_ids) != len(set(segment_ids))\n',
'storage.py':'"""Persistent notes storage."""\nimport sqlite3\ndef save_note(connection, content):\n    """Persist notes in a SQLite transaction."""\n    with connection:\n        connection.execute("INSERT INTO notes(content) VALUES(?)", (content,))\n',
'README.md':'# Synthetic project\n\nIrrigation, audio ordering and persistent notes demonstrations.\n'}

def fixture(root: Path) -> None:
    root.mkdir(mode=0o700,exist_ok=False)
    for name,text in FILES.items():(root/name).write_text(text)
    env={'PATH':os.defpath,'HOME':str(root),'GIT_CONFIG_NOSYSTEM':'1','GIT_CONFIG_GLOBAL':os.devnull}
    def git(*args):subprocess.run(['git','-C',str(root),'-c','core.hooksPath='+os.devnull,'-c','user.name=Synthetic','-c','user.email=fixture@example.invalid',*args],check=True,capture_output=True,env=env)
    git('init','--template=');git('add','.');git('commit','-m','Add synthetic code and documentation')
    (root/'README.md').write_text(FILES['README.md']+'\nSecond documented revision.\n');git('add','README.md');git('commit','-m','Describe synthetic development history')

def main() -> None:
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--real',action='store_true')
    parser.add_argument('--answer',action='store_true');parser.add_argument('--create-demo',type=Path)
    args=parser.parse_args()
    if args.create_demo:
        fixture(args.create_demo.expanduser());print(args.create_demo.expanduser().resolve());return
    token=secrets.token_urlsafe(32);auth={'Authorization':'Bearer '+token};rss=[psutil.Process().memory_info().rss]
    with tempfile.TemporaryDirectory(prefix='mosaic-project-benchmark-') as folder:
        parent=Path(folder).resolve();root=parent/'repo';fixture(root)
        with TestClient(create_app(Settings(api_token=token,allowed_roots=(str(root),),database_path=str(parent/'test.sqlite3')))) as c:
            if not args.real:
                from backend.tests.test_knowledge import Models,LLM
                c.app.state.knowledge.models=Models();c.app.state.ollama=LLM('[K2] Synthetic project explanation.')
            def call(method,path,**kwargs):
                response=c.request(method,path,headers=auth,**kwargs);response.raise_for_status();return response.json()
            p=call('POST','/projects',json={'name':'Synthetic project','root':str(root)});url='/projects/'+p['id']
            initial=call('POST',url+'/index');rss.append(psutil.Process().memory_info().rss)
            unchanged=call('POST',url+'/index')
            (root/'plants.py').write_text(FILES['plants.py']+'\ndef sample_sensor():\n    return 17\n')
            changed=call('POST',url+'/index')
            task=call('POST',url+'/tasks',json={'title':'Document irrigation API','status':'pending'})
            questions=[('When should soil watering begin?','plants.py'),('How are repeated audio identifiers detected?','queue.py'),('Where are notes stored persistently?','storage.py')]
            results={}
            for mode in ['semantic','keyword','hybrid']:
                latencies=[];hits=first_hits=0;rr=[]
                for query,expected in questions:
                    started=time.monotonic();data=call('POST',url+'/search',json={'query':query,'mode':mode});latencies.append(time.monotonic()-started)
                    names=[r['path'] for r in data['results']];hits+=expected in names;first_hits+=bool(names) and names[0]==expected
                    rr.append(1/(names.index(expected)+1) if expected in names else 0)
                results[mode]={'expected_path_in_returned_results':hits,'top1_path_hits':first_hits,'mrr_returned_chunks':sum(rr)/len(rr),'questions':len(questions),'request_seconds':latencies}
            start=time.monotonic();symbols=call('GET',url+'/symbols',params={'name':'Plant.irrigate'});symbol_seconds=time.monotonic()-start
            gitdata=call('GET',url+'/git/log');answer=None
            if args.answer:
                async def run():
                    request=Request({'type':'http','app':c.app,'headers':[(b'authorization',('Bearer '+token).encode())]})
                    started=time.monotonic();response=await stream_chat(ChatRequest(message='Explain how Plant.irrigate decides to water soil.',project_context=True,project_id=p['id'],voice_mode=True,voice_tools=False,voice_playback='fast',reasoning='low'),request)
                    first=None;done=None
                    async for entry in response.body_iterator:
                        if entry.startswith('event: token') and first is None:first=time.monotonic()-started
                        if entry.startswith('event: done'):done=json.loads(entry.split('data: ')[1])
                    return {'first_safe_answer_seconds':first,'complete_seconds':time.monotonic()-started,'completed':done is not None,
                            'citations':len(done.get('citations',[])) if done else 0,'clock':'direct ASGI handler including context; no network/audio'}
                answer=c.portal.call(run)
            status=call('GET','/knowledge/status');rss.append(psutil.Process().memory_info().rss)
            print(json.dumps({'providers':'existing_local_models' if args.real else 'deterministic_simulation','initial':initial['metrics'],
                'unchanged':unchanged['metrics'],'changed':changed['metrics'],'retrieval':results,'symbol_seconds':symbol_seconds,
                'exact_symbol_hits':len(symbols['symbols']),'git_seconds':gitdata['seconds'],'sampled_backend_peak_rss_bytes':max(rss),
                'memory_scope':'sampled process RSS; excludes model services/children, not continuous peak','database_bytes':status['database_allocated_bytes'],
                'vector_bytes':status['vector_bytes'],'answer':answer,'physical_voice':False},sort_keys=True))

if __name__=='__main__':main()
