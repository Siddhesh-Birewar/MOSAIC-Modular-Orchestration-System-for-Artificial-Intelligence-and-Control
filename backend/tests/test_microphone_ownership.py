"""Process-shared ownership tests; no microphone or model opened."""
from concurrent.futures import ThreadPoolExecutor
from multiprocessing import Process, Queue
from uuid import uuid4
import pytest
from app.voice.ownership import MicrophoneOwnership
from app.knowledge.types import KnowledgeError
from backend.tests.client import TestClient
from backend.tests.test_personal_productivity import configured,AUTH


def acquire(root,queue):
    try:queue.put(MicrophoneOwnership(root).acquire(str(uuid4()),'conversation'))
    except KnowledgeError as error:queue.put(error.code)


def test_cross_process_atomic_acquire_and_no_timeout_takeover(tmp_path):
    queue=Queue();root=tmp_path/'device'
    children=[Process(target=acquire,args=(root,queue)) for _ in range(2)]
    for child in children:child.start()
    results=[queue.get(timeout=5) for _ in children]
    for child in children:child.join(5);assert child.exitcode==0
    assert sum(isinstance(v,dict) for v in results)==1
    assert 'microphone_busy' in results
    assert MicrophoneOwnership(root).status()['blocked']
    # Process exit does not establish physical teardown and cannot expire ownership.
    with pytest.raises(KnowledgeError):MicrophoneOwnership(root).acquire(str(uuid4()),'capture')


def test_release_bound_to_session_lease_and_verified_cleanup(tmp_path):
    owner=MicrophoneOwnership(tmp_path/'device');lease=owner.acquire('first','capture')
    for session,identity,secret in [('other',lease['id'],lease['secret']),('first',str(uuid4()),lease['secret']),('first',lease['id'],'0'*64)]:
        with pytest.raises(KnowledgeError):owner.release(session,identity,secret,cleanup_verified=True)
    with pytest.raises(KnowledgeError):owner.release('first',lease['id'],lease['secret'],cleanup_verified=False)
    owner.release('first',lease['id'],lease['secret'],cleanup_verified=True)
    next_lease=owner.acquire('second','dictation')
    with pytest.raises(KnowledgeError):owner.release('first',lease['id'],lease['secret'],cleanup_verified=True)
    assert owner.status()['session']=='second'


def test_authenticated_browser_boundary_and_capture_conflict(tmp_path):
    with TestClient(configured(tmp_path/'db.sqlite3',scheduler=False)) as client:
        session=str(uuid4());body={'session':session,'owner':'conversation'}
        assert client.post('/voice/microphone',json=body).status_code==401
        lease=client.post('/voice/microphone',json=body,headers=AUTH).json()
        assert client.post('/voice/microphone',json={**body,'owner':'dictation'},headers=AUTH).status_code==409
        assert client.get('/voice/microphone',headers=AUTH).json()['owner']=='conversation'
        assert client.post('/voice/microphone/release',json={**lease,'cleanup_verified':False},headers=AUTH).status_code==409
        assert client.post('/voice/microphone/release',json={**lease,'cleanup_verified':True},headers=AUTH).status_code==200
        assert not client.get('/voice/microphone',headers=AUTH).json()['blocked']


def test_reconcile_requires_both_dead_holder_and_known_dead_device(tmp_path):
    import json
    owner=MicrophoneOwnership(tmp_path/'device');lease=owner.acquire('old','capture')
    assert not owner.reconcile() # no device identity is uncertain, never timeout reuse
    marker=owner.directory/'microphone.json';record=json.loads(marker.read_text())
    record['holder']={'pid':2147483646,'created':0}
    record['device']={'pid':2147483645,'created':0}
    marker.write_text(json.dumps(record))
    assert owner.reconcile() and not owner.status()['blocked']
    browser=owner.acquire('browser','conversation')
    record=json.loads(marker.read_text());record['holder']={'pid':2147483646,'created':0};record['device']={'pid':2147483645,'created':0};marker.write_text(json.dumps(record))
    assert not owner.reconcile() # Python identity cannot prove browser/WebKit teardown
