"""Resource policy uses synthetic telemetry/models; no daemon, personal data or audio."""
import asyncio
from dataclasses import replace
from types import SimpleNamespace

import pytest

from app.resources import HostSample, ResourceBudgets, ResourceManager, MIB, macos_pressure
from app.knowledge.types import KnowledgeError

SAMPLE = HostSample(123, 24*1024*MIB, 22*1024*MIB, 0, 20, 100*1024*MIB, 'normal', 'synthetic')

class Monitor:
    def __init__(self, **changes):self.sample=replace(SAMPLE, **changes)
    def read(self):return self.sample

class Models:
    def __init__(self, rows=()):self.rows=list(rows);self.unloaded=[];self.reads=0
    async def running_models(self):self.reads+=1;return self.rows
    async def unload_model(self,name):self.unloaded.append(name)

def manager(**kwargs):
    budgets=kwargs.pop('budgets',ResourceBudgets(enabled=True))
    return ResourceManager(budgets,kwargs.pop('models',Models()),asyncio.Lock(),{'gpt-oss:20b'},kwargs.pop('monitor',Monitor()),**kwargs)

@pytest.mark.parametrize('kwargs',[
    {'reserve_mb':0},{'reserve_mb':1023},{'request_mb':True},{'poll_seconds':0},
    {'idle_seconds':float('nan')},{'background_cpu_percent':101},
    {'model_mb':{'cloud.example/model':1024}},{'model_mb':{'local':0}},
    {'model_mb':[]},{'exclusive_ollama':True},
])
def test_invalid_budgets_fail_closed(kwargs):
    with pytest.raises((ValueError,TypeError)):ResourceBudgets(**kwargs)

def test_env_validation_and_frozen_model_budget():
    b=ResourceBudgets.from_env({'MOSAIC_RESOURCE_ENABLED':'1','MOSAIC_RESOURCE_RESERVE_MB':'6144'})
    assert b.enabled and b.reserve_mb==6144
    with pytest.raises(TypeError):b.model_mb['test']=1
    with pytest.raises(ValueError):ResourceBudgets.from_env({'MOSAIC_RESOURCE_ENABLED':'yes'})

@pytest.mark.parametrize('changes,category',[
    ({'memory_pressure':'critical'},'resource_memory_pressure'),
    ({'memory_pressure':'warning'},'resource_memory_pressure'),
    ({'memory_pressure':'unknown'},'resource_telemetry_unavailable'),
    ({'available_bytes':None},'resource_telemetry_unavailable'),
    ({'available_bytes':5*1024*MIB},'resource_memory_budget'),
    ({'cpu_percent':90},'resource_cpu_busy'),
    ({'cpu_percent':None},'resource_telemetry_unavailable'),
])
def test_cold_admission_denial_does_not_dispatch(changes,category):
    async def check():
        m=manager(monitor=Monitor(**changes))
        with pytest.raises(KnowledgeError) as failure:
            async with m.model('gpt-oss:20b','5m'):pytest.fail('Must not dispatch')
        assert failure.value.code==category and not m.active and not m.reservations
    asyncio.run(check())

def test_resident_model_only_reserves_request_headroom_and_shared_retention_unchanged():
    async def check():
        m=manager(models=Models([{'name':'gpt-oss:20b','size':14*1024*MIB}]),monitor=Monitor(available_bytes=6*1024*MIB))
        async with m.model('gpt-oss:20b','5m') as lease:
            assert lease.keep_alive=='5m' and sum(m.reservations.values())==512*MIB
            lease.loaded()
        assert not m.active and not m.reservations and not m.owned
    asyncio.run(check())

def test_admission_snapshot_uses_fresh_sample_and_reports_exact_cold_shortfall():
    async def check():
        monitor=Monitor(available_bytes=int(7.22*1024**3),sampled_at=123)
        budgets=ResourceBudgets(enabled=True,model_mb={'qwen3:1.7b':3072})
        manager=ResourceManager(budgets,Models(),asyncio.Lock(),{'qwen3:1.7b'},monitor,
                                profile_contexts={'qwen3:1.7b':4096})
        with pytest.raises(KnowledgeError) as error:
            async with manager.model('qwen3:1.7b','5m',context_window=4096):pass
        assert error.value.code=='resource_memory_budget'
        decision=manager.last_model_admission
        assert decision['total_required_bytes']==7680*MIB
        assert decision['shortfall_bytes']==7680*MIB-monitor.sample.available_bytes
        assert decision['context_window_tokens']==4096 and decision['other_reservations_bytes']==0
        assert decision['sampled_at']==123 and not decision['resident']
        monitor.sample=replace(monitor.sample,available_bytes=int(8.22*1024**3),sampled_at=124)
        status=await manager.status()
        assert status['admission_diagnostics']['version']==1
        assert status['admission_diagnostics']['last_decision']==decision
        assert status['admission_diagnostics']['assessments'][0]['admitted']
        assert status['host']['sampled_at']==124
        manager.reservations[99]=256*MIB
        reserved=(await manager.status())['admission_diagnostics']['assessments'][0]
        assert reserved['other_reservations_bytes']==256*MIB
        assert reserved['total_required_bytes']==7936*MIB
        manager.reservations.clear()
        manager.ollama.rows=[{'name':'qwen3:1.7b','size':int(1.76*1024**3)}]
        warm=(await manager.status())['admission_diagnostics']['assessments'][0]
        assert warm['resident'] and warm['additional_model_bytes']==0
        assert warm['total_required_bytes']==4608*MIB
    asyncio.run(check())


