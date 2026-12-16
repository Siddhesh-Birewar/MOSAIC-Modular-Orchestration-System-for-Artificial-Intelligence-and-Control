'use client';
import {ownedMicrophone,stopOwnedMicrophone} from './microphone.ts';

import { SpeechEndpoint } from './endpoint.ts';
import { encodeWav } from './live-audio.ts';
import type { WakeCapture } from './wake.ts';

/** One owner-armed microphone stream; only voiced snippets reach local Whisper. */
export class BrowserWakeCapture implements WakeCapture {
  private readonly onActivity: (stage:'sampling'|'speech')=>void;
  constructor(onActivity: (stage:'sampling'|'speech')=>void = () => {}) { this.onActivity=onActivity; }
  private stream: MediaStream | null = null;
  private context: AudioContext | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private processor: ScriptProcessorNode | null = null;
  private sink: GainNode | null = null;
  private interrupt: (() => void) | null = null;

  async open(signal: AbortSignal): Promise<void> {
    if (signal.aborted) throw Error('cancelled');
    // Construct/resume during the owner's click. A WKWebView may otherwise grant
    // microphone access while leaving a later AudioContext suspended.
    try {
      this.context = new AudioContext();
      if (this.context.state !== 'running') await this.context.resume();
      if (this.context.state !== 'running') throw Error('wake_audio_inactive');
    } catch {
      this.close();
      throw Error('wake_audio_inactive');
    }
    if (signal.aborted) { this.close(); throw Error('cancelled'); }
    let stream: MediaStream;
    try {
      stream = await ownedMicrophone('wake',{ audio: { channelCount:1, echoCancellation:true, noiseSuppression:true }, video:false },signal);
    } catch (error) {
      this.close();
      if (error instanceof DOMException && ['NotAllowedError','SecurityError','PermissionDeniedError'].includes(error.name))
        throw Error('permission_denied');
      throw Error('wake_microphone_unavailable');
    }
    if (signal.aborted) { stopOwnedMicrophone(stream); this.close(); throw Error('cancelled'); }
    try {
      this.stream = stream;
      const context = this.context!;
      const source = context.createMediaStreamSource(stream);
      this.source = source;
      const processor = context.createScriptProcessor(2048, 1, 1);
      this.processor = processor;
      const sink = context.createGain(); sink.gain.value = 0;
      this.sink = sink;
      source.connect(processor); processor.connect(sink); sink.connect(context.destination);
    } catch {
      this.close();
      throw Error('wake_microphone_unavailable');
    }
  }

  listen(signal: AbortSignal,bounded=false): Promise<Uint8Array | null> {
    if (!this.processor || !this.context || signal.aborted) return Promise.reject(Error('cancelled'));
    if (this.context.state !== 'running') return Promise.reject(Error('wake_audio_inactive'));
    if (this.interrupt) return Promise.reject(Error('wake_active'));
    const processor = this.processor;
    const rate = this.context.sampleRate;
    const gate=()=>new SpeechEndpoint({noSpeechMs:bounded?6000:10000,maxMs:bounded?12000:30000,silenceMs:800,onsetMs:100,minSpeechMs:180,threshold:.008});
    let endpoint=gate();
    const chunks: Float32Array[] = [];
    return new Promise((resolve, reject) => {
      let finished = false;
      const clear = () => {
        if (finished) return false;
        finished = true;
        clearTimeout(firstSample);
        processor.onaudioprocess = null;
        signal.removeEventListener('abort', aborted);
        this.interrupt = null;
        return true;
      };
      const erase = () => { for (const chunk of chunks) chunk.fill(0); chunks.length = 0; };
      const aborted = () => { if (clear()) { erase(); reject(Error('cancelled')); } };
      let sawSample = false;
      let sawSpeech = false;
      const firstSample = setTimeout(() => {
        if (!sawSample && clear()) { erase(); reject(Error('wake_audio_inactive')); }
      }, 4000);
      this.interrupt = aborted;
      signal.addEventListener('abort', aborted, { once:true });
      processor.onaudioprocess = event => {
        if (finished || signal.aborted) return;
        if (!sawSample) { sawSample = true; clearTimeout(firstSample); this.onActivity('sampling'); }
        const input = event.inputBuffer.getChannelData(0);
        chunks.push(new Float32Array(input));
        const decision = endpoint.step(input,rate);
        if (!sawSpeech && endpoint.speechDetected) { sawSpeech=true; this.onActivity('speech'); }
        // Keep only a small pre-roll during idle time, including the onset candidate.
        if(!sawSpeech && chunks.length>Math.ceil(rate*.5/input.length))chunks.shift()?.fill(0);
        if (decision === 'no_speech') {
          if(bounded){if(clear()){erase();resolve(null);}return;}
          // Keep one microphone stream and a small pre-roll instead of splitting
          // a wake phrase at an arbitrary idle-window boundary.
          const keep=Math.ceil(rate*.3/input.length);
          for(const old of chunks.splice(0,Math.max(0,chunks.length-keep)))old.fill(0);
          endpoint=gate();sawSpeech=false;
          return;
        }
        if (decision === 'continue') return;
        if (!clear()) return;
        try { const wav = decision === 'speech_end' || decision === 'maximum' ? encodeWav(chunks,rate) : null; erase(); resolve(wav); }
        catch { erase(); reject(Error('wake_audio_invalid')); }
      };
      if (signal.aborted) aborted();
    });
  }

  close(): void {
    this.interrupt?.();
    this.processor?.disconnect(); this.source?.disconnect(); this.sink?.disconnect();
    if (this.processor) this.processor.onaudioprocess = null;
    if(this.stream)stopOwnedMicrophone(this.stream);
    if (this.context) void this.context.close().catch(() => {});
    this.stream = null; this.context = null; this.source = null; this.processor = null; this.sink = null;
  }
}
