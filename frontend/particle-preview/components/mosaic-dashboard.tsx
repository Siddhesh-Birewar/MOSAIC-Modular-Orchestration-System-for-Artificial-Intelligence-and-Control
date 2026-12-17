'use client'

import { useNativeAssistant, nativeControl, nativeDragControl } from '@/lib/native-assistant'
import {ShortcutsWorkspace} from '@/components/shortcuts-workspace';
import {shortcutFeedbackEvent} from '@/lib/shortcut-binding';
import {useSavedShortcuts} from '@/lib/shortcuts';
import { useChat } from '@/components/chat/state'
import {ModelChoice} from '@/components/chat/model-choice'
import { RealChatScreen } from '@/components/chat/view'
import { FocusConversation } from '@/components/chat/focus-conversation'

import { useConnection, BackendWorkspace } from '@/components/integration/connection'

import { memo, useCallback, useEffect, useEffectEvent, useRef, useState, type Dispatch, type FormEvent, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type SetStateAction } from 'react'
import {
  Activity,
  ArrowUp,
  ArrowUpRight,
  AudioLines,
  Bell,
  BookOpen,
  Bot,
  BrainCircuit,
  Check,
  ChevronDown,
  ChevronRight,
  Clock3,
  Command,
  Cpu,
  CalendarDays,
  FileText,
  FolderKanban,
  Gauge,
  GraduationCap,
  Headphones,
  Home,
  Library,
  Mic,
  MoreHorizontal,
  PanelLeftClose,
  Paperclip,
  Plug,
  Plus,
  Search,
  Shield,
  Settings2,
  ShieldCheck,
  Sparkles,
  SquarePen,
  Workflow,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { PinkParticlePresence } from '@/components/pink-particle-presence'
import { SilverParticleHalo, useSilverParticleSettings, type SilverParticleSettings } from '@/components/silver-particle-halo'
import { useExperience } from '@/components/experience'
import { HomeAgenda } from '@/components/home-agenda'
import { WorkspaceHeader } from '@/components/workspace-ui'
import { APPEARANCE_KEY, DEFAULT_APPEARANCE, readWorkspaceAppearance, type WorkspaceAppearance } from '@/lib/workspace-appearance'
import { SettingsWorkspace } from '@/components/settings-workspace'
import { microphoneLabel } from './voice/live-panel'
import { CaptureWorkspace } from './capture-recovery'
import { StudyAgenda } from './study-agenda'
import { ConnectedCollection } from '@/components/connected-collection'
import { FeatureWorkspace, type FeatureSection } from '@/components/feature-workspace'
import { useVoiceFixture } from '@/components/voice/use-voice-fixture'
import { useVoiceLive } from '@/components/voice/use-voice-live'
import { voicePresence } from '@/lib/voice/session'
import { ProductivityWorkspace, type NoteEditorDraft } from '@/components/productivity-workspace'
import { decorativeRenderingPaused, observeDecorativeVisibility } from '@/lib/native-lifecycle'

type SectionId =
  | 'music'
  | 'overview'
  | 'chat'
  | 'capture'
  | 'projects'
  | 'notes'
  | 'learning'
  | 'memory'
  | 'knowledge'
  | 'tasks'
  | 'calendar'
  | 'documents'
  | 'shortcuts'
  | 'automations'
  | 'plugins'
  | 'models'
  | 'resources'
  | 'voice'
  | 'activity'
  | 'settings'
  | 'privacy'

type AssistantState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'executing' | 'approval' | 'sleeping'
type Mode = 'overview' | 'chat' | 'work' | 'focus'
type GraphicsMode = 'cinematic' | 'balanced' | 'efficiency'
type AdaptiveTier = 'high' | 'balanced' | 'lightweight'

const ADAPTIVE_SCALE: Record<AdaptiveTier, number> = { high: 1, balanced: 0.84, lightweight: 0.68 }

function useAdaptiveQuality(enabled: boolean): { scale: number; tier: AdaptiveTier } {
  const [tier, setTier] = useState<AdaptiveTier>('high')
  const tierRef = useRef<AdaptiveTier>('high')

  useEffect(() => {
    if (!enabled) {
      tierRef.current = 'high'
      setTier('high')
      return
    }
    let frame = 0
    let last = 0
    let samples: number[] = []
    let pressureWindows = 0
    let headroomWindows = 0
    const start = () => { if (!frame && !decorativeRenderingPaused()) frame = requestAnimationFrame(sample) }
    const sample = (now: number) => {
      frame = 0
      if (decorativeRenderingPaused()) { last = 0; return }
      if (last) samples.push(now - last)
      last = now
      if (samples.length >= 90) {
        samples.sort((a, b) => a - b)
        const p95 = samples[Math.floor(samples.length * 0.95)] ?? 0
        samples = []
        if (p95 > 24) {
          pressureWindows += 1
          headroomWindows = 0
          if (pressureWindows >= 2 && tierRef.current !== 'lightweight') {
            const next: AdaptiveTier = tierRef.current === 'high' ? 'balanced' : 'lightweight'
            tierRef.current = next
            setTier(next)
            pressureWindows = 0
          }
        } else if (p95 < 18.5) {
          headroomWindows += 1
          pressureWindows = 0
          if (headroomWindows >= 4 && tierRef.current !== 'high') {
            const next: AdaptiveTier = tierRef.current === 'lightweight' ? 'balanced' : 'high'
            tierRef.current = next
            setTier(next)
            headroomWindows = 0
          }
        } else {
          pressureWindows = 0
          headroomWindows = 0
        }
      }
      frame = requestAnimationFrame(sample)
    }
    const onVisibility = () => {
      if (decorativeRenderingPaused()) { cancelAnimationFrame(frame); frame = 0; last = 0 }
      else start()
    }
    const disposeVisibility = observeDecorativeVisibility(onVisibility)
    start()
    return () => { cancelAnimationFrame(frame); disposeVisibility() }
  }, [enabled])

  return { scale: enabled ? ADAPTIVE_SCALE[tier] : 1, tier: enabled ? tier : 'high' }
}

type MicrophoneSession = {
  stream: MediaStream
  context: AudioContext
  analyser: AnalyserNode
  samples: Uint8Array
}

const navGroups: { title: string; items: { id: SectionId; label: string; icon: LucideIcon }[] }[] = [{title:'Workspace',items:[
 {id:'overview',label:'Home',icon:Home},{id:'chat',label:'Chat',icon:AudioLines},{id:'notes',label:'Notes',icon:FileText},
 {id:'learning',label:'Learning',icon:GraduationCap},{id:'calendar',label:'Agenda',icon:CalendarDays},
 {id:'tasks',label:'Tasks',icon:Check},{id:'capture',label:'Capture',icon:Mic},{id:'knowledge',label:'Library',icon:Library},
 {id:'memory',label:'Memory',icon:BrainCircuit},{id:'projects',label:'Projects',icon:FolderKanban},
 {id:'shortcuts',label:'Shortcuts',icon:Zap},{id:'automations',label:'Automations',icon:Workflow},{id:'plugins',label:'Plugins',icon:Plug},{id:'music',label:'Music',icon:AudioLines},{id:'voice',label:'Voice',icon:Headphones},{id:'settings',label:'Settings',icon:Settings2},
]}]

const stateOrder: AssistantState[] = ['idle', 'listening', 'thinking', 'speaking', 'executing', 'approval', 'sleeping']
const stateLabels: Record<AssistantState, string> = {
  idle: 'Standing by',
  listening: 'Listening',
  thinking: 'Thinking',
  speaking: 'Speaking',
  executing: 'Working',
  approval: 'Awaiting approval',
  sleeping: 'Sleeping',
}
const stateDescriptions: Record<AssistantState, string> = {
  idle: 'Here when you need me.',
  listening: 'I’m focused on your voice.',
  thinking: 'Putting the pieces together.',
  speaking: 'Sharing what I found.',
  executing: 'Moving your work forward.',
  approval: 'Your confirmation is needed.',
  sleeping: 'I’ll be here when you return.',
}
const featureSections: FeatureSection[] = ['capture', 'calendar', 'documents', 'automations', 'models', 'resources', 'privacy', 'memory', 'knowledge', 'plugins', 'voice', 'activity']

function isFeatureSection(section: SectionId): section is FeatureSection {
  return featureSections.includes(section as FeatureSection)
}

const MemoPresence = memo(PinkParticlePresence)
const MemoHalo = memo(SilverParticleHalo)
export function MosaicDashboard({ liveVoice = false }: { liveVoice?: boolean }) {
  const chat = useChat()
  useSavedShortcuts()
  const native=useNativeAssistant()
  useEffect(()=>{
    if(native.available && chat.desktop && chat.unlocked)
      window.location.href='mosaic-assistant://control/ready'
  },[native.available, chat.desktop, chat.unlocked])
  const {developer}=useExperience()
  const toggleOrbMode = useCallback(() => setOrbMode(v => !v), [])
  const presenceLabel = ({ idle: 'Standing by', queued:'Waiting for local AI', thinking: 'Thinking', responding: 'Responding', approval: 'Approval needed', deferred: 'Resource deferred', cancelled: 'Cancelled', error: 'Request failed', disconnected: 'Disconnected' } as const)[chat.phase]
  const connection = useConnection()
  const backend = connection.snapshot
  const connectionLabel = connection.mode === 'demo' ? 'DEMO / PREVIEW' : connection.pending && !backend ? 'CONNECTING' : backend?.health.ok ? 'LOCAL BACKEND' : 'DISCONNECTED'
  const [appearance, setAppearance] = useState<WorkspaceAppearance>(DEFAULT_APPEARANCE)
  const [textSize,setTextSize]=useState<'standard'|'large'>('standard');
  const [settingsCategory,setSettingsCategory]=useState<'general'|'models'>('general');
  useEffect(()=>{
    try {
      if (localStorage.getItem('mosaic-workspace-text-size') === 'large') setTextSize('large')
      setAppearance(readWorkspaceAppearance(localStorage.getItem(APPEARANCE_KEY)))
    } catch {}
  },[]);
  function chooseTextSize(size:'standard'|'large'){
    setTextSize(size);
    try{localStorage.setItem('mosaic-workspace-text-size',size);}catch{}
  }
  function chooseAppearance(value: WorkspaceAppearance) {
    setAppearance(value)
    try { localStorage.setItem(APPEARANCE_KEY, JSON.stringify(value)) } catch {}
  }
  const [activeSection, setActiveSection] = useState<SectionId>('overview')
  const [mode, setMode] = useState<Mode>('overview')
  const [baseAssistantState, setBaseAssistantState] = useState<AssistantState>('idle')
  const voiceFixture = useVoiceFixture()
  const voiceLive = useVoiceLive(liveVoice)
  const activate=useEffectEvent(()=>{
      if(!liveVoice||!chat.unlocked||chat.demo){showNotice('Voice requires an unlocked native session.');return;}
      if(chat.pendingAction){showNotice('Resolve the pending approval before starting voice.');return;}
      if(voiceLive.busy||voiceLive.rearming){voiceLive.cancel();showNotice('Voice stopped.');return;}
      if(chat.busy){showNotice('Finish the current Chat request before starting voice.');return;}
      if(!voiceLive.sttReady){void voiceLive.assess();showNotice('Voice shortcut detected. Check microphone readiness in Voice.');return;}
      showNotice('Voice shortcut detected.');
      voiceLive.start(true);
  });
  const fallback=useEffectEvent((event:KeyboardEvent)=>{
      if(native.globalVoiceKey!==false||!native.available||event.repeat||event.isComposing||
         event.defaultPrevented||event.code!=='Space'||!event.metaKey||!event.shiftKey||event.ctrlKey||event.altKey)return;
      const target=event.target;
      if(target instanceof Element&&target.closest('[data-shortcut-capture]'))return;
      event.preventDefault();nativeControl('listen');
  });
  const stop=useEffectEvent(()=>voiceLive.cancel('navigation'));
  useEffect(()=>{
    window.addEventListener('mosaic-native-listen',activate);
    window.addEventListener('mosaic-native-stop',stop);
    window.addEventListener('keydown',fallback);
    return()=>{
      window.removeEventListener('mosaic-native-listen',activate);
      window.removeEventListener('mosaic-native-stop',stop);
      window.removeEventListener('keydown',fallback);
    };
  },[]);
  const assistantState: AssistantState = liveVoice && voiceLive.busy ? voicePresence(voiceLive.state).assistant : liveVoice && voiceLive.wakeEnabled && ['armed','listening','checking','command_ready'].includes(voiceLive.wakeStatus) ? 'listening' : liveVoice && voiceLive.active ? voicePresence(voiceLive.state).assistant : voiceFixture.active ? voicePresence(voiceFixture.state).assistant : baseAssistantState
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true)
  const [presenceExpanded, setPresenceExpanded] = useState(true)
  const [orbMode, setOrbMode] = useState(false)
  const silhouetteCanvasRef = useRef<HTMLCanvasElement>(null)
  const [graphicsMode, setGraphicsMode] = useState<GraphicsMode>('balanced')
  const [renderPreferencesLoaded,setRenderPreferencesLoaded]=useState(false)
  const [adaptiveQualityEnabled, setAdaptiveQualityEnabled] = useState(true)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [particleSettings, setParticleSettings, restoreParticleDefaults] = useSilverParticleSettings()
  const [microphoneActive, setMicrophoneActive] = useState(false)
  const [drafts, setDrafts] = useState({ live: '', demo: '' })
  const message = drafts[connection.mode]
  const setMessage = useCallback((value: SetStateAction<string>) => {
    setDrafts(current => ({ ...current, [connection.mode]: typeof value === 'function' ? value(current[connection.mode]) : value }))
  }, [connection.mode])

  const [notice, setNotice] = useState('')
  const noticeTimer=useRef<number|null>(null)
  useEffect(()=>()=>{if(noticeTimer.current!==null)window.clearTimeout(noticeTimer.current)},[])
  const [shortcutNotice, setShortcutNotice] = useState('')
  useEffect(()=>{
    let timeout: ReturnType<typeof setTimeout>;
    const handler=(event:Event)=>{
      clearTimeout(timeout);
      setShortcutNotice(String((event as CustomEvent).detail));
      timeout=setTimeout(()=>setShortcutNotice(''),6000);
    };
    window.addEventListener(shortcutFeedbackEvent,handler);
    return()=>{clearTimeout(timeout);window.removeEventListener(shortcutFeedbackEvent,handler);};
  },[])
  const microphoneLevelRef = useRef(0)
  const microphoneSessionRef = useRef<MicrophoneSession | null>(null)
  const microphoneFrameRef = useRef<number | null>(null)
  const microphoneRequestRef = useRef(0)
  useEffect(()=>{
    try{
      const saved=JSON.parse(localStorage.getItem('mosaic-graphics')||'{}')
      if(['balanced','efficiency','cinematic'].includes(saved.mode))setGraphicsMode(saved.mode)
      if(typeof saved.adaptive==='boolean')setAdaptiveQualityEnabled(saved.adaptive)
    }catch{}
    setRenderPreferencesLoaded(true)
  },[])
  useEffect(()=>{
    if(renderPreferencesLoaded)try{localStorage.setItem('mosaic-graphics',JSON.stringify({mode:graphicsMode,adaptive:adaptiveQualityEnabled}))}catch{}
  },[graphicsMode,adaptiveQualityEnabled,renderPreferencesLoaded])
  const adaptiveQuality = useAdaptiveQuality(adaptiveQualityEnabled)

  const stopMicrophone = useCallback(() => {
    microphoneRequestRef.current += 1
    if (microphoneFrameRef.current !== null) cancelAnimationFrame(microphoneFrameRef.current)
    microphoneFrameRef.current = null
    microphoneSessionRef.current?.stream.getTracks().forEach((track) => track.stop())
    if (microphoneSessionRef.current?.context.state !== 'closed') void microphoneSessionRef.current?.context.close()
    microphoneSessionRef.current = null
    microphoneLevelRef.current = 0
    setMicrophoneActive(false)
  }, [])

  useEffect(()=>{
    window.addEventListener('mosaic-microphone-master-off',stopMicrophone);
    return()=>window.removeEventListener('mosaic-microphone-master-off',stopMicrophone);
  },[stopMicrophone]);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(preference.matches)
    const updatePreference = () => setReducedMotion(preference.matches)
    preference.addEventListener('change', updatePreference)
    return () => preference.removeEventListener('change', updatePreference)
  }, [])

  useEffect(() => {
    const handleShortcut = (event: globalThis.KeyboardEvent) => {
      if (event.isComposing || (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]'))) return
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        if(mode==='work'){
          selectSection('chat')
          requestAnimationFrame(()=>document.getElementById('mosaic-composer')?.focus())
        }else document.getElementById(mode === 'focus' ? 'focus-composer' : 'mosaic-composer')?.focus()
      }
      if (event.key === 'Escape' && !sidebarCollapsed) setSidebarCollapsed(true)
    }
    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [sidebarCollapsed, mode])

  useEffect(() => () => {
    if (microphoneFrameRef.current !== null) cancelAnimationFrame(microphoneFrameRef.current)
    microphoneSessionRef.current?.stream.getTracks().forEach((track) => track.stop())
    if (microphoneSessionRef.current?.context.state !== 'closed') void microphoneSessionRef.current?.context.close()
  }, [])

  const notesDraft=useRef<NoteEditorDraft|null>(null);
  useEffect(()=>{if(!chat.unlocked||chat.demo)notesDraft.current=null;},[chat.unlocked,chat.demo]);
  const [localSource,setLocalSource]=useState<{kind:'notes'|'capture';id:string}|null>(null);
  useEffect(()=>{
    const open=(event:Event)=>{
      const source=(event as CustomEvent<{kind:'notes'|'capture';id:string}>).detail;
      if(source&&['notes','capture'].includes(source.kind)&&/^[a-f0-9-]{36}$/i.test(source.id)){
        setLocalSource(source);selectSection(source.kind);
      }
    };
    window.addEventListener('mosaic-open-local-source',open);
    return()=>window.removeEventListener('mosaic-open-local-source',open);
  });
  function selectSection(section: SectionId) {
    if (section !== 'voice' && voiceFixture.active) voiceFixture.reset()
    if (section !== 'chat' && section !== 'settings' && voiceLive.busy) voiceLive.cancel('navigation')
    if (assistantState === 'listening') {
      stopMicrophone()
      setBaseAssistantState('idle')
    }
    setActiveSection(section)
    if (section === 'overview') setMode('overview')
    else if (section === 'chat') setMode('chat')
    else setMode('work')
  }

  function returnFromFocus() {
    setMode(activeSection === 'overview' ? 'overview' : activeSection === 'chat' ? 'chat' : 'work')
  }

  function submitMessage(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault()
    const text = message.trim()
    if (!text || chat.busy || chat.pendingAction || voiceLive.busy) return
    setMessage('')
    if (liveVoice && !chat.demo && chat.unlocked) voiceLive.sendText(text); else void chat.send(text)
  }

  function handleComposerKeyDown(event: ReactKeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && event.keyCode !== 229) {
      event.preventDefault()
      submitMessage()
    }
  }

  function nextAssistantState() {
    if (connection.mode === 'live' || voiceFixture.active || voiceLive.busy) return

    if (assistantState === 'listening') stopMicrophone()
    const nextIndex = (stateOrder.indexOf(assistantState) + 1) % stateOrder.length
    setBaseAssistantState(stateOrder[nextIndex])
  }

  async function toggleMicrophone() {
    if(!liveVoice){showNotice('Voice is unavailable in this session.');return}
    if(chat.pendingAction){showNotice('Resolve the pending action approval before starting voice.');return}
    if(voiceLive.state.phase==='listening')voiceLive.release();
    else if(voiceLive.busy)voiceLive.cancel();
    else if(voiceLive.sttReady)voiceLive.start();
    else {await voiceLive.assess();showNotice('Check voice readiness in Settings.')}
  }

  function showNotice(text: string) {
    setNotice(text)
    if(noticeTimer.current!==null)window.clearTimeout(noticeTimer.current)
    noticeTimer.current=window.setTimeout(() => setNotice(''), 2400)
  }

  const activeLabel = navGroups.flatMap((group) => group.items).find((item) => item.id === activeSection)?.label ?? 'Overview'
  useEffect(() => {
    setBaseAssistantState(chat.phase === 'thinking' || chat.phase === 'responding' ? 'thinking' : chat.phase === 'deferred' || chat.phase === 'error' ? 'approval' : chat.phase === 'disconnected' ? 'sleeping' : 'idle')
  }, [chat.phase])
  const presenceNote = liveVoice && voiceLive.wake?.microphone_active && !voiceLive.busy ? 'HEY MOSAIC · MICROPHONE ACTIVE' : liveVoice && voiceLive.active ? 'I03 LIVE VOICE · OWNER CONTROLLED' : voiceFixture.active ? 'I03 FIXTURE ONLY · NO MICROPHONE OR AUDIO' : assistantState === 'speaking'
    ? 'SPEECH CUES NOT CONNECTED · NO AUDIO SYNC'
    : assistantState === 'listening'
      ? microphoneActive ? 'MIC LEVEL · LOCAL ONLY · NOT RECORDED' : 'LISTENING MOTION · MICROPHONE OFF'
      : assistantState === 'thinking'
        ? 'PROCEDURAL THINKING MOTION'
        : 'PINK PARTICLE FACE · LOCAL PROCEDURAL RENDER'
  const wakeLabels:Record<string,string> = {
    off:'Ready', requesting:'Starting microphone', armed:'Listening for Hey MOSAIC',
    sampling:'Mic samples arriving', speech:'Speech detected · pause to send',
    checking:'Checking wake phrase', detected:'Hey MOSAIC heard', error:'Wake stopped',
    starting:'Starting wake microphone', listening:'Listening for your command', paused:'Wake microphone paused',
    audio_paused:'Waiting for shared microphone', responding:'Responding', disabled:'Disarmed', command_ready:'Wake command ready',
  }
  const wakeStage=wakeLabels[voiceLive.wakeStatus]||voiceLive.wakeStatus.replaceAll('_',' ')
  const wakeIssue = voiceLive.wakeReason === 'resource_deferred' ? 'Wake stopped: memory protection deferred transcription.'
    : voiceLive.wakeReason === 'wake_audio_inactive' ? 'Wake stopped: no microphone samples reached the app.'
    : voiceLive.wakeReason === 'permission_denied' ? 'Wake stopped: microphone permission denied.'
    : voiceLive.wakeReason === 'voice_backend_unavailable' ? 'Wake stopped: local voice service unavailable.'
    : voiceLive.wakeReason ? 'Wake stopped: local voice check failed. Open Voice settings.' : null

  const workspaceMode=mode==='chat'||mode==='work';
  const ambientOnly=workspaceMode&&!native.floating;
  const chatComposer=<Composer message={message} setMessage={setMessage} onSubmit={submitMessage}
    onKeyDown={handleComposerKeyDown} onMic={()=>void toggleMicrophone()} onAttachment={()=>{}} variant="chat"/>;
  const focusCommandInput=()=>{
    if(workspaceMode&&mode!=='chat'){
      selectSection('chat');
      requestAnimationFrame(()=>document.getElementById('mosaic-composer')?.focus());
    }else document.getElementById(mode==='focus'?'focus-composer':'mosaic-composer')?.focus();
  };

  return (
    <main data-ambient={appearance.ambient ? "on" : "off"} data-blur={appearance.blur} data-glass={appearance.glass} data-accent={appearance.accent} data-text-size={textSize} data-workspace={activeSection} data-render-tier={graphicsMode === 'efficiency' ? 'lightweight' : adaptiveQuality.tier} className={`mosaic-app ${ambientOnly?'workspace-mode':''} ${native.floating ? 'is-floating' : ''} ${developer ? 'developer-experience' : 'personal-experience'} ${sidebarCollapsed ? 'sidebar-is-collapsed' : ''} ${presenceExpanded ? 'presence-expanded' : 'presence-compact'} ${orbMode ? 'orb-mode' : ''} mode-${mode} ${reducedMotion ? 'reduced-motion' : ''}`}>
      <div className="ambient-stage" inert={ambientOnly} aria-hidden={ambientOnly||undefined}>
      <aside className={`presence-zone state-${assistantState} ${orbMode ? 'is-orb-mode' : ''}`} aria-label="MOSAIC particle presence">
        <MemoPresence state={assistantState} graphicsMode={graphicsMode} adaptiveScale={adaptiveQuality.scale*(ambientOnly ? .66 : 1)} reducedMotion={reducedMotion} microphoneLevelRef={microphoneLevelRef} silhouetteCanvasRef={silhouetteCanvasRef} orbMode={native.floating || orbMode} onToggleOrbMode={toggleOrbMode} />
        <div className="presence-atmosphere" aria-hidden="true" />
        <div className="presence-caption">
          <div className="presence-wordmark"><span className="brand-mark" aria-hidden="true"><span /><span /><span /><span /></span><span>MOSAIC</span></div>
          <button className={`presence-state-control state-${assistantState}`} type="button" onClick={nextAssistantState} aria-label={`MOSAIC is ${voiceFixture.active || voiceLive.active ? stateLabels[assistantState] : presenceLabel}. Change presence state`}>
            <span className="state-indicator" />{voiceFixture.active || voiceLive.active ? stateLabels[assistantState] : presenceLabel}<ChevronDown />
          </button>
          {developer && <span className="presence-note">{presenceNote}</span>}
        </div>
        <button className="presence-size-toggle" type="button" onClick={() => setPresenceExpanded((expanded) => !expanded)} aria-label={presenceExpanded ? 'Make the particle presence smaller' : 'Restore the full-size particle presence'}>
          {presenceExpanded ? 'MINIMIZE PRESENCE' : 'RESTORE PRESENCE'}<ArrowUpRight />
        </button>
      </aside>
      <MemoHalo settings={particleSettings} systemReducedMotion={reducedMotion} adaptiveScale={Math.min(adaptiveQuality.scale, graphicsMode === 'efficiency' ? 0.68 : 1)} silhouetteCanvasRef={silhouetteCanvasRef} />

      </div>
      <aside className="sidebar" aria-label="Main navigation">
        <div className="brand-row">
          <a className="brand-lockup" href="#overview" onClick={(event) => { event.preventDefault(); selectSection('overview') }} aria-label="MOSAIC overview">
            <span className="brand-mark" aria-hidden="true"><span /><span /><span /><span /></span>
            <span className="brand-copy"><strong>MOSAIC</strong><small>PERSONAL INTELLIGENCE</small></span>
          </a>
          <button className="icon-button sidebar-toggle" type="button" onClick={() => setSidebarCollapsed((collapsed) => !collapsed)} aria-label={sidebarCollapsed ? 'Expand navigation' : 'Collapse navigation'} title={sidebarCollapsed ? 'Expand navigation' : 'Collapse navigation'}>
            {sidebarCollapsed ? <ChevronRight /> : <PanelLeftClose />}
          </button>
        </div>
        <button className="workspace-switcher" type="button" onClick={() => selectSection('settings')}>
          <span className="workspace-avatar">M</span>
          <span className="workspace-copy"><strong>My workspace</strong><small>Personal space</small></span>
          <ChevronDown className="workspace-chevron" />
        </button>
        <button className="search-trigger" type="button" onClick={focusCommandInput} aria-label="Focus the command input">
          <Search /><span>Command input</span><kbd><Command /> K</kbd>
        </button>
        <nav className="navigation-list">
          {navGroups.map((group) => (
            <div className="nav-group" key={group.title}>
              <div className="nav-group-label">{group.title}</div>
              {group.items.map(({ id, label, icon: Icon }) => (
                <button key={id} className={`nav-item ${activeSection === id ? 'active' : ''}`} type="button" onClick={() => selectSection(id)} aria-label={label} aria-current={activeSection === id ? 'page' : undefined} title={sidebarCollapsed ? label : undefined}>
                  <Icon /><span>{label}</span>
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button className="profile-button" type="button" onClick={() => selectSection('settings')} aria-label="Open settings">
            <span className="profile-avatar">M</span>
            <span className="profile-copy"><strong>Local workspace</strong><small>On this Mac</small></span>
            <MoreHorizontal />
          </button>
        </div>
      </aside>

      <section className="app-main">
        <header className="topbar">
          <div className="topbar-context">
            <span className="breadcrumb-root">MOSAIC</span><ChevronRight /><span className="breadcrumb-current">{mode === 'focus' ? 'Focus' : activeLabel}</span>
          </div>
          <div className="topbar-actions">
            {liveVoice&&<button type="button" className="feature-button" onClick={()=>void voiceLive.microphoneOff()}>Turn off microphone</button>}
            {liveVoice&&!native.floating&&<span className="feature-muted" role="status">{microphoneLabel(voiceLive)}</span>}
            {chat.desktop&&chat.unlocked&&mode==='overview'&&<ModelChoice compact disabled={voiceLive.busy||voiceLive.rearming}/>}
            <button className="system-strip" type="button" onClick={() => {setSettingsCategory('models');selectSection('settings')}} aria-label={`Models and resources · ${connectionLabel}`}>
              <span className="system-strip-light" /><span className="system-strip-label">{connectionLabel}</span><span className="system-strip-divider developer-only" /><span className="system-strip-detail developer-only">{connection.mode === 'demo' ? 'SYNTHETIC DATA' : `AUTH ${backend?.authentication.toUpperCase() || 'UNKNOWN'}`}</span><ChevronDown />
            </button>
            {native.available&&!native.floating&&<button className="feature-button" type="button" onClick={()=>nativeControl('orb')}>Float assistant</button>}
            <button className="icon-button notifications-button" type="button" aria-label="Notifications" onClick={() => selectSection('calendar')}><Bell /></button>
            <button className="mode-select" type="button" onClick={() => mode === 'focus' ? returnFromFocus() : setMode('focus')} aria-pressed={mode === 'focus'}>
              <span className="mode-select-icon"><Sparkles /></span><span>{mode === 'focus' ? 'Exit focus' : 'Focus'}</span>
            </button>
          </div>
        </header>

        {mode === 'overview' && activeSection === 'overview' && (
          <OverviewScreen assistantState={assistantState} onChangeState={nextAssistantState} onSelectSection={selectSection} agendaConnected={chat.desktop && chat.unlocked && !chat.demo} />
        )}
        {mode === 'chat' && <RealChatScreen composer={chatComposer} voice={liveVoice ? voiceLive : undefined} onRestoreDraft={(draft) => { if (message.trim()) { showNotice('Clear the current input before restoring the saved draft.'); return } setMessage(draft); chat.clearDraft() }} onViewResources={() => {setSettingsCategory('models');selectSection('settings')}} onOpenNotes={()=>selectSection('notes')} />}
        {mode === 'work' && (activeSection==='shortcuts'?<ShortcutsWorkspace/>:activeSection==='music'?
          <MusicWorkspace ready={chat.desktop && chat.unlocked && !chat.demo} onAction={command=>{
            if (chat.busy || voiceLive.busy || chat.pendingAction) return
            selectSection('chat')
            void chat.send(command, undefined, { actionOnly: true })
          }} busy={chat.busy || voiceLive.busy || !!chat.pendingAction}/>: activeSection==='capture'&&!developer?<CaptureWorkspace recordingId={localSource?.kind==='capture'?localSource.id:undefined} onChat={()=>selectSection('chat')} onNotes={id=>{setLocalSource(id?{kind:'notes',id}:null);selectSection('notes');}}/>:activeSection === 'calendar'||activeSection==='learning'?<StudyAgenda key={activeSection} section={activeSection} open={selectSection}/>:activeSection === 'settings' ? <SettingsWorkspace preferences={appearance} onPreferences={chooseAppearance} textSize={textSize} onTextSize={chooseTextSize} initialCategory={settingsCategory} onLegacy={(section)=>selectSection(section as SectionId)} liveVoice={liveVoice} voice={voiceLive} appearance={<SettingsPanel graphicsMode={graphicsMode} setGraphicsMode={setGraphicsMode} adaptiveQualityEnabled={adaptiveQualityEnabled} adaptiveTier={adaptiveQuality.tier} setAdaptiveQualityEnabled={setAdaptiveQualityEnabled} reducedMotion={reducedMotion} setReducedMotion={setReducedMotion} particleSettings={particleSettings} setParticleSettings={setParticleSettings} restoreParticleDefaults={restoreParticleDefaults} />} /> : ['projects','plugins','automations'].includes(activeSection) ? <ConnectedCollection section={activeSection as 'projects'|'plugins'|'automations'} /> : activeSection === 'models' || activeSection === 'resources' ? <BackendWorkspace section={activeSection} /> : (activeSection === 'notes' || activeSection === 'tasks' || activeSection === 'memory' || activeSection === 'knowledge')
          ? <ProductivityWorkspace section={activeSection} rememberDraft={chat.desktop&&chat.unlocked&&!chat.demo?notesDraft:undefined} openNoteId={localSource?.kind==='notes'?localSource.id:undefined} voice={liveVoice?voiceLive:undefined} /> : isFeatureSection(activeSection)
          ? <FeatureWorkspace section={activeSection} onNotice={showNotice} voiceFixture={liveVoice ? undefined : voiceFixture} liveVoice={liveVoice ? voiceLive : undefined} />
          : <WorkScreen section={activeSection} label={activeLabel} onNotice={showNotice} graphicsMode={graphicsMode} setGraphicsMode={setGraphicsMode} adaptiveQualityEnabled={adaptiveQualityEnabled} adaptiveTier={adaptiveQuality.tier} setAdaptiveQualityEnabled={setAdaptiveQualityEnabled} reducedMotion={reducedMotion} setReducedMotion={setReducedMotion} particleSettings={particleSettings} setParticleSettings={setParticleSettings} restoreParticleDefaults={restoreParticleDefaults} />)}
        {mode === 'focus' && <FocusScreen assistantState={assistantState} onChangeState={nextAssistantState} onExit={returnFromFocus} message={message} setMessage={setMessage} onSubmit={submitMessage} onKeyDown={handleComposerKeyDown} onMic={toggleMicrophone} onAttachment={() => showNotice('File attachments are not connected in this preview.')} voice={liveVoice ? voiceLive : undefined} onRestoreDraft={(draft) => { if (!message.trim()) { setMessage(draft); chat.clearDraft() } }} />}

        {mode !== 'focus' && mode !== 'chat' && activeSection !== 'shortcuts' && !native.floating && chat.pendingAction &&
          <div className="toast-notice" role="status">{chat.pendingAction.prompt}
            <button className="feature-button" disabled={chat.busy} onClick={()=>void chat.decideAction(true)}>Allow once</button>
            <button className="feature-button" disabled={chat.busy} onClick={()=>void chat.decideAction(false)}>Decline</button>
          </div>}
        {mode === 'overview' && (
          <Composer message={message} setMessage={setMessage} onSubmit={submitMessage} onKeyDown={handleComposerKeyDown} onMic={() => {
            void toggleMicrophone()

          }} onAttachment={() => showNotice('File attachments are not connected in this preview.')} />
        )}
      </section>

      {native.floating && <div className="floating-assistant-controls" aria-label="Floating assistant">
        <FloatingDragGrip />
        {notice&&<p role="status" className="floating-result">{notice}</p>}
        {liveVoice&&<button type="button" className="feature-button" onClick={()=>void voiceLive.microphoneOff()}>Turn off microphone</button>}
        {liveVoice&&<p className="floating-result" role="status">{microphoneLabel(voiceLive)}</p>}
        {chat.desktop&&chat.unlocked&&!voiceLive.busy&&!voiceLive.rearming&&<ModelChoice compact/>}
        <p role="status">{chat.pendingAction?'Approval needed':voiceLive.state.phase==='listening'?'Listening':voiceLive.state.phase==='speaking'?'Speaking':voiceLive.rearming?'Preparing to listen again':voiceLive.state.phase==='permission'||voiceLive.state.phase==='transcribing'||voiceLive.state.phase==='thinking'||voiceLive.state.phase==='synthesizing'?'Thinking':voiceLive.wakeEnabled?wakeStage:voiceLive.state.phase==='deferred'?'Paused':'Ready'}</p>
        {chat.pendingAction && <p className="floating-result">{chat.pendingAction.prompt} <button className="feature-button" type="button" disabled={chat.busy} onClick={()=>void chat.decideAction(true)}>Allow once</button> <button className="feature-button" type="button" disabled={chat.busy} onClick={()=>void chat.decideAction(false)}>Decline</button></p>}
        {voiceLive.microphoneIssue&&<p className="floating-result" role="alert">{voiceLive.microphoneIssue}</p>}{voiceLive.state.reason && !chat.pendingAction && <p className="floating-result">{voiceLive.state.reason==='microphone_busy'?'Notes or another MOSAIC session owns the microphone. Stop it first.':voiceLive.state.reason==='no_speech'?'No speech detected. Tap to try again.':voiceLive.state.reason==='resource_deferred'?voiceLive.answer?'Answer saved. Speech paused by memory protection.':'Not enough memory right now. Your input is saved.':'Open MOSAIC to review this request.'}</p>}
        {chat.wakeDiagnostics?.trace?.authorization==='denied'&&<button className="feature-button" onClick={()=>{selectSection('settings');nativeControl('dashboard');}}>Open local permissions</button>}
        {voiceLive.wakeEnabled&&<button type="button" className="feature-button" onClick={()=>voiceLive.setWakePreferences({enabled:false})}>Disable wake mic</button>}
        {wakeIssue && <p className="floating-result" role="alert">{wakeIssue}</p>}
        {voiceLive.noteSave&&<p className="floating-result" role={voiceLive.noteSave.status==='saved'?'status':'alert'}>{voiceLive.noteSave.status==='saved'?'Saved in Notes.':voiceLive.noteSave.status==='uncertain'?'Save interrupted. Check Notes before retrying.':'Not saved to Notes. Open Chat to save the answer.'}{voiceLive.noteSave.status==='saved'&&<button className="feature-button" type="button" onClick={()=>{selectSection('notes');nativeControl('dashboard');}}>View Notes</button>}</p>}
        {voiceLive.state.phase==='deferred' && voiceLive.answer && <p className="floating-result" aria-label="Saved assistant answer">{voiceLive.answer}</p>}
        {!chat.pendingAction && !voiceLive.busy && <>
          {chat.error?<p className="floating-result" role="alert">{chat.error}</p>:chat.messages.at(-1)?.role==='assistant'&&voiceLive.state.phase!=='deferred'&&<p className="floating-result">{chat.messages.at(-1)?.content}</p>}
          <form onSubmit={submitMessage} style={{display:'flex',gap:4,marginBottom:6}}>
            <textarea rows={1} aria-label="Type or dictate into MOSAIC" placeholder="Type or dictate…" value={message} onChange={event=>setMessage(event.target.value)} onKeyDown={handleComposerKeyDown} style={{flex:1,minWidth:0,padding:8,borderRadius:14,background:'rgba(20,15,19,.8)',color:'inherit'}}/>
            <button className="feature-button" disabled={chat.busy||!chat.unlocked||!message.trim()}>Send</button>
          </form></>}
        <div className="feature-actions"><button className="feature-button" type="button" disabled={!voiceLive.busy&&(chat.busy||!liveVoice||!chat.unlocked||!!chat.pendingAction)} onClick={()=>{voiceLive.setAutomatic(true);(voiceLive.busy||voiceLive.rearming)?voiceLive.cancel():voiceLive.start(true);}}>{voiceLive.busy||voiceLive.rearming?'Stop':'Listen'}</button><button className="feature-button" type="button" onClick={()=>nativeControl('dashboard')} aria-label="Open MOSAIC dashboard">Open MOSAIC</button><button className="feature-button" type="button" onClick={()=>nativeControl(native.pinned?'unpin':'pin')} aria-label={native.pinned?'Unpin floating assistant':'Pin floating assistant'} aria-pressed={native.pinned}>{native.pinned?'Unpin':'Pin'}</button><button className="feature-button" type="button" onClick={()=>nativeControl('hide')} aria-label="Hide floating assistant">Hide</button></div>
      </div>}
      {native.available && !native.floating && mode === 'focus' && <button className="feature-button native-orb-button" onClick={()=>nativeControl('orb')}>Float assistant</button>}
      {liveVoice && (voiceLive.busy||voiceLive.rearming) && <button className="voice-stop-floating feature-button" type="button" onClick={()=>voiceLive.cancel()}>Stop {voiceLive.state.phase==='listening'?'microphone':'voice'}</button>}
      {shortcutNotice && !(mode === 'work' && activeSection === 'shortcuts') && !chat.pendingAction && <div className="toast-notice" role="status">{shortcutNotice}</div>}
      {notice && <div className="toast-notice" role="status"><Check />{notice}</div>}
    </main>
  )
}

function StateButton({ state, onClick, compact = false }: { state: AssistantState; onClick: () => void; compact?: boolean }) {
  const {developer}=useExperience()
  if(!developer)return <span className={`assistant-state state-${state}`} role="status"><span className="state-indicator"/>{stateLabels[state]}</span>
  return (
    <button className={`assistant-state state-${state} ${compact ? 'state-button-compact' : ''}`} type="button" onClick={onClick} aria-label={`MOSAIC is ${stateLabels[state]}. Change presence state`} title="Change the simulated presence state">
      <span className="state-indicator" /><span>{stateLabels[state]}</span><ChevronDown />
    </button>
  )
}

function OverviewScreen({ assistantState, onChangeState, onSelectSection, agendaConnected }: {
  assistantState: AssistantState
  onChangeState: () => void
  onSelectSection: (section: SectionId) => void
  agendaConnected: boolean
}) {
  const quickLinks: { label: string; icon: LucideIcon; section: SectionId }[] = [
    { label: 'Open Chat', icon: SquarePen, section: 'chat' },
    { label: 'Open Notes', icon: BookOpen, section: 'notes' },
    { label: 'Open Capture', icon: Mic, section: 'capture' },
    { label: 'Open Tasks', icon: Check, section: 'tasks' },
  ]
  const [today, setToday] = useState<Date | null>(null)
  useEffect(() => { setToday(new Date()) }, [])

  return <div className="screen-content overview-content home-room">
    <header className="home-heading">
      {today && <time>{today.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</time>}
      <h1>Your workspace</h1>
      <StateButton state={assistantState} onClick={onChangeState}/>
    </header>
    <section className="home-actions" aria-label="Quick actions">
      {quickLinks.map(({ label, icon: Icon, section }) => <button className="home-action" key={section} type="button" onClick={() => onSelectSection(section)}>
        <Icon aria-hidden="true"/><span>{label}</span><ArrowUpRight aria-hidden="true"/>
      </button>)}
    </section>
    <HomeAgenda connected={agendaConnected} open={() => onSelectSection('calendar')}/>
  </div>
}

const musicCommands = [
  ['Open Music', 'open apple music'],
  ['Play', 'play apple music'],
  ['Pause', 'pause apple music'],
  ['Previous track', 'previous track'],
  ['Next track', 'next track'],
  ['Playback status', 'music status'],
] as const

function MusicWorkspace({ready,busy,onAction}:{ready:boolean;busy:boolean;onAction:(command:string)=>void}) {
  return <div className="screen-content work-content">
    <WorkspaceHeader title="Music"/>
    <section className="workspace-surface agenda-panel">
      <h2>Apple Music</h2>
      <p>{ready ? 'Actions open in Chat for approval and playback results.' : 'Playback controls require an unlocked native session.'}</p>
      <div className="feature-actions">{musicCommands.map(([label, command]) =>
        <button key={command} className="feature-button" type="button" disabled={!ready || busy} onClick={() => onAction(command)}>{label}</button>)}
      </div>
    </section>
  </div>
}


const projects = [
  { title: 'Northstar', category: 'PRODUCT STRATEGY', summary: 'A thoughtful direction for what comes next.' },
  { title: 'Field Notes', category: 'RESEARCH', summary: 'Observations, questions, and small discoveries.' },
  { title: 'Personal OS', category: 'EXPLORATION', summary: 'Designing a more intentional way to work.' },
]

function WorkScreen({ section, label, onNotice, graphicsMode, setGraphicsMode, adaptiveQualityEnabled, adaptiveTier, setAdaptiveQualityEnabled, reducedMotion, setReducedMotion, particleSettings, setParticleSettings, restoreParticleDefaults }: { section: SectionId; label: string; onNotice: (text: string) => void; graphicsMode: GraphicsMode; setGraphicsMode: (mode: GraphicsMode) => void; adaptiveQualityEnabled: boolean; adaptiveTier: AdaptiveTier; setAdaptiveQualityEnabled: (enabled: boolean) => void; reducedMotion: boolean; setReducedMotion: (enabled: boolean) => void; particleSettings: SilverParticleSettings; setParticleSettings: Dispatch<SetStateAction<SilverParticleSettings>>; restoreParticleDefaults: () => void }) {
  const [expandedProject, setExpandedProject] = useState<string | null>(null)
  const descriptions: Partial<Record<SectionId, string>> = {
    projects: 'A considered space for the things you’re building.',
    notes: 'Capture the small thoughts worth keeping.',
    learning: 'Follow your curiosity, one useful idea at a time.',
    memory: 'A personal context layer that learns what matters to you.',
    knowledge: 'Bring your references together in one thoughtful place.',
    tasks: 'A clear view of what deserves your attention next.',
    plugins: 'Extend MOSAIC with the tools you already use.',
    voice: 'A more natural way to think out loud.',
    activity: 'A calm record of what MOSAIC has been doing.',
    shortcuts: 'Your words. Your actions.',
    settings: 'Make this space feel like yours.',
  }
  return (
    <div className="screen-content work-content">
      <div className="work-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> YOUR WORKSPACE</div><h1>{label}<span>.</span></h1><p>{descriptions[section] ?? 'A considered space for your work.'}</p></div>{section !== 'settings' && <button className="primary-action" type="button" onClick={() => onNotice(`New ${label.toLowerCase().slice(0, -1)} created.`)}><Plus />New {label.slice(0, -1)}</button>}</div>
      {section === 'settings' ? <SettingsPanel graphicsMode={graphicsMode} setGraphicsMode={setGraphicsMode} adaptiveQualityEnabled={adaptiveQualityEnabled} adaptiveTier={adaptiveTier} setAdaptiveQualityEnabled={setAdaptiveQualityEnabled} reducedMotion={reducedMotion} setReducedMotion={setReducedMotion} particleSettings={particleSettings} setParticleSettings={setParticleSettings} restoreParticleDefaults={restoreParticleDefaults} /> : <>
        <div className="work-toolbar"><div className="work-filter"><button className="filter-button selected" type="button">All {label.toLowerCase()}</button><button className="filter-button" type="button" onClick={() => onNotice('Filter options are coming soon.')}>Recently opened</button></div><button className="sort-button" type="button" onClick={() => onNotice('Sorted by recent activity.')}><Clock3 /> Recent <ChevronDown /></button></div>
        {section === 'projects' && <>
          <p className="project-disclosure">Illustrative workspaces · no connected project analytics</p>
          <div className="project-grid">{projects.map((project, index) => {
            const isExpanded = expandedProject === project.title
            return <article className={`project-entry project-entry-${index + 1} ${isExpanded ? 'is-expanded' : ''}`} key={project.title}>
              <button className="project-entry-trigger" type="button" onClick={() => setExpandedProject(isExpanded ? null : project.title)} aria-expanded={isExpanded} aria-controls={`project-detail-${index}`}>
                <span className="project-art" aria-hidden="true"><span /></span>
                <span className="project-entry-copy"><span className="project-category">{project.category}</span><strong>{project.title}</strong><span className="project-summary">{project.summary}</span><span className="project-open-label">{isExpanded ? 'Close preview' : 'Open workspace'} <ArrowUpRight /></span></span>
              </button>
              <div className="project-detail" id={`project-detail-${index}`} hidden={!isExpanded}>
                <p>Workspace details are not connected in this preview. Use the command input to continue exploring MOSAIC.</p>
              </div>
            </article>
          })}</div>
        </>}
        {section === 'notes' && <div className="notes-grid">{[
          { title: 'A note on attention', category: 'PERSONAL', date: 'Today, 9:42 AM', excerpt: 'Make the important thing the easiest thing to return to.' },
          { title: 'Questions for Northstar', category: 'NORTHSTAR', date: 'Yesterday', excerpt: 'What would change if we started from the quietest signal?' },
          { title: 'Reading list, autumn', category: 'LEARNING', date: 'Nov 21', excerpt: 'A few books and essays to make more room for.' },
        ].map((note) => <button className="note-card" key={note.title} type="button" onClick={() => onNotice(`${note.title} opened in preview.`)}><span className="note-category">{note.category}</span><h2>{note.title}</h2><p>{note.excerpt}</p><span className="note-date"><Clock3 /> {note.date}</span></button>)}</div>}
        {section === 'learning' && <div className="learning-list">{[
          { icon: BrainCircuit, title: 'The science of deep work', detail: 'A 12-minute exploration · 2 of 4 ideas', progress: 50 },
          { icon: BookOpen, title: 'Systems thinking, simply', detail: 'A 9-minute exploration · 1 of 3 ideas', progress: 34 },
          { icon: Sparkles, title: 'Designing for attention', detail: 'A 15-minute exploration · Ready when you are', progress: 0 },
        ].map(({ icon: Icon, title, detail, progress }) => <button className="learning-row" key={title} type="button" onClick={() => onNotice(`${title} opened in preview.`)}><span className="learning-icon"><Icon /></span><span className="learning-copy"><strong>{title}</strong><small>{detail}</small></span><span className="learning-progress"><span style={{ width: `${progress}%` }} /></span><ChevronRight /></button>)}</div>}
        {section === 'tasks' && <div className="task-list">{[
          { title: 'Review the Northstar outline', detail: 'Northstar · Today', complete: false },
          { title: 'Collect references for Field Notes', detail: 'Field Notes · Tomorrow', complete: false },
          { title: 'Revisit learning queue', detail: 'Personal · This week', complete: true },
        ].map((task) => <button className="task-row" key={task.title} type="button" onClick={() => onNotice(task.complete ? 'Task marked complete.' : 'Task opened in preview.')}><span className={`task-checkbox ${task.complete ? 'checked' : ''}`}>{task.complete && <Check />}</span><span className={`task-copy ${task.complete ? 'done' : ''}`}><strong>{task.title}</strong><small>{task.detail}</small></span><span className="task-due">{task.complete ? 'DONE' : 'UP NEXT'}</span><ChevronRight /></button>)}</div>}
      </>}
      <div className="work-assistant-presence developer-only"><span className="presence-orb"><Sparkles /></span><span><strong>MOSAIC preview</strong><small>Replies are simulated in this workspace</small></span><button type="button" onClick={() => onNotice('Use the command input below to try the preview.')}>Use command input <ChevronRight /></button></div>
    </div>
  )
}

function SettingsPanel({ graphicsMode, setGraphicsMode, adaptiveQualityEnabled, adaptiveTier, setAdaptiveQualityEnabled, reducedMotion, setReducedMotion, particleSettings, setParticleSettings, restoreParticleDefaults }: { graphicsMode: GraphicsMode; setGraphicsMode: (mode: GraphicsMode) => void; adaptiveQualityEnabled: boolean; adaptiveTier: AdaptiveTier; setAdaptiveQualityEnabled: (enabled: boolean) => void; reducedMotion: boolean; setReducedMotion: (enabled: boolean) => void; particleSettings: SilverParticleSettings; setParticleSettings: Dispatch<SetStateAction<SilverParticleSettings>>; restoreParticleDefaults: () => void }) {
  const graphicsOptions: { value: GraphicsMode; title: string; detail: string; icon: LucideIcon }[] = [
    { value: 'cinematic', title: 'High', detail: 'Dense particles · full shimmer', icon: Sparkles },
    { value: 'balanced', title: 'Balanced', detail: 'Detailed portrait · measured motion', icon: Gauge },
    { value: 'efficiency', title: 'Lightweight', detail: 'Lighter particle field · 30 fps', icon: Zap },
  ]

  return (
    <section className="settings-panel" aria-label="Appearance and accessibility settings">
      <div className="settings-section">
        <div className="settings-section-heading"><span>RENDERING</span><h2>Graphics mode</h2><p>Changes the local particle field only. It does not affect any connected service.</p></div>
        <fieldset className="graphics-options">
          <legend className="sr-only">Choose a graphics mode</legend>
          {graphicsOptions.map(({ value, title, detail, icon: Icon }) => (
            <label className={`graphics-option ${graphicsMode === value ? 'selected' : ''}`} key={value}>
              <input type="radio" name="graphics-mode" value={value} checked={graphicsMode === value} onChange={() => setGraphicsMode(value)} />
              <Icon />
              <span><strong>{title}</strong><small>{detail}</small></span>
              <span className="graphics-option-mark" aria-hidden="true" />
            </label>
          ))}
        </fieldset>
        <label className="motion-setting adaptive-quality-setting">
          <span><strong>Adaptive rendering</strong><small>{adaptiveQualityEnabled ? `Automatically tuning · ${adaptiveTier}` : 'Manual quality only'}</small></span>
          <input type="checkbox" checked={adaptiveQualityEnabled} onChange={(event) => setAdaptiveQualityEnabled(event.target.checked)} />
        </label>
      </div>
      <div className="settings-section ambient-disc-section">
        <div className="settings-section-heading"><span>AMBIENT VISUALS</span><h2>Particle disc</h2><p>A quiet silver particle halo that moves behind every workspace.</p></div>
        <div className="ambient-disc-controls">
          <label className="motion-setting ambient-enable-setting">
            <span><strong>Enable ambient disc</strong><small>Keep one continuous disc behind the interface.</small></span>
            <input type="checkbox" checked={particleSettings.enabled} onChange={(event) => setParticleSettings((current) => ({ ...current, enabled: event.target.checked }))} />
          </label>
          <div className="ambient-control-grid">
            <label className="ambient-range"><span>Particle density <output>{Math.round(particleSettings.density / 1000)}k</output></span><input type="range" min="10000" max="40000" step="1000" value={particleSettings.density} onChange={(event) => setParticleSettings((current) => ({ ...current, density: Number(event.target.value) }))} /></label>
            <label className="ambient-range"><span>Rotation speed <output>{particleSettings.rotationSpeed.toFixed(1)}×</output></span><input type="range" min="0.2" max="2" step="0.1" value={particleSettings.rotationSpeed} onChange={(event) => setParticleSettings((current) => ({ ...current, rotationSpeed: Number(event.target.value) }))} /></label>
            <label className="ambient-range"><span>Opacity <output>{Math.round(particleSettings.opacity * 100)}%</output></span><input type="range" min="0.35" max="1.3" step="0.05" value={particleSettings.opacity} onChange={(event) => setParticleSettings((current) => ({ ...current, opacity: Number(event.target.value) }))} /></label>
            <label className="ambient-range"><span>Brightness <output>{Math.round(particleSettings.brightness * 100)}%</output></span><input type="range" min="0.6" max="1.5" step="0.05" value={particleSettings.brightness} onChange={(event) => setParticleSettings((current) => ({ ...current, brightness: Number(event.target.value) }))} /></label>
            <label className="ambient-range"><span>Disc scale <output>{Math.round(particleSettings.scale * 100)}%</output></span><input type="range" min="0.75" max="1.15" step="0.01" value={particleSettings.scale} onChange={(event) => setParticleSettings((current) => ({ ...current, scale: Number(event.target.value) }))} /></label>
            <label className="ambient-range"><span>Inclination <output>{particleSettings.inclination}°</output></span><input type="range" min="15" max="40" step="1" value={particleSettings.inclination} onChange={(event) => setParticleSettings((current) => ({ ...current, inclination: Number(event.target.value) }))} /></label>
            <label className="ambient-range"><span>Glow intensity <output>{Math.round(particleSettings.glow * 100)}%</output></span><input type="range" min="0" max="1" step="0.05" value={particleSettings.glow} onChange={(event) => setParticleSettings((current) => ({ ...current, glow: Number(event.target.value) }))} /></label>
            <label className="ambient-range"><span>Performance quality</span><select value={particleSettings.quality} onChange={(event) => setParticleSettings((current) => ({ ...current, quality: event.target.value as SilverParticleSettings['quality'] }))}><option value="economy">Economy · up to 16k</option><option value="balanced">Balanced · up to 32k</option><option value="high">High · up to 40k</option></select></label>
          </div>
          <div className="ambient-disc-footer">
            <div className="ambient-direction" role="group" aria-label="Particle rotation direction"><span>Rotation direction</span><button type="button" aria-pressed={particleSettings.direction === 1} onClick={() => setParticleSettings((current) => ({ ...current, direction: 1 }))}>Clockwise</button><button type="button" aria-pressed={particleSettings.direction === -1} onClick={() => setParticleSettings((current) => ({ ...current, direction: -1 }))}>Anticlockwise</button></div>
            <label className="ambient-reduced-motion"><span><strong>Still disc</strong><small>Pause particle motion.</small></span><input type="checkbox" checked={particleSettings.reducedMotion} onChange={(event) => setParticleSettings((current) => ({ ...current, reducedMotion: event.target.checked }))} /></label>
          </div>
          <button className="ambient-restore" type="button" onClick={restoreParticleDefaults}>Restore disc defaults</button>
        </div>
      </div>
      <div className="settings-section settings-motion-section">
        <div className="settings-section-heading"><span>ACCESSIBILITY</span><h2>Motion</h2><p>Honour a quieter, still presentation throughout the workspace.</p></div>
        <label className="motion-setting">
          <span><strong>Reduce motion</strong><small>Stop ambient movement and particle shimmer.</small></span>
          <input type="checkbox" checked={reducedMotion} onChange={(event) => setReducedMotion(event.target.checked)} />
        </label>
      </div>
      <div className="settings-privacy-note"><ShieldCheck /><p><strong>Connection boundaries</strong><br />Model and storage access depend on the selected local or demo mode. Microphone and audio require your action.</p></div>
    </section>
  )
}

function FloatingDragGrip() {
  const pointer = useRef<{id:number;x:number;y:number;moved:boolean;last:number}|null>(null)
  const finish = (event: ReactPointerEvent<HTMLDivElement>) => {
    const active=pointer.current
    if(!active || active.id!==event.pointerId)return
    event.stopPropagation()
    nativeDragControl('end',event.screenX,event.screenY)
    pointer.current=null
    try {event.currentTarget.releasePointerCapture(event.pointerId)} catch { /* Native drag may already own the pointer. */ }
  }
  return <div className="floating-drag" aria-label="Drag assistant window" title="Hold and drag to move MOSAIC"
    onPointerDown={event=>{if(event.button!==0)return;event.stopPropagation();pointer.current={id:event.pointerId,x:event.screenX,y:event.screenY,moved:false,last:0};try{event.currentTarget.setPointerCapture(event.pointerId)}catch{}nativeDragControl('start',event.screenX,event.screenY)}}
    onPointerMove={event=>{const active=pointer.current;if(!active||active.id!==event.pointerId)return;event.stopPropagation();if(!active.moved&&Math.hypot(event.screenX-active.x,event.screenY-active.y)<7)return;active.moved=true;const now=performance.now();if(now-active.last<33)return;active.last=now;nativeDragControl('move',event.screenX,event.screenY)}}
    onPointerUp={finish} onPointerCancel={finish}>MOSAIC · DRAG</div>
}

function FocusScreen({ assistantState, onChangeState, onExit, message, setMessage, onSubmit, onKeyDown, onMic, onAttachment, voice, onRestoreDraft }: { assistantState: AssistantState; onChangeState: () => void; onExit: () => void; message: string; setMessage: (value: string) => void; onSubmit: (event?: FormEvent<HTMLFormElement>) => void; onKeyDown: (event: ReactKeyboardEvent<HTMLTextAreaElement>) => void; onMic: () => void; onAttachment: () => void; voice?: ReturnType<typeof useVoiceLive>; onRestoreDraft: (draft: string) => void }) {
  return (
    <div className="focus-screen"><div className="focus-header"><span className="focus-kicker"><span className="focus-dot" /> FOCUS / {stateLabels[assistantState].toUpperCase()}</span><button className="focus-exit" type="button" onClick={onExit}>Return to workspace <ChevronRight /></button></div><div className="focus-core"><div className="focus-copy"><div className="eyebrow">A MOMENT, JUST FOR YOU</div><h1>What’s on your mind<span>?</span></h1><p>{stateDescriptions[assistantState]}</p><StateButton state={assistantState} onClick={onChangeState} /></div></div><FocusConversation voice={voice} onRestoreDraft={onRestoreDraft} /><div className="focus-footer"><span>MOSAIC <span className="focus-footer-divider">/</span> PERSONAL INTELLIGENCE</span><span>TAKE YOUR TIME</span></div><Composer variant="focus" message={message} setMessage={setMessage} onSubmit={onSubmit} onKeyDown={onKeyDown} onMic={onMic} onAttachment={onAttachment} /></div>
  )
}

function Composer({ message, setMessage, onSubmit, onKeyDown, onMic, onAttachment, variant }: { message: string; setMessage: (value: string) => void; onSubmit: (event?: FormEvent<HTMLFormElement>) => void; onKeyDown: (event: ReactKeyboardEvent<HTMLTextAreaElement>) => void; onMic: () => void; onAttachment: () => void; variant?: 'focus'|'chat' }) {
  const chat = useChat()
  return (
    <div className={`composer-dock ${variant === 'focus' ? 'composer-dock-focus' : ''}`}>
      <form className="composer" onSubmit={onSubmit}>

        <label className="sr-only" htmlFor={variant==='focus' ? 'focus-composer' : 'mosaic-composer'}>Message MOSAIC</label>
        <textarea id={variant==='focus' ? 'focus-composer' : 'mosaic-composer'} value={message} onChange={(event) => setMessage(event.target.value)} onKeyDown={onKeyDown} placeholder="Message MOSAIC…" rows={1} maxLength={20000} />
        <div className="composer-actions"><span className="composer-shortcut"><kbd>↵</kbd> to send</span><button className="composer-tool mic-tool" type="button" onClick={onMic} aria-label="Start or release microphone" title="Start or release microphone" disabled={!!chat.pendingAction}><Mic /></button><button className="send-button" type={chat.generating ? "button" : "submit"} aria-label={chat.generating ? "Stop generation" : "Send message"} onClick={chat.generating ? chat.stop : undefined} disabled={!chat.generating && (chat.busy || !!chat.pendingAction || !message.trim())}>{chat.generating ? <span aria-hidden="true">■</span> : <ArrowUp />}</button></div>
      </form>
      {!variant && <div className="composer-footnote"><span><ShieldCheck /> Private local session</span><span className="composer-footnote-separator" /><span>{chat.demo ? 'Demo · synthetic responses' : 'On this Mac'}</span><span className="composer-footnote-right">MOSAIC <span>·</span> PERSONAL AI OS</span></div>}
    </div>
  )
}
