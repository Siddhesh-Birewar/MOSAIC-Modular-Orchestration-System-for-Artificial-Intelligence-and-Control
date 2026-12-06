import assert from 'node:assert/strict';
import { test } from 'node:test';
import { encodeWav, browserAudio } from '../lib/voice/live-audio.ts';
import { PlaybackFailure, playbackError, summarizeAudio } from '../lib/voice/audio-diagnostics.ts';
import { VoiceSession } from '../lib/voice/session.ts';

const wav = encodeWav([Float32Array.from({length:1600}, (_, at) => Math.sin(at / 12) * 0.4)], 16000);

function withFakeAudio(play, work) {
  const original = globalThis.Audio;
  const create = URL.createObjectURL, revoke = URL.revokeObjectURL;
  const players = [], revoked = [];
  class FakeAudio extends EventTarget {
    constructor(url) { super(); this.src = url; this.error = null; players.push(this); }
    play() { return play(this); }
    pause() { this.paused = true; }
    removeAttribute() { this.src = ''; }
    load() {}
  }
  globalThis.Audio = FakeAudio;
  URL.createObjectURL = () => 'blob:synthetic-audio';
  URL.revokeObjectURL = url => revoked.push(url);
  return Promise.resolve().then(() => work({players,revoked})).finally(() => {
    globalThis.Audio = original; URL.createObjectURL = create; URL.revokeObjectURL = revoke;
  });
}

test('WAV summary records only format, duration, size and amplitude', () => {
  const summary = summarizeAudio(wav);
  assert.equal(summary.bytes, wav.length);
  assert.equal(summary.mimeType, 'audio/wav');
  assert.equal(summary.sampleRate, 16000);
  assert.equal(summary.durationSeconds, 0.1);
  assert.ok(summary.rms > 0.2 && summary.peak > 0.3);
  assert.throws(() => summarizeAudio(new Uint8Array([82,73,70,70])), /playback_decode_error/);
  assert.equal(playbackError(new DOMException('blocked','NotAllowedError')), 'not_allowed');
  assert.equal(playbackError(new DOMException('codec','NotSupportedError')), 'not_supported');
  assert.equal(playbackError(null, 3), 'decode_error');
  assert.equal(playbackError(null, 1), 'cancelled');
});

test('NotAllowedError keeps the same session ready until an owner gesture starts playback', async () => {
  let attempts = 0, started = 0;
  await withFakeAudio(player => {
    if (++attempts === 1) return Promise.reject(new DOMException('autoplay','NotAllowedError'));
    queueMicrotask(() => { player.dispatchEvent(new Event('playing')); player.dispatchEvent(new Event('ended')); });
    return Promise.resolve();
  }, async ({revoked}) => {
    const events = [], audio = browserAudio(event => events.push(event));
    const controller = new AbortController();
    const pending = audio.playback.play(wav, controller.signal, () => started++);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(started, 0);
    assert.equal(events.at(-1).stage, 'playback_blocked');
    audio.resumePlayback();
    await pending;
    assert.equal(started, 1);
    assert.deepEqual(events.map(event => event.stage), [
      'playback_requested','playback_blocked','playback_requested','playback_started','playback_completed']);
    assert.deepEqual(revoked, ['blob:synthetic-audio']);
  });
});

test('synchronous user-activation rejection also permits a direct retry', async () => {
  let attempts = 0;
  await withFakeAudio(player => {
    if (++attempts === 1) throw new DOMException('gesture required','NotAllowedError');
    queueMicrotask(() => { player.dispatchEvent(new Event('playing')); player.dispatchEvent(new Event('ended')); });
    return Promise.resolve();
  }, async () => {
    const events = [], audio = browserAudio(event => events.push(event));
    const pending = audio.playback.play(wav,new AbortController().signal,()=>{});
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(events.at(-1).stage,'playback_blocked');
    audio.resumePlayback();
    await pending;
    assert.equal(events.at(-1).stage,'playback_completed');
  });
});

test('unsupported audio, decode error and cancellation remain distinct', async () => {
  await withFakeAudio(() => Promise.reject(new DOMException('unsupported','NotSupportedError')), async () => {
    const audio = browserAudio();
    await assert.rejects(audio.playback.play(wav,new AbortController().signal,()=>{}), error =>
      error instanceof PlaybackFailure && error.category === 'not_supported');
  });
  await withFakeAudio(player => { queueMicrotask(() => { player.error = {code:3}; player.dispatchEvent(new Event('error')); }); return Promise.resolve(); }, async () => {
    const audio = browserAudio();
    await assert.rejects(audio.playback.play(wav,new AbortController().signal,()=>{}), error =>
      error instanceof PlaybackFailure && error.category === 'decode_error');
  });
  await withFakeAudio(() => new Promise(() => {}), async () => {
    const audio = browserAudio(); const controller = new AbortController();
    const pending = audio.playback.play(wav,controller.signal,()=>{});
    controller.abort();
    await assert.rejects(pending, error => error instanceof PlaybackFailure && error.category === 'cancelled');
  });
});

test('prepared audio follows playback events without invoking capture, model or synthesis', async () => {
  const calls = {capture:0,model:0,synthesis:0};
  const ports = {
    permission:{request:async()=>{throw Error('unused');}},
    capture:{record:async()=>{calls.capture++;throw Error('unused');},stop(){},cancel(){}},
    transcription:{transcribe:async()=>{throw Error('unused');}},
    response:{generate:async()=>{calls.model++;throw Error('unused');}},
    synthesis:{synthesize:async()=>{calls.synthesis++;throw Error('unused');}},
    playback:{play:async (_wav,_signal,onStarted)=>{onStarted();},stop(){}},
  };
  const phases = [], session = new VoiceSession(ports, state => phases.push(state.phase));
  assert.deepEqual(await session.playPrepared(wav), {phase:'idle',reason:null});
  assert.deepEqual(phases,['playback_ready','speaking','idle']);
  assert.deepEqual(calls,{capture:0,model:0,synthesis:0});
});

test('prepared playback reports a specific output failure and never enters Speaking', async () => {
  const phases = [];
  const ports = {
    permission:{request:async()=>{throw Error('unused');}},
    capture:{record:async()=>{throw Error('unused');},stop(){},cancel(){}},
    transcription:{transcribe:async()=>{throw Error('unused');}},
    response:{generate:async()=>{throw Error('unused');}},
    synthesis:{synthesize:async()=>{throw Error('unused');}},
    playback:{play:async()=>{throw new PlaybackFailure('not_supported');},stop(){}},
  };
  const session = new VoiceSession(ports, state => phases.push(state.phase));
  assert.deepEqual(await session.playPrepared(wav), {phase:'error',reason:'playback_not_supported'});
  assert.deepEqual(phases,['playback_ready','error']);
});
