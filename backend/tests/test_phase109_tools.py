"""Deterministic model requests and mocked side effects; no macOS application access."""
import json
from unittest.mock import AsyncMock

import pytest
from starlette.requests import Request

from app.api.intelligence import stream_chat
from app.models.ollama_client import StreamEvent
from app.schemas import ChatRequest
from app.tools.schemas import ObjectOutput
from backend.tests.test_plugins import client, AUTH, TOKEN


def run_turn(client, calls, *, approved=False, message='Resume the music'):
    definitions=[]
    async def model(*args,**kwargs):
        definitions.append(kwargs['tools'])
        if len(definitions)==1 and calls:
            yield StreamEvent(done=True,tool_calls=calls,assistant_message={'role':'assistant'})
        else:
            yield StreamEvent(content='I will perform that action soon.',done=True)
    client.app.state.ollama.stream_chat=model
    async def run():
        request=Request({'type':'http','app':client.app,'headers':[(b'authorization',('Bearer '+TOKEN).encode())]})
        response=await stream_chat(ChatRequest(message=message,voice_mode=True,voice_language='en'),request)
        packets=[]
        async for line in response.body_iterator:
            kind=line.split('\n')[0][7:];data=json.loads(line.split('data: ')[1])
            packets.append((kind,data))
            if kind=='approval_required':client.app.state.approvals.decide(data['approval_id'],approved)
        return packets
    return client.portal.call(run),definitions


def call(name,args=None):
    return {'function':{'name':name,'arguments':args or {}}}


@pytest.mark.parametrize('message',['Start by explaining binary search','Play with the numbers in this example','Open questions in AI research'])
def test_explanatory_imperatives_are_not_intercepted(message):
    from app.tools.outcomes import action_requested
    assert not action_requested(message)


@pytest.mark.parametrize('name',['music_play','music_pause','music_status'])
@pytest.mark.parametrize('approved',[False,True])
def test_enabled_music_uses_fresh_approval_and_exact_tool(client,name,approved):
    client.put('/plugins/music/enable',headers=AUTH)
    tool=client.app.state.tool_registry.get(name)
    tool.playback=AsyncMock(return_value={'operation':name[6:],'execution':'apple_event_returned_success','state':'playing'})
    packets,definitions=run_turn(client,[call(name)],approved=approved)
    names={d['function']['name'] for d in definitions[0]}
    assert {'music_play','music_pause','music_status'} <= names
    assert 'music_play_pause' not in names
    assert len([p for k,p in packets if k=='approval_required'])==1
    assert tool.playback.await_count==int(approved)
    assert any(k=='done' for k,p in packets)
    text=''.join(p['text'] for k,p in packets if k=='token')
    assert 'soon' not in text


@pytest.mark.parametrize('name,args,category',[
    ('music_play',{'track':'unrequested'},'invalid_arguments'),
    ('music_resume',{},'unknown_tool'),
    ('music_play',{},'plugin_disabled'),
])
def test_invalid_or_disabled_music_has_safe_failure_without_approval(client,name,args,category):
    if category!='plugin_disabled':client.put('/plugins/music/enable',headers=AUTH)
    packets,_=run_turn(client,[call(name,args)])
    assert not any(k=='approval_required' for k,p in packets)
    assert next(p for k,p in packets if k=='tool_failure')['category']==category
    assert any(k=='done' for k,p in packets)


def test_toggle_is_still_direct_only_even_when_music_enabled(client):
    client.put('/plugins/music/enable',headers=AUTH)
    packets,_=run_turn(client,[call('music_play_pause')])
    assert any(k=='error' and 'explicit owner' in p['detail'] for k,p in packets)
    assert not any(k=='approval_required' for k,p in packets)


def test_compound_calculator_without_call_cannot_promise_execution(client):
    packets,_=run_turn(client,[],message='Open Calculator and perform 10+10')
    text=''.join(p['text'] for k,p in packets if k=='token')
    assert 'No application' in text and 'cannot enter calculations' in text
    assert 'soon' not in text


def test_tools_off_action_request_is_truthful_without_model_or_execution(client):
    client.app.state.ollama.stream_chat=lambda *a,**k:pytest.fail('Tools-off action must not ask the model to promise execution')
    response=client.post('/chat/stream',headers=AUTH,json={'message':'Resume the music',
        'voice_mode':True,'voice_tools':False,'voice_language':'en'})
    assert 'No application or playback action was executed' in response.text
    assert 'event: approval_required' not in response.text and 'event: done' in response.text


def test_compound_calculator_receipt_preserves_unsupported_part(client,monkeypatch):
    monkeypatch.setattr(client.app.state.permission_manager,'application_available',lambda name:name=='Calculator')
    tool=client.app.state.tool_registry.get('applications_launch')
    tool.execute=AsyncMock(return_value=ObjectOutput(result={'application':'Calculator','status':'launch_requested'}))
    packets,_=run_turn(client,[call('applications_launch',{'application':'Calculator'})],approved=True,
                       message='Open Calculator and perform 10+10')
    text=''.join(p['text'] for k,p in packets if k=='token')
    assert 'launch request was sent' in text and 'cannot enter calculations' in text
    tool.execute.assert_awaited_once()


def test_prior_launch_receipt_survives_later_failure_in_speech(client,monkeypatch):
    monkeypatch.setattr(client.app.state.permission_manager,'application_available',lambda name:name=='Calculator')
    tool=client.app.state.tool_registry.get('applications_launch')
    tool.execute=AsyncMock(return_value=ObjectOutput(result={'application':'Calculator','status':'launch_requested'}))
    packets,_=run_turn(client,[call('applications_launch',{'application':'Calculator'}),call('music_resume')],approved=True,
                       message='Open Calculator and resume music')
    spoken=' '.join(p['text'] for k,p in packets if k=='speech_segment')
    assert 'earlier application launch request was sent' in spoken and 'not completed' in spoken
