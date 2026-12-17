import {timeline,type TimingEvent,type TimingStage,type TimingSink} from './timing.ts';
import type {SpeechSentence} from '../chat/wire.ts';
/** One authoritative voice lifecycle; concrete audio and network ports stay injected. */
import type { OrbVisualMode } from '../orb/orb-engine';
import type { AvatarMood } from '../particle-head';
import { NoSpeechError } from './endpoint.ts';
import { PlaybackFailure } from './audio-diagnostics.ts';

export type VoicePhase = 'idle' | 'permission' | 'listening' | 'transcribing' |
  'thinking' | 'synthesizing' | 'playback_ready' | 'speaking' |
  'deferred' | 'disconnected' | 'cancelled' | 'error';
export type VoiceFailure = 'microphone_busy'|'microphone_interrupted'|'microphone_cleanup_unverified'|'microphone_authorization_unavailable'| 'no_speech' | 'permission_denied' | 'resource_deferred' |
  'invalid_audio' | 'transcription_language_mismatch' | 'empty_transcript' | 'empty_response' | 'speech_text_too_long' |
  'playback_not_started' | 'playback_not_allowed' | 'playback_not_supported' |
  'playback_decode_error' | 'playback_cancelled' | 'playback_output_error' | 'disconnected' | 'adapter_error';
export type VoiceState = { phase: VoicePhase; reason: VoiceFailure | null };
export interface VoiceEvents { requestId?:string;onTiming?(event:TimingEvent):void;onTranscript?(text: string): void; onMicrophoneOff?(): void; onAnswer?(text: string): void }

export interface CaptureResult {
  /** Bounded WAV bytes; callers must not retain this after the session. */
  wav: Uint8Array;
  release(): void;
}
export interface VoicePorts {
  permission: { request(signal: AbortSignal): Promise<'granted' | 'denied'> };
  capture: { record(signal: AbortSignal): Promise<CaptureResult>; stop(): void; cancel(): void };
  transcription: { transcribe(wav: Uint8Array, signal: AbortSignal): Promise<string> };
  response: { generate(transcript: string, signal: AbortSignal, onSentence?: (sentence:SpeechSentence)=>Promise<void>,onTiming?:TimingSink): Promise<string> };
  synthesis: { synthesize(text: string, signal: AbortSignal): Promise<Uint8Array> };
  playback: { play(wav: Uint8Array, signal: AbortSignal, onStarted: () => void): Promise<void>; stop(): void };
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
    case 'thinking':
    case 'synthesizing':
    case 'playback_ready': return { assistant:'thinking', avatar:'thinking', orb:'thinking' };
    case 'speaking': return { assistant:'speaking', avatar:'speaking', orb:'speaking' };
    // Terminal failures keep their reason in VoiceState, while the presence returns to standby.
    case 'deferred':
    case 'disconnected':
    case 'error': return { assistant:'idle', avatar:'idle', orb:'idle' };
    default: return { assistant:'idle', avatar:'idle', orb:'idle' };
  }
}

export class VoiceDeferredError extends Error {
  constructor() { super('resource_deferred'); }
}
export class VoiceDisconnectedError extends Error {
  constructor() { super('disconnected'); }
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
  private timing:ReturnType<typeof timeline>=()=>{};
  private firstAudio=false;
  private firstPlayback=false;
  private current: VoiceState = { phase:'idle', reason:null };
  private readonly ports: VoicePorts;
  private readonly onState: (state: VoiceState) => void;
  private readonly events: VoiceEvents;

  constructor(ports: VoicePorts, onState: (state: VoiceState) => void, events: VoiceEvents = {}) {
    this.ports = ports;
    this.onState = onState;
    this.events = events;
  }
  get state(): VoiceState { return this.current; }
  recordTiming(stage:TimingStage,durationMs:number){this.timing(stage,durationMs);}
  private beginTiming(){this.firstAudio=false;this.firstPlayback=false;this.timing=timeline(this.events.requestId??crypto.randomUUID(),this.events.onTiming);}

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

  stopListening(): void {
    if (this.current.phase !== 'listening' || !this.controller || this.controller.signal.aborted) return;
    this.ports.capture.stop();
  }

