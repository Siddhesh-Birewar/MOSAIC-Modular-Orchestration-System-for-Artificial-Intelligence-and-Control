"""Bounded extraction in a disposable child, never an arbitrary shell command."""

import asyncio
import base64
import json
from pathlib import Path
import sys
import psutil

from app.security.child_process import bounded_stdout, child_environment
from app.knowledge.types import KnowledgeError, Limits, Page
from app.tools.builtin.files import is_sensitive_component


def validate_filename(filename: str) -> str:
    if not filename or len(filename)>180 or '/' in filename or '\\' in filename or any(ord(c)<32 for c in filename):
        raise KnowledgeError('invalid_filename')
    if is_sensitive_component(filename): raise KnowledgeError('sensitive_file',403)
    suffix = Path(filename).suffix.lower()
    if suffix not in {'.pdf','.txt','.md','.docx'}: raise KnowledgeError('unsupported_type',415)
    return suffix


async def _child(data: bytes, suffix: str, limits: Limits, render: int | None = None) -> dict:
    process = await asyncio.create_subprocess_exec(sys.executable,'-m','app.knowledge.extract_worker',
        stdin=asyncio.subprocess.PIPE,stdout=asyncio.subprocess.PIPE,stderr=asyncio.subprocess.DEVNULL,
        cwd=Path(__file__).resolve().parents[2], env=child_environment())
    payload = json.dumps({'data':base64.b64encode(data).decode(),'suffix':suffix,'render':render,
                          'max_pages':limits.max_pages,'max_chars':limits.max_chars}).encode()
    communication=asyncio.create_task(bounded_stdout(process, payload, 6_000_000))
    try:
        async with asyncio.timeout(limits.extract_timeout):
            while not communication.done():
                try:
                    if psutil.Process(process.pid).memory_info().rss>512_000_000:
                        raise KnowledgeError('extraction_memory_limit')
                except psutil.NoSuchProcess:pass
                await asyncio.sleep(.03)
            output = await communication
        if process.returncode: raise KnowledgeError('extraction_failed')
        result=json.loads(output)
        if result.get('error'): raise KnowledgeError(result['error'])
        return result
    except TimeoutError as exc:
        raise KnowledgeError('extraction_timeout') from exc
    except (ValueError,KeyError) as exc:
        raise KnowledgeError('extraction_failed') from exc
    finally:
        if process.returncode is None:
            process.kill()
        if not communication.done():communication.cancel()
        await asyncio.gather(communication,return_exceptions=True)
        # Drain the bounded pipe transport after killing, even if the reader stopped early.
        await process.communicate()


async def extract(data: bytes, filename: str, limits: Limits) -> list[Page]:
    suffix = validate_filename(filename)
    if not data or len(data)>limits.max_bytes: raise KnowledgeError('empty_or_oversized')
    if suffix=='.pdf' and not data.startswith(b'%PDF-'): raise KnowledgeError('invalid_pdf')
    if suffix=='.docx' and not data.startswith(b'PK\x03\x04'): raise KnowledgeError('invalid_docx')
    result=await _child(data,suffix,limits)
    return [Page(**page) for page in result['pages']]


async def render_page(data: bytes, page: int, limits: Limits) -> str:
    return (await _child(data,'.pdf',limits,render=page))['image']
