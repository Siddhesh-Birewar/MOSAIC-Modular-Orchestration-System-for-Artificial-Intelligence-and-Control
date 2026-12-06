/** I03 preparation only: injected ports, with no device or network implementation. */
import type { OrbVisualMode } from '../orb/orb-engine';
import type { AvatarMood } from '../particle-head';

export type VoicePhase = 'idle' | 'permission' | 'listening' | 'transcribing' |
  'thinking' | 'speaking' | 'deferred' | 'cancelled' | 'error';
export type VoiceFailure = 'permission_denied' | 'resource_deferred' |
  'invalid_audio' | 'empty_transcript' | 'empty_response' | 'speech_text_too_long' | 'adapter_error';
export type VoiceState = { phase: VoicePhase; reason: VoiceFailure | null };

export interface CaptureResult {
  /** Bounded WAV bytes; callers must not retain this after the session. */
  wav: Uint8Array;
  release(): void;
}
export interface VoicePorts {
  permission: { request(signal: AbortSignal): Promise<'granted' | 'denied'> };
  capture: { record(signal: AbortSignal): Promise<CaptureResult>; cancel(): void };
  transcription: { transcribe(wav: Uint8Array, signal: AbortSignal): Promise<string> };
  response: { generate(transcript: string, signal: AbortSignal): Promise<string> };
  synthesis: { synthesize(text: string, signal: AbortSignal): Promise<Uint8Array> };
  playback: { play(wav: Uint8Array, signal: AbortSignal): Promise<void>; stop(): void };
}

export interface VoicePresence {
  assistant: 'idle' | 'listening' | 'thinking' | 'speaking' | 'approval';
  avatar: AvatarMood;
  orb: OrbVisualMode;
}

export function voicePresence(state: VoiceState): VoicePresence {
  switch (state.phase) {
    case 'listening': return { assistant:'listening', avatar:'listening', orb:'listening' };
    case 'transcribing': return { assistant:'thinking', avatar:'thinking', orb:'transcribing' };
    case 'thinking': return { assistant:'thinking', avatar:'thinking', orb:'thinking' };
    case 'speaking': return { assistant:'speaking', avatar:'speaking', orb:'speaking' };
    case 'deferred': return { assistant:'approval', avatar:'idle', orb:'error' };
    case 'error': return { assistant:'approval', avatar:'idle', orb:'error' };
    default: return { assistant:'idle', avatar:'idle', orb:'idle' };
  }
}

export class VoiceDeferredError extends Error {
  constructor() { super('resource_deferred'); }
}

/** Settle promptly on cancellation even if an injected adapter does not. */
function awaitAbort<T>(work: Promise<T>, signal: AbortSignal, onLate?: (value: T) => void): Promise<T> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const aborted = () => { settled = true; signal.removeEventListener('abort', aborted); reject(new Error('cancelled')); };
    if (signal.aborted) aborted();
    else signal.addEventListener('abort', aborted, { once:true });
    work.then(value => {
      if (settled) { try { onLate?.(value); } catch { /* Ignore late cleanup error. */ } return; }
      settled = true; signal.removeEventListener('abort', aborted); resolve(value);
    }, error => {
      if (settled) return;
      settled = true; signal.removeEventListener('abort', aborted); reject(error);
    });
  });
}

/** One utterance at a time. The caller owns permission UI and all concrete ports. */
export class VoiceSession {
  private controller: AbortController | null = null;
  private current: VoiceState = { phase:'idle', reason:null };
  private readonly ports: VoicePorts;
  private readonly onState: (state: VoiceState) => void;

  constructor(ports: VoicePorts, onState: (state: VoiceState) => void) {
    this.ports = ports;
    this.onState = onState;
  }
  get state(): VoiceState { return this.current; }

  private set(phase: VoicePhase, reason: VoiceFailure | null = null): void {
    this.current = { phase, reason };
    this.onState(this.current);
  }

  cancel(): void {
    if (!this.controller || this.controller.signal.aborted) return;
    this.controller.abort();
    try { this.ports.capture.cancel(); } catch { /* Adapter failure cannot undo abort. */ }
    try { this.ports.playback.stop(); } catch { /* Playback is still locally cancelled. */ }
  }

  async run(): Promise<VoiceState> {
    if (this.controller) throw new Error('Voice session already active');
    const controller = new AbortController();
    this.controller = controller;
    let captured: CaptureResult | null = null;
    try {
      this.set('permission');
      const permission = await awaitAbort(this.ports.permission.request(controller.signal), controller.signal);
      if (controller.signal.aborted) return this.setCancelled();
      if (permission !== 'granted') return this.setFailure('permission_denied');

      this.set('listening');
      captured = await awaitAbort(this.ports.capture.record(controller.signal), controller.signal,
        late => late.release());
      if (controller.signal.aborted) return this.setCancelled();
      if (!(captured.wav instanceof Uint8Array) || captured.wav.byteLength === 0 || captured.wav.byteLength > 2 * 1024 * 1024)
        return this.setFailure('invalid_audio');

      this.set('transcribing');
      const transcript = await awaitAbort(this.ports.transcription.transcribe(captured.wav, controller.signal), controller.signal);
      if (controller.signal.aborted) return this.setCancelled();
      const finishedCapture = captured;
      captured = null;
      finishedCapture.release();
      if (!transcript.trim()) return this.setFailure('empty_transcript');

      this.set('thinking');
      const answer = await awaitAbort(this.ports.response.generate(transcript, controller.signal), controller.signal);
      if (controller.signal.aborted) return this.setCancelled();
      if (!answer.trim()) return this.setFailure('empty_response');
      if (answer.length > 1000) return this.setFailure('speech_text_too_long');

      this.set('speaking');
      const audio = await awaitAbort(this.ports.synthesis.synthesize(answer, controller.signal), controller.signal);
      if (controller.signal.aborted) return this.setCancelled();
      if (!(audio instanceof Uint8Array) || audio.byteLength === 0 || audio.byteLength > 8 * 1024 * 1024)
        return this.setFailure('invalid_audio');
      await awaitAbort(this.ports.playback.play(audio, controller.signal), controller.signal);
      if (controller.signal.aborted) return this.setCancelled();
      this.set('idle');
      return this.current;
    } catch (error) {
      if (controller.signal.aborted) return this.setCancelled();
      return this.setFailure(error instanceof VoiceDeferredError ? 'resource_deferred' : 'adapter_error');
    } finally {
      try { captured?.release(); } catch { /* Keep cancellation and error state deterministic. */ }
      this.controller = null;
    }
  }

  private setCancelled(): VoiceState { this.set('cancelled'); return this.current; }
  private setFailure(reason: VoiceFailure): VoiceState {
    this.set(reason === 'resource_deferred' ? 'deferred' : 'error', reason);
    return this.current;
  }
}
