'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useChat } from '@/components/chat/state';
import { browserAudio } from '@/lib/voice/live-audio';
import { VoiceDeferredError, VoiceDisconnectedError, VoiceSession, isVoiceStopCommand, type VoicePorts, type VoiceState } from '@/lib/voice/session';
import { PlaybackFailure, summarizeAudio, joinAudio, type AudioDiagnostic } from '@/lib/voice/audio-diagnostics';
import {configureMicrophoneTransport,microphoneCleanupIssue,retryVerifiedMicrophoneCleanup} from '@/lib/voice/microphone';
import { BrowserWakeCapture } from '@/lib/voice/wake-audio';
import { PhraseMatcher } from '@/lib/voice/phrase-match';
import { nativeControl } from '@/lib/native-assistant';
import { WakeSession, wakeCommand, type WakeStatus } from '@/lib/voice/wake';
import { decorativeRenderingPaused, observeDecorativeVisibility } from '@/lib/native-lifecycle';
import { PrivateProductivityClient } from '@/lib/productivity/client';
import type {TimingEvent,TimingSink} from '@/lib/voice/timing';
import type {SpeechSentence} from '@/lib/chat/wire';
import { finishSpokenNote, requestsVoiceNote } from '@/lib/voice/note-save';

const initial: VoiceState = { phase:'idle', reason:null };
const ongoing = new Set(['permission','listening','transcribing','thinking','synthesizing','playback_ready','speaking']);
type ApprovedVoice = { provider:'kokoro'; voice:'af_bella'; language:'en'; speed:number };
type VoiceNoteSave = {status:'saved'|'failed'|'uncertain';storage?:'persistent'|'disposable'|null};