  /** Owner-clicked speaker test or replay; no capture, transcription or model call. */
  async playPrepared(wav: Uint8Array): Promise<VoiceState> {
    if (this.controller) throw new Error('Voice session already active');
    const controller = new AbortController();
    this.controller = controller;
    try {
      if (!(wav instanceof Uint8Array) || wav.byteLength === 0 || wav.byteLength > 8 * 1024 * 1024)
        return this.setFailure('invalid_audio');
      this.set('playback_ready');
      await this.playAudio(wav, controller);
      if (controller.signal.aborted) return this.setCancelled();
      this.set('idle');this.timing('response_complete');
      return this.current;
    } catch (error) {
      return controller.signal.aborted ? this.setCancelled() : this.setFailure(this.failure(error));
    } finally { this.controller = null; }
  }

  /** Read an existing answer through the same synthesis/playback lifecycle. */
  async speakText(text: string): Promise<VoiceState> {
    if (this.controller) throw Error('Voice session already active');
    const controller=new AbortController(); this.controller=controller;
    try {
      if (!text.trim()) return this.setFailure('empty_response');
      if (text.length > 1000) return this.setFailure('speech_text_too_long');
      this.set('synthesizing');
      const audio=await awaitAbort(this.ports.synthesis.synthesize(text,controller.signal),controller.signal);
      if(controller.signal.aborted)return this.setCancelled();
      if(!audio.byteLength||audio.byteLength>8*1024*1024)return this.setFailure('invalid_audio');
      this.set('playback_ready'); await this.playAudio(audio,controller);
      if(controller.signal.aborted)return this.setCancelled();
      this.set('idle'); return this.current;
    } catch(error) { return controller.signal.aborted?this.setCancelled():this.setFailure(this.failure(error)); }
    finally {this.controller=null;}
  }

  /** Text and microphone turns share response, synthesis, playback and cancellation. */
  async respondText(text: string, speak = true): Promise<VoiceState> {
    if(this.controller)throw Error('Voice session already active');
    this.beginTiming();
    const controller=new AbortController();this.controller=controller;
    try {
      if(!text.trim())return this.setFailure('empty_transcript');
      this.set('thinking');
      await this.generateAndSpeak(text,speak,controller);
      if(controller.signal.aborted)return this.setCancelled();
      this.set('idle');this.timing('response_complete');return this.current;
    }catch(error){return controller.signal.aborted&&error instanceof Error&&['cancelled','playback_cancelled'].includes(error.message)?this.setCancelled():this.setFailure(this.failure(error));}
    finally{this.controller=null;}
  }