def test_voice_stage_snapshots_distinguish_whisper_and_kokoro_without_model_admission():
    async def check():
        monitor = Monitor(available_bytes=5*1024*MIB, sampled_at=125)
        m = manager(monitor=monitor)
        with pytest.raises(KnowledgeError, match='resource_memory_budget'):
            async with m.transcription():
                pytest.fail('Whisper must not start')
        denied = m.last_voice_admission
        assert denied['component'] == 'whisper' and denied['stage'] == 'transcription'
        assert denied['total_required_bytes'] == 5632*MIB
        assert denied['shortfall_bytes'] == 512*MIB
        assert denied['sampled_at'] == 125 and denied['memory_pressure'] == 'normal'
        assert m.last_model_admission is None and not m.reservations
        monitor.sample = replace(monitor.sample, available_bytes=6*1024*MIB, sampled_at=126)
        m.voice_check('synthesis', ready=False)
        admitted = (await m.status())['admission_diagnostics']['last_voice_decision']
        assert admitted['component'] == 'kokoro' and admitted['stage'] == 'synthesis'
        assert admitted['admitted'] and admitted['total_required_bytes'] == 5632*MIB
    asyncio.run(check())


def test_sequential_voice_chat_speech_reservations_do_not_accumulate():
    async def check():
        budgets = ResourceBudgets(enabled=True, model_mb={'qwen3:1.7b':3072})
        models = Models()
        m = ResourceManager(budgets, models, asyncio.Lock(), {'qwen3:1.7b'}, Monitor())
        async with m.transcription():
            assert sum(m.reservations.values()) == 1536*MIB
        assert not m.reservations
        async with m.model('qwen3:1.7b','5m',context_window=4096) as lease:
            assert sum(m.reservations.values()) == (3072+512)*MIB
            lease.loaded()
            assert sum(m.reservations.values()) == 512*MIB
        assert not m.reservations
        voice = await m.begin_voice(ready=False)
        assert sum(m.reservations.values()) == 1536*MIB
        m.voice_loaded(voice)
        assert sum(m.reservations.values()) == 512*MIB
        m.end_voice(voice)
        assert not m.reservations
        assert m.last_model_admission['other_reservations_bytes'] == 0
        assert m.last_voice_admission['other_reservations_bytes'] == 0
    asyncio.run(check())

def test_resident_only_calibration_cannot_turn_into_cold_load():
    async def check():
        monitor=Monitor(available_bytes=9*1024**3)
        models=Models()
        manager=ResourceManager(ResourceBudgets(enabled=True,model_mb={'qwen3:1.7b':3072}),
            models,asyncio.Lock(),{'qwen3:1.7b'},monitor)
        with pytest.raises(KnowledgeError) as error:
            async with manager.model('qwen3:1.7b','5m',context_window=4096,require_resident=True):pass
        assert error.value.code=='resource_model_not_resident'
        assert manager.last_model_admission['context_window_tokens']==4096
        assert not manager.reservations and not manager.active
        models.rows=[{'name':'qwen3:1.7b','size':int(1.76*1024**3)}]
        async with manager.model('qwen3:1.7b','5m',context_window=4096,require_resident=True) as lease:
            assert not lease.cold
    asyncio.run(check())

def test_cancellation_releases_reservations_and_never_unloads_shared_models():
    async def check():
        m=manager()
        async def request():
            async with m.model('gpt-oss:20b','5m') as lease:
                lease.loaded()
                await asyncio.Event().wait()
        task=asyncio.create_task(request());await asyncio.sleep(0)
        task.cancel()
        with pytest.raises(asyncio.CancelledError):await task
        assert not m.reservations and not m.active
        await m.maintain();assert m.ollama.unloaded==[]
    asyncio.run(check())

