"""Measure only built-in reads and the disposable local MCP fixture."""
import asyncio
import json
from pathlib import Path
import secrets
import sys
import tempfile
import time

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT/'backend'),str(ROOT)]

from backend.tests.client import TestClient
import psutil

from app.core.config import Settings
from app.main import create_app
from app.plugins.stdio import connect
from app.tools.base import ToolContext
from scripts.create_mcp_fixture_config import build


def main() -> None:
    token = secrets.token_urlsafe(32)
    auth = {'Authorization':'Bearer '+token}
    process = psutil.Process()
    with tempfile.TemporaryDirectory(prefix='mosaic-plugin-bench-') as folder:
        base = Path(folder)
        config = base/'config.json'
        database = base/'bench.sqlite3'
        config.write_text(json.dumps(build()))
        settings = Settings(api_token=token,mcp_config_path=str(config),database_path=str(database))
        with TestClient(create_app(settings)) as client:
            def call(method,path,**values):
                reply = client.request(method,path,headers=auth,**values)
                reply.raise_for_status()
                return reply.json()
            baseline = database.stat().st_size
            start = time.monotonic()
            call('GET','/plugins')
            listing = time.monotonic()-start
            call('POST','/plugins/fixture/register')
            call('PUT','/plugins/fixture/enable')
            start = time.monotonic()
            discovered = call('POST','/plugins/fixture/refresh')
            discovery = time.monotonic()-start
            cap = next(c for c in discovered['plugin']['capabilities'] if c['name']=='echo')
            tool_id = cap['metadata']['tool_id']
            call('PUT','/plugins/fixture/permissions',json={'name':'echo','kind':'tools',
                 'digest':cap['digest'],'approved':True,'model_visible':True})
            state = client.app.state
            cid = state.conversations.create(settings.primary_model).id

            async def measure():
                output = {}
                context = ToolContext(cid,state.tool_services)
                start = time.monotonic()
                native = await state.tool_executor.invoke('system_memory',{},context)
                assert native.state=='completed'
                output['native_memory_seconds'] = time.monotonic()-start
                tool = state.plugins.lookup(tool_id)
                arguments = tool.input_model.model_validate({'text':'synthetic'})
                start = time.monotonic()
                for _ in range(50):
                    tool.approval_binding(arguments,context)
                output['mean_permission_seconds'] = (time.monotonic()-start)/50
                output['schema_utf8_bytes'] = len(json.dumps(tool.ollama_definition(),ensure_ascii=False).encode())
                config = state.plugins.config('fixture')
                async with connect(config) as session:
                    await session.initialize()
                    start = time.monotonic()
                    await session.list_items('tools')
                    output['mcp_tool_list_seconds'] = time.monotonic()-start
                    output['mcp_initialize_seconds'] = session.metrics['initialize_seconds']
                    start = time.monotonic()
                    await session.request('tools/call',{'name':'echo','arguments':{'text':'synthetic'}})
                    output['same_session_protocol_echo_seconds'] = time.monotonic()-start
                    start = time.monotonic()
                output['graceful_cleanup_seconds'] = time.monotonic()-start
                await asyncio.sleep(.16)
                requested = await state.tool_executor.invoke(tool_id,{'text':'synthetic'},context)
                state.approvals.decide(requested.approval_id,True)
                start = time.monotonic()
                completed = await state.tool_executor.invoke(tool_id,{'text':'synthetic'},context,requested.approval_id)
                assert completed.state=='completed'
                output['approved_fresh_session_invocation_seconds'] = time.monotonic()-start
                await asyncio.sleep(.16)
                ready = asyncio.Event()
                async def slow(config,session,info):
                    ready.set()
                    await session.request('tools/call',{'name':'delay','arguments':{'text':'synthetic'}})
                task = asyncio.create_task(state.plugins.run('fixture',slow))
                await asyncio.wait_for(ready.wait(),3)
                await asyncio.sleep(.02)
                start = time.monotonic()
                await state.plugins.enable('fixture',False)
                await asyncio.gather(task,return_exceptions=True)
                output['cancel_and_cleanup_seconds'] = time.monotonic()-start
                output['active_processes_after_disable']=len(state.plugins.active)
                return output

            result = client.portal.call(measure)
            result.update(registry_http_seconds=listing,discovery_http_seconds=discovery,
                          discovery_capabilities=discovered['discovered'],database_growth_bytes=database.stat().st_size-baseline,
                          database_allocated_bytes=database.stat().st_size,
                          sampled_backend_rss_bytes=process.memory_info().rss,fixture='local synthetic subprocess')
            print(json.dumps(result,sort_keys=True))


if __name__=='__main__':
    main()
