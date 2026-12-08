'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useChat } from '@/components/chat/state';
import { browserAudio } from '@/lib/voice/live-audio';
import { VoiceDeferredError, VoiceDisconnectedError, VoiceSession, type VoicePorts, type VoiceState } from '@/lib/voice/session';
import { PlaybackFailure, summarizeAudio, type AudioDiagnostic } from '@/lib/voice/audio-diagnostics';

const initial: VoiceState = { phase:'idle', reason:null };
const ongoing = new Set(['permission','listening','transcribing','thinking','synthesizing','playback_ready','speaking']);
type ApprovedVoice = { provider:'kokoro'; voice:'af_bella'; language:'en'; speed:number };

export function useVoiceLive(enabled: boolean) {
  const chat = useChat();
  const [automatic,setAutomatic]=useState(true);
  const [silenceMs,setSilenceMs]=useState(1100);
  const [speakResponses,setSpeakResponses]=useState(true);
  const [speed,setSpeed]=useState(1);
  useEffect(()=>{try{setSpeakResponses(localStorage.getItem('mosaic-speak-responses')!=='false');const v=Number(localStorage.getItem('mosaic-voice-speed'));if([0.75,1,1.25].includes(v))setSpeed(v);}catch{}},[]);
  const [state, setState] = useState<VoiceState>(initial);
  const [transcript, setTranscript] = useState('');
  const [answer, setAnswer] = useState('');
  const [readiness, setReadiness] = useState<'unknown'|'ready'|'unavailable'>('unknown');
  const [unavailableReason, setUnavailableReason] = useState<string | null>(null);
  const [configured, setConfigured] = useState<ApprovedVoice | null>(null);
  const [activeProvider, setActiveProvider] = useState<ApprovedVoice | null>(null);
  const [active, setActive] = useState(false);
  const [diagnostics, setDiagnostics] = useState<AudioDiagnostic[]>([]);
  const [speakerReady, setSpeakerReady] = useState(false);
  const [speakerPreparing, setSpeakerPreparing] = useState(false);
  const [responseReady, setResponseReady] = useState(false);
  const preparation=useRef<AbortController|null>(null);
  const session = useRef<VoiceSession | null>(null);
  const playback = useRef<ReturnType<typeof browserAudio> | null>(null);
  const speakerAudio = useRef<Uint8Array | null>(null);
  const responseAudio = useRef<Uint8Array | null>(null);
  const currentSource = useRef<AudioDiagnostic['source']>('response');
  const voiceId = useRef('');
  const generation = useRef(0);
  const grant = chat.voiceGrant();
  const busy = ongoing.has(state.phase);
  const record = useCallback((event: AudioDiagnostic) => {
    setDiagnostics(rows => [...rows.slice(-15), event]);
  }, []);

  const request = useCallback(async (operation: 'transcribe'|'synthesize', body: Uint8Array | string, signal: AbortSignal, id = voiceId.current) => {
    const response = await fetch('/api/voice/operation', {
      method:'POST', credentials:'same-origin', signal,
      headers:{ 'X-Mosaic-Client':'i03', 'X-Mosaic-Session':grant,
        'X-Mosaic-Voice-Operation':operation, 'X-Mosaic-Voice-Session':id,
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

  const cancel = useCallback((origin: 'owner_stop'|'navigation'|'auth_lost'|'mode_disabled' = 'owner_stop') => {
    if (session.current && ongoing.has(session.current.state.phase)) record({stage:'voice_cancelled',source:currentSource.current,category:origin});
    preparation.current?.abort();
    session.current?.cancel();
    const id = voiceId.current;
    if (id && grant) void fetch('/api/voice/operation', { method:'POST', credentials:'same-origin',
      headers:{ 'X-Mosaic-Client':'i03', 'X-Mosaic-Session':grant,
        'X-Mosaic-Voice-Operation':'cancel', 'X-Mosaic-Voice-Session':id } }).catch(() => {});
  }, [grant, record]);
  const reset = useCallback(() => { cancel('navigation'); generation.current++; session.current = null; playback.current = null; voiceId.current = ''; speakerAudio.current = null; responseAudio.current = null; setSpeakerReady(false); setSpeakerPreparing(false); setResponseReady(false); setState(initial); setTranscript(''); setAnswer(''); setActive(false); }, [cancel]);
  useEffect(() => () => { generation.current++; preparation.current?.abort(); session.current?.cancel(); }, []);
  useEffect(() => { if (!enabled) cancel('mode_disabled'); }, [enabled, cancel]);
  useEffect(() => {
    if (enabled && !grant) {
      cancel('auth_lost');
      responseAudio.current = null; setResponseReady(false);
      speakerAudio.current = null; setSpeakerReady(false); setReadiness('unknown'); setUnavailableReason(null); setConfigured(null); setActiveProvider(null);
      setTranscript(''); setAnswer('');
    }
  }, [enabled, grant, cancel]);

  const synthesize = useCallback(async (text: string, source: AudioDiagnostic['source'], signal: AbortSignal, id?: string) => {
    record({stage:'synthesis_started',source});
    const started = performance.now();
    try {
      const response = await request('synthesize', JSON.stringify({ text, speed }), signal, id);
      if (!response.headers.get('content-type')?.startsWith('audio/wav')) throw Error('speech_protocol');
      if (response.headers.get('x-tts-provider') !== 'kokoro' || response.headers.get('x-tts-voice') !== 'af_bella') throw Error('voice_provider_mismatch');
      const bytes = new Uint8Array(await response.arrayBuffer());
      if(signal.aborted)throw Error('cancelled');
      const audio = summarizeAudio(bytes);
      const audioReadyMs = Math.round(performance.now() - started);
      const numeric = (name:string) => { const value=Number(response.headers.get(name)); return Number.isFinite(value) && value > 0 ? value : undefined; };
      setActiveProvider({provider:'kokoro',voice:'af_bella',language:'en',speed});
      record({stage:'synthesis_completed',source,audio,audioReadyMs,
        synthesisSeconds:numeric('x-synthesis-seconds'),
        sampledMinAvailableBytes:numeric('x-sampled-min-available-bytes'),
        mlxPeakBytes:numeric('x-mlx-peak-bytes')});
      return bytes;
    } catch (error) {
      const code = error instanceof Error ? error.message : '';
      const category = ['kokoro_assets_missing','kokoro_runtime_missing','kokoro_synthesis_unavailable','voice_provider_mismatch','resource_voice_memory'].includes(code)
        ? code as AudioDiagnostic['category'] : error instanceof VoiceDeferredError ? 'resource_voice_memory' : error instanceof PlaybackFailure ? error.category : signal.aborted ? 'cancelled' : 'output_error';
      if (typeof category === 'string' && (category.startsWith('kokoro_') || category === 'voice_provider_mismatch')) setUnavailableReason(category);
      record({stage:'synthesis_failed',source,category});
      throw error;
    }
  }, [record, request, speed]);

  const assess = useCallback(async () => {
    if (!enabled || !grant) { setReadiness('unavailable'); setUnavailableReason('chat_locked'); return; }
    let ready = false;
    try {
      const response = await fetch('/api/voice/operation', { credentials:'same-origin', cache:'no-store',
        headers:{ 'X-Mosaic-Client':'i03', 'X-Mosaic-Session':grant } });
      const value = await response.json();
      const actual = value.configured;
      const approved = actual?.provider === 'kokoro' && actual?.voice === 'af_bella' && actual?.language === 'en' && actual?.speed === 1;
      ready = response.ok && value.available === true && approved;
      setConfigured(approved ? actual : null);
      setActiveProvider(value.active?.provider === 'kokoro' && value.active?.voice === 'af_bella' ? value.active : null);
      setUnavailableReason(ready ? null : typeof value.reason === 'string' ? value.reason : typeof value.error === 'string' ? value.error : 'voice_provider_mismatch');
      setReadiness(ready ? 'ready' : 'unavailable');
    } catch { setReadiness('unavailable'); setUnavailableReason('voice_backend_unavailable'); return; }
    return ready;
  }, [enabled, grant]);

  useEffect(()=>{if(enabled && grant)void assess();},[enabled,grant,assess]);

  const prepareSpeaker = useCallback(async () => {
    const ready=await assess();
    if (ready && !speakerAudio.current && !busy && !speakerPreparing) {
      setSpeakerPreparing(true);
      const controller=new AbortController();preparation.current=controller;
      const epoch=generation.current;voiceId.current=crypto.randomUUID();
      try {
        const prepared = await synthesize('MOSAIC speaker test.', 'speaker_test', controller.signal, voiceId.current);
        if(controller.signal.aborted || generation.current!==epoch)return;
        speakerAudio.current = prepared; setSpeakerReady(true);
        record({stage:'speaker_test_ready',source:'speaker_test',audio:summarizeAudio(prepared)});
      } catch { /* Readiness remains truthful; diagnostics show synthesis failure. */ }
      finally { if(preparation.current===controller){preparation.current=null;setSpeakerPreparing(false);voiceId.current='';} }
    }
  }, [enabled, grant, busy, speakerPreparing, synthesize, record]);

  const start = useCallback((automaticOverride?: boolean) => {
    // Exact registered desktop actions can run without an LLM selection; Chat owns fallback validation.
    if (!enabled || !grant || !chat.unlocked || chat.demo || chat.busy || speakerPreparing || readiness !== 'ready' || session.current && ongoing.has(session.current.state.phase)) return;
    const epoch = ++generation.current;
    const id = crypto.randomUUID(); voiceId.current = id;
    setDiagnostics([]); responseAudio.current = null; setResponseReady(false);
    currentSource.current = 'response';
    const audio = browserAudio(record, 'response',{automatic:automaticOverride ?? automatic,silenceMs}); playback.current = audio;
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
        const bytes = await synthesize(text, 'response', signal);
        responseAudio.current = bytes; setResponseReady(true);
        return bytes;
      } },
    };
    const next = new VoiceSession(ports,
      value => { if (generation.current === epoch) setState(value); },
      { onTranscript: value => { if (generation.current === epoch) setTranscript(value); },
        onAnswer: value => { if (generation.current === epoch) setAnswer(value); } });
    session.current = next;
    setTranscript(''); setAnswer(''); setActive(true);
    void next.run(speakResponses).finally(() => { if (generation.current === epoch) voiceId.current = ''; });
  }, [enabled, grant, chat, readiness, speakerPreparing, request, record, synthesize, speakResponses,automatic,silenceMs]);

  const playPrepared = useCallback((bytes: Uint8Array | null, source: AudioDiagnostic['source']) => {
    if (!enabled || !grant || !bytes || busy) return;
    currentSource.current = source;
    const audio = browserAudio(record, source); playback.current = audio;
    const ports: VoicePorts = { ...audio,
      transcription:{transcribe:async()=>{throw Error('playback_only');}},
      response:{generate:async()=>{throw Error('playback_only');}},
      synthesis:{synthesize:async()=>{throw Error('playback_only');}},
    };
    const epoch = ++generation.current;
    const next = new VoiceSession(ports, value => { if (generation.current === epoch) setState(value); });
    session.current = next; setActive(true);
    void next.playPrepared(bytes);
  }, [enabled, grant, busy, record]);

  const readAloud=useCallback((text:string)=>{
    if(!enabled||!grant||busy||chat.busy)return;
    currentSource.current='response';
    const audio=browserAudio(record,'response');playback.current=audio;
    voiceId.current=crypto.randomUUID();const epoch=++generation.current;
    const next=new VoiceSession({...audio,
      transcription:{transcribe:async()=>{throw Error('read_aloud');}},
      response:{generate:async()=>{throw Error('read_aloud');}},
      synthesis:{synthesize:async(value,signal)=>{const bytes=await synthesize(value,'response',signal);if(!signal.aborted){responseAudio.current=bytes;setResponseReady(true);}return bytes;}},
    },value=>{if(generation.current===epoch)setState(value);});
    session.current=next;setActive(true);void next.speakText(text);
  },[enabled,grant,busy,chat.busy,record,synthesize]);

  const sendText=useCallback((text:string)=>{
    if(!enabled||!grant||chat.busy)return;
    cancel();const epoch=++generation.current;voiceId.current=crypto.randomUUID();
    currentSource.current='response';
    const audio=browserAudio(record,'response');playback.current=audio;
    const next=new VoiceSession({...audio,
      transcription:{transcribe:async()=>{throw Error('text_only');}},
      response:{generate:(value,signal)=>chat.sendForVoice(value,signal)},
      synthesis:{synthesize:async(value,signal)=>{const bytes=await synthesize(value,'response',signal);if(!signal.aborted){responseAudio.current=bytes;setResponseReady(true);}return bytes;}},
    },value=>{if(generation.current===epoch)setState(value);},{onAnswer:value=>{if(generation.current===epoch)setAnswer(value);}});
    responseAudio.current=null;setResponseReady(false);session.current=next;setActive(true);void next.respondText(text,speakResponses);
  },[enabled,grant,chat,cancel,record,synthesize,speakResponses]);

  return { state, active, busy:busy||speakerPreparing, transcript, answer, readiness, unavailableReason, configured, activeProvider,
    diagnostics, speakerReady, speakerPreparing, responseReady,
    automatic,setAutomatic,silenceMs,setSilenceMs:(v:number)=>{if([800,1100,1500,2000].includes(v))setSilenceMs(v);},
    speakResponses, setSpeakResponses:(v:boolean)=>{setSpeakResponses(v);try{localStorage.setItem('mosaic-speak-responses',String(v));}catch{}},
    speed, setSpeed:(v:number)=>{if(![0.75,1,1.25].includes(v))return;cancel();speakerAudio.current=null;setSpeakerReady(false);setSpeed(v);try{localStorage.setItem('mosaic-voice-speed',String(v));}catch{}},
    sendText, readAloud, prepareSpeaker, assess, start, release: () => session.current?.stopListening(), cancel, reset,
    speakResponse: () => playback.current?.resumePlayback(),
    testSpeaker: () => playPrepared(speakerAudio.current, 'speaker_test'),
    replayResponse: () => playPrepared(responseAudio.current, 'response') };
}
export type LiveVoiceController = ReturnType<typeof useVoiceLive>;
