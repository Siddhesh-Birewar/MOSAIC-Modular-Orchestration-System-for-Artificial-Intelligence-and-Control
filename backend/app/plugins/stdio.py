"""Bounded MCP stdio client for the final 2025-11-25 handshake revision."""
import asyncio
from contextlib import asynccontextmanager
import json
import os
import signal
import time

from app.knowledge.types import KnowledgeError
from app.plugins.contracts import ServerConfig, canonical

PROTOCOL = '2025-11-25'

def reject_constant(_value: str):
    raise ValueError('Invalid JSON number')

def unique_keys(pairs: list[tuple[str,object]]) -> dict:
    result = dict(pairs)
    if len(result)!=len(pairs):
        raise ValueError('Duplicate JSON key')
    return result


class StdioSession:
    def __init__(self, process: asyncio.subprocess.Process, max_bytes: int) -> None:
        self.process = process
        self.max_bytes = max_bytes
        self.next_id = 0
        self.pending: int | None = None
        self.capabilities: dict = {}
        self.metrics: dict[str, float] = {}

    async def send(self, message: dict) -> None:
        data = canonical({'jsonrpc':'2.0', **message})
        if len(data)>self.max_bytes:
            raise KnowledgeError('mcp_request_limit')
        self.process.stdin.write(data+b'\n')
        await self.process.stdin.drain()

    async def initialize(self) -> dict:
        started = time.monotonic()
        result = await self.request('initialize', {
            'protocolVersion': PROTOCOL, 'capabilities': {},
            'clientInfo': {'name':'MOSAIC','version':'0.6.0'},
        })
        if result.get('protocolVersion') != PROTOCOL or not isinstance(result.get('capabilities'),dict):
            raise KnowledgeError('mcp_protocol_unsupported', 502)
        info = result.get('serverInfo')
        if not isinstance(info,dict) or not isinstance(info.get('name'),str) or not isinstance(info.get('version'),str):
            raise KnowledgeError('mcp_invalid_initialize', 502)
        self.capabilities = result['capabilities']
        await self.send({'method':'notifications/initialized'})
        self.metrics['initialize_seconds'] = time.monotonic()-started
        return {'protocol':PROTOCOL,'server_version':info['version'][:80]}

    async def request(self, method: str, params: dict) -> dict:
        self.next_id += 1
        identity = self.next_id
        self.pending = identity if method != 'initialize' else None
        await self.send({'id':identity,'method':method,'params':params})
        for _ in range(16):
            try:
                line = await self.process.stdout.readline()
                if not line:
                    raise KnowledgeError('mcp_disconnected',502)
                if len(line)>self.max_bytes or not line.endswith(b'\n'):
                    raise KnowledgeError('mcp_response_limit',502)
                response = json.loads(line,parse_constant=reject_constant,object_pairs_hook=unique_keys)
            except (ValueError, RecursionError) as exc:
                raise KnowledgeError('mcp_invalid_or_oversized_frame',502) from exc
            if not isinstance(response,dict) or response.get('jsonrpc')!='2.0':
                raise KnowledgeError('mcp_invalid_frame',502)
            if 'method' in response:
                # No roots, sampling, elicitation, logging content, or authority delegated.
                if 'id' in response:
                    if type(response['id']) not in (int,str):
                        raise KnowledgeError('mcp_invalid_frame',502)
                    await self.send({'id':response['id'],'error':{'code':-32601,'message':'Unsupported client request'}})
                continue
            if type(response.get('id')) is not int or response['id']!=identity:
                raise KnowledgeError('mcp_response_mismatch',502)
            self.pending = None
            if 'error' in response:
                raise KnowledgeError('mcp_server_error',502)
            if not isinstance(response.get('result'),dict):
                raise KnowledgeError('mcp_invalid_result',502)
            return response['result']
        raise KnowledgeError('mcp_interleaved_message_limit',502)

    async def list_items(self, kind: str) -> list[dict]:
        if kind not in {'resources','tools'}:
            raise ValueError('Unsupported capability kind')
        if kind not in self.capabilities:
            return []
        items: list[dict] = []
        cursors = set()
        params: dict = {}
        for _ in range(4):
            page = await self.request(kind+'/list', params)
            values = page.get(kind)
            if not isinstance(values,list) or any(not isinstance(i,dict) for i in values):
                raise KnowledgeError('mcp_invalid_discovery',502)
            items.extend(values)
            if len(items)>48:
                raise KnowledgeError('mcp_discovery_limit',502)
            cursor = page.get('nextCursor')
            if cursor is None:
                return items
            if not isinstance(cursor,str) or len(cursor)>200 or cursor in cursors:
                raise KnowledgeError('mcp_invalid_cursor',502)
            cursors.add(cursor)
            params = {'cursor':cursor}
        raise KnowledgeError('mcp_page_limit',502)

    async def cleanup(self) -> None:
        process = self.process
        if self.pending is not None and process.returncode is None:
            try:
                async with asyncio.timeout(.1):
                    await self.send({'method':'notifications/cancelled','params':{'requestId':self.pending}})
            except (TimeoutError,OSError):
                pass
        process.stdin.close()
        # Drain discarded stdout while waiting so a full pipe cannot prevent reaping.
        async def drain() -> None:
            while await process.stdout.read(8192):
                pass
        reader = asyncio.create_task(drain())
        try:
            try:
                async with asyncio.timeout(.25):
                    await process.wait()
            except TimeoutError:
                self.signal_group(signal.SIGTERM)
                try:
                    async with asyncio.timeout(.25):
                        async with asyncio.timeout(.5):
                            await process.wait()
                except TimeoutError:
                    self.signal_group(signal.SIGKILL)
                    await process.wait()
        finally:
            self.signal_group(signal.SIGKILL)
            reader.cancel()
            await asyncio.gather(reader,return_exceptions=True)

    def signal_group(self, sig: int) -> None:
        try:
            os.killpg(self.process.pid,sig)
        except ProcessLookupError:
            pass


@asynccontextmanager
async def connect(config: ServerConfig):
    if os.name!='posix':
        raise KnowledgeError('mcp_stdio_platform_unsupported',503)
    config.validate_launch()
    launch = asyncio.create_task(asyncio.create_subprocess_exec(
        config.executable,*config.args,cwd=config.cwd,env=config.environment(),
        stdin=asyncio.subprocess.PIPE,stdout=asyncio.subprocess.PIPE,stderr=asyncio.subprocess.DEVNULL,
        limit=config.max_bytes,start_new_session=True,
    ))
    try:
        process = await asyncio.shield(launch)
    except asyncio.CancelledError:
        process = await launch
        await StdioSession(process,config.max_bytes).cleanup()
        raise
    except OSError as exc:
        raise KnowledgeError('mcp_launch_failed',502) from exc
    session = StdioSession(process,config.max_bytes)
    try:
        yield session
    except (BrokenPipeError, ConnectionError) as exc:
        raise KnowledgeError('mcp_disconnected',502) from exc
    finally:
        await session.cleanup()
