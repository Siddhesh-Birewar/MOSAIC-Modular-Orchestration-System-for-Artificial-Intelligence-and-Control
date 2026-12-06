"""Bounded owner checks; never automatically requests inference or touches owner DBs.
--check: actual health/runtime/discovery/telemetry and isolated listener recovery.
--serve --model NAME: owner-supervised text test, requires fresh terminal unlock input.
"""
import argparse
import asyncio
from dataclasses import replace
import datetime
import getpass
import json
import os
from pathlib import Path
import re
import secrets
import socket
import subprocess
import sys
import tempfile
import time
from collections.abc import Mapping
import urllib.request
import urllib.error
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT/'backend'))
from app.resources import MIB, ResourceBudgets

QWEN_LIGHT='qwen3:1.7b'
QWEN_LIGHT_DIGEST='8f68893c685c3ddff2aa3fffce2aa60a30bb2da65ca488b61fff134a4d1730e7'
QWEN_LIGHT_ARTIFACT_BYTES=1359293444
QWEN_LIGHT_BUDGET_MIB=3072
QWEN_LIGHT_CONTEXT=4096
QWEN_LIGHT_OUTPUT=128
QWEN_PROMPT_SAFETY=512
CALIBRATION_PROMPTS={
    'short':'Reply with exactly CALIBRATION OK.',
    'medium':'Summarize this synthetic sequence in one sentence: '+('alpha beta gamma delta. '*128),
    'long':'Summarize this synthetic sequence in one sentence: '+('alpha beta gamma delta. '*300),
}


def _prompt_fits_context(profile: str, context_window: int) -> bool:
    from app.knowledge.types import estimated_tokens
    return estimated_tokens(CALIBRATION_PROMPTS[profile])+QWEN_PROMPT_SAFETY+QWEN_LIGHT_OUTPUT<=context_window


APPROVED_RESERVE_MIB=4096
APPROVED_REQUEST_MIB=512
API_PORT=18082


def _free_local_port() -> int:
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',0))
        return int(sock.getsockname()[1])


def _isolated_budgets(model: str, env: Mapping[str, str]) -> ResourceBudgets:
    """Enable admission only in this owner harness and preserve stricter host settings."""
    base=ResourceBudgets.from_env(env)
    model_budgets=dict(base.model_mb)
    if model==QWEN_LIGHT:
        model_budgets[model]=QWEN_LIGHT_BUDGET_MIB  # provisional until owner cold-load calibration
    return replace(base, enabled=True, exclusive_ollama=False,
                   reserve_mb=max(base.reserve_mb,APPROVED_RESERVE_MIB),
                   request_mb=max(base.request_mb,APPROVED_REQUEST_MIB),
                   background_cpu_percent=min(base.background_cpu_percent,80),
                   resident_limit_mb=min(base.resident_limit_mb,18432),
                   model_mb=model_budgets)


def _parse_vm_stat(output: str) -> dict[str, int | None]:
    match=re.search(r'page size of ([0-9]+) bytes',output)
    if not match:
        return {'page_size_bytes':None,'compressed_bytes':None,'pageouts':None,'swapouts':None}
    page_size=int(match.group(1));pages={}
    for line in output.splitlines():
        if ':' not in line:continue
        key,value=line.split(':',1)
        try:pages[key.strip().strip('"')]=int(value.strip().rstrip('.').replace(',',''))
        except ValueError:continue
    occupied=pages.get('Pages occupied by compressor')
    return {'page_size_bytes':page_size,
            'compressed_bytes':None if occupied is None else occupied*page_size,
            'pageouts':pages.get('Pageouts'),'swapouts':pages.get('Swapouts')}


def _vm_stat() -> dict[str, int | None]:
    """Read fixed macOS VM counters; return no process or user data."""
    try:
        result=subprocess.run(['vm_stat'],check=True,capture_output=True,text=True,timeout=2)
    except (OSError,subprocess.SubprocessError):
        return {'page_size_bytes':None,'compressed_bytes':None,'pageouts':None,'swapouts':None}
    return _parse_vm_stat(result.stdout)


