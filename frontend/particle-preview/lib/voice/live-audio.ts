'use client';

import type { CaptureResult, VoicePorts } from './session';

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

export function browserAudio(): Pick<VoicePorts, 'permission' | 'capture' | 'playback'> {
  let stream: MediaStream | null = null;
  let context: AudioContext | null = null;
  let source: MediaStreamAudioSourceNode | null = null;
  let processor: ScriptProcessorNode | null = null;
  let sink: GainNode | null = null;
  let finish: (() => void) | null = null;
  let audio: HTMLAudioElement | null = null;
  let objectUrl: string | null = null;
  const releaseCapture = () => {
    processor?.disconnect(); source?.disconnect(); sink?.disconnect();
    processor = null; source = null; sink = null;
    stream?.getTracks().forEach(track => track.stop()); stream = null;
    if (context) void context.close().catch(() => {});
    context = null;
  };
  const stopPlayback = () => {
    if (audio) { audio.pause(); audio.removeAttribute('src'); audio.load(); audio = null; }
    if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = null; }
  };
  return {
    permission: { async request(signal) {
      if (signal.aborted) throw Error('cancelled');
      try {
        const requested = await navigator.mediaDevices.getUserMedia({ audio: { channelCount:1, echoCancellation:true, noiseSuppression:true }, video:false });
        if (signal.aborted) { requested.getTracks().forEach(track => track.stop()); throw Error('cancelled'); }
        stream = requested;
        return 'granted';
      } catch (error) {
        if (signal.aborted) throw error;
        return 'denied';
      }
    } },
    capture: {
      async record(signal): Promise<CaptureResult> {
        if (!stream || signal.aborted) throw Error('capture_unavailable');
        context = new AudioContext();
        source = context.createMediaStreamSource(stream);
        processor = context.createScriptProcessor(2048, 1, 1);
        sink = context.createGain(); sink.gain.value = 0;
        const chunks: Float32Array[] = [];
        let frames = 0;
        const rate = context.sampleRate;
        processor.onaudioprocess = event => {
          if (signal.aborted) return;
          const input = event.inputBuffer.getChannelData(0);
          if (frames < rate * MAX_SECONDS) { chunks.push(new Float32Array(input)); frames += input.length; }
          if (frames >= rate * MAX_SECONDS) finish?.();
        };
        source.connect(processor); processor.connect(sink); sink.connect(context.destination);
        const ended = new Promise<void>((resolve, reject) => {
          finish = resolve;
          signal.addEventListener('abort', () => reject(Error('cancelled')), { once:true });
        });
        try {
          await ended;
          const wav = encodeWav(chunks, rate);
          releaseCapture();
          return { wav, release: () => { wav.fill(0); chunks.forEach(chunk => chunk.fill(0)); } };
        } catch (error) { chunks.forEach(chunk => chunk.fill(0)); releaseCapture(); throw error; }
        finally { finish = null; }
      },
      stop() { finish?.(); },
      cancel() { finish = null; releaseCapture(); },
    },
    playback: {
      async play(wav, signal, onStarted) {
        if (signal.aborted) throw Error('cancelled');
        objectUrl = URL.createObjectURL(new Blob([new Uint8Array(wav)], { type:'audio/wav' }));
        audio = new Audio(objectUrl);
        const player = audio;
        try {
          await new Promise<void>((resolve, reject) => {
            const started = () => { if (!signal.aborted) onStarted(); };
            const ended = () => resolve();
            const failed = () => reject(Error('playback_failed'));
            const aborted = () => reject(Error('cancelled'));
            player.addEventListener('playing', started, { once:true });
            player.addEventListener('ended', ended, { once:true });
            player.addEventListener('error', failed, { once:true });
            signal.addEventListener('abort', aborted, { once:true });
            void player.play().catch(failed);
          });
        } finally { stopPlayback(); }
      },
      stop: stopPlayback,
    },
  };
}
