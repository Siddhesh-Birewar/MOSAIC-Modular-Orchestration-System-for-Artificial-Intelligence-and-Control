'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useChat } from '@/components/chat/state';
import { browserAudio } from '@/lib/voice/live-audio';
import { VoiceDeferredError, VoiceDisconnectedError, VoiceSession, isVoiceStopCommand, isMicrophoneOffCommand, type VoicePorts, type VoiceState } from '@/lib/voice/session';
import { PlaybackFailure, summarizeAudio, joinAudio, type AudioDiagnostic } from '@/lib/voice/audio-diagnostics';
import {allowManualMicrophone,blockOwnedMicrophones,configureMicrophoneTransport,microphoneCleanupIssue,ownedMicrophonesReleased,retryVerifiedMicrophoneCleanup} from '@/lib/voice/microphone';
import {wakeControl,type NativeWakeStatus,type WakePreferences} from '@/lib/voice/native-wake';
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
  const grant = chat.voiceGrant();
  const recordTiming=useCallback((event:TimingEvent)=>{
    setTimings(rows=>[...rows.slice(-63),event]);
    if(grant)void fetch('/api/voice/timing',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Mosaic-Client':'i02','X-Mosaic-Session':grant},body:JSON.stringify({mode:playbackMode,event})}).catch(()=>{});
  },[grant,playbackMode]);
  const busy = ongoing.has(state.phase);
  const [wake,setWake]=useState<NativeWakeStatus|null>(null);
  const [wakeReason,setWakeReason]=useState<string|null>(null);
  const wakeAvailable=enabled && chat.desktop && chat.unlocked && !!grant && !chat.demo;
  const wakeCommandInFlight=useRef(false);
  const wakeGeneration=useRef(0);
  const wakeActivation=useRef(0);
  const wakeReady=useRef(false);
  const micBlocked=useRef(false);
  const shutdownReceipt=useRef<string|null>(null);
  const shutdownEpoch=useRef(0);
  const shutdownPending=useRef(false);
  const [microphoneStatus,setMicrophoneStatus]=useState('');
  const [micTesting,setMicTesting]=useState(false);
  const [micTestResult,setMicTestResult]=useState('');
  const wakeResponse=useRef<(() => void)|null>(null);
  const [approvedWakeReply,setApprovedWakeReply]=useState('');

  const updateWake=useCallback(async(action:string,fields:object={})=>{
    if(!wakeAvailable)return;
    const epoch=++wakeGeneration.current;
    try{
      const next=await wakeControl(grant,action,fields);
      if(wakeGeneration.current===epoch){wakeReady.current=true;setWake(next);setWakeReason(next.error);}
    }catch(error){
      if(wakeGeneration.current===epoch)setWakeReason(error instanceof Error?error.message:'wake_unavailable');
    }
  },[grant,wakeAvailable]);
  const setWakePreferences=useCallback((change:Partial<WakePreferences>)=>{
    if(wake)void updateWake('preferences',{preferences:{...wake.preferences,...change}});
  },[updateWake,wake]);
  const disarmWake=useCallback(()=>{void updateWake('disable_session');},[updateWake]);
  const cancelWakeCommand=useCallback(()=>{
    wakeResponse.current?.();
    wakeResponse.current=null;
  },[]);

  const withWakePlayback=useCallback((audio:ReturnType<typeof browserAudio>)=>{
    const play=audio.playback.play;
    return {...audio,playback:{...audio.playback,play:async(...args:Parameters<typeof play>)=>{
      if(!wakeAvailable || !wakeReady.current)return play(...args);
      await wakeControl(grant,'hold');
      try{await play(...args);}
      finally{void wakeControl(grant,'release').catch(()=>{});}
    }}};
  },[grant,wakeAvailable]);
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
    if(origin==='auth_lost'||origin==='mode_disabled')disarmWake();
    if (session.current && ongoing.has(session.current.state.phase)) record({stage:'voice_cancelled',source:currentSource.current,category:origin});
    wakeGeneration.current++;
    setApprovedWakeReply('');
    stopContinuation();
    preparation.current?.abort();
    playback.current?.playback.stop();
    session.current?.cancel();
    cancelWakeCommand();
    const id = voiceId.current;
    if (id && grant) void fetch('/api/voice/operation', { method:'POST', credentials:'same-origin',
      headers:{ 'X-Mosaic-Client':'i03', 'X-Mosaic-Session':grant,
        'X-Mosaic-Voice-Operation':'cancel', 'X-Mosaic-Voice-Session':id } }).catch(() => {});
  }, [grant, record,disarmWake,stopContinuation,cancelWakeCommand]);
  const microphoneOff=useCallback(async()=>{
    if(shutdownPending.current)return;
    shutdownReceipt.current=null;
    const epoch=++shutdownEpoch.current;
    shutdownPending.current=true;
    micBlocked.current=true;
    wakeGeneration.current++;
    blockOwnedMicrophones();
    window.dispatchEvent(new Event('mosaic-microphone-master-off'));
    cancel();
    generation.current++;
    setContinuous(false);
    setApprovedWakeReply('');
    setState({phase:'cancelled',reason:null});
    setMicrophoneStatus('Stopping microphone…');
    try{
      if(!wakeAvailable)throw Error('wake_unavailable');
      const result=await wakeControl(grant,'master_off');
      if(epoch!==shutdownEpoch.current)return;
      shutdownReceipt.current=result.shutdown_id??null;
      setWake(result);setWakeReason(null);
      if(!result.master_off_saved)throw Error('wake_profile_unavailable');
      const until=Date.now()+5000;
      let cleared=result.microphone_released;
      if(!ownedMicrophonesReleased())await retryVerifiedMicrophoneCleanup(false);
      while(epoch===shutdownEpoch.current&&(!cleared||!ownedMicrophonesReleased())&&Date.now()<until){
        await new Promise(resolve=>setTimeout(resolve,300));
        if(epoch!==shutdownEpoch.current)return;
        const status=await wakeControl(grant,'cleanup_status');
        cleared=status.microphone_released;
      }
      if(epoch!==shutdownEpoch.current)return;
      setMicrophoneStatus(cleared&&ownedMicrophonesReleased()?'Microphone off. Hey MOSAIC disabled.':
        'Hey MOSAIC disabled. Microphone release is still unconfirmed. Use Turn off microphone to check again.');
    }catch{
      if(epoch===shutdownEpoch.current)setMicrophoneStatus('Microphone stop requested. Shutdown or saved preferences could not be verified.');
    }finally{
      if(epoch===shutdownEpoch.current)shutdownPending.current=false;
    }
  },[cancel,grant,wakeAvailable]);

  const reactivateMicrophone=useCallback(async()=>{
    if(shutdownPending.current||!ownedMicrophonesReleased())return false;
    if(!micBlocked.current)return true;
    const epoch=++shutdownEpoch.current;
    try{
      if(!wakeAvailable||!shutdownReceipt.current)return false;
      const result=await wakeControl(grant,'reactivate',{response:shutdownReceipt.current});
      if(epoch!==shutdownEpoch.current||result.master_off)return false;
      wakeGeneration.current++;
      micBlocked.current=false;allowManualMicrophone();setWake(result);setMicrophoneStatus('');
      return true;
    }catch{if(epoch===shutdownEpoch.current)setMicrophoneStatus('Microphone could not be re-enabled. Check the local voice connection and microphone release.');return false;}
  },[grant,wakeAvailable]);

  const testMicrophone=useCallback(async()=>{
    if(!enabled||!grant||micBlocked.current||preparation.current||dictationActive.current
       ||busy||chat.busy||chat.pendingAction||rearming)return;
    const controller=new AbortController();
    preparation.current=controller;
    const audio=browserAudio();
    let timer:ReturnType<typeof setTimeout>|undefined;
    setMicTesting(true);
    setMicTestResult('Opening the microphone…');
    try{
      if(await audio.permission.request(controller.signal)!=='granted')throw Error('permission_denied');
      if(controller.signal.aborted)return;
      setMicTestResult('Speak normally for three seconds.');
      timer=setTimeout(()=>audio.capture.stop(),3000);
      const captured=await audio.capture.record(controller.signal);
      try{
        if(controller.signal.aborted)return;
        const detected=captured.wav.length>44&&summarizeAudio(captured.wav).peak>.004;
        setMicTestResult(detected?'Microphone signal detected. Audio discarded.':'No clear signal detected. Check the selected macOS input.');
      }finally{captured.release();}
    }catch(error){
      const reason=error instanceof Error?error.message:'';
      setMicTestResult(controller.signal.aborted?'Microphone test stopped.':reason==='microphone_busy'?
        'Another recording owns the microphone. Finish it before testing.':reason==='permission_denied'?
        'Allow microphone access in macOS before testing.':'Microphone input could not be verified.');
    }finally{
      clearTimeout(timer);
      audio.capture.cancel();
      if(preparation.current===controller)preparation.current=null;
      setMicTesting(false);
    }
  },[enabled,grant,busy,chat.busy,chat.pendingAction,rearming]);

  const reset = useCallback(() => { cancel('navigation'); generation.current++; session.current = null; playback.current = null; voiceId.current = ''; speakerAudio.current = null; responseAudio.current = null; setSpeakerReady(false); setSpeakerPreparing(false); setResponseReady(false); setNoteSave(null); setState(initial); setTranscript(''); setAnswer(''); setActive(false); }, [cancel,disarmWake]);
  useEffect(() => () => { generation.current++; preparation.current?.abort(); session.current?.cancel(); }, []);
  useEffect(()=>{
    if(!wakeAvailable)return;
    let active=true,initialized=false,polling=false,frequent=true,lastPoll=0;
    const poll=async()=>{
      if(!active||polling)return;
      polling=true;lastPoll=Date.now();
      const epoch=wakeGeneration.current;
      try{
        const data=await wakeControl(grant,initialized?'visibility':'restore',{visible:!decorativeRenderingPaused()&&document.hasFocus()});
        initialized=true;
        if(active&&epoch===wakeGeneration.current){
          wakeReady.current=true;
          frequent=data.preferences.enabled||data.microphone_active||data.phase==='stopping';
          setWake(data);setWakeReason(data.error);
          if(data.master_off&&!shutdownPending.current)shutdownReceipt.current=data.shutdown_id??null;
          if(data.master_off&&!micBlocked.current){
            micBlocked.current=true;
            blockOwnedMicrophones();
            window.dispatchEvent(new Event('mosaic-microphone-master-off'));
            stopContinuation();
            preparation.current?.abort();
            playback.current?.playback.stop();
            session.current?.cancel();
            generation.current++;
            shutdownEpoch.current++;
            setMicrophoneStatus('Hey MOSAIC disabled. Waiting for microphone release.');
          }
          if(data.master_off&&data.master_off_saved&&data.microphone_released&&
             !shutdownPending.current&&ownedMicrophonesReleased()){
            setMicrophoneStatus('Microphone off. Hey MOSAIC disabled.');
          }
          setInputLanguage(data.preferences.language);setContinuous(data.preferences.continuous);
        }
      }catch(error){
        if(active&&epoch===wakeGeneration.current)setWakeReason(error instanceof Error?error.message:'wake_unavailable');
      }finally{polling=false;}
    };
    void poll();
    const timer=setInterval(()=>{if(frequent||Date.now()-lastPoll>=5000)void poll();},1000);
    const unobserve=observeDecorativeVisibility(()=>void poll());
    window.addEventListener('mosaic-native-wake',poll);
    window.addEventListener('blur',poll);
    window.addEventListener('focus',poll);
    return()=>{
      active=false;wakeReady.current=false;clearInterval(timer);unobserve();
      window.removeEventListener('mosaic-native-wake',poll);
      window.removeEventListener('blur',poll);
      window.removeEventListener('focus',poll);
    };
  },[grant,wakeAvailable,stopContinuation]);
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

  const generateVoiceAnswer=useCallback(async(text:string,signal:AbortSignal,onSentence?:(sentence:SpeechSentence)=>Promise<void>,onTiming?:TimingSink,source:'voice'|'chat'|'wake'='voice'):Promise<string>=>{
    const answer=await chat.sendForVoice(text,signal,requestsVoiceNote(text)?undefined:onSentence,playbackMode,onTiming,voiceId.current,source);
    if(source==='wake')return answer;
    const noteAt=performance.now();
    const result=await finishSpokenNote(notesClient,text,answer,signal,chat.completedTurnId());
    if(result.status!=='not_requested')onTiming?.('notes_save',performance.now()-noteAt);
    if(result.status!=='not_requested')setNoteSave({status:result.status,storage:result.storage});
    if(signal.aborted)throw Error('cancelled');
    return result.reply;
  },[chat,notesClient,playbackMode,stopContinuation]);

  const assess = useCallback(async () => {
    if (!enabled || !grant) { setSttReady(false); setReadiness('unavailable'); setUnavailableReason('chat_locked'); return; }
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
    if (micBlocked.current || !enabled || !grant || !chat.unlocked || chat.demo || chat.busy || chat.pendingAction || preparation.current || speakerPreparing || dictationActive.current || !sttReady || session.current && ongoing.has(session.current.state.phase)) return;
    const epoch = ++generation.current;
    const id = crypto.randomUUID(); voiceId.current = id;
    setDiagnostics([]);setTimings([]); setNoteSave(null); responseAudio.current = null; setResponseReady(false);
    currentSource.current = 'response';
    const audio = browserAudio(record, 'response',{automatic:automaticOverride ?? automatic,silenceMs,onEndpoint:duration=>session.current?.recordTiming('endpoint_delay',duration)}); playback.current = audio;
    const ports: VoicePorts = {
      ...withWakePlayback(audio),
      transcription: { async transcribe(wav, signal) {
        const response = await request('transcribe', wav, signal);
        const value = await response.json();
        if (typeof value.text !== 'string') throw Error('transcription_invalid');
        if(value.validation?.accepted===false&&!isVoiceStopCommand(value.text)&&!isMicrophoneOffCommand(value.text)){
          if(generation.current===epoch)setTranscript(value.text);
          throw Error(value.validation.category==='non_speech_audio'?'no_speech':'transcription_language_mismatch');
        }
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
      { requestId:id,onMicrophoneOff:()=>void microphoneOff(),onTiming:event=>{if(generation.current===epoch)recordTiming(event);},onTranscript: value => { if (generation.current === epoch) setTranscript(value); },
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
  }, [enabled, grant, chat, sttReady, speakerPreparing, request, record, synthesize, generateVoiceAnswer, cacheResponse, recordTiming, speakResponses,automatic,silenceMs,withWakePlayback,continuous,stopContinuation,microphoneOff]);
  restartListening.current = () => start(true);
  useEffect(()=>{
    if(!rearming || chat.busy || chat.pendingAction || busy || speakerPreparing || dictating||micTesting) return;
    const timer=setTimeout(()=>{
      nextListen.current=null;
      if(!continuing.current||decorativeRenderingPaused()){stopContinuation();return;}
      setRearming(false);
      restartListening.current();
    },250);
    nextListen.current=timer;
    return()=>{clearTimeout(timer);if(nextListen.current===timer)nextListen.current=null;};
  },[rearming,chat.busy,chat.pendingAction,busy,speakerPreparing,dictating,micTesting,stopContinuation]);

  const playPrepared = useCallback((bytes: Uint8Array | null, source: AudioDiagnostic['source']) => {
    if (!enabled || !grant || !bytes || busy || dictationActive.current) return;
    currentSource.current = source;
    const audio = browserAudio(record, source); playback.current = audio;
    const ports: VoicePorts = { ...withWakePlayback(audio),
      transcription:{transcribe:async()=>{throw Error('playback_only');}},
      response:{generate:async()=>{throw Error('playback_only');}},
      synthesis:{synthesize:async()=>{throw Error('playback_only');}},
    };
    const epoch = ++generation.current;
    const next = new VoiceSession(ports, value => { if (generation.current === epoch) setState(value); });
    session.current = next; setActive(true);
    void next.playPrepared(bytes);
  }, [enabled, grant, busy, record,withWakePlayback]);

  const readAloud=useCallback((text:string)=>{
    if(!enabled||!grant||busy||chat.busy||dictationActive.current)return;
    currentSource.current='response';
    responseAudio.current=null;setResponseReady(false);
    const audio=browserAudio(record,'response');playback.current=audio;
    voiceId.current=crypto.randomUUID();const epoch=++generation.current;
    const next=new VoiceSession({...withWakePlayback(audio),
      transcription:{transcribe:async()=>{throw Error('read_aloud');}},
      response:{generate:async()=>{throw Error('read_aloud');}},
      synthesis:{synthesize:async(value,signal)=>{const bytes=await synthesize(value,'response',signal);if(!signal.aborted){cacheResponse(bytes);}return bytes;}},
    },value=>{if(generation.current===epoch)setState(value);});
    session.current=next;setActive(true);void next.speakText(text);
  },[enabled,grant,busy,chat.busy,record,synthesize,cacheResponse,withWakePlayback]);

  useEffect(()=>{
    const received=(event:Event)=>setApprovedWakeReply(String((event as CustomEvent).detail||''));
    window.addEventListener('mosaic-wake-action-result',received);
    return()=>window.removeEventListener('mosaic-wake-action-result',received);
  },[]);
  useEffect(()=>{
    if(!approvedWakeReply||chat.busy||busy)return;
    setApprovedWakeReply('');
    if(speakResponses&&wakeAvailable)readAloud(approvedWakeReply);
  },[approvedWakeReply,chat.busy,busy,speakResponses,wakeAvailable,readAloud]);

  const sendText=useCallback((text:string,source:'voice'|'chat'|'wake'='chat')=>{
    if(!enabled||!grant||chat.busy||dictationActive.current||preparation.current)return;
    setNoteSave(null);
    setTimings([]);session.current?.cancel();const epoch=++generation.current;voiceId.current=crypto.randomUUID();
    currentSource.current='response';
    const audio=browserAudio(record,'response');playback.current=audio;
    const next=new VoiceSession({...withWakePlayback(audio),
      transcription:{transcribe:async()=>{throw Error('text_only');}},
      response:{generate:(value,signal,onSentence,onTiming)=>generateVoiceAnswer(value,signal,onSentence,onTiming,source)},
      synthesis:{synthesize:async(value,signal)=>{const bytes=await synthesize(value,'response',signal);if(!signal.aborted){cacheResponse(bytes);}return bytes;}},
    },value=>{if(generation.current===epoch)setState(value);},{requestId:voiceId.current,onTiming:event=>{if(generation.current===epoch)recordTiming(event);},onAnswer:value=>{if(generation.current===epoch)setAnswer(value);}});
    responseAudio.current=null;setResponseReady(false);setTranscript(text);session.current=next;setActive(true);return next.respondText(text,speakResponses);
  },[enabled,grant,chat,record,synthesize,generateVoiceAnswer,speakResponses,cacheResponse,recordTiming,withWakePlayback]);

  const prepareDictation=useCallback(()=>{
    if(micBlocked.current||preparation.current||!enabled||!grant||!chat.unlocked||chat.demo||chat.busy||busy||dictationActive.current||!sttReady)return false;
    dictationActive.current=true;setDictating(true);
    return true;
  },[enabled,grant,chat.unlocked,chat.demo,chat.busy,busy,sttReady]);
  const releaseDictation=useCallback(()=>{dictationActive.current=false;setDictating(false);},[]);
  const transcribeForNotes=useCallback(async(wav:Uint8Array,signal:AbortSignal):Promise<string>=>{
    if(!enabled||!grant||!chat.unlocked||chat.demo)throw Error('voice_backend_unavailable');
    const response=await request('transcribe',wav,signal,crypto.randomUUID());
    const value=await response.json();
    if(typeof value.text!=='string')throw Error('transcription_invalid');
    return value.text;
  },[enabled,grant,chat.unlocked,chat.demo,request]);

  useEffect(()=>{
    if(!wake||!wakeAvailable||wake.activation===wakeActivation.current)return;
    wakeActivation.current=wake.activation;
    if(wake.preferences.sound&&wake.last_detected&&Date.now()/1000-wake.last_detected<3){
      try{
        const context=new AudioContext();
        const tone=context.createOscillator(),volume=context.createGain();
        const finish=context.currentTime+.075;
        tone.frequency.value=660;volume.gain.setValueAtTime(.025,context.currentTime);
        volume.gain.exponentialRampToValueAtTime(.001,finish);
        tone.connect(volume).connect(context.destination);
        tone.start();tone.stop(finish);
        tone.onended=()=>{void context.close();};
        if(context.state==='suspended')void context.close().catch(()=>{});
      }catch{/* Voice capture remains available if the WebView blocks audio. */}
    }
  },[wake,wakeAvailable]);
  useEffect(()=>{
    if(micBlocked.current||!wake?.command_ready||!wakeAvailable||wakeCommandInFlight.current)return;
    if(!wake.shutdown_ready&&(chat.busy||chat.pendingAction||busy||dictating))return;
    wakeCommandInFlight.current=true;
    const epoch=wakeGeneration.current;
    void (async()=>{
      let receipt:string|undefined;
      try{
        const ready=await wakeControl(grant,wake.shutdown_ready?'take_shutdown':'take');
        receipt=ready.response;
        if(!ready.command||!receipt||wakeGeneration.current!==epoch)return;
        const complete=()=>{void wakeControl(grant,'done',{response:receipt}).catch(()=>{});};
        wakeResponse.current=complete;
        if(isMicrophoneOffCommand(ready.command)){
          await microphoneOff();
        }else if(isVoiceStopCommand(ready.command)){
          cancel();
        }else{
          const isResponding=()=>wakeResponse.current!==null;
          const result=await sendText(ready.command,'wake');
          if(result?.phase==='idle'&&ready.preferences.continuous&&isResponding()){
            continuing.current=true;setRearming(true);
          }
        }
      }catch(error){
        setWakeReason(error instanceof Error?error.message:'wake_unavailable');
      }finally{
        if(receipt)void wakeControl(grant,'done',{response:receipt}).catch(()=>{});
        wakeResponse.current=null;wakeCommandInFlight.current=false;
      }
    })();
  },[wake,wakeAvailable,grant,chat.busy,chat.pendingAction,busy,dictating,sendText,cancel,microphoneOff]);

  return {retryMicrophoneCleanup:retryVerifiedMicrophoneCleanup,microphoneIssue, state, active, busy:busy||micTesting||speakerPreparing||dictating||wake?.phase==='training'||wake?.phase==='testing', transcript, answer, noteSave, readiness, sttReady, unavailableReason, configured, activeProvider,
    microphoneOff,microphoneStatus,reactivateMicrophone,testMicrophone,micTesting,micTestResult,
    useOnDemandActivation:()=>{
      cancel();
      setContinuous(false);
      setWakePreferences({enabled:false,continuous:false});
    },
    canDictate:!wake?.master_off&&!micTesting&&enabled&&!!grant&&chat.unlocked&&!chat.demo&&!chat.busy&&!busy&&!dictating&&sttReady,prepareDictation,releaseDictation,transcribeForNotes,
    wake,wakeAvailable,wakeEnabled:wake?.preferences.enabled??false,wakeStatus:wake?.phase??'disabled',
    wakeReason,updateWake,setWakePreferences: (change:Partial<WakePreferences>)=>{if(change.enabled===false&&wakeCommandInFlight.current)cancel();setWakePreferences(change);},rearming,
    diagnostics, speakerReady, speakerPreparing, responseReady,
    playbackMode,setPlaybackMode:(value:'stable'|'balanced')=>{if(busy)return;setPlaybackMode(value);},
    inputLanguage,chooseInputLanguage:(value:'en'|'hi'|'auto')=>{setInputLanguage(value);setWakePreferences({language:value});},
    continuous,setContinuous:(value:boolean)=>{setContinuous(value);setWakePreferences({continuous:value});if(!value)stopContinuation();},
    timings,automatic,setAutomatic,silenceMs,setSilenceMs:(v:number)=>{if([800,1100,1500,2000].includes(v)){setSilenceMs(v);try{localStorage.setItem('mosaic-endpoint-silence',String(v));}catch{}}},
    speakResponses, setSpeakResponses:(v:boolean)=>{setSpeakResponses(v);try{localStorage.setItem('mosaic-speak-responses',String(v));}catch{}},
    speed, setSpeed:(v:number)=>{if(![0.75,1,1.25].includes(v))return;cancel();speakerAudio.current=null;setSpeakerReady(false);setSpeed(v);try{localStorage.setItem('mosaic-voice-speed',String(v));}catch{}},
    sendText, readAloud, prepareSpeaker, assess, start:(automaticOverride?:boolean)=>{
      if(!micBlocked.current){start(automaticOverride);return;}
      void reactivateMicrophone().then(allowed=>{if(allowed)start(automaticOverride);});
    }, release: () => session.current?.stopListening(), cancel, reset,
    speakResponse: () => playback.current?.resumePlayback(),
    testSpeaker: () => playPrepared(speakerAudio.current, 'speaker_test'),
    replayResponse: () => playPrepared(responseAudio.current, 'response') };
}
export type LiveVoiceController = ReturnType<typeof useVoiceLive>;
