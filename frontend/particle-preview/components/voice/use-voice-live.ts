'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useChat } from '@/components/chat/state';
import { browserAudio } from '@/lib/voice/live-audio';
import { VoiceDeferredError, VoiceDisconnectedError, VoiceSession, type VoicePorts, type VoiceState } from '@/lib/voice/session';

const initial: VoiceState = { phase:'idle', reason:null };
const ongoing = new Set(['permission','listening','transcribing','thinking','synthesizing','playback_ready','speaking']);

export function useVoiceLive(enabled: boolean) {
  const chat = useChat();
  const [state, setState] = useState<VoiceState>(initial);
  const [transcript, setTranscript] = useState('');
  const [answer, setAnswer] = useState('');
  const [readiness, setReadiness] = useState<'unknown'|'ready'|'unavailable'>('unknown');
  const [active, setActive] = useState(false);
  const session = useRef<VoiceSession | null>(null);
  const voiceId = useRef('');
  const generation = useRef(0);
  const grant = chat.voiceGrant();
  const busy = ongoing.has(state.phase);

  const request = useCallback(async (operation: 'transcribe'|'synthesize', body: Uint8Array | string, signal: AbortSignal) => {
    const response = await fetch('/api/voice/operation', {
      method:'POST', credentials:'omit', signal,
      headers:{ 'X-Mosaic-Client':'i03', 'X-Mosaic-Session':grant,
        'X-Mosaic-Voice-Operation':operation, 'X-Mosaic-Voice-Session':voiceId.current,
        'Content-Type': operation === 'transcribe' ? 'audio/wav' : 'application/json' },
      body: typeof body === 'string' ? body : new Uint8Array(body),
    });
    if (!response.ok) {
      const value = await response.json().catch(() => ({}));
      const code = typeof value.error === 'string' ? value.error : 'voice_backend_error';
      if (code.startsWith('resource_')) throw new VoiceDeferredError();
      if (code === 'voice_backend_unavailable') throw new VoiceDisconnectedError();
      throw Error(code);
    }
    return response;
  }, [grant]);

  const cancel = useCallback(() => {
    session.current?.cancel();
    const id = voiceId.current;
    if (id && grant) void fetch('/api/voice/operation', { method:'POST', credentials:'omit',
      headers:{ 'X-Mosaic-Client':'i03', 'X-Mosaic-Session':grant,
        'X-Mosaic-Voice-Operation':'cancel', 'X-Mosaic-Voice-Session':id } }).catch(() => {});
  }, [grant]);
  const reset = useCallback(() => { cancel(); generation.current++; session.current = null; voiceId.current = ''; setState(initial); setTranscript(''); setAnswer(''); setActive(false); }, [cancel]);
  useEffect(() => () => { generation.current++; session.current?.cancel(); }, []);
  useEffect(() => { if (!enabled) cancel(); }, [enabled, cancel]);
  useEffect(() => { if (enabled && !grant) cancel(); }, [enabled, grant, cancel]);

  const assess = useCallback(async () => {
    if (!enabled || !grant) { setReadiness('unavailable'); return; }
    try {
      const response = await fetch('/api/voice/operation', { credentials:'omit', cache:'no-store',
        headers:{ 'X-Mosaic-Client':'i03', 'X-Mosaic-Session':grant } });
      const value = await response.json();
      setReadiness(response.ok && value.stt_ready === true && value.tts === 'macos' ? 'ready' : 'unavailable');
    } catch { setReadiness('unavailable'); }
  }, [enabled, grant]);

  const start = useCallback(() => {
    if (!enabled || !grant || !chat.unlocked || chat.demo || !chat.model || chat.busy || readiness !== 'ready' || session.current && ongoing.has(session.current.state.phase)) return;
    const epoch = ++generation.current;
    const id = crypto.randomUUID(); voiceId.current = id;
    const audio = browserAudio();
    const ports: VoicePorts = {
      ...audio,
      transcription: { async transcribe(wav, signal) {
        const response = await request('transcribe', wav, signal);
        const value = await response.json();
        if (typeof value.text !== 'string') throw Error('transcription_invalid');
        return value.text;
      } },
      response: { generate: (text, signal) => chat.sendForVoice(text, signal) },
      synthesis: { async synthesize(text, signal) {
        const response = await request('synthesize', JSON.stringify({ text }), signal);
        const bytes = new Uint8Array(await response.arrayBuffer());
        if (bytes.byteLength > 8 * 1024 * 1024) throw Error('speech_too_large');
        return bytes;
      } },
    };
    const next = new VoiceSession(ports,
      value => { if (generation.current === epoch) setState(value); },
      { onTranscript: value => { if (generation.current === epoch) setTranscript(value); },
        onAnswer: value => { if (generation.current === epoch) setAnswer(value); } });
    session.current = next;
    setTranscript(''); setAnswer(''); setActive(true);
    void next.run().finally(() => { if (generation.current === epoch) voiceId.current = ''; });
  }, [enabled, grant, chat, readiness, request]);

  return { state, active, busy, transcript, answer, readiness, assess, start, release: () => session.current?.stopListening(), cancel, reset };
}
export type LiveVoiceController = ReturnType<typeof useVoiceLive>;
