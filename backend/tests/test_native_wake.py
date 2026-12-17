"""Fixture verification. Tests do not open a physical microphone or load a speech model."""
import asyncio
from contextlib import asynccontextmanager
from dataclasses import dataclass
import os
from types import SimpleNamespace

import numpy as np
import pytest

from app.voice.native_wake import NativeWake
from app.voice.wake_profile import WakePreferences, WakeProfile, accepts, features, read_profile, write_profile


def tone(hz=500):
    t=np.arange(16000)/16000
    return (np.sin(2*np.pi*hz*t)*5000).astype('<i2').tobytes()


def test_protected_profile_roundtrip_and_acoustic_prefilter(tmp_path):
    path=tmp_path/'wake-profile.json'
    vector=features(tone())
    example=vector.tolist()
    profile=WakeProfile(enabled=True,examples=[example,example],sensitivity='high',continuous=True)
    write_profile(path,profile)
    assert path.stat().st_mode & 0o777 == 0o600
    assert read_profile(path)==profile
    assert accepts(profile,vector)
    assert not accepts(profile,features(tone(1900)))
    assert 'pcm' not in path.read_text()
    os.chmod(path,0o644)
    with pytest.raises(ValueError,match='wake_profile_unsafe'):
        read_profile(path)


def test_combined_and_followup_capture_and_verified_handoff(tmp_path,monkeypatch):
    monkeypatch.setenv('MOSAIC_MICROPHONE_ROOT',str(tmp_path/'device'))

    @asynccontextmanager
    async def admitted():
        yield

    @dataclass
    class Speech:
        text:str

    profile=WakeProfile(enabled=True,examples=[features(tone()).tolist()]*2)
    path=tmp_path/'wake-profile.json'
    write_profile(path,profile)

    async def check(combined, command, privacy=False):
        heard=iter(['Hey MOSAIC, '+command] if combined else ['Hey MOSAIC',command])
        async def transcribe(_audio,language):
            return Speech(next(heard))
        state=SimpleNamespace(settings=SimpleNamespace(neural_python='/fixture'),
            resources=SimpleNamespace(transcription=admitted),voice_lock=asyncio.Lock(),
            stt=SimpleNamespace(ready=True,transcribe=transcribe),policy=SimpleNamespace(secret_data=lambda _:False))
        wake=NativeWake(state,path,10**20)
        silence=bytes(3200)
        class Capture:
            metrics={}
            def stream(self,_configuration,commands,emit):
                emit({'kind':'state','state':'recording'})
                for section in range(1 if combined else 2):
                    pcm=tone()
                    for start in range(0,len(pcm),3200):
                        emit({'kind':'pcm','pcm':pcm[start:start+3200]})
                    for delay in range(5):
                        emit({'kind':'pcm','pcm':silence})
                assert commands.get(timeout=3)=='cancel'
        monkeypatch.setattr('app.voice.native_wake.WakeCapture',Capture)
        wake.profile=profile
        wake.requested=wake.restored=True
        await wake._listen('passive',wake.generation)
        assert wake.status()['activation']==1 and wake.status()['command_ready']
        assert wake.status()['shutdown_ready'] is privacy
        if not privacy:
            assert 'command' not in await wake.control('take_shutdown')
        claimed=await wake.control('take_shutdown' if privacy else 'take')
        assert claimed['command']==command and claimed['phase']=='responding'
        assert 'command' not in await wake.control('take')
        await wake.control('done',response=claimed['response'])
        assert wake.response is None
        await wake.control('delete')
        assert not read_profile(path).enabled and not read_profile(path).examples
    asyncio.run(check(True, 'available memory'))
    asyncio.run(check(False, 'available memory'))
    asyncio.run(check(True, 'Stop listening completely.', privacy=True))
    asyncio.run(check(False, 'Turn off your microphone.', privacy=True))


