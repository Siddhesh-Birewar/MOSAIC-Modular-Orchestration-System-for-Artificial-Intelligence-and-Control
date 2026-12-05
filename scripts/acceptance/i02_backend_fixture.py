"""Disposable I02 API fixture: actual auth/history/stream route, deterministic model output."""
import asyncio
import os
from pathlib import Path
from app.core.config import Settings
from app.main import create_app
from app.models.ollama_client import StreamEvent, OllamaConnectionError
from app.knowledge.types import KnowledgeError
from app.resources import ResourceBudgets

class Runtime:
    async def list_models(self) -> list[dict]:return [{'name':name,'size':1024} for name in ['qwen3:8b','gpt-oss:20b']]
    async def running_models(self) -> list[dict]:return []
    async def stream_chat(self,model,messages,keep_alive='5m',tools=None):
        assert not tools
        message=messages[-1]['content']
        if '[defer]' in message:raise KnowledgeError('resource_memory_budget',503)
        if '[slow]' in message and os.environ.get('MOSAIC_I02_CANCEL_MARKER'):
            Path(os.environ['MOSAIC_I02_CANCEL_MARKER']+'.started').write_text('started')
        try:
            yield StreamEvent(content='A safe **Markdown** response. ')
            await asyncio.sleep(.15)
            if '[slow]' in message:await asyncio.sleep(60)
            if '[disconnect]' in message:raise OllamaConnectionError('fixture-disconnect')
            yield StreamEvent(content='<img src=x onerror="window.i02Unsafe=true"> [bad](javascript:alert(1))')
            yield StreamEvent(done=True,tool_calls=[])
        finally:
            if '[slow]' in message and os.environ.get('MOSAIC_I02_CANCEL_MARKER'):
                Path(os.environ['MOSAIC_I02_CANCEL_MARKER']).write_text('closed')

app=create_app(Settings(api_token=os.environ['MOSAIC_I02_FIXTURE_TOKEN'],database_path=':memory:',primary_model='qwen3:8b',allowed_models=('qwen3:8b','gpt-oss:20b'),neural_warmup=False,automation_enabled=False,allowed_roots=(),allowed_applications=(),resources=ResourceBudgets(enabled=True)),Runtime())