def _owner_snapshot(token: str,model: str,context_window: int = QWEN_LIGHT_CONTEXT) -> dict:
    status_code,resources=request('/resources',token)
    if status_code!=200:raise RuntimeError('Owner resource telemetry is unavailable')
    try:
        with urllib.request.urlopen('http://127.0.0.1:11434/api/ps',timeout=3) as response:
            running=json.load(response).get('models',[])
    except (OSError,ValueError,urllib.error.URLError):
        raise RuntimeError('Ollama residency telemetry is unavailable') from None
    host=resources.get('host',{});vm=_vm_stat();residency=resources.get('residency',{})
    return {'at':datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'),
            'available_bytes':host.get('available_bytes'),'memory_pressure':host.get('memory_pressure'),
            'cpu_percent':host.get('cpu_percent'),'swap_used_bytes':host.get('swap_used_bytes'),
            'compressed_bytes':vm['compressed_bytes'],'pageouts':vm['pageouts'],'swapouts':vm['swapouts'],
            'backend_rss_bytes':host.get('backend_rss_bytes'),
            'admission_diagnostics':resources.get('admission_diagnostics'),
            'running_models':[{'name':m.get('name') or m.get('model'),'size_bytes':m.get('size'),
                               'size_vram_bytes':m.get('size_vram'),'context_length':m.get('context_length'),
                               'processor':m.get('processor')} for m in running],
            'active_model_requests':resources.get('active_model_requests'),
            'reserved_bytes':resources.get('reserved_bytes'),
            'residency_available':residency.get('available'),
            'configured_context_window_tokens':context_window if model==QWEN_LIGHT else None,
            'max_output_tokens':QWEN_LIGHT_OUTPUT if model==QWEN_LIGHT else None}


def _preflight(samples: list[dict],budgets: ResourceBudgets,model: str, *, warm: bool = False) -> tuple[list[str],dict]:
    estimate=budgets.model_mb.get(model)
    if estimate is None:raise RuntimeError('Isolated model memory estimate is missing')
    base_required=(budgets.reserve_mb+budgets.request_mb+(0 if warm else estimate))*MIB
    minimum_available=min((s['available_bytes'] for s in samples if isinstance(s.get('available_bytes'),int)),default=None)
    cpu_values=[s['cpu_percent'] for s in samples if isinstance(s.get('cpu_percent'),(int,float))]
    latest_cpu=samples[-1].get('cpu_percent') if samples else None
    blockers=[]
    if len(samples)<3:blockers.append('one_minute_baseline_incomplete')
    if any(s.get('memory_pressure')!='normal' for s in samples):blockers.append('memory_pressure_not_normal')
    if minimum_available is None or any(not isinstance(s.get('available_bytes'),int) or
            s['available_bytes']<base_required+(s.get('reserved_bytes') or 0) for s in samples):
        blockers.append('available_memory_below_admission_threshold')
    if latest_cpu is None or not cpu_values or any(v>=budgets.background_cpu_percent for v in cpu_values):
        blockers.append('cpu_sample_missing_or_above_admission_limit')
    if any(s.get('compressed_bytes') is None or s.get('pageouts') is None or s.get('swapouts') is None for s in samples):
        blockers.append('macos_vm_telemetry_unavailable')
    if any(s.get('residency_available') is not True for s in samples):blockers.append('model_residency_unavailable')
    if any(s.get('active_model_requests')!=0 or s.get('reserved_bytes')!=0 for s in samples):
        blockers.append('conflicting_owner_model_request')
    if warm:
        if any([m.get('name') for m in s.get('running_models',[])] != [model] for s in samples):
            blockers.append('candidate_is_not_exclusively_warm')
    else:
        if any(s.get('running_models') for s in samples):blockers.append('resident_ollama_model_present; do not unload it')
        if any(any(m.get('name')==model for m in s.get('running_models',[])) for s in samples):
            blockers.append('candidate_is_not_cold')
    resident_limit=budgets.resident_limit_mb*MIB
    resident_size=max((sum(int(m.get('size_bytes') or 0) for m in s.get('running_models',[])) for s in samples),default=0)
    if resident_size+(0 if warm else estimate*MIB)>resident_limit:blockers.append('model_residency_capacity_exceeded')
    return blockers,{'base_admission_threshold_bytes':base_required,
                     'minimum_available_bytes':minimum_available,'cpu_limit_percent':budgets.background_cpu_percent,
                     'latest_cpu_percent':latest_cpu,'resident_size_bytes':resident_size,
                     'resident_limit_bytes':resident_limit,'expected_residency':'warm' if warm else 'cold'}

