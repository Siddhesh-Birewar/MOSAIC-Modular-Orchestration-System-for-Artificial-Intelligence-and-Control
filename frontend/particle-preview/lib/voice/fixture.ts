/** Deterministic, content-fixed voice ports. This module never touches devices or HTTP. */
import { VoiceDeferredError, VoiceDisconnectedError, type VoicePorts } from './session.ts';

export type FixtureScenario = 'success' | 'permission_denied' | 'resource_deferred' |
  'disconnected' | 'transcription_error' | 'playback_error';

function gate<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: Error) => void;
  let settled = false;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return {
    promise,
    resolve: (value: T) => { if (!settled) { settled = true; resolve(value); } },
    reject: (reason: Error) => { if (!settled) { settled = true; reject(reason); } },
  };
}

const SYNTHETIC_WAV = new Uint8Array([82, 73, 70, 70]);
export function createVoiceFixture(scenario: FixtureScenario) {
  const capture = gate<Uint8Array>();
  const transcript = gate<string>();
  const answer = gate<string>();
  const synthesis = gate<Uint8Array>();
  const playback = gate<void>();
  let onPlaybackStarted: (() => void) | null = null;
  let playbackStarted = false;
  const ports: VoicePorts = {
    permission: { request: async () => scenario === 'permission_denied' ? 'denied' : 'granted' },
    capture: {
      record: async () => ({ wav: await capture.promise, release: () => {} }),
      stop: () => capture.resolve(SYNTHETIC_WAV),
      cancel: () => capture.resolve(SYNTHETIC_WAV),
    },
    transcription: { transcribe: () => transcript.promise },
    response: { generate: () => answer.promise },
    synthesis: { synthesize: () => synthesis.promise },
    playback: {
      play: (_wav, _signal, started) => { onPlaybackStarted = started; return playback.promise; },
      stop: () => playback.resolve(),
    },
  };
  return {
    ports,
    finishCapture: () => ports.capture.stop(),
    finishTranscription: () => scenario === 'transcription_error'
      ? transcript.reject(new Error('synthetic transcription failure'))
      : transcript.resolve('Synthetic transcript: plan a focused next step.'),
    finishThinking: () => scenario === 'resource_deferred'
      ? answer.reject(new VoiceDeferredError())
      : scenario === 'disconnected'
        ? answer.reject(new VoiceDisconnectedError())
        : answer.resolve('Synthetic response ready for fixture playback.'),
    finishSynthesis: () => synthesis.resolve(SYNTHETIC_WAV),
    startPlayback: () => {
      if (onPlaybackStarted && !playbackStarted) { playbackStarted = true; onPlaybackStarted(); }
    },
    finishPlayback: () => scenario === 'playback_error'
      ? playback.reject(new Error('synthetic playback failure'))
      : playback.resolve(),
  };
}