def test_handoff_waits_for_cancelled_detector_before_borrow(tmp_path,monkeypatch):
    monkeypatch.setenv('MOSAIC_MICROPHONE_ROOT',str(tmp_path/'device'))
    async def check():
        wake=NativeWake(None,tmp_path/'wake-profile.json',10**20)
        finished=[]
        async def listening():
            try:
                await asyncio.Future()
            finally:
                await asyncio.sleep(.01)
                finished.append(True)
        wake.attempt=asyncio.create_task(listening())
        await asyncio.sleep(0)
        async with wake.borrow():
            assert finished and wake.borrowers==1
        assert wake.borrowers==0
    asyncio.run(check())


def test_persisted_auto_arm_requires_initial_authenticated_restore(tmp_path,monkeypatch):
    monkeypatch.setenv('MOSAIC_MICROPHONE_ROOT',str(tmp_path/'device'))
    path=tmp_path/'wake-profile.json'
    initial=WakeProfile(enabled=True,background=True,examples=[features(tone()).tolist()]*2)
    write_profile(path,initial)
    async def check():
        wake=NativeWake(None,path,10**20)
        never=asyncio.Event()
        async def fake_monitor():
            await never.wait()
        monkeypatch.setattr(wake,'_monitor',fake_monitor)
        assert not wake.armed_requested()
        await wake.control('restore',visible=False)
        assert wake.armed_requested()
        await wake.control('disarm')
        assert not wake.armed_requested() and read_profile(path).enabled
        await wake.control('restore',visible=False)
        assert not wake.armed_requested()
        await wake.control('arm')
        assert wake.armed_requested()
        await wake.control('preferences',preferences=WakePreferences(enabled=False))
        assert not wake.armed_requested() and not read_profile(path).enabled
        await wake.close()
    asyncio.run(check())


def test_wake_phrase_accepts_transcriber_punctuation_and_bounded_spelling_variants():
    from app.voice.native_wake import wake_instruction

    assert wake_instruction('“Hey, Mosaic!”') == ''
    assert wake_instruction('Hey. Mozaic, Check memory.') == 'Check memory.'
    assert wake_instruction('Could you say hey mosaic?') is None
    assert wake_instruction('Hey Mosaicism') is None
    assert wake_instruction("Hey Mosaic's status") is None


def test_master_shutdown_waits_for_owned_workers_and_persists_across_restart(tmp_path, monkeypatch):
    from uuid import uuid4

    from app.knowledge.types import KnowledgeError

    monkeypatch.setenv('MOSAIC_MICROPHONE_ROOT', str(tmp_path / 'device'))
    path = tmp_path / 'wake-profile.json'
    write_profile(path, WakeProfile(enabled=True, continuous=True, examples=[features(tone()).tolist()] * 2))

    async def check():
        wake = NativeWake(SimpleNamespace(), path, 10**20)
        await wake.control('restore')
        session = str(uuid4())
        lease = wake.owner.acquire(session, 'capture')
        stopped = []

        async def detector():
            try:
                await asyncio.Future()
            finally:
                stopped.append('detector')

        async def close_capture():
            assert stopped == ['detector']
            wake.owner.release(session, lease['id'], lease['secret'], cleanup_verified=True)
            stopped.append('capture')

        wake.state.live_capture = SimpleNamespace(close=close_capture)
        wake.attempt = asyncio.create_task(detector())
        await asyncio.sleep(0)
        result = await wake.control('master_off')
        assert stopped == ['detector', 'capture']
        assert result['master_off_saved'] and result['microphone_released']
        assert not wake.owner.status()['blocked']
        assert not wake.armed_requested()
        await wake.close()

        relaunched = NativeWake(None, path, 10**20)
        with pytest.raises(KnowledgeError, match='microphone_master_off'):
            async with relaunched.borrow():
                pytest.fail('master lock was bypassed before restore')
        status = await relaunched.control('restore')
        assert status['master_off'] and status['examples'] == 2
        assert not any(status['preferences'][key] for key in ('enabled', 'continuous'))
        with pytest.raises(KnowledgeError, match='microphone_reactivation_unavailable'):
            await relaunched.control('reactivate', response=result['shutdown_id'])
        restored = await relaunched.control('reactivate', response=status['shutdown_id'])
        assert not restored['master_off']
        assert not relaunched.armed_requested()
        await relaunched.close()

    asyncio.run(check())