def request(path: str, token: str, port: int|None=None) -> tuple[int,dict]:
    port=API_PORT if port is None else port
    try:
        with urllib.request.urlopen(urllib.request.Request(f'http://127.0.0.1:{port}'+path,headers={'Authorization':'Bearer '+token}),timeout=8) as r:return r.status,json.load(r)
    except urllib.error.HTTPError as e:return e.code,{}


def _verify_qwen_metadata(model_rows: list[dict]) -> dict:
    matches=[item for item in model_rows if item.get('name')==QWEN_LIGHT]
    if len(matches)!=1:raise RuntimeError('Expected exactly one installed qwen3:1.7b tag')
    item=matches[0];details=item.get('details',{})
    if (item.get('digest')!=QWEN_LIGHT_DIGEST or item.get('size')!=QWEN_LIGHT_ARTIFACT_BYTES or
        details.get('family')!='qwen3' or details.get('quantization_level')!='Q4_K_M'):
        raise RuntimeError('Installed Qwen3 tag identity, digest, size, or quantization differs from the approved artifact')
    body=json.dumps({'model':QWEN_LIGHT}).encode()
    req=urllib.request.Request('http://127.0.0.1:11434/api/show',data=body,
                               headers={'Content-Type':'application/json'},method='POST')
    try:
        with urllib.request.urlopen(req,timeout=5) as response:metadata=json.load(response)
    except (OSError,ValueError,urllib.error.URLError):
        raise RuntimeError('Installed Qwen3 metadata could not be verified') from None
    model_info=metadata.get('model_info',{});arch=model_info.get('general.architecture')
    if arch!='qwen3' or model_info.get('qwen3.context_length')!=40960:
        raise RuntimeError('Installed Qwen3 architecture or published context metadata differs from the approved model')
    return {'name':QWEN_LIGHT,'digest':item['digest'],'artifact_bytes':item['size'],
            'family':details['family'],'quantization':details['quantization_level'],
            'parameter_size':details.get('parameter_size'),'architecture':arch,
            'model_context_capacity':model_info['qwen3.context_length']}


def _one_minute_baseline(token: str,model: str,budgets: ResourceBudgets, *, warm: bool = False,
                         context_window: int = QWEN_LIGHT_CONTEXT) -> tuple[list[dict],dict,list[str]]:
    samples=[]
    for index in range(3):
        sample=_owner_snapshot(token,model,context_window)
        samples.append(sample)
        print(f'Captured baseline sample {index+1}/3.',flush=True)
        if index<2:time.sleep(30)
    first=samples[0]
    for index,sample in enumerate(samples,1):
        sample['compressed_delta_bytes']=(None if first['compressed_bytes'] is None or sample['compressed_bytes'] is None
                                         else sample['compressed_bytes']-first['compressed_bytes'])
        sample['pageouts_delta']=(None if first['pageouts'] is None or sample['pageouts'] is None
                                  else sample['pageouts']-first['pageouts'])
        sample['swapouts_delta']=(None if first['swapouts'] is None or sample['swapouts'] is None
                                  else sample['swapouts']-first['swapouts'])
        print(json.dumps({'baseline_sample':index,**sample},sort_keys=True),flush=True)
    blockers,summary=_preflight(samples,budgets,model,warm=warm)
    print(json.dumps({'preflight':'blocked' if blockers else 'passed','blockers':blockers,
                      'summary':summary,'baseline_seconds':60,
                      'candidate_budget_provisional':model==QWEN_LIGHT},sort_keys=True),flush=True)
    return samples,summary,blockers


