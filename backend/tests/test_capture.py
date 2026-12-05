"""Long-form Capture uses synthetic WAV/fake HTTP, never a microphone/model."""
import asyncio
import json
import os
import stat
from dataclasses import replace
from pathlib import Path

import httpx
import pytest

from app.capture import CaptureError,RATE,WavChunks,capture
from app.voice.audio import encode_wav,decode_wav,VoiceError
from scripts.capture import run_capture
from backend.tests.test_resources import manager,Monitor,SAMPLE


def wav(tmp_path,seconds=55):
    path=tmp_path/'synthetic.wav';path.write_bytes(encode_wav(b'\0\0'*int(seconds*RATE)));return path

def text(value='Synthetic English words.'):
    return {'text':value,'language':'en','validation':{'accepted':True}}

def records(output):return [json.loads(line) for line in output.read_text().splitlines()]


def test_streamed_long_wav_preserves_limits_order_coverage_and_verbatim_overlap(tmp_path):
    source=wav(tmp_path,75);output=tmp_path/'transcript.jsonl';calls=[]
    phrase='Repeat words stay. Exact identifier XYZ_23 stays.'
    def transcribe(audio):calls.append(decode_wav(audio,microphone=True).duration);return text(phrase)
    result=capture(source,output,transcribe)
    rows=records(output);chunks=[r for r in rows if r['kind']=='chunk']
    assert len(calls)==4 and max(calls)==24
    assert [r['sequence'] for r in chunks]==[1,2,3,4]
    assert all(r['text']==phrase for r in chunks)
    assert result['audio_coverage_complete'] and not result['word_accuracy_verified'] and not result['overlap_deduplicated']
    assert result['covered_frames']==75*RATE
    assert stat.S_IMODE(output.stat().st_mode)==0o600
    assert source.stat().st_size>2_000_000


def test_cancel_preserves_partial_artifact_and_does_not_retry(tmp_path):
    source=wav(tmp_path);output=tmp_path/'partial.jsonl';calls=[]
    def transcribe(audio):
        calls.append(1)
        if len(calls)==2:raise KeyboardInterrupt
        return text()
    with pytest.raises(KeyboardInterrupt):capture(source,output,transcribe)
    summary=records(output)[-1]
    assert len(calls)==2 and summary['status']=='cancelled' and summary['chunks']==1
    assert not summary['audio_coverage_complete']


@pytest.mark.parametrize('payload',[text('اردو'),{'text':'English','language':'hi','validation':{'accepted':True}},text(''),{'text':'English','validation':{'accepted':False}}])
def test_invalid_transcript_is_not_saved_or_rewritten(tmp_path,payload):
    output=tmp_path/'rejected.jsonl'
    with pytest.raises(CaptureError,match='capture_transcript_rejected'):capture(wav(tmp_path,1),output,lambda audio:payload)
    assert all(r['kind']!='chunk' for r in records(output))
    assert records(output)[-1]['status']=='partial'


def test_existing_file_and_symlink_are_not_overwritten_or_dispatched(tmp_path):
    source=wav(tmp_path,1);target=tmp_path/'existing';target.write_text('preserve')
    alias=tmp_path/'alias';alias.symlink_to(target)
    for path in (source,target,alias):
        with pytest.raises(CaptureError,match='capture_output_unavailable'):capture(source,path,lambda audio:pytest.fail('Do not dispatch'))
    assert target.read_text()=='preserve'


def test_nonregular_and_truncated_sources_fail_without_hanging(tmp_path):
    pipe=tmp_path/'pipe';os.mkfifo(pipe)
    with pytest.raises(CaptureError,match='capture_source_limit'):WavChunks(pipe)
    source=wav(tmp_path,1);source.write_bytes(source.read_bytes()[:-20]);out=tmp_path/'truncated.jsonl'
    with pytest.raises(CaptureError,match='capture_source_truncated'):capture(source,out,lambda audio:pytest.fail('Invalid audio'))
    assert not records(out)[-1]['audio_coverage_complete']


