/** Content-free validation of the mono PCM WAV returned by the local TTS route. */
export type AudioSummary = { mimeType: 'audio/wav'; bytes: number; sampleRate: number; durationSeconds: number; rms: number; peak: number };

/** Join validated PCM segments for explicit replay, without rerunning generation. */
export function joinAudio(parts:Uint8Array[]):Uint8Array {
  const blocks:Uint8Array[]=[];let rate=0,total=0;
  for(const wav of parts){
    const summary=summarizeAudio(wav);if(rate&&rate!==summary.sampleRate)throw new PlaybackFailure('decode_error');rate=summary.sampleRate;
    const view=new DataView(wav.buffer,wav.byteOffset,wav.byteLength);
    for(let at=12;at+8<=wav.length;){const size=view.getUint32(at+4,true);if(String.fromCharCode(...wav.subarray(at,at+4))==='data'){const block=wav.subarray(at+8,at+8+size);blocks.push(block);total+=block.length;}at+=8+size+(size&1);}
  }
  if(!rate||!total||total>rate*2*60||total+44>8*1024*1024)throw new PlaybackFailure('decode_error');
  const result=new Uint8Array(total+44),view=new DataView(result.buffer);
  for(const [at,text] of [[0,'RIFF'],[8,'WAVE'],[12,'fmt '],[36,'data']] as const)for(let i=0;i<text.length;i++)result[at+i]=text.charCodeAt(i);
  view.setUint32(4,total+36,true);view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);
  view.setUint32(24,rate,true);view.setUint32(28,rate*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);view.setUint32(40,total,true);
  let at=44;for(const block of blocks){result.set(block,at);at+=block.length;}return result;
}
export type PlaybackErrorCategory = 'not_allowed' | 'not_supported' | 'decode_error' | 'cancelled' | 'output_error';

export class PlaybackFailure extends Error {
  readonly category: PlaybackErrorCategory;
  constructor(category: PlaybackErrorCategory) { super(`playback_${category}`); this.category = category; }
}

export function playbackError(error: unknown, mediaCode?: number): PlaybackErrorCategory {
  if (error instanceof DOMException) {
    if (error.name === 'NotAllowedError') return 'not_allowed';
    if (error.name === 'NotSupportedError') return 'not_supported';
    if (error.name === 'AbortError') return 'cancelled';
  }
  if (mediaCode === 1) return 'cancelled';
  if (mediaCode === 3) return 'decode_error';
  if (mediaCode === 4) return 'not_supported';
  return 'output_error';
}

export function summarizeAudio(wav: Uint8Array): AudioSummary {
  if (wav.byteLength < 44 || wav.byteLength > 8 * 1024 * 1024) throw new PlaybackFailure('decode_error');
  const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
  const label = (offset: number) => String.fromCharCode(...wav.subarray(offset, offset + 4));
  if (label(0) !== 'RIFF' || label(8) !== 'WAVE' || view.getUint32(4, true) + 8 > wav.byteLength) throw new PlaybackFailure('decode_error');
  let offset = 12, rate = 0, channels = 0, bits = 0, format = 0, dataStart = -1, dataLength = 0;
  while (offset + 8 <= wav.byteLength) {
    const chunk = label(offset), size = view.getUint32(offset + 4, true);
    const start = offset + 8;
    if (start + size > wav.byteLength) throw new PlaybackFailure('decode_error');
    if (chunk === 'fmt ' && size >= 16) {
      format = view.getUint16(start, true); channels = view.getUint16(start + 2, true);
      rate = view.getUint32(start + 4, true); bits = view.getUint16(start + 14, true);
    }
    if (chunk === 'data') { dataStart = start; dataLength = size; }
    offset = start + size + (size & 1);
  }
  if (format !== 1 || channels !== 1 || bits !== 16 || rate < 8000 || rate > 48000 || dataStart < 0 || dataLength < 2 || dataLength % 2) throw new PlaybackFailure('decode_error');
  const durationSeconds = dataLength / (rate * 2);
  if (durationSeconds <= 0 || durationSeconds > 60) throw new PlaybackFailure('decode_error');
  let squared = 0, peak = 0;
  for (let at = dataStart; at < dataStart + dataLength; at += 2) {
    const value = view.getInt16(at, true) / 32768;
    squared += value * value; peak = Math.max(peak, Math.abs(value));
  }
  return { mimeType:'audio/wav', bytes:wav.byteLength, sampleRate:rate,
    durationSeconds:Math.round(durationSeconds * 100) / 100,
    rms:Math.round(Math.sqrt(squared / (dataLength / 2)) * 10000) / 10000,
    peak:Math.round(peak * 10000) / 10000 };
}

export type AudioDiagnostic = { stage:
  'synthesis_started' | 'synthesis_completed' | 'synthesis_failed' | 'playback_requested' | 'playback_blocked' |
  'playback_started' | 'playback_completed' | 'playback_cancelled' | 'playback_failed' |
  'speaker_test_ready' | 'voice_cancelled';
  source: 'response' | 'speaker_test';
  audio?: AudioSummary;
  synthesisSeconds?: number;
  audioReadyMs?: number;
  sampledMinAvailableBytes?: number;
  mlxPeakBytes?: number;
  category?: PlaybackErrorCategory | 'owner_stop' | 'navigation' | 'auth_lost' | 'mode_disabled' | 'unmount' |
    'kokoro_assets_missing' | 'kokoro_runtime_missing' | 'kokoro_synthesis_unavailable' | 'voice_provider_mismatch' | 'resource_voice_memory';
};
