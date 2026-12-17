'use client';
import {ownedMicrophone,stopOwnedMicrophone,watchMicrophoneInterruption} from './microphone.ts';

import { SpeechEndpoint, NoSpeechError } from './endpoint.ts';
import type { CaptureResult, VoicePorts } from './session';
import { PlaybackFailure, playbackError, summarizeAudio, type AudioDiagnostic } from './audio-diagnostics.ts';

const MAX_SECONDS = 30;
const TARGET_RATE = 16000;

/** Encode mono PCM from the current utterance; no audio is retained after release. */
export function encodeWav(chunks: Float32Array[], rate: number): Uint8Array {
  const total = chunks.reduce((size, chunk) => size + chunk.length, 0);
  const samples = Math.min(MAX_SECONDS * TARGET_RATE, Math.floor(total * TARGET_RATE / rate));
  const wav = new Uint8Array(44 + samples * 2);
  const view = new DataView(wav.buffer);
  const word = (offset: number, value: string) => value.split('').forEach((letter, index) => view.setUint8(offset + index, letter.charCodeAt(0)));
  word(0, 'RIFF'); view.setUint32(4, wav.length - 8, true); word(8, 'WAVE'); word(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, TARGET_RATE, true); view.setUint32(28, TARGET_RATE * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true); word(36, 'data');
  view.setUint32(40, samples * 2, true);
  let part = 0, offset = 0;
  const sampleAt = (index: number): number => {
    while (part < chunks.length && index >= offset + chunks[part].length) { offset += chunks[part].length; part++; }
    return part < chunks.length ? chunks[part][index - offset] : 0;
  };
  for (let index = 0; index < samples; index++) {
    const value = Math.max(-1, Math.min(1, sampleAt(Math.min(total - 1, Math.floor(index * rate / TARGET_RATE)))));
    view.setInt16(44 + index * 2, Math.round(value < 0 ? value * 32768 : value * 32767), true);
  }
  return wav;
}