async def _run_calibration(token: str,model: str,budgets: ResourceBudgets, prompt_profile: str = 'short', *,
                           warm: bool = False, context_window: int = QWEN_LIGHT_CONTEXT) -> dict:
    import httpx
    import psutil
    from app.resources import macos_pressure
    abort=asyncio.Event();finished=asyncio.Event();samples=[]
    first_token=None;done_metrics={};stream_error=None
    floor_bytes=budgets.reserve_mb*MIB+budgets.request_mb*MIB
    origin=await asyncio.to_thread(_owner_snapshot,token,model,context_window)
    immediate_blockers,_=_preflight([origin],budgets,model,warm=warm)
    immediate_blockers=[value for value in immediate_blockers if value!='one_minute_baseline_incomplete']
    if immediate_blockers:
        print(json.dumps({'preflight':'blocked_before_dispatch','blockers':immediate_blockers,
                          'snapshot':origin},sort_keys=True),flush=True)
        return {'result':'preflight_blocked','inference_started':False}
    samples.append(origin)
    fast={'minimum_available_bytes':origin.get('available_bytes'),'sample_count':0}
    print(json.dumps({'pre_dispatch_sample':origin},sort_keys=True),flush=True)

    async def observe_fast() -> None:
        while not finished.is_set():
            try:
                available=psutil.virtual_memory().available
                pressure=macos_pressure()
            except Exception:
                abort.set()
                print(json.dumps({'safety':'fast memory telemetry unavailable; cancelling current request'}),flush=True)
                return
            fast['sample_count']+=1
            if fast['minimum_available_bytes'] is None or available<fast['minimum_available_bytes']:
                fast['minimum_available_bytes']=available
            if pressure!='normal' or available<floor_bytes:
                abort.set()
                print(json.dumps({'safety':'fast sample found pressure or protected floor crossing; cancelling current request'}),flush=True)
                return
            try:await asyncio.wait_for(finished.wait(),timeout=.5)
            except TimeoutError:pass

    async def observe() -> None:
        while not finished.is_set():
            try:
                sample=await asyncio.to_thread(_owner_snapshot,token,model,context_window)
            except Exception:
                abort.set()
                print(json.dumps({'safety':'telemetry_unavailable; cancelling current request'}),flush=True)
                return
            reference=samples[0]
            sample['compressed_delta_bytes']=(None if reference.get('compressed_bytes') is None or sample.get('compressed_bytes') is None
                                              else sample['compressed_bytes']-reference['compressed_bytes'])
            sample['pageouts_delta']=(None if reference.get('pageouts') is None or sample.get('pageouts') is None
                                      else sample['pageouts']-reference['pageouts'])
            sample['swapouts_delta']=(None if reference.get('swapouts') is None or sample.get('swapouts') is None
                                      else sample['swapouts']-reference['swapouts'])
            samples.append(sample)
            print(json.dumps({'calibration_sample':len(samples),**sample},sort_keys=True),flush=True)
            if sample.get('memory_pressure')!='normal' or not isinstance(sample.get('available_bytes'),int) or sample['available_bytes']<floor_bytes:
                abort.set()
                print(json.dumps({'safety':'memory pressure changed or protected reserve-plus-request floor crossed; cancelling current request'}),flush=True)
                return
            try:await asyncio.wait_for(finished.wait(),timeout=2)
            except TimeoutError:pass

    monitor=asyncio.create_task(observe())
    fast_monitor=asyncio.create_task(observe_fast())
    request_started=time.monotonic()
    body={'model':model,'message':CALIBRATION_PROMPTS[prompt_profile],'text_only':True}
    completed=False;cancelled=False
    try:
        timeout=httpx.Timeout(connect=5,read=None,write=10,pool=5)
        async with httpx.AsyncClient(timeout=timeout,trust_env=False) as client:
            async with client.stream('POST',f'http://127.0.0.1:{API_PORT}/chat/stream',
                                     headers={'Authorization':'Bearer '+token},json=body) as response:
                if response.status_code!=200:
                    raise RuntimeError(f'Calibration request returned HTTP {response.status_code}')
                lines=response.aiter_lines().__aiter__()
                event_name='';data=[];pending=None
                while True:
                    if abort.is_set():
                        cancelled=True
                        if pending is not None:
                            pending.cancel()
                            await asyncio.gather(pending,return_exceptions=True)
                        await response.aclose()
                        break
                    if pending is None:pending=asyncio.create_task(anext(lines))
                    ready,_=await asyncio.wait({pending},timeout=2)
                    if not ready:continue
                    try:line=pending.result()
                    except StopAsyncIteration:break
                    pending=None
                    if line.startswith('event:'):
                        event_name=line[6:].strip();data=[]
                        if event_name=='token' and first_token is None:first_token=time.monotonic()
                    elif line.startswith('data:') and event_name in {'done','error'}:
                        data.append(line[5:].strip())
                    elif not line:
                        if event_name in {'done','error'} and data:
                            try:payload=json.loads('\n'.join(data))
                            except json.JSONDecodeError:payload={}
                            if event_name=='done':
                                done_metrics=payload.get('metrics',{}) if isinstance(payload,dict) else {}
                                completed=True
                                break
                            stream_error='model_stream_error'
                            break
                if abort.is_set():cancelled=True
    except asyncio.CancelledError:
        cancelled=True
        stream_error='owner_cancelled'
    except Exception as exc:
        stream_error=type(exc).__name__
    finally:
        finished.set()
        await asyncio.gather(monitor,fast_monitor,return_exceptions=True)
    if cancelled or not completed:
        cleanup=None
        for _ in range(20):
            try:
                status,resources=request('/resources',token)
                if status==200 and resources.get('active_model_requests')==0 and resources.get('reserved_bytes')==0:
                    cleanup=True;break
            except Exception:pass
            await asyncio.sleep(.5)
        result={'result':'cancelled' if cancelled else 'incomplete','cleanup_verified':cleanup,
                'prompt_profile':prompt_profile,'resident_at_dispatch':any(v.get('name')==model for v in origin['running_models']),
                'minimum_fast_available_bytes':fast['minimum_available_bytes'],'fast_sample_count':fast['sample_count'],
                'stream_error':stream_error,'model':model,'configured_context_window_tokens':context_window,
                'max_output_tokens':QWEN_LIGHT_OUTPUT,'minimum_available_bytes':min(
                    (s['available_bytes'] for s in samples if isinstance(s.get('available_bytes'),int)),default=None),
                'automatic_retry':False,'automatic_unload':False}
        print(json.dumps(result,sort_keys=True),flush=True)
        return result
    result={'result':'one_bounded_inference_completed','model':model,
            'prompt_profile':prompt_profile,'resident_at_dispatch':any(v.get('name')==model for v in origin['running_models']),
            'minimum_fast_available_bytes':fast['minimum_available_bytes'],'fast_sample_count':fast['sample_count'],
            'configured_context_window_tokens':context_window,
            'effective_context_window_tokens':done_metrics.get('effective_context_window_tokens'),
            'max_output_tokens':done_metrics.get('max_output_tokens'),
            'time_to_first_token_seconds':None if first_token is None else round(first_token-request_started,6),
            'time_to_first_model_content_seconds':done_metrics.get('time_to_first_model_content_seconds'),
            'total_generation_seconds':round(time.monotonic()-request_started,6),
            'model_load_seconds':done_metrics.get('model_load_seconds'),
            'prompt_processing_seconds':done_metrics.get('prompt_processing_seconds'),
            'model_generation_seconds':done_metrics.get('model_generation_seconds'),
            'input_tokens':done_metrics.get('input_tokens'),
            'generated_tokens':done_metrics.get('output_tokens'),
            'tokens_per_second':done_metrics.get('generation_tokens_per_second'),
            'minimum_available_bytes':min((s['available_bytes'] for s in samples
                if isinstance(s.get('available_bytes'),int)),default=None),
            'automatic_retry':False,'automatic_unload':False}
    print(json.dumps(result,sort_keys=True),flush=True)
    return result

