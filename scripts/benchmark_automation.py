"""Measure disposable local scheduling. Run with PYTHONPATH=backend from the repo root."""

import asyncio
from pathlib import Path
from tempfile import TemporaryDirectory
import time

import json
import psutil

from app.automation.contracts import Definition
from app.automation.schedule import display
from app.core.config import Settings
from app.main import create_app


def definition(name: str, trigger: dict, *, gate=False) -> Definition:
    step = {'kind':'approval','id':'gate','title':'Disposable approval'} if gate else {
        'kind':'notify','id':'notice','title':'Disposable reminder','message':'Synthetic benchmark record.',
    }
    return Definition.model_validate({'name':name,'trigger':trigger,'workflow':[step],
                                      'permissions':['approval' if gate else 'notify']})


async def until(predicate) -> None:
    async with asyncio.timeout(10):
        while not predicate():
            await asyncio.sleep(.001)


async def benchmark(path: Path) -> dict:
    process = psutil.Process()
    config = Settings(api_token='automation-benchmark-'+'z'*32, database_path=str(path))
    app = create_app(config)
    clock = time.time()
    timings = {}
    async with app.router.lifespan_context(app):
        scheduler = app.state.automation
        store = scheduler.store
        scheduler.clock = store.clock = lambda: clock
        baseline = path.stat().st_size
        start_rss = process.memory_info().rss
        cpu_start, idle = time.process_time(), time.perf_counter()
        await asyncio.sleep(10.5)
        timings['idle_cpu_seconds'] = time.process_time()-cpu_start
        timings['idle_wall_seconds'] = time.perf_counter()-idle
        timings['idle_rss_before_bytes'] = start_rss
        timings['idle_rss_after_bytes'] = process.memory_info().rss

        condition = Definition.model_validate({
            'name':'Sensor fixture', 'trigger':{'kind':'condition','metric':'disk','operator':'lt','threshold':100},
            'workflow':[{'kind':'read_tool','id':'read','tool':'system_disk'}],
            'permissions':['condition:disk','read_tool:system_disk'],
        })
        started = time.perf_counter()
        for _ in range(30):
            await scheduler.actions.observe(condition, 'benchmark', clock)
        timings['disk_condition_mean_ms'] = (time.perf_counter()-started)*1000/30

        rows = []
        for i in range(24):
            view = store.create(definition(str(i), {'kind':'interval','seconds':60}))
            rows.append(store.enable(view['id'],view['revision'],True))
        clock += 60
        started = time.perf_counter()
        scheduler.tick()
        timings['simulated_24_slot_dispatch_ms'] = (time.perf_counter()-started)*1000
        await until(lambda: len(store.notifications(False))==24)
        histories = store.history()
        timings['simulated_24_workflow_batch_ms'] = (time.perf_counter()-started)*1000
        timings['workflow_mean_ms'] = sum(row['duration'] for row in histories)*1000/24
        timings['workflow_successes'] = sum(row['state']=='succeeded' for row in histories)

        # Measure insertion and trimming separately from workflow and due dispatch.
        row = store.get(rows[0]['id'])
        started = time.perf_counter()
        for i in range(50):
            with store.db.transaction() as conn:
                store.inbox(conn,row,'benchmark:'+str(i),'Fixture','Synthetic inbox insert.','info')
        timings['inbox_insert_mean_ms'] = (time.perf_counter()-started)*1000/50
        timings['database_baseline_bytes'] = baseline
        timings['database_after_samples_bytes'] = path.stat().st_size
        timings['database_growth_bytes'] = path.stat().st_size-baseline
        timings['rss_after_batch_bytes'] = process.memory_info().rss

        gate = store.create(definition('Gate',{'kind':'manual'},gate=True))
        gate = store.enable(gate['id'],gate['revision'],True)
        run = scheduler.manual(gate['id'],gate['revision'])
        await until(lambda: bool(scheduler.pending))
        started = time.perf_counter()
        await scheduler.cancel(run['id'])
        timings['waiting_gate_cancel_ms'] = (time.perf_counter()-started)*1000
        assert store.run(run['id'])['state']=='cancelled' and not scheduler.pending
        with store.db.transaction() as conn:
            crash = store.queue(conn,row,clock,'simulated-crash',clock+3600)
            conn.execute("UPDATE automation_runs SET state='running',external_inflight=1 WHERE id=?",
                         (crash,))
    app = create_app(config)
    started = time.perf_counter()
    async with app.router.lifespan_context(app):
        timings['reopen_and_recover_ms'] = (time.perf_counter()-started)*1000
        status = app.state.automation.status()
        timings['recovered'] = status['recovered']
        scheduler = app.state.automation
        store = scheduler.store
        timings['simulated_crash_state'] = store.run(crash)['state']
        due = time.time()+1
        once = store.create(definition('Real wall clock',{'kind':'once','at':display(due)}))
        store.enable(once['id'],once['revision'],True)
        scheduler.wake.set()
        await until(lambda: bool(store.history(once['id'])))
        with store.db.transaction() as conn:
            first = conn.execute('SELECT start FROM automation_runs WHERE automation_id=?',
                                 (once['id'],)).fetchone()[0]
        timings['real_due_to_start_ms'] = (first-due)*1000
    timings['simulated_clock_target_utc'] = display(clock)
    return timings


if __name__ == '__main__':
    with TemporaryDirectory(prefix='mosaic-automation-bench-') as folder:
        print(json.dumps(asyncio.run(benchmark(Path(folder)/'fixture.sqlite3')),indent=2))