def test_master_shutdown_cannot_claim_release_of_unverified_browser_lease(tmp_path, monkeypatch):
    from uuid import uuid4

    monkeypatch.setenv('MOSAIC_MICROPHONE_ROOT', str(tmp_path / 'device'))

    async def check():
        wake = NativeWake(None, tmp_path / 'wake-profile.json', 10**20)
        session = str(uuid4())
        lease = wake.owner.acquire(session, 'conversation')
        status = await wake.control('master_off')
        assert status['master_off_saved'] and not status['microphone_released']
        wake.owner.release(session, lease['id'], lease['secret'], cleanup_verified=True)
        assert (await wake.control('cleanup_status'))['microphone_released']
        await wake.close()

    asyncio.run(check())


def test_passive_wake_yields_to_exclusive_input_and_recovers_after_settled_route(tmp_path, monkeypatch):
    from app.voice.core_audio import InputRoute

    monkeypatch.setenv('MOSAIC_MICROPHONE_ROOT', str(tmp_path / 'device'))
    device = InputRoute(10, 48000.0)

    async def check():
        nonlocal device
        wake = NativeWake(None, tmp_path / 'wake-profile.json', 10**20)
        wake.profile = WakeProfile(enabled=True, examples=[features(tone()).tolist()] * 2)
        wake.requested = wake.restored = True
        monkeypatch.setattr('app.voice.native_wake.input_route', lambda: device)
        assert await wake._check_input_route(10)
        reaped = []

        async def detector():
            try:
                await asyncio.Future()
            finally:
                reaped.append(True)

        wake.attempt_purpose = 'passive'
        wake.attempt = asyncio.create_task(detector())
        await asyncio.sleep(0)
        device = InputRoute(10, 48000.0, blocked=True)
        assert not await wake._check_input_route(11)
        assert reaped and wake.attempt is None
        assert wake.phase == 'audio_paused' and not wake.status()['microphone_active']
        device = InputRoute(11, 44100.0)
        assert not await wake._check_input_route(12)
        assert await wake._check_input_route(13)
        await wake.control('preferences', preferences=WakePreferences(enabled=False, continuous=False))
        assert not wake.armed_requested()
        assert not read_profile(wake.path).continuous
        restarted = NativeWake(None, wake.path, 10**20)
        assert not (await restarted.control('restore'))['preferences']['enabled']
        assert not restarted.armed_requested()
        await restarted.close()

    asyncio.run(check())


def test_hidden_native_monitor_applies_recognized_shutdown_without_webview(tmp_path,monkeypatch):
    import time

    monkeypatch.setenv('MOSAIC_MICROPHONE_ROOT',str(tmp_path/'device'))
    monkeypatch.setattr('app.voice.native_wake.input_route',lambda:None)
    profile=WakeProfile(enabled=True,continuous=True,background=True,examples=[features(tone()).tolist()]*2)
    path=tmp_path/'wake-profile.json'
    write_profile(path,profile)

    async def check():
        wake=NativeWake(None,path,10**20)
        wake.pending=('Stop listening completely.',time.monotonic()+3)
        await wake.control('restore',visible=False)
        for _ in range(20):
            if wake.status()['master_off_saved']:
                break
            await asyncio.sleep(.025)
        assert read_profile(path).microphone_off
        assert not wake.status()['microphone_owner']
        assert not wake.status()['preferences']['continuous']
        assert not wake.armed_requested()
        await wake.close()

    asyncio.run(check())


def test_normalizes_reviewed_hindi_wake_phrase():
    from app.voice.native_wake import wake_instruction

    assert wake_instruction('हे मोज़ेक, मेरी बैटरी कितनी है।')=='मेरी बैटरी कितनी है।'
    assert wake_instruction('मैंने हे मोज़ेक कहा।') is None