def main() -> None:
    global API_PORT
    parser=argparse.ArgumentParser();parser.add_argument('--serve',action='store_true');parser.add_argument('--model',default='qwen3:8b')
    parser.add_argument('--preflight-only',action='store_true',help='collect a one-minute baseline and never request inference')
    parser.add_argument('--calibrate',action='store_true',help='one owner-confirmed bounded Qwen3 1.7B inference')
    parser.add_argument('--prompt-profile',choices=tuple(CALIBRATION_PROMPTS),default='short',help='fixed synthetic context for one owner-confirmed calibration')
    parser.add_argument('--warm',action='store_true',help='require only the candidate already resident; never cold-load')
    parser.add_argument('--context-window',type=int,choices=(2048,4096),default=4096,
                        help='explicit isolated Qwen3 profile; 2048 excludes the long prompt')
    args=parser.parse_args()
    if args.preflight_only and args.calibrate:raise SystemExit('Choose --preflight-only or --calibrate')
    if (args.preflight_only or args.calibrate) and args.model!=QWEN_LIGHT:
        raise SystemExit(f'Calibration modes require --model {QWEN_LIGHT}')
    if args.calibrate and not _prompt_fits_context(args.prompt_profile,args.context_window):
        raise SystemExit('Selected synthetic prompt exceeds the bounded context profile; no service or inference started')
    from app.security.local_service import local_model_name
    local_model_name(args.model)
    API_PORT=_free_local_port()
    frontend_port=_free_local_port() if args.serve else None
    while frontend_port==API_PORT:
        frontend_port=_free_local_port()
    ports=[API_PORT,*([frontend_port] if frontend_port is not None else [])]
    for port in ports:
        with socket.socket() as sock:
            sock.setsockopt(socket.SOL_SOCKET,socket.SO_REUSEADDR,1)
            sock.bind(('127.0.0.1',port))
    token=secrets.token_urlsafe(40);unlock=''
    if args.serve:
        unlock=getpass.getpass('Choose a NEW chat unlock passphrase (32+ characters; never your backend token): ')
        if not 32<=len(unlock)<=128:raise SystemExit('Unlock must be 32–128 characters')
    env=dict(os.environ,MOSAIC_I02_OWNER_CHECK_TOKEN=token,MOSAIC_API_TOKEN=token,MOSAIC_CHAT_UNLOCK=unlock,MOSAIC_BACKEND_ORIGIN=f'http://127.0.0.1:{API_PORT}',MOSAIC_FRONTEND_ORIGIN=f'http://127.0.0.1:{frontend_port or 3140}',MOSAIC_I02_BACKEND_PORT=str(API_PORT),MOSAIC_I02_CHECK_MODEL=args.model,MOSAIC_I02_CONTEXT_WINDOW=str(args.context_window),MOSAIC_I02_WARM_ONLY='1' if args.warm else '0',PYTHONPATH=str(ROOT/'backend'),NEXT_TELEMETRY_DISABLED='1')
    # Explicit safe settings; do not inherit owner service configuration or databases.
    code="""from app.main import create_app
from app.core.config import Settings,ModelRuntimeProfile
from app.resources import ResourceBudgets
from dataclasses import replace
import os,uvicorn
model=os.environ['MOSAIC_I02_CHECK_MODEL']
base=ResourceBudgets.from_env(os.environ)
model_budgets=dict(base.model_mb)
profiles={}
if model=='qwen3:1.7b':
    model_budgets[model]=3072  # provisional isolated calibration estimate; not a production measurement
    profiles[model]=ModelRuntimeProfile(context_window=int(os.environ['MOSAIC_I02_CONTEXT_WINDOW']),max_output_tokens=128,prompt_safety_tokens=512,disable_thinking=True,require_resident=os.environ.get('MOSAIC_I02_WARM_ONLY')=='1')
resources=replace(base,enabled=True,exclusive_ollama=False,reserve_mb=max(base.reserve_mb,4096),request_mb=max(base.request_mb,512),background_cpu_percent=min(base.background_cpu_percent,80),resident_limit_mb=min(base.resident_limit_mb,18432),model_mb=model_budgets)
app=create_app(Settings(api_token=os.environ['MOSAIC_I02_OWNER_CHECK_TOKEN'],database_path=':memory:',primary_model=model,allowed_models=(model,),model_profiles=profiles,neural_warmup=False,automation_enabled=False,allowed_roots=(),allowed_applications=(),resources=resources,max_orchestration_seconds=180,request_timeout=180))
uvicorn.run(app,host='127.0.0.1',port=int(os.environ['MOSAIC_I02_BACKEND_PORT']),log_level='warning',access_log=False)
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
            if args.model==QWEN_LIGHT:
                print(json.dumps({'installed_model_metadata_verified':_verify_qwen_metadata(models.get('models',[]))},sort_keys=True),flush=True)
            if args.preflight_only or args.calibrate:
                if runtime[0]!=200 or args.model not in {v.get('name') for v in models.get('models',[])}:
                    raise RuntimeError('Selected installed model/runtime unavailable; no inference requested')
                budgets=_isolated_budgets(args.model,os.environ)
                _,_,blockers=_one_minute_baseline(token,args.model,budgets,warm=args.warm,context_window=args.context_window)
                if blockers:
                    print('Preflight blocked; no inference requested.',flush=True)
                    raise SystemExit(2)
                if args.preflight_only:
                    print('Preflight passed; no inference requested.',flush=True)
                    return
                confirmation='RUN WARM QWEN3:1.7B ONCE' if args.warm else 'LOAD QWEN3:1.7B ONCE'
                phrase=input(f'Type exactly {confirmation} to authorize one bounded calibration request: ')
                if phrase!=confirmation:
                    print('Owner cancelled; no inference requested.',flush=True)
                    return
                print('Starting one bounded calibration request. Stream text and prompts will not be printed; no retry or unload will occur.',flush=True)
                asyncio.run(_run_calibration(token,args.model,budgets,args.prompt_profile,warm=args.warm,context_window=args.context_window))
                return
            if not args.serve:
                api.terminate();api.wait(timeout=10);api=backend();assert request('/health',token)[0]==200;print('Isolated connection recovery passed; no inference requested.',flush=True);return
            if runtime[0]!=200 or args.model not in {v.get('name') for v in models.get('models',[])}:raise RuntimeError('Selected installed model/runtime unavailable; no inference requested')
            child=subprocess.Popen(['node','node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port',str(frontend_port)],cwd=ROOT/'frontend/particle-preview',env=env,stdout=logs,stderr=logs);children.append(child)
            print(f'Owner test ready: http://127.0.0.1:{frontend_port} — open a new Chat, explicitly select {args.model}, unlock, and send exactly one bounded text prompt. Resource admission may defer it. Ctrl-C closes only these test services.',flush=True)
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