@pytest.mark.parametrize('status,category',[(401,'capture_authentication_failed'),(503,'capture_backend_deferred'),(302,'capture_transcription_failed')])
def test_http_failure_never_retries_redirects_or_saves_raw_error(tmp_path,status,category):
    calls=[]
    def handler(request):
        calls.append(request)
        assert request.url.params['language']=='en' and request.headers['Authorization']=='Bearer synthetic-token'
        return httpx.Response(status,headers={'Location':'https://remote.invalid/'},json={'detail':'private diagnostic contents'})
    output=tmp_path/'failed.jsonl'
    with httpx.Client(transport=httpx.MockTransport(handler),follow_redirects=True) as client:
        with pytest.raises(CaptureError,match=category):run_capture('http://127.0.0.1:8002',wav(tmp_path),output,'synthetic-token',client=client)
    assert len(calls)==1 and 'private diagnostic' not in output.read_text() and 'synthetic-token' not in output.read_text()


def test_credential_echo_is_rejected_and_remote_origin_never_reads_audio(tmp_path):
    source=wav(tmp_path,1);output=tmp_path/'secret.jsonl'
    with httpx.Client(transport=httpx.MockTransport(lambda r:httpx.Response(200,json=text('synthetic-token')))) as client:
        with pytest.raises(CaptureError,match='capture_transcript_rejected'):run_capture('http://127.0.0.1:8002',source,output,'synthetic-token',client=client)
    assert 'synthetic-token' not in output.read_text()
    with pytest.raises(VoiceError):run_capture('https://remote.invalid',Path('unread'),tmp_path/'not-created','synthetic-token')
    assert not (tmp_path/'not-created').exists()


def test_transcription_reservation_is_distinct_and_cancel_releases_without_changing_voice_identity():
    async def check():
        m=manager();voice=await m.begin_voice(ready=False)
        async def work():
            async with m.transcription():await asyncio.Event().wait()
        task=asyncio.create_task(work());await asyncio.sleep(0)
        assert len(m.reservations)==2 and m.voice_identity==voice
        task.cancel()
        with pytest.raises(asyncio.CancelledError):await task
        assert list(m.reservations)==[voice]
        m.end_voice(voice);assert not m.reservations
    asyncio.run(check())


def test_sparse_text_is_flagged_for_review_without_inventing_words(tmp_path):
    output=tmp_path/'sparse.jsonl'
    result=capture(wav(tmp_path,24),output,lambda audio:text('Only three words.'))
    assert result['audio_coverage_complete'] and result['sparse_chunks']==1
    assert not result['word_accuracy_verified']
    chunk=records(output)[1]
    assert chunk['coverage_warnings']==['sparse_transcript'] and chunk['text']=='Only three words.'


def test_transcription_admission_denies_before_worker_then_recovers(tmp_path):
    from unittest.mock import AsyncMock
    from app.core.config import Settings
    from app.main import create_app
    from app.resources import ResourceBudgets
    from app.voice.providers import Transcript
    from backend.tests.client import TestClient
    from backend.tests.test_resources import Models
    token='c'*40;headers={'Authorization':'Bearer '+token,'Content-Type':'audio/wav'}
    with TestClient(create_app(Settings(api_token=token,database_path=':memory:',neural_warmup=False,
        automation_enabled=False,resources=ResourceBudgets(enabled=True)),Models())) as client:
        app=client.app
        app.state.stt.transcribe=AsyncMock(return_value=Transcript('Synthetic English.','en'))
        app.state.resources.monitor=Monitor(memory_pressure='critical')
        data=encode_wav(b'\0\0'*RATE)
        response=client.post('/voice/transcribe?language=en',headers=headers,content=data)
        assert response.status_code==503 and response.json()['detail']=='resource_memory_pressure'
        app.state.stt.transcribe.assert_not_awaited()
        app.state.resources.monitor=Monitor()
        response=client.post('/voice/transcribe?language=en',headers=headers,content=data)
        assert response.status_code==200 and response.json()['validation']['accepted']
        assert not app.state.resources.reservations