export function useVoiceLive(enabled: boolean) {
  const chat = useChat();
  const [automatic,setAutomatic]=useState(true);
  const [inputLanguage,setInputLanguage]=useState<'en'|'hi'|'auto'>('en');
  const [continuous,setContinuous]=useState(false);
  const continuing = useRef(false);
  const [rearming,setRearming]=useState(false);
  const nextListen = useRef<ReturnType<typeof setTimeout> | null>(null);
  const restartListening = useRef<() => void>(() => {});
  const stopContinuation = useCallback(() => {
    continuing.current = false;
    setRearming(false);
    if (nextListen.current !== null) clearTimeout(nextListen.current);
    nextListen.current = null;
  }, []);
  const [silenceMs,setSilenceMs]=useState(1100);
  const [speakResponses,setSpeakResponses]=useState(true);
  const [speed,setSpeed]=useState(1);
  const [playbackMode,setPlaybackMode]=useState<'stable'|'balanced'>('stable');
  useEffect(()=>{try{setSpeakResponses(localStorage.getItem('mosaic-speak-responses')!=='false');const endpoint=Number(localStorage.getItem('mosaic-endpoint-silence'));if([800,1100,1500,2000].includes(endpoint))setSilenceMs(endpoint);const v=Number(localStorage.getItem('mosaic-voice-speed'));if([0.75,1,1.25].includes(v))setSpeed(v);}catch{}},[]);
  const [state, setState] = useState<VoiceState>(initial);
  const [transcript, setTranscript] = useState('');
  const [answer, setAnswer] = useState('');
  const [readiness, setReadiness] = useState<'unknown'|'ready'|'unavailable'>('unknown');
  const [sttReady, setSttReady] = useState(false);
  const [wakeEnabled, setWakeEnabled] = useState(false);
  const [wakeSetup,setWakeSetup]=useState(false);
  const [lastWake,setLastWake]=useState<number|null>(null);
  const [wakeStatus, setWakeStatus] = useState<WakeStatus>('off');
  const [wakeReason, setWakeReason] = useState<string | null>(null);
  const [unavailableReason, setUnavailableReason] = useState<string | null>(null);
  const [configured, setConfigured] = useState<ApprovedVoice | null>(null);
  const [activeProvider, setActiveProvider] = useState<ApprovedVoice | null>(null);
  const [active, setActive] = useState(false);
  const [timings,setTimings]=useState<TimingEvent[]>([]);
  const [diagnostics, setDiagnostics] = useState<AudioDiagnostic[]>([]);
  const [speakerReady, setSpeakerReady] = useState(false);
  const [speakerPreparing, setSpeakerPreparing] = useState(false);
  const [responseReady, setResponseReady] = useState(false);
  const [noteSave,setNoteSave]=useState<VoiceNoteSave|null>(null);
  const [notesClient]=useState(()=>new PrivateProductivityClient());
  const dictationActive=useRef(false);
  const [dictating,setDictating]=useState(false);
  const preparation=useRef<AbortController|null>(null);
  const session = useRef<VoiceSession | null>(null);
  const playback = useRef<ReturnType<typeof browserAudio> | null>(null);
  const speakerAudio = useRef<Uint8Array | null>(null);
  const responseAudio = useRef<Uint8Array | null>(null);
  const currentSource = useRef<AudioDiagnostic['source']>('response');
  const voiceId = useRef('');
  const generation = useRef(0);
  const [matcher]=useState(()=>new PhraseMatcher());
  const [examples,setExamples]=useState(0),[enrolling,setEnrolling]=useState(false);
  const enrollment=useRef<AbortController|null>(null);
  const wakeSession = useRef<WakeSession | null>(null);
  const wakeActions = useRef<{ transcribe:(wav:Uint8Array,signal:AbortSignal,followUp?:boolean)=>Promise<string>; command:(text:string)=>void } | null>(null);
  const grant = chat.voiceGrant();
  const recordTiming=useCallback((event:TimingEvent)=>{
    setTimings(rows=>[...rows.slice(-63),event]);
    if(grant)void fetch('/api/voice/timing',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Mosaic-Client':'i02','X-Mosaic-Session':grant},body:JSON.stringify({mode:playbackMode,event})}).catch(()=>{});
  },[grant,playbackMode]);
  const busy = ongoing.has(state.phase);
  const pauseWake = useCallback(() => { enrollment.current?.abort();wakeSession.current?.stop(); wakeSession.current=null; }, []);
  const disarmWake = useCallback(() => { pauseWake(); setWakeEnabled(false); setWakeStatus('off'); setWakeReason(null); }, [pauseWake]);
  const record = useCallback((event: AudioDiagnostic) => {
    setDiagnostics(rows => [...rows.slice(-15), event]);
  }, []);

  useEffect(()=>{
    if(!enabled||!grant){configureMicrophoneTransport(null);return;}
    configureMicrophoneTransport(async(operation,body,id)=>{
      const response=await fetch('/api/voice/operation',{method:'POST',credentials:'same-origin',keepalive:operation==='microphoneRelease',
        headers:{'Content-Type':'application/json','X-Mosaic-Client':'i03','X-Mosaic-Session':grant,'X-Mosaic-Voice-Operation':operation,'X-Mosaic-Voice-Session':id},body:JSON.stringify(body)});
      const value=await response.json();if(!response.ok)throw Error(value.error||'microphone_unavailable');return value;
    });return()=>configureMicrophoneTransport(null);
  },[enabled,grant]);

  const [microphoneIssue,setMicrophoneIssue]=useState<string|null>(null);
  useEffect(()=>{const changed=()=>setMicrophoneIssue(microphoneCleanupIssue());changed();window.addEventListener('mosaic-microphone-cleanup',changed);return()=>window.removeEventListener('mosaic-microphone-cleanup',changed);},[]);

  const request = useCallback(async (operation: 'transcribe'|'synthesize', body: Uint8Array | string, signal: AbortSignal, id = voiceId.current, language = inputLanguage) => {
    const response = await fetch('/api/voice/operation', {
      method:'POST', credentials:'same-origin', signal,
      headers:{ 'X-Mosaic-Client':'i03', 'X-Mosaic-Session':grant,
        'X-Mosaic-Voice-Operation':operation, 'X-Mosaic-Voice-Session':id,
        'Content-Type': operation === 'transcribe' ? 'audio/wav' : 'application/json',
        ...(operation === 'transcribe' ? {'X-Mosaic-Input-Language':language} : {}) },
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
  }, [grant,inputLanguage]);

  const cancel = useCallback((origin: 'owner_stop'|'navigation'|'auth_lost'|'mode_disabled' = 'owner_stop') => {
    disarmWake();
    if (session.current && ongoing.has(session.current.state.phase)) record({stage:'voice_cancelled',source:currentSource.current,category:origin});
    stopContinuation();
    preparation.current?.abort();
    playback.current?.playback.stop();
    session.current?.cancel();
    const id = voiceId.current;
    if (id && grant) void fetch('/api/voice/operation', { method:'POST', credentials:'same-origin',
      headers:{ 'X-Mosaic-Client':'i03', 'X-Mosaic-Session':grant,
        'X-Mosaic-Voice-Operation':'cancel', 'X-Mosaic-Voice-Session':id } }).catch(() => {});
  }, [grant, record,disarmWake,stopContinuation]);
  const reset = useCallback(() => { disarmWake(); cancel('navigation'); generation.current++; session.current = null; playback.current = null; voiceId.current = ''; speakerAudio.current = null; responseAudio.current = null; setSpeakerReady(false); setSpeakerPreparing(false); setResponseReady(false); setNoteSave(null); setState(initial); setTranscript(''); setAnswer(''); setActive(false); }, [cancel,disarmWake]);
  useEffect(() => () => { generation.current++; enrollment.current?.abort();matcher.forget();wakeSession.current?.stop(); preparation.current?.abort(); session.current?.cancel(); }, []);
  useEffect(() => { if (!enabled || !grant || !chat.unlocked || chat.demo || !sttReady){disarmWake();matcher.forget();setExamples(0);}else if(chat.pendingAction)pauseWake(); }, [enabled,grant,chat.unlocked,chat.demo,chat.pendingAction,sttReady,disarmWake]);
  useEffect(() => { if (wakeEnabled && (state.phase === 'deferred' || state.phase === 'error')) disarmWake(); }, [wakeEnabled,state.phase,disarmWake]);
  useEffect(() => {
    let timer:ReturnType<typeof setTimeout>|null=null;
    const visibility=()=>{
      if(timer){clearTimeout(timer);timer=null;}
      if(document.documentElement.dataset.mosaicNativeMinimized==='true'){disarmWake();return;}
      // Reparenting the one WebView into the floating orb may briefly hide it.
      if(document.hidden)timer=setTimeout(()=>{if(decorativeRenderingPaused())disarmWake();},300);
    };
    const dispose=observeDecorativeVisibility(visibility);
    return()=>{if(timer)clearTimeout(timer);dispose();};
  }, [disarmWake]);
  useEffect(() => { if (!enabled) cancel('mode_disabled'); }, [enabled, cancel]);
  useEffect(() => {
    if (enabled && !grant) {
      cancel('auth_lost');
      responseAudio.current = null; setResponseReady(false);
      speakerAudio.current = null; setSpeakerReady(false); setReadiness('unknown'); setSttReady(false); setUnavailableReason(null); setConfigured(null); setActiveProvider(null);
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

  const cacheResponse=useCallback((bytes:Uint8Array)=>{
    responseAudio.current=responseAudio.current?joinAudio([responseAudio.current,bytes]):bytes;
    setResponseReady(true);
  },[]);

  const generateVoiceAnswer=useCallback(async(text:string,signal:AbortSignal,onSentence?:(sentence:SpeechSentence)=>Promise<void>,onTiming?:TimingSink,source:'voice'|'chat'='voice'):Promise<string>=>{
    const answer=await chat.sendForVoice(text,signal,requestsVoiceNote(text)?undefined:onSentence,playbackMode,onTiming,voiceId.current,source);
    const noteAt=performance.now();
    const result=await finishSpokenNote(notesClient,text,answer,signal,chat.completedTurnId());
    if(result.status!=='not_requested')onTiming?.('notes_save',performance.now()-noteAt);
    if(result.status!=='not_requested')setNoteSave({status:result.status,storage:result.storage});
    if(signal.aborted)throw Error('cancelled');
    return result.reply;
  },[chat,notesClient,playbackMode]);

  const assess = useCallback(async () => {
    if (!enabled || !grant) { setReadiness('unavailable'); setUnavailableReason('chat_locked'); return; }
    let ready = false;
    try {
      const response = await fetch('/api/voice/operation', { credentials:'same-origin', cache:'no-store',
        headers:{ 'X-Mosaic-Client':'i03', 'X-Mosaic-Session':grant } });
      const value = await response.json();
      setSttReady(response.ok && value.stt_ready === true);
      const actual = value.configured;
      const approved = actual?.provider === 'kokoro' && actual?.voice === 'af_bella' && actual?.language === 'en' && actual?.speed === 1;
      ready = response.ok && value.available === true && approved;
      setConfigured(approved ? actual : null);
      setActiveProvider(value.active?.provider === 'kokoro' && value.active?.voice === 'af_bella' ? value.active : null);
      setUnavailableReason(ready ? null : typeof value.reason === 'string' ? value.reason : typeof value.error === 'string' ? value.error : 'voice_provider_mismatch');
      setReadiness(ready ? 'ready' : 'unavailable');
    } catch { setReadiness('unavailable'); setSttReady(false); setUnavailableReason('voice_backend_unavailable'); return; }
    return ready;
  }, [enabled, grant]);

  useEffect(()=>{if(enabled && grant)void assess();},[enabled,grant,assess]);

  const prepareSpeaker = useCallback(async () => {
    const ready=await assess();
    if (ready && !speakerAudio.current && !busy && !speakerPreparing && !dictationActive.current) {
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
    if (!enabled || !grant || !chat.unlocked || chat.demo || chat.busy || speakerPreparing || dictationActive.current || !sttReady || session.current && ongoing.has(session.current.state.phase)) return;
    pauseWake();
    const epoch = ++generation.current;
    const id = crypto.randomUUID(); voiceId.current = id;
    setDiagnostics([]);setTimings([]); setNoteSave(null); responseAudio.current = null; setResponseReady(false);
    currentSource.current = 'response';
    const audio = browserAudio(record, 'response',{automatic:automaticOverride ?? automatic,silenceMs,onEndpoint:duration=>session.current?.recordTiming('endpoint_delay',duration)}); playback.current = audio;
    const ports: VoicePorts = {
      ...audio,
      transcription: { async transcribe(wav, signal) {
        const response = await request('transcribe', wav, signal);
        const value = await response.json();
        if (typeof value.text !== 'string') throw Error('transcription_invalid');
        return value.text;
      } },
      response: { generate: generateVoiceAnswer },
      synthesis: { async synthesize(text, signal) {
        const bytes = await synthesize(text, 'response', signal);
        cacheResponse(bytes);
        return bytes;
      } },
    };
    const next = new VoiceSession(ports,
      value => { if (generation.current === epoch) setState(value); },
      { requestId:id,onTiming:event=>{if(generation.current===epoch)recordTiming(event);},onTranscript: value => { if (generation.current === epoch) setTranscript(value); },
        onAnswer: value => { if (generation.current === epoch) setAnswer(value); } });
    session.current = next;
    setTranscript(''); setAnswer(''); setActive(true);
    continuing.current = continuous && (automaticOverride ?? automatic);
    void next.run(speakResponses).then(result => {
      if (generation.current !== epoch) return;
      voiceId.current = '';
      if (result.phase !== 'idle') stopContinuation();
      if (continuing.current) setRearming(true);
    });
  }, [enabled, grant, chat, sttReady, speakerPreparing, request, record, synthesize, generateVoiceAnswer, cacheResponse, recordTiming, speakResponses,automatic,silenceMs,pauseWake,continuous,stopContinuation]);
  restartListening.current = () => start(true);
  useEffect(()=>{
    if(!rearming || chat.busy || chat.pendingAction || busy || speakerPreparing || dictating) return;
    const timer=setTimeout(()=>{
      nextListen.current=null;
      if(!continuing.current||decorativeRenderingPaused()){stopContinuation();return;}
      setRearming(false);
      restartListening.current();
    },250);
    nextListen.current=timer;
    return()=>{clearTimeout(timer);if(nextListen.current===timer)nextListen.current=null;};
  },[rearming,chat.busy,chat.pendingAction,busy,speakerPreparing,dictating,stopContinuation]);

  const playPrepared = useCallback((bytes: Uint8Array | null, source: AudioDiagnostic['source']) => {
    if (!enabled || !grant || !bytes || busy || dictationActive.current) return;
    pauseWake();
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
  }, [enabled, grant, busy, record,pauseWake]);

  const readAloud=useCallback((text:string)=>{
    if(!enabled||!grant||busy||chat.busy||dictationActive.current)return;
    pauseWake();
    currentSource.current='response';
    responseAudio.current=null;setResponseReady(false);
    const audio=browserAudio(record,'response');playback.current=audio;
    voiceId.current=crypto.randomUUID();const epoch=++generation.current;
    const next=new VoiceSession({...audio,
      transcription:{transcribe:async()=>{throw Error('read_aloud');}},
      response:{generate:async()=>{throw Error('read_aloud');}},
      synthesis:{synthesize:async(value,signal)=>{const bytes=await synthesize(value,'response',signal);if(!signal.aborted){cacheResponse(bytes);}return bytes;}},
    },value=>{if(generation.current===epoch)setState(value);});
    session.current=next;setActive(true);void next.speakText(text);
  },[enabled,grant,busy,chat.busy,record,synthesize,cacheResponse,pauseWake]);

  const sendText=useCallback((text:string,source:'voice'|'chat'='chat')=>{
    if(!enabled||!grant||chat.busy||dictationActive.current)return;
    pauseWake();setNoteSave(null);
    setTimings([]);session.current?.cancel();const epoch=++generation.current;voiceId.current=crypto.randomUUID();
    currentSource.current='response';
    const audio=browserAudio(record,'response');playback.current=audio;
    const next=new VoiceSession({...audio,
      transcription:{transcribe:async()=>{throw Error('text_only');}},
      response:{generate:(value,signal,onSentence,onTiming)=>generateVoiceAnswer(value,signal,onSentence,onTiming,source)},
      synthesis:{synthesize:async(value,signal)=>{const bytes=await synthesize(value,'response',signal);if(!signal.aborted){cacheResponse(bytes);}return bytes;}},
    },value=>{if(generation.current===epoch)setState(value);},{requestId:voiceId.current,onTiming:event=>{if(generation.current===epoch)recordTiming(event);},onAnswer:value=>{if(generation.current===epoch)setAnswer(value);}});
    responseAudio.current=null;setResponseReady(false);setTranscript(text);session.current=next;setActive(true);void next.respondText(text,speakResponses);
  },[enabled,grant,chat,record,synthesize,generateVoiceAnswer,speakResponses,cacheResponse,recordTiming,pauseWake]);

  const prepareDictation=useCallback(()=>{
    if(!enabled||!grant||!chat.unlocked||chat.demo||chat.busy||busy||dictationActive.current||!sttReady)return false;
    disarmWake();
    dictationActive.current=true;setDictating(true);
    return true;
  },[enabled,grant,chat.unlocked,chat.demo,chat.busy,busy,sttReady,disarmWake]);
  const releaseDictation=useCallback(()=>{dictationActive.current=false;setDictating(false);},[]);
  const transcribeForNotes=useCallback(async(wav:Uint8Array,signal:AbortSignal):Promise<string>=>{
    if(!enabled||!grant||!chat.unlocked||chat.demo)throw Error('voice_backend_unavailable');
    const response=await request('transcribe',wav,signal,crypto.randomUUID());
    const value=await response.json();
    if(typeof value.text!=='string')throw Error('transcription_invalid');
    return value.text;
  },[enabled,grant,chat.unlocked,chat.demo,request]);

  wakeActions.current = {
    transcribe:async(wav,signal,followUp)=>{const response=await request('transcribe',wav,signal,crypto.randomUUID(),followUp?inputLanguage:'en');const value=await response.json();if(typeof value.text!=='string')throw Error('transcription_invalid');return value.text;},
    command:text=>{if(isVoiceStopCommand(text))cancel();else sendText(text,'voice');},
  };
  const enrollWake=useCallback(async(testOnly=false)=>{
    if(enrollment.current||wakeEnabled||!grant||!enabled||chat.demo||chat.pendingAction||chat.busy||busy||!sttReady||dictationActive.current||decorativeRenderingPaused())return;
    const controller=new AbortController(),signal=controller.signal;
    enrollment.current=controller;
    setEnrolling(true);setWakeReason(null);setWakeStatus('requesting');
    const capture=new BrowserWakeCapture(stage=>setWakeStatus(stage));
    const timer=setTimeout(()=>controller.abort(),15000);
    let wav:Uint8Array|null=null;
    try{
      await capture.open(signal);
      wav=await capture.listen(signal,true);
      capture.close();
      if(!wav||signal.aborted)throw Error('wake_repeat');
      setWakeStatus('checking');
      const heard=await wakeActions.current!.transcribe(wav,signal);
      if(signal.aborted)return;
      if(wakeCommand(heard)!=='')throw Error('wake_repeat');
      if(testOnly){
        if(!matcher.accepts(wav))throw Error('wake_sample_mismatch');
        setLastWake(Date.now());
      }else{
        matcher.enroll(wav);setExamples(matcher.count);
      }
    }catch(e){if(!signal.aborted)setWakeReason(e instanceof Error?e.message:'wake_repeat');}
    finally{clearTimeout(timer);wav?.fill(0);capture.close();enrollment.current=null;setEnrolling(false);setWakeStatus('off');}
  },[enabled,grant,chat.demo,chat.pendingAction,chat.busy,busy,sttReady,wakeEnabled,matcher]);
  const armWake = useCallback(() => {
    if(matcher.count!==2||enrollment.current||wakeSession.current || !wakeActions.current || dictationActive.current) return;
    let lastCandidate=-Infinity;
    const next=new WakeSession(new BrowserWakeCapture(stage=>setWakeStatus(stage)),(wav,signal,followUp)=>wakeActions.current!.transcribe(wav,signal,followUp),command=>{
      wakeSession.current=null;
      nativeControl('orb');wakeActions.current?.command(command);
    },(status,reason)=>{setWakeStatus(status);if(status==='detected')setLastWake(Date.now());setWakeReason(reason??null);if(status==='error')setWakeEnabled(false);},wav=>{
      const at=performance.now();
      if(at-lastCandidate<3000||!matcher.accepts(wav))return false;
      lastCandidate=at;return true;
    });
    wakeSession.current=next;
    void next.arm().finally(()=>{if(wakeSession.current===next)wakeSession.current=null;});
  },[]);
  const toggleWake = useCallback(() => {
    if(wakeEnabled){disarmWake();return;}
    if(matcher.count!==2||enrollment.current)return;
    if(!enabled||!grant||!chat.unlocked||chat.demo||chat.pendingAction||chat.busy||busy||dictationActive.current||!sttReady||decorativeRenderingPaused()){setWakeReason('wake_unavailable');return;}
    setWakeEnabled(true);setWakeReason(null);armWake();
  },[wakeEnabled,disarmWake,enabled,grant,chat.unlocked,chat.demo,chat.pendingAction,chat.busy,busy,sttReady,armWake]);
  useEffect(()=>{
    if(!wakeEnabled||!enabled||!grant||!sttReady||chat.busy||busy||rearming||chat.pendingAction||wakeSession.current)return;
    const timer=window.setTimeout(()=>{if(!decorativeRenderingPaused()&&!wakeSession.current)armWake();},500);
    return()=>window.clearTimeout(timer);
  },[wakeEnabled,enabled,grant,sttReady,chat.busy,busy,rearming,chat.pendingAction,armWake]);

  return {retryMicrophoneCleanup:retryVerifiedMicrophoneCleanup,microphoneIssue, state, active, busy:busy||speakerPreparing||dictating||enrolling, transcript, answer, noteSave, readiness, sttReady, unavailableReason, configured, activeProvider,
    canDictate:enabled&&!!grant&&chat.unlocked&&!chat.demo&&!chat.busy&&!busy&&!dictating&&sttReady,prepareDictation,releaseDictation,transcribeForNotes,
    examples,enrolling,enrollWake,forgetWake:()=>{disarmWake();matcher.forget();setExamples(0);},
    wakeEnabled,wakeStatus,wakeReason,toggleWake,wakeSetup,setWakeSetup:(enabled:boolean)=>{setWakeSetup(enabled);if(!enabled)disarmWake();},lastWake,rearming,
    diagnostics, speakerReady, speakerPreparing, responseReady,
    playbackMode,setPlaybackMode:(value:'stable'|'balanced')=>{if(busy)return;setPlaybackMode(value);},
    inputLanguage,setInputLanguage,continuous,setContinuous:(value:boolean)=>{setContinuous(value);if(!value)stopContinuation();},
    timings,automatic,setAutomatic,silenceMs,setSilenceMs:(v:number)=>{if([800,1100,1500,2000].includes(v)){setSilenceMs(v);try{localStorage.setItem('mosaic-endpoint-silence',String(v));}catch{}}},
    speakResponses, setSpeakResponses:(v:boolean)=>{setSpeakResponses(v);try{localStorage.setItem('mosaic-speak-responses',String(v));}catch{}},
    speed, setSpeed:(v:number)=>{if(![0.75,1,1.25].includes(v))return;cancel();speakerAudio.current=null;setSpeakerReady(false);setSpeed(v);try{localStorage.setItem('mosaic-voice-speed',String(v));}catch{}},
    sendText, readAloud, prepareSpeaker, assess, start, release: () => session.current?.stopListening(), cancel, reset,
    speakResponse: () => playback.current?.resumePlayback(),
    testSpeaker: () => playPrepared(speakerAudio.current, 'speaker_test'),
    replayResponse: () => playPrepared(responseAudio.current, 'response') };
}
export type LiveVoiceController = ReturnType<typeof useVoiceLive>;