export function browserAudio(onDiagnostic: (event: AudioDiagnostic) => void = () => {}, sourceKind: AudioDiagnostic['source'] = 'response', endpoint?: {automatic:boolean;silenceMs:number;onEndpoint?:(durationMs:number)=>void}):
  Pick<VoicePorts, 'permission' | 'capture' | 'playback'> & { resumePlayback(): void } {
  let stream: MediaStream | null = null;
  let context: AudioContext | null = null;
  let source: MediaStreamAudioSourceNode | null = null;
  let processor: ScriptProcessorNode | null = null;
  let sink: GainNode | null = null;
  let finish: (() => void) | null = null;
  let audio: HTMLAudioElement | null = null;
  let objectUrl: string | null = null;
  let resumePlayback: (() => void) | null = null;
  const releaseCapture = () => {
    processor?.disconnect(); source?.disconnect(); sink?.disconnect();
    processor = null; source = null; sink = null;
    if(stream)stopOwnedMicrophone(stream); stream = null;
    if (context) void context.close().catch(() => {});
    context = null;
  };
  const stopPlayback = () => {
    resumePlayback = null;
    if (audio) { audio.pause(); audio.removeAttribute('src'); audio.load(); audio = null; }
    if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = null; }
  };
  return {
    permission: { async request(signal) {
      if (signal.aborted) throw Error('cancelled');
      try {
        const requested = await ownedMicrophone('conversation',{ audio: { channelCount:1, echoCancellation:true, noiseSuppression:true }, video:false },signal);
        if (signal.aborted) { stopOwnedMicrophone(requested); throw Error('cancelled'); }
        stream = requested;
        return 'granted';
      } catch (error) {
        if (signal.aborted || error instanceof Error&&error.message.startsWith('microphone_')) throw error;
        return 'denied';
      }
    } },
    capture: {
      async record(signal): Promise<CaptureResult> {
        if (!stream || signal.aborted) throw Error('capture_unavailable');
        const chunks: Float32Array[] = [];
        let stopObserving: (()=>void)|undefined;
        let firstSample: ReturnType<typeof setTimeout>|undefined;
        try {
          context = new AudioContext();
          source = context.createMediaStreamSource(stream);
          processor = context.createScriptProcessor(2048, 1, 1);
          sink = context.createGain(); sink.gain.value = 0;
          let frames = 0;
          const rate = context.sampleRate;
          const detector=new SpeechEndpoint({silenceMs:endpoint?.silenceMs??1100});
          let outcome='continue';
          let endedCapture=false;
          processor.onaudioprocess = event => {
            if (signal.aborted || endedCapture) return;
            if(firstSample){clearTimeout(firstSample);firstSample=undefined;}
            const input = event.inputBuffer.getChannelData(0);
            if (frames < rate * MAX_SECONDS) { chunks.push(new Float32Array(input)); frames += input.length; }
            outcome=detector.step(input,rate);
            if ((endpoint?.automatic && outcome!=='continue') || frames >= rate * MAX_SECONDS) {endedCapture=true;finish?.();}
          };
          source.connect(processor); processor.connect(sink); sink.connect(context.destination);
          const ended = new Promise<void>((resolve, reject) => {
            finish = resolve;
            const interrupted=()=>reject(Error('microphone_interrupted'));
            stopObserving=watchMicrophoneInterruption(stream!,context!,interrupted);
            firstSample=setTimeout(interrupted,4000);
            if(context!.state==='suspended')void context!.resume().catch(interrupted);
            signal.addEventListener('abort', () => reject(Error('cancelled')), { once:true });
          });
          await ended;
          if(endpoint?.automatic && (outcome==='no_speech'||!detector.speechDetected))throw new NoSpeechError();
          endpoint?.onEndpoint?.(detector.endpointDelayMs);
          const wav = encodeWav(chunks, rate);
          releaseCapture();
          return { wav, release: () => { wav.fill(0); chunks.forEach(chunk => chunk.fill(0)); } };
        } catch (error) { chunks.forEach(chunk => chunk.fill(0)); releaseCapture(); throw error; }
        finally { clearTimeout(firstSample); stopObserving?.(); finish = null; }
      },
      stop() { finish?.(); },
      cancel() { finish = null; releaseCapture(); },
    },
    playback: {
      async play(wav, signal, onStarted) {
        if (signal.aborted) throw new PlaybackFailure('cancelled');
        const summary = summarizeAudio(wav);
        try {
          objectUrl = URL.createObjectURL(new Blob([new Uint8Array(wav)], { type:'audio/wav' }));
          audio = new Audio(objectUrl);
        } catch (error) { stopPlayback(); throw new PlaybackFailure(playbackError(error)); }
        const player = audio;
        try {
          await new Promise<void>((resolve, reject) => {
            let settled = false, started = false;
            let startTimer: ReturnType<typeof setTimeout> | null = null;
            let endTimer: ReturnType<typeof setTimeout> | null = null;
            const failedOutput = () => {
              onDiagnostic({stage:'playback_failed',source:sourceKind,category:'output_error'});
              finish(new PlaybackFailure('output_error'));
            };
            const finish = (failure?: PlaybackFailure) => {
              if (settled) return;
              settled = true; resumePlayback = null;
              if (startTimer) clearTimeout(startTimer);
              if (endTimer) clearTimeout(endTimer);
              player.removeEventListener('playing', playing);
              player.removeEventListener('ended', ended);
              player.removeEventListener('error', failed);
              signal.removeEventListener('abort', aborted);
              if (failure) reject(failure); else resolve();
            };
            const playing = () => {
              if (signal.aborted || settled || started) return;
              started = true; resumePlayback = null;
              if (startTimer) clearTimeout(startTimer);
              endTimer = setTimeout(failedOutput, Math.min(130000, Math.ceil((summary.durationSeconds * 2 + 10) * 1000)));
              onDiagnostic({stage:'playback_started',source:sourceKind,audio:summary});
              onStarted();
            };
            const ended = () => { onDiagnostic({stage:'playback_completed',source:sourceKind}); finish(); };
            const failed = () => {
              const category = playbackError(null, player.error?.code);
              onDiagnostic({stage:'playback_failed',source:sourceKind,category});
              finish(new PlaybackFailure(category));
            };
            const aborted = () => {
              onDiagnostic({stage:'playback_cancelled',source:sourceKind,category:'cancelled'});
              finish(new PlaybackFailure('cancelled'));
            };
            const requestPlayback = () => {
              if (signal.aborted || settled || started) return;
              onDiagnostic({stage:'playback_requested',source:sourceKind,audio:summary});
              if (startTimer) clearTimeout(startTimer);
              startTimer = setTimeout(failedOutput, 10000);
              const rejected = (error: unknown) => {
                if (signal.aborted || settled) return;
                const category = playbackError(error);
                if (category === 'not_allowed') {
                  if (startTimer) clearTimeout(startTimer);
                  onDiagnostic({stage:'playback_blocked',source:sourceKind,category});
                  return; // Keep the same VoiceSession at playback_ready for an owner click.
                }
                onDiagnostic({stage:'playback_failed',source:sourceKind,category});
                finish(new PlaybackFailure(category));
              };
              try { void player.play().catch(rejected); }
              catch (error) { rejected(error); }
            };
            player.addEventListener('playing', playing);
            player.addEventListener('ended', ended);
            player.addEventListener('error', failed);
            signal.addEventListener('abort', aborted, { once:true });
            resumePlayback = requestPlayback;
            requestPlayback();
          });
        } finally { stopPlayback(); }
      },
      stop: stopPlayback,
    },
    resumePlayback() { resumePlayback?.(); },
  };
}