def test_exclusive_eviction_waits_for_both_active_requests_and_inference_lock():
    async def check():
        now=[0]
        m=manager(budgets=ResourceBudgets(enabled=True,exclusive_ollama=True),clock=lambda:now[0])
        async with m.model('gpt-oss:20b','5m') as lease:
            assert lease.keep_alive=='120s'
            lease.loaded();now[0]=200
            await m.maintain();assert not m.ollama.unloaded
        now[0]=400
        async with m.inference_lock:
            await m.maintain();assert not m.ollama.unloaded
        await m.maintain();assert m.ollama.unloaded==['gpt-oss:20b']
    asyncio.run(check())

def test_empty_idle_does_not_query_or_warm_daemon_and_close_is_idempotent():
    async def check():
        m=manager(budgets=ResourceBudgets(enabled=True,exclusive_ollama=True))
        await m.maintain();await m.maintain()
        assert m.ollama.reads==0 and not m.ollama.unloaded
        m.start();await m.close();await m.close();assert m.task is None
    asyncio.run(check())

@pytest.mark.parametrize('changes',[
    {'cpu_percent':95},{'cpu_percent':None},{'disk_free_bytes':0},
    {'available_bytes':512*MIB},{'memory_pressure':'warning'},
])
def test_optional_background_work_is_deferred(changes):
    m=manager(monitor=Monitor(**changes))
    assert not m.background_allowed() and m.counts['background_deferred']==1

def test_disabled_policy_preserves_original_behavior_without_daemon_reads():
    async def check():
        m=manager(budgets=ResourceBudgets(),monitor=Monitor(memory_pressure='critical'))
        async with m.model('unmanaged','5m') as lease:assert lease.keep_alive=='5m'
        assert m.background_allowed() and m.ollama.reads==0
    asyncio.run(check())

def test_macos_pressure_native_read_uses_read_only_sysctl(monkeypatch):
    import ctypes
    import app.resources as module
    calls=[]
    class Native:
        def __call__(self,name,value,size,new,new_size):
            calls.append((name,new,new_size))
            ctypes.cast(value,ctypes.POINTER(ctypes.c_uint32))[0]=2
            return 0
    monkeypatch.setattr(module.sys,'platform','darwin')
    monkeypatch.setattr(module.ctypes,'CDLL',lambda *a,**k:SimpleNamespace(sysctlbyname=Native()))
    assert macos_pressure()=='warning'
    assert calls==[(b'kern.memorystatus_vm_pressure_level',None,0)]

def test_private_resource_endpoint_uses_registered_executor_and_safe_bounded_payload():
    from backend.tests.client import TestClient
    from app.core.config import Settings
    from app.main import create_app
    from app.resources import HostMonitor
    settings=Settings(api_token='r'*40,guest_api_token='g'*40,database_path=':memory:',
                      neural_warmup=False,automation_enabled=False)
    with TestClient(create_app(settings,Models())) as client:
        m=client.app.state.resources;m.monitor=Monitor()
        assert client.get('/resources').status_code==401
        assert client.get('/resources',headers={'Authorization':'Bearer '+'g'*40}).status_code==401
        r=client.get('/resources',headers={'Authorization':'Bearer '+'r'*40})
        assert r.status_code==200 and r.headers['cache-control']=='no-store'
        assert r.json()['host']['pressure_source']=='synthetic'
        assert 'processes' not in r.json() and not m.budgets.enabled
        assert client.app.state.tool_registry.get('system_resource_status').expose_to_model is False
        from app.security.permissions import Decision
        client.app.state.permission_manager.evaluate=lambda *args:Decision.DENY
        assert client.get('/resources',headers={'Authorization':'Bearer '+'r'*40}).status_code==403


def test_exclusive_controller_never_adopts_preexisting_residency():
    async def check():
        m=manager(budgets=ResourceBudgets(enabled=True,exclusive_ollama=True),
                  models=Models([{'name':'gpt-oss:20b','size':14*1024*MIB}]))
        async with m.model('gpt-oss:20b','5m') as lease:
            assert lease.keep_alive=='5m'  # Do not shorten another client's existing residency.
            lease.loaded()
        assert not m.owned
        m.monitor.sample=replace(SAMPLE,memory_pressure='critical')
        await m.maintain();assert not m.ollama.unloaded
    asyncio.run(check())


def test_voice_loading_reservation_blocks_competing_cold_model_and_releases():
    async def check():
        m=manager(monitor=Monitor(available_bytes=22*1024*MIB))
        identity=await m.begin_voice(ready=False)
        assert sum(m.reservations.values())==1536*MIB
        m.monitor.sample=replace(SAMPLE,available_bytes=21*1024*MIB)
        with pytest.raises(KnowledgeError,match='resource_memory_budget'):
            async with m.model('gpt-oss:20b','5m'):pytest.fail('Concurrent budget oversubscribed')
        m.voice_loaded(identity);assert sum(m.reservations.values())==512*MIB
        m.end_voice(identity);assert m.voice_identity is None and not m.reservations
    asyncio.run(check())


