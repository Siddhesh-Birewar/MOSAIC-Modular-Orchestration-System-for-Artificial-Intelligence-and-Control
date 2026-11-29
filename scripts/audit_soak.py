"""Bounded disposable mixed workload. Chat and embeddings are deterministic fixtures."""

import json
from pathlib import Path
import tempfile
import threading
import time

import psutil

from app.main import create_app
from backend.tests.client import TestClient
from backend.tests.test_knowledge import LLM, Models
from backend.tests.test_plugins import AUTH, approve, discover, grant, invoke, prepare, settings


def main(root: Path) -> dict:
    process = psutil.Process()
    samples = []
    stopped = threading.Event()

    def sample() -> None:
        while not stopped.is_set():
            samples.append((process.memory_info().rss, len(process.children(recursive=True))))
            stopped.wait(.01)

    before_fd = process.num_fds()
    before_threads = process.num_threads()
    before_rss = process.memory_info().rss
    monitor = threading.Thread(target=sample)
    monitor.start()
    config = settings(root)
    path = Path(config.database_path)
    measurements = {}
    try:
        with TestClient(create_app(config, LLM())) as client:
            client.app.state.knowledge.models = Models()
            start_db = path.stat().st_size
            cap = next(item for item in discover(client) if item['name']=='echo')
            tool = grant(client, cap)
            collection = client.post('/knowledge/collections', headers=AUTH, json={'name':'Canopy'}).json()
            client.post('/knowledge/documents', headers={**AUTH,'Content-Type':'application/octet-stream'},
                        params={'collection_id':collection['id'],'filename':'canopy.txt'},
                        content=b'Canopy plants use chlorophyll to collect sunlight.').raise_for_status()
            total_started = time.perf_counter()
            for index in range(12):
                started = time.perf_counter()
                client.post('/chat', headers=AUTH, json={'message':'Describe the synthetic canopy.'}).raise_for_status()
                measurements.setdefault('chat_ms', []).append((time.perf_counter()-started)*1000)
                started = time.perf_counter()
                result = client.post('/knowledge/search', headers=AUTH, json={'query':'canopy','mode':'keyword',
                    'collection_ids':[collection['id']]})
                result.raise_for_status()
                assert result.json()['results']
                measurements.setdefault('retrieval_ms', []).append((time.perf_counter()-started)*1000)
                body = approve(client, prepare(client, tool))
                time.sleep(.16)  # existing provider minimum interval
                started = time.perf_counter()
                invoke(client, body).raise_for_status()
                measurements.setdefault('plugin_ms', []).append((time.perf_counter()-started)*1000)
                autom = client.post('/automations', headers=AUTH, json={'name':f'Fixture {index}',
                    'trigger':{'kind':'manual'},'permissions':['notify'],
                    'workflow':[{'id':'notice','kind':'notify','title':'Audit','message':'Fixture complete.'}]}).json()
                endpoint = '/automations/'+autom['id']
                client.put(endpoint+'/enable', headers=AUTH, json={'revision':1}).raise_for_status()
                started = time.perf_counter()
                client.post(endpoint+'/run',headers=AUTH,json={'revision':1}).raise_for_status()
                while time.perf_counter()-started < 3:
                    runs = client.get(endpoint+'/runs',headers=AUTH).json()['runs']
                    if runs[0]['state'] == 'succeeded':
                        break
                    time.sleep(.005)
                else:
                    raise RuntimeError('Automation did not settle')
                measurements.setdefault('automation_ms', []).append((time.perf_counter()-started)*1000)
            elapsed = time.perf_counter()-total_started
            assert len(client.get('/notifications',headers=AUTH).json()['notifications']) == 12
        after_db = path.stat().st_size
    finally:
        stopped.set()
        monitor.join()
    after_rss = process.memory_info().rss
    return {'iterations':12, 'elapsed_sec':elapsed,
        'ranges_ms':{key:{'min':min(values),'mean':sum(values)/len(values),'max':max(values)}
                     for key,values in measurements.items()},
        'rss_start_peak_end_bytes':[before_rss,max(rss for rss,_ in samples),after_rss],
        'fd_start_end':[before_fd,process.num_fds()],
        'threads_start_end':[before_threads, process.num_threads()],
        'peak_sampled_children':max(children for _,children in samples),
        'remaining_children':len(process.children(recursive=True)),
        'db_growth_bytes':after_db-start_db,
        'temporary_file_bytes_before_cleanup':sum(p.stat().st_size for p in root.rglob('*') if p.is_file())}


if __name__ == '__main__':
    with tempfile.TemporaryDirectory(prefix='mosaic-audit-soak-') as directory:
        print(json.dumps(main(Path(directory)),indent=2))
    assert not Path(directory).exists()