  async run(speak = true): Promise<VoiceState> {
    if (this.controller) throw new Error('Voice session already active');
    this.beginTiming();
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
      const transcriptionAt=performance.now();
      const transcript = await awaitAbort(this.ports.transcription.transcribe(captured.wav, controller.signal), controller.signal);
      if (controller.signal.aborted) return this.setCancelled();
      this.timing('transcription',performance.now()-transcriptionAt);
      const finishedCapture = captured;
      captured = null;
      finishedCapture.release();
      if (!transcript.trim()) return this.setFailure('empty_transcript');
      if (isMicrophoneOffCommand(transcript)) {
        this.events.onMicrophoneOff?.();
        this.cancel();
        return this.setCancelled();
      }
      if (isVoiceStopCommand(transcript)) {
        this.cancel();
        return this.setCancelled();
      }
      this.events.onTranscript?.(transcript);

      this.set('thinking');
      await this.generateAndSpeak(transcript,speak,controller);
      if(controller.signal.aborted)return this.setCancelled();
      this.set('idle');this.timing('response_complete');
      return this.current;
    } catch (error) {
      if (controller.signal.aborted && error instanceof Error && ['cancelled','playback_cancelled'].includes(error.message)) return this.setCancelled();
      return this.setFailure(this.failure(error));
    } finally {
      try { captured?.release(); } catch { /* Keep cancellation and error state deterministic. */ }
      this.controller = null;
    }
  }

  /** Bounded ordered sentence playback inside the one authoritative session.
   * At most three text jobs and one WAV are live. A denied concurrent synthesis
   * is attempted once after generation ends; inference/actions are never retried.
   */
  private async generateAndSpeak(text:string,speak:boolean,controller:AbortController):Promise<void> {
    const signal=controller.signal;
    let tail:Promise<void>=Promise.resolve(),pending=0,received=0,total=0;
    let finished=false,closed=false,pipelineError:unknown;
    const deferred:string[]=[];
    const synthPlay=async(value:string)=>{
      if(signal.aborted||closed)throw Error('cancelled');
      this.set('synthesizing');
      const wav=await awaitAbort(this.ports.synthesis.synthesize(value,signal),signal);
      if(signal.aborted||closed)throw Error('cancelled');
      if(!(wav instanceof Uint8Array)||!wav.byteLength||wav.byteLength>8*1024*1024)throw Error('invalid_audio');
      if(!this.firstAudio){this.firstAudio=true;this.timing('first_audio');}
      this.set('playback_ready');await this.playAudio(wav,controller);
      if(!signal.aborted&&!closed&&!finished)this.set('thinking');
    };
    const sentence=async(value:SpeechSentence)=>{
      if(signal.aborted||closed)throw Error('cancelled');
      if(value.sequence!==received+1||!value.text.trim()||value.text.length>500)throw Error('speech_protocol');
      total+=value.text.length+1;if(total>1000||received>=64)throw Error('speech_text_too_long');
      received++;
      if(pending>=3)await awaitAbort(tail,signal);
      pending++;
      tail=tail.then(async()=>{
        if(closed||signal.aborted||pipelineError)return;
        if(deferred.length){deferred.push(value.text);return;}
        try{await synthPlay(value.text);}
        catch(error){if(error instanceof VoiceDeferredError&&!finished)deferred.push(value.text);else pipelineError=error;}
      }).catch(error=>{pipelineError=error;}).finally(()=>{pending--;});
    };
    try {
      const answer=await awaitAbort(this.ports.response.generate(text,signal,speak?sentence:undefined,(stage,duration,context)=>this.timing(stage,duration,context)),signal);
      finished=true;
      if(signal.aborted)throw Error('cancelled');
      if(!answer.trim())throw Error('empty_response');
      this.events.onAnswer?.(answer);
      if(!speak)return;
      if(answer.length>1000)throw Error('speech_text_too_long');
      await awaitAbort(tail,signal);
      if(pipelineError)throw pipelineError;
      if(!received)await synthPlay(answer);
      else if(deferred.length)await synthPlay(deferred.join(' '));
    } catch(error) {
      if(!signal.aborted){controller.abort();this.ports.playback.stop();}
      throw error;
    } finally {
      closed=true;
    }
  }

  private async playAudio(audio: Uint8Array, controller: AbortController): Promise<void> {
    let started = false;
    const onStarted = () => {
      if (started || this.controller !== controller || controller.signal.aborted || this.current.phase !== 'playback_ready') return;
      started = true;
      this.set('speaking');
      if(!this.firstPlayback){this.firstPlayback=true;this.timing('first_playback');}
    };
    await awaitAbort(this.ports.playback.play(audio, controller.signal, onStarted), controller.signal);
    if (!controller.signal.aborted && !started) throw Error('playback_not_started');
  }

  private failure(error: unknown): VoiceFailure {
    if(error instanceof Error&&['empty_response','speech_text_too_long','transcription_language_mismatch','invalid_audio','microphone_busy','microphone_interrupted','microphone_cleanup_unverified','microphone_authorization_unavailable'].includes(error.message))return error.message as VoiceFailure;
    if (error instanceof NoSpeechError)return 'no_speech';
    if (error instanceof VoiceDeferredError) return 'resource_deferred';
    if (error instanceof VoiceDisconnectedError) return 'disconnected';
    if (error instanceof PlaybackFailure) return `playback_${error.category}` as VoiceFailure;
    if (error instanceof Error && error.message === 'playback_not_started') return 'playback_not_started';
    return 'adapter_error';
  }

  private setCancelled(): VoiceState { this.set('cancelled'); return this.current; }
  private setFailure(reason: VoiceFailure): VoiceState {
    this.set(reason === 'resource_deferred' ? 'deferred' : reason === 'disconnected' ? 'disconnected' : 'error', reason);
    return this.current;
  }
}

export function isVoiceStopCommand(text: string): boolean {
  return /^(?:stop(?: listening| speaking| talking)?|cancel|सुनना बंद करो|बोलना बंद करो|sunna band karo|bolna band karo)[.!?।]*$/i.test(text.trim());
}

/** Exact privacy commands, separate from ending one conversation. */
export function isMicrophoneOffCommand(text:string):boolean {
  const normalized=text.normalize('NFKC').trim().toLowerCase().replace(/[.!?।]+$/,'').replace(/\s+/g,' ');
  return [
    'stop listening completely','turn off your microphone','disable hey mosaic',
    'stop wake detection','turn off voice detection','turn off the microphone','माइक्रोफ़ोन बंद करो','mic band karo',
  ].includes(normalized);
}
