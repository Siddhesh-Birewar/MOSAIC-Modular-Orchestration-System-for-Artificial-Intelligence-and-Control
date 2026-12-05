"""Never collapse genuine repeated speech merely because boundary strings match."""
import pytest
from app.capture import RATE
from app.capture_overlap import TimedText,overlap_view,timed_segments
from app.voice.providers import transcript_spans


def test_same_shared_audio_span_deduplicates_only_derived_view():
    previous=(TimedText(7*RATE,8*RATE,' again.'),)
    current=(TimedText(7*RATE,8*RATE,' again.'),TimedText(8*RATE,9*RATE,' Again.'))
    raw='again. Again.'
    view,removed=overlap_view(raw,current,previous,7*RATE,8*RATE,verified_audio=True)
    assert view=='Again.' and removed==1 and raw=='again. Again.'

@pytest.mark.parametrize('current,previous,verified,expected',[
    ((TimedText(8*RATE,9*RATE,'Again.'),),(TimedText(7*RATE,8*RATE,'Again.'),),True,'Again.'),
    ((TimedText(7*RATE,8*RATE,'Again.'),),(TimedText(7*RATE,8*RATE,'Again.'),),False,'Again.'),
    ((TimedText(7*RATE,9*RATE,'Again.'),),(TimedText(7*RATE,9*RATE,'Again.'),),True,'Again.'),
    ((),(),True,'Again.'),
])
def test_uncertain_times_or_different_acoustic_interval_preserves_repetition(current,previous,verified,expected):
    assert overlap_view('Again.',current,previous,7*RATE,8*RATE,verified_audio=verified)==(expected,0)


def test_repetitions_inside_segment_and_outside_overlap_remain():
    raw='yes yes yes. yes yes yes.'
    span=TimedText(0,2*RATE,raw)
    assert overlap_view(raw,(span,),(span,),0,RATE//2,verified_audio=True)==(raw,0)


def test_whisper_offset_units_and_missing_or_invalid_timestamp_fallback():
    spans=transcript_spans([{'offsets':{'from':0,'to':500},'text':'Hello.'}],1)
    assert spans[0].start==0 and spans[0].end==.5
    assert timed_segments({'segments':[{'start':0,'end':.5,'text':'Hello.'}]},4*RATE,5*RATE)==(TimedText(4*RATE,int(4.5*RATE),'Hello.'),)
    for row in ({'text':'unknown'},{'text':'bad','offsets':{'from':0,'to':5000}},{'text':'bad','offsets':{'from':float('nan'),'to':500}}):
        assert not transcript_spans([row],1)


def test_transcription_api_exposes_sanitized_spans_and_withholds_span_secrets():
    from backend.tests.client import TestClient
    from app.main import create_app
    from app.core.config import Settings
    from app.voice.providers import Transcript,TranscriptSpan
    from app.voice.audio import encode_wav
    token='s'*40
    class Model:
        secret=False;ready=True
        async def transcribe(self,audio,language):
            return Transcript('Hello.','en',(TranscriptSpan(0,.1,token if self.secret else 'Hello.'),))
    with TestClient(create_app(Settings(api_token=token,database_path=':memory:',neural_warmup=False,automation_enabled=False))) as client:
        model=Model();client.app.state.stt=model
        auth={'Authorization':'Bearer '+token,'Content-Type':'audio/wav'}
        wav=encode_wav(b'\0\0'*1600)
        result=client.post('/voice/transcribe?language=en',headers=auth,content=wav)
        assert result.status_code==200 and result.json()['segments']==[{'start':0,'end':.1,'text':'Hello.'}]
        model.secret=True
        result=client.post('/voice/transcribe?language=en',headers=auth,content=wav)
        assert result.status_code==422 and token not in result.text