def test_residency_errors_cannot_dispatch_and_are_content_free():
    class Bad(Models):
        async def running_models(self):raise RuntimeError('private-content-must-not-escape')
    async def check():
        m=manager(models=Bad())
        with pytest.raises(KnowledgeError) as exc:
            async with m.model('gpt-oss:20b','5m'):pytest.fail('Unverified residency')
        assert exc.value.code=='resource_residency_unavailable'
        assert 'private-content' not in str(exc.value) and not m.reservations
    asyncio.run(check())


def test_residency_cap_and_unknown_model_budget_fail_without_loading():
    async def check():
        m=manager(models=Models([{'name':'other:local','size':4*1024*MIB}]))
        with pytest.raises(KnowledgeError,match='resource_residency_budget'):
            async with m.model('gpt-oss:20b','5m'):pytest.fail('Residency over cap')
        m.managed_models=frozenset({'local:new'})
        with pytest.raises(KnowledgeError,match='resource_model_budget_unknown'):
            async with m.model('local:new','5m'):pytest.fail('Unknown budget')
    asyncio.run(check())


def test_automatic_unload_cancellation_releases_inference_lock():
    class Slow(Models):
        async def unload_model(self,name):await asyncio.Event().wait()
    async def check():
        now=[0]
        m=manager(models=Slow(),budgets=ResourceBudgets(enabled=True,exclusive_ollama=True),clock=lambda:now[0])
        async with m.model('gpt-oss:20b','5m') as lease:lease.loaded()
        now[0]=200
        task=asyncio.create_task(m.maintain());await asyncio.sleep(0);task.cancel()
        with pytest.raises(asyncio.CancelledError):await task
        assert not m.inference_lock.locked() and not m.guard.locked()
    asyncio.run(check())


def test_cold_requirements_include_reserve_workspace_and_other_reservations_once():
    async def check():
        m=manager(monitor=Monitor(available_bytes=int(20.5*1024*MIB)))
        async with m.model('gpt-oss:20b','5m') as lease:
            assert m.reservations[lease.identity]==int(16.5*1024*MIB)
            # While loading, fresh available bytes may already reflect part of the
            # allocation. Keeping the full estimate is deliberately conservative.
            m.monitor.sample=replace(SAMPLE,available_bytes=10*1024*MIB)
            assert m.memory_reason(m.monitor.read())=='resource_memory_budget'
            lease.loaded()
            assert m.reservations[lease.identity]==512*MIB
            assert m.memory_reason(m.monitor.read()) is None
        assert not m.reservations
    asyncio.run(check())


def test_sentence_overlap_uses_model_reservations_and_keeps_protected_reserve():
    async def check():
        budgets=ResourceBudgets(enabled=True,model_mb={'qwen3:1.7b':3072})
        monitor=Monitor(available_bytes=8*1024*MIB)
        m=ResourceManager(budgets,Models(),asyncio.Lock(),{'qwen3:1.7b'},monitor)
        async with m.model('qwen3:1.7b','5m',context_window=4096) as lease:
            # Before model load, the model reservation makes overlap inadmissible.
            with pytest.raises(KnowledgeError):await m.begin_voice(ready=False)
            assert m.last_voice_admission['other_reservations_bytes']==3584*MIB
            assert m.last_voice_admission['protected_reserve_bytes']==4096*MIB
            lease.loaded()
            voice=await m.begin_voice(ready=False)
            assert m.last_voice_admission['other_reservations_bytes']==512*MIB
            assert sum(m.reservations.values())==(512+1536)*MIB
            m.end_voice(voice)
        assert not m.reservations and not m.ollama.unloaded
    asyncio.run(check())


def test_shared_resident_context_mismatch_defers_without_eviction():
    async def check():
        models=Models([{'name':'gpt-oss:20b','size':14*1024*MIB,'context_length':8192}])
        resource=manager(models=models,monitor=Monitor(available_bytes=6*1024*MIB))
        with pytest.raises(KnowledgeError) as failure:
            async with resource.model('gpt-oss:20b','60s',context_window=4096):
                pytest.fail('A shared runner should not be reconfigured')
        assert failure.value.code=='resource_shared_context_mismatch'
        assert resource.last_model_admission['additional_model_bytes']==0
        assert models.unloaded==[] and not resource.reservations
        async with resource.model('gpt-oss:20b','60s',context_window=8192):
            assert sum(resource.reservations.values())==512*MIB
    asyncio.run(check())
