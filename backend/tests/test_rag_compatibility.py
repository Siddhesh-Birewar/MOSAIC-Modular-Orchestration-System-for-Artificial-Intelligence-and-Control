import asyncio
from dataclasses import replace
from unittest.mock import AsyncMock

import httpx
import pytest

from app.models.ollama_client import OllamaClient
from app.api.intelligence import _rag_window
from app.knowledge.types import KnowledgeError
from app.knowledge.errors import cli_error
from backend.tests.test_projects import setup, register, index, AUTH


@pytest.mark.parametrize('architecture',['gpt-oss','qwen2','qwen3'])
def test_context_uses_architecture_show_not_tags(architecture):
    async def run():
        client=OllamaClient('http://localhost:11434')
        client.list_models=AsyncMock(side_effect=AssertionError('tags has no context capacity'))
        client._request=AsyncMock(return_value={'model_info':{'general.architecture':architecture,
            architecture+'.context_length':131072,architecture+'.rope.scaling.original_context_length':4096}})
        assert await _rag_window(client,'selected-model')==8192
        client._request.assert_awaited_with('POST','/api/show',json={'model':'selected-model'})
        client._request.return_value={'model_info':{'general.architecture':architecture,architecture+'.context_length':4096}}
        with pytest.raises(KnowledgeError):await _rag_window(client,'replacement-model')
    asyncio.run(run())


@pytest.mark.parametrize('info',[{},None,{'general.architecture':'x'},
    {'general.architecture':'x','x.context_length':True},
    {'general.architecture':'x','x.context_length':'131072'},
    {'general.architecture':'x','x.context_length':131072,'y.context_length':8192},
    {'general.architecture':'x','x.rope.scaling.original_context_length':131072}])
def test_unverified_metadata_fails_closed(info):
    async def run():
        client=OllamaClient('http://localhost:11434');client._request=AsyncMock(return_value={'model_info':info})
        with pytest.raises(KnowledgeError,match='rag_model_context_unverified'):await _rag_window(client,'m')
    asyncio.run(run())


def test_project_compatibility_recovery_and_409_preserve_scope(setup):
    client,root,_=setup;project=register(client,root);index(client,project['id'])
    service=client.app.state.knowledge;models=service.models
    models.spec=replace(models.spec,digest='replacement-digest')
    status=client.get('/projects/'+project['id']+'/status',headers=AUTH).json()
    assert status['stale'] is False and status['embedding_compatibility']=='incompatible'
    assert status['keyword_available'] and not status['semantic_available']
    result=client.post('/projects/'+project['id']+'/search',headers=AUTH,json={'query':'plants','mode':'hybrid'})
    assert result.status_code==409 and result.json()['detail']=='reindex_required'
    before=project['id'];index(client,before)
    status=client.get('/projects/'+before+'/status',headers=AUTH).json()
    assert status['embedding_compatibility']=='compatible' and status['semantic_available']
    result=client.post('/projects/'+before+'/search',headers=AUTH,json={'query':'plants','mode':'hybrid'})
    assert result.status_code==200 and all(r['project_id']==before for r in result.json()['results'])
    models.describe=AsyncMock(side_effect=KnowledgeError('knowledge_model_unavailable',503))
    status=client.get('/projects/'+before+'/status',headers=AUTH).json()
    assert status['embedding_compatibility']=='unknown' and status['keyword_available']


def test_cli_errors_allowlist_and_reindex_instructions():
    assert '/project refresh' in cli_error(httpx.Response(409,json={'detail':'reindex_required'}))
    assert '/reindex ID' in cli_error(httpx.Response(409,json={'detail':'reindex_required'}))
    assert 'metadata' in cli_error(httpx.Response(422,json={'detail':'rag_model_context_unverified'}))
    assert 'private-secret' not in cli_error(httpx.Response(500,json={'detail':'private-secret'}))
    assert 'private-secret' not in cli_error(httpx.Response(500,text='private-secret'))


def test_effective_context_and_output_reserve(monkeypatch):
    seen=[]
    async def request(self,method,path,**kwargs):
        seen.append(kwargs['json'])
        return {'message':{'content':'Synthetic reply'}}
    monkeypatch.setattr(OllamaClient,'_request',request)
    asyncio.run(OllamaClient('http://localhost:11434').chat('m',[],context_window=8192))
    assert seen[0]['options']=={'num_ctx':8192,'num_predict':2048}
