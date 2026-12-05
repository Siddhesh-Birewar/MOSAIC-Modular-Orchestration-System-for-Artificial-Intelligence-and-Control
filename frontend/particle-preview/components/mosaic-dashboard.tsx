'use client'

import { useConnection, ConnectionControls, BackendWorkspace, resultLabel } from '@/components/integration/connection'

import { useCallback, useEffect, useRef, useState, type Dispatch, type FormEvent, type KeyboardEvent as ReactKeyboardEvent, type SetStateAction } from 'react'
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
import { FeatureWorkspace, type FeatureSection } from '@/components/feature-workspace'

type SectionId =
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
    const start = () => { if (!frame && !document.hidden) frame = requestAnimationFrame(sample) }
    const sample = (now: number) => {
      frame = 0
      if (document.hidden) { last = 0; return }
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
      if (document.hidden) { cancelAnimationFrame(frame); frame = 0; last = 0 }
      else start()
    }
    document.addEventListener('visibilitychange', onVisibility)
    start()
    return () => { cancelAnimationFrame(frame); document.removeEventListener('visibilitychange', onVisibility) }
  }, [enabled])

  return { scale: enabled ? ADAPTIVE_SCALE[tier] : 1, tier: enabled ? tier : 'high' }
}

type MicrophoneSession = {
  stream: MediaStream
  context: AudioContext
  analyser: AnalyserNode
  samples: Uint8Array
}

const navGroups: { title: string; items: { id: SectionId; label: string; icon: LucideIcon }[] }[] = [
  {
    title: 'Workspace',
    items: [
      { id: 'overview', label: 'Overview', icon: Home },
      { id: 'chat', label: 'Chat', icon: AudioLines },
      { id: 'capture', label: 'Capture', icon: Mic },
    ],
  },
  {
    title: 'Personal',
    items: [
      { id: 'knowledge', label: 'Knowledge base', icon: Library },
      { id: 'learning', label: 'Learning', icon: GraduationCap },
      { id: 'memory', label: 'Memory', icon: BrainCircuit },
      { id: 'tasks', label: 'Tasks', icon: Check },
      { id: 'calendar', label: 'Calendar', icon: CalendarDays },
      { id: 'notes', label: 'Notes', icon: FileText },
    ],
  },
  {
    title: 'Development',
    items: [
      { id: 'projects', label: 'Projects', icon: FolderKanban },
      { id: 'documents', label: 'Documents', icon: FileText },
    ],
  },
  {
    title: 'Assistant',
    items: [
      { id: 'automations', label: 'Automations', icon: Workflow },
      { id: 'plugins', label: 'Plugins', icon: Plug },
      { id: 'models', label: 'Models', icon: Cpu },
      { id: 'resources', label: 'Resources', icon: Bot },
      { id: 'voice', label: 'Voice', icon: Headphones },
    ],
  },
  {
    title: 'System',
    items: [
      { id: 'activity', label: 'Activity', icon: Activity },
      { id: 'settings', label: 'Settings', icon: Settings2 },
      { id: 'privacy', label: 'Privacy & permissions', icon: Shield },
    ],
  },
]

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

export function MosaicDashboard() {
  const connection = useConnection()
  const backend = connection.snapshot
  const connectionLabel = connection.mode === 'demo' ? 'DEMO / PREVIEW' : connection.pending && !backend ? 'CONNECTING' : backend?.health.ok ? 'LOCAL BACKEND' : 'DISCONNECTED'
  const [activeSection, setActiveSection] = useState<SectionId>('overview')
  const [mode, setMode] = useState<Mode>('overview')
  const [assistantState, setAssistantState] = useState<AssistantState>('idle')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true)
  const [presenceExpanded, setPresenceExpanded] = useState(true)
  const [orbMode, setOrbMode] = useState(false)
  const silhouetteCanvasRef = useRef<HTMLCanvasElement>(null)
  const [systemPanelOpen, setSystemPanelOpen] = useState(false)
  const [graphicsMode, setGraphicsMode] = useState<GraphicsMode>('balanced')
  const [adaptiveQualityEnabled, setAdaptiveQualityEnabled] = useState(true)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [particleSettings, setParticleSettings, restoreParticleDefaults] = useSilverParticleSettings()
  const [microphoneActive, setMicrophoneActive] = useState(false)
  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState<{ role: 'you' | 'mosaic'; content: string }[]>([
    { role: 'mosaic', content: 'Good morning. Your workspace is clear and ready. What would you like to make progress on?' },
  ])
  const [notice, setNotice] = useState('')
  const microphoneLevelRef = useRef(0)
  const microphoneSessionRef = useRef<MicrophoneSession | null>(null)
  const microphoneFrameRef = useRef<number | null>(null)
  const microphoneRequestRef = useRef(0)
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

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(preference.matches)
    const updatePreference = () => setReducedMotion(preference.matches)
    preference.addEventListener('change', updatePreference)
    return () => preference.removeEventListener('change', updatePreference)
  }, [])

  useEffect(() => {
    const handleShortcut = (event: globalThis.KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        document.getElementById('mosaic-composer')?.focus()
      }
      if (event.key === 'Escape' && !sidebarCollapsed) setSidebarCollapsed(true)
    }
    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [sidebarCollapsed])

  useEffect(() => () => {
    if (microphoneFrameRef.current !== null) cancelAnimationFrame(microphoneFrameRef.current)
    microphoneSessionRef.current?.stream.getTracks().forEach((track) => track.stop())
    if (microphoneSessionRef.current?.context.state !== 'closed') void microphoneSessionRef.current?.context.close()
  }, [])

  function selectSection(section: SectionId) {
    if (assistantState === 'listening') {
      stopMicrophone()
      setAssistantState('idle')
    }
    setActiveSection(section)
    setSystemPanelOpen(false)
    if (section === 'overview') setMode('overview')
    else if (section === 'chat') setMode('chat')
    else setMode('work')
  }

  function returnFromFocus() {
    setMode(activeSection === 'overview' ? 'overview' : activeSection === 'chat' ? 'chat' : 'work')
  }

  function submitMessage(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault()
    const trimmed = message.trim()
    if (!trimmed) return
    setMessages((current) => [
      ...current,
      { role: 'you', content: trimmed },
      { role: 'mosaic', content: 'I’ve got it. This preview response is illustrative—connect a model to make MOSAIC think with you.' },
    ])
    setMessage('')
    setActiveSection('chat')
    setMode('chat')
    setAssistantState('idle')
    stopMicrophone()
  }

  function handleComposerKeyDown(event: ReactKeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && event.keyCode !== 229) {
      event.preventDefault()
      submitMessage()
    }
  }

  function nextAssistantState() {
    if (assistantState === 'listening') stopMicrophone()
    const nextIndex = (stateOrder.indexOf(assistantState) + 1) % stateOrder.length
    setAssistantState(stateOrder[nextIndex])
  }

  async function toggleMicrophone() {
    if (assistantState === 'listening') {
      stopMicrophone()
      setAssistantState('idle')
      return
    }

    setAssistantState('listening')
    if (!navigator.mediaDevices?.getUserMedia) {
      showNotice('Microphone access is unavailable. Listening animation is simulated.')
      return
    }

    const requestId = ++microphoneRequestRef.current
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (requestId !== microphoneRequestRef.current) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }

      const context = new AudioContext()
      const analyser = context.createAnalyser()
      analyser.fftSize = 256
      context.createMediaStreamSource(stream).connect(analyser)
      const session = { stream, context, analyser, samples: new Uint8Array(analyser.fftSize) }
      microphoneSessionRef.current = session
      setMicrophoneActive(true)

      const sampleMicrophone = () => {
        const activeSession = microphoneSessionRef.current
        if (!activeSession) return
        activeSession.analyser.getByteTimeDomainData(activeSession.samples)
        let energy = 0
        for (const sample of activeSession.samples) {
          const amplitude = (sample - 128) / 128
          energy += amplitude * amplitude
        }
        microphoneLevelRef.current = Math.min(1, Math.sqrt(energy / activeSession.samples.length) * 3.2)
        microphoneFrameRef.current = requestAnimationFrame(sampleMicrophone)
      }
      sampleMicrophone()
    } catch {
      if (requestId === microphoneRequestRef.current) {
        setMicrophoneActive(false)
        setAssistantState('listening')
        showNotice('Microphone unavailable. Listening animation is simulated.')
      }
    }
  }

  function showNotice(text: string) {
    setNotice(text)
    window.setTimeout(() => setNotice(''), 2400)
  }

  const activeLabel = navGroups.flatMap((group) => group.items).find((item) => item.id === activeSection)?.label ?? 'Overview'
  const presenceNote = assistantState === 'speaking'
    ? 'SPEECH CUES NOT CONNECTED · NO AUDIO SYNC'
    : assistantState === 'listening'
      ? microphoneActive ? 'MIC LEVEL · LOCAL ONLY · NOT RECORDED' : 'LISTENING MOTION · MICROPHONE OFF'
      : assistantState === 'thinking'
        ? 'PROCEDURAL THINKING MOTION'
        : 'PINK PARTICLE FACE · LOCAL PROCEDURAL RENDER'

  return (
    <main data-render-tier={graphicsMode === 'efficiency' ? 'lightweight' : adaptiveQuality.tier} className={`mosaic-app ${sidebarCollapsed ? 'sidebar-is-collapsed' : ''} ${presenceExpanded ? 'presence-expanded' : 'presence-compact'} ${orbMode ? 'orb-mode' : ''} mode-${mode} ${reducedMotion ? 'reduced-motion' : ''}`}>
      <aside className={`presence-zone state-${assistantState} ${orbMode ? 'is-orb-mode' : ''}`} aria-label="MOSAIC particle presence">
        <PinkParticlePresence state={assistantState} graphicsMode={graphicsMode} adaptiveScale={adaptiveQuality.scale} reducedMotion={reducedMotion} microphoneLevelRef={microphoneLevelRef} silhouetteCanvasRef={silhouetteCanvasRef} orbMode={orbMode} onToggleOrbMode={() => setOrbMode((value) => !value)} />
        <div className="presence-atmosphere" aria-hidden="true" />
        <div className="presence-caption">
          <div className="presence-wordmark"><span className="brand-mark" aria-hidden="true"><span /><span /><span /><span /></span><span>MOSAIC</span></div>
          <button className={`presence-state-control state-${assistantState}`} type="button" onClick={nextAssistantState} aria-label={`MOSAIC is ${stateLabels[assistantState]}. Change presence state`}>
            <span className="state-indicator" />{stateLabels[assistantState]}<ChevronDown />
          </button>
          <span className="presence-note">{presenceNote}</span>
        </div>
        <button className="presence-size-toggle" type="button" onClick={() => setPresenceExpanded((expanded) => !expanded)} aria-label={presenceExpanded ? 'Make the particle presence smaller' : 'Restore the full-size particle presence'}>
          {presenceExpanded ? 'MINIMIZE PRESENCE' : 'RESTORE PRESENCE'}<ArrowUpRight />
        </button>
      </aside>
      <SilverParticleHalo settings={particleSettings} systemReducedMotion={reducedMotion} adaptiveScale={adaptiveQuality.scale} silhouetteCanvasRef={silhouetteCanvasRef} />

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
        <button className="workspace-switcher" type="button" onClick={() => showNotice('Workspace switching is not connected in this preview.')}>
          <span className="workspace-avatar">S</span>
          <span className="workspace-copy"><strong>Studio workspace</strong><small>Personal space</small></span>
          <ChevronDown className="workspace-chevron" />
        </button>
        <button className="search-trigger" type="button" onClick={() => document.getElementById('mosaic-composer')?.focus()} aria-label="Focus the command input">
          <Search /><span>Command input</span><kbd><Command /> K</kbd>
        </button>
        <nav className="navigation-list">
          {navGroups.map((group) => (
            <div className="nav-group" key={group.title}>
              <div className="nav-group-label">{group.title}</div>
              {group.items.map(({ id, label, icon: Icon }) => (
                <button key={id} className={`nav-item ${activeSection === id ? 'active' : ''}`} type="button" onClick={() => selectSection(id)} aria-current={activeSection === id ? 'page' : undefined} title={sidebarCollapsed ? label : undefined}>
                  <Icon /><span>{label}</span>
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button className="profile-button" type="button" onClick={() => selectSection('settings')} aria-label="Open settings">
            <span className="profile-avatar">A</span>
            <span className="profile-copy"><strong>Alex Morgan</strong><small>Personal account</small></span>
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
            <button className="system-strip" type="button" onClick={() => setSystemPanelOpen((open) => !open)} aria-label={`System details: ${connectionLabel}`} aria-expanded={systemPanelOpen} aria-controls="system-details">
              <span className="system-strip-light" /><span className="system-strip-label">{connectionLabel}</span><span className="system-strip-divider" /><span className="system-strip-detail">{connection.mode === 'demo' ? 'SYNTHETIC DATA' : `AUTH ${backend?.authentication.toUpperCase() || 'UNKNOWN'}`}</span><ChevronDown />
            </button>
            <button className="icon-button notifications-button" type="button" aria-label="Notifications" onClick={() => showNotice('There are no connected notifications.')}><Bell /></button>
            <button className="mode-select" type="button" onClick={() => mode === 'focus' ? returnFromFocus() : setMode('focus')} aria-pressed={mode === 'focus'}>
              <span className="mode-select-icon"><Sparkles /></span><span>{mode === 'focus' ? 'Exit focus' : 'Focus'}</span>
            </button>
          </div>
        </header>

        <aside className={`system-detail-panel ${systemPanelOpen ? 'is-open' : ''}`} id="system-details" aria-label="System details" hidden={!systemPanelOpen}>
          <div className="system-detail-heading"><span>SYSTEM / PREVIEW</span><button className="icon-button" type="button" onClick={() => setSystemPanelOpen(false)} aria-label="Close system details"><Plus /></button></div>
          <dl>
            <div><dt>Model discovery</dt><dd>{resultLabel(backend?.models)}</dd></div><div><dt>Runtime</dt><dd>{resultLabel(backend?.runtime)}</dd></div><div><dt>Authentication</dt><dd>{backend?.authentication || 'unknown'}</dd></div>
            <div><dt>Storage</dt><dd>Not connected</dd></div>
            <div><dt>Voice input</dt><dd>{microphoneActive ? 'Microphone active locally' : 'Off until requested'}</dd></div>
            <div><dt>Rendering</dt><dd>Canvas particles · {graphicsMode}</dd></div>
          </dl>
          <ConnectionControls />
        </aside>

        {mode === 'overview' && activeSection === 'overview' && (
          <OverviewScreen assistantState={assistantState} onChangeState={nextAssistantState} onSelectSection={selectSection} />
        )}
        {mode === 'chat' && <ChatScreen messages={messages} assistantState={assistantState} onChangeState={nextAssistantState} onNewConversation={() => setMessages([])} />}
        {mode === 'work' && (activeSection === 'models' || activeSection === 'resources' ? <BackendWorkspace section={activeSection} /> : isFeatureSection(activeSection)
          ? <FeatureWorkspace section={activeSection} onNotice={showNotice} />
          : <WorkScreen section={activeSection} label={activeLabel} onNotice={showNotice} graphicsMode={graphicsMode} setGraphicsMode={setGraphicsMode} adaptiveQualityEnabled={adaptiveQualityEnabled} adaptiveTier={adaptiveQuality.tier} setAdaptiveQualityEnabled={setAdaptiveQualityEnabled} reducedMotion={reducedMotion} setReducedMotion={setReducedMotion} particleSettings={particleSettings} setParticleSettings={setParticleSettings} restoreParticleDefaults={restoreParticleDefaults} />)}
        {mode === 'focus' && <FocusScreen assistantState={assistantState} onChangeState={nextAssistantState} onExit={returnFromFocus} message={message} setMessage={setMessage} onSubmit={submitMessage} onKeyDown={handleComposerKeyDown} onMic={toggleMicrophone} onAttachment={() => showNotice('File attachments are not connected in this preview.')} />}

        {mode !== 'focus' && (
          <Composer message={message} setMessage={setMessage} onSubmit={submitMessage} onKeyDown={handleComposerKeyDown} onMic={() => {
            void toggleMicrophone()
            setActiveSection('overview')
            setMode('overview')
          }} onAttachment={() => showNotice('File attachments are not connected in this preview.')} />
        )}
      </section>

      {notice && <div className="toast-notice" role="status"><Check />{notice}</div>}
    </main>
  )
}

function StateButton({ state, onClick, compact = false }: { state: AssistantState; onClick: () => void; compact?: boolean }) {
  return (
    <button className={`assistant-state state-${state} ${compact ? 'state-button-compact' : ''}`} type="button" onClick={onClick} aria-label={`MOSAIC is ${stateLabels[state]}. Change presence state`} title="Change the simulated presence state">
      <span className="state-indicator" /><span>{stateLabels[state]}</span><ChevronDown />
    </button>
  )
}

function OverviewScreen({ assistantState, onChangeState, onSelectSection }: { assistantState: AssistantState; onChangeState: () => void; onSelectSection: (section: SectionId) => void }) {
  const quickLinks: { label: string; detail: string; icon: LucideIcon; section: SectionId }[] = [
    { label: 'Start a conversation', detail: 'Think out loud', icon: SquarePen, section: 'chat' },
    { label: 'Return to projects', detail: 'Pick up where you left off', icon: FolderKanban, section: 'projects' },
    { label: 'Open your notes', detail: 'Keep a thought close', icon: BookOpen, section: 'notes' },
  ]

  return (
    <div className="screen-content overview-content">
      <div className="welcome-row">
        <div className="welcome-copy">
          <div className="eyebrow"><span className="eyebrow-line" /> PERSONAL INTELLIGENCE</div>
          <h1>Good morning,<br /><em>Alex.</em></h1>
          <p>A quieter place to think, make, and move forward.</p>
        </div>
      </div>

      <section className="quick-links" aria-label="Suggested actions">
        <div className="quick-links-heading"><span>BEGIN ANYWHERE</span></div>
        {quickLinks.map(({ label, detail, icon: Icon, section }, index) => (
          <button className={`editorial-link editorial-link-${index + 1}`} key={section} type="button" onClick={() => onSelectSection(section)}>
            <Icon className="editorial-link-icon" />
            <span className="editorial-link-copy"><strong>{label}</strong><small>{detail}</small></span>
            <ArrowUpRight className="editorial-link-arrow" />
          </button>
        ))}
      </section>

      <div className="overview-presence-row">
        <StateButton state={assistantState} onClick={onChangeState} />
        <span className="overview-disclosure">Preview responses are simulated · no model connected</span>
      </div>
    </div>
  )
}

function ChatScreen({ messages, assistantState, onChangeState, onNewConversation }: { messages: { role: 'you' | 'mosaic'; content: string }[]; assistantState: AssistantState; onChangeState: () => void; onNewConversation: () => void }) {
  return (
    <div className="screen-content chat-content">
      <div className="chat-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> CONVERSATION / PREVIEW</div><h1>Let’s think together<span>.</span></h1><p>A clear space for ideas, questions, and next steps.</p></div><button className="icon-button" type="button" aria-label="Start a new conversation" onClick={onNewConversation}><Plus /></button></div>
      <section className="conversation-panel" aria-label="Conversation with MOSAIC">
        <div className="conversation-header"><div className="conversation-avatar"><Sparkles /></div><div><strong>MOSAIC</strong><small>Illustrative responses · Not connected to a model</small></div><StateButton state={assistantState} onClick={onChangeState} compact /></div>
        <div className="message-list" aria-live="polite">
          {messages.length === 0 ? <p className="empty-chat">A new page. Start with a question or an idea.</p> : messages.map((item, index) => <div className={`message-row ${item.role === 'you' ? 'message-from-user' : ''}`} key={`${item.role}-${index}`}>
            {item.role === 'mosaic' && <div className="message-avatar"><Sparkles /></div>}
            <div className="message-body"><span className="message-author">{item.role === 'you' ? 'YOU' : 'MOSAIC'}</span><p>{item.content}</p></div>
            {item.role === 'you' && <div className="user-message-avatar">A</div>}
          </div>)}
        </div>
        <div className="conversation-footnote">Preview only · messages are held in page memory and are not connected to storage.</div>
      </section>
    </div>
  )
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
      <div className="work-assistant-presence"><span className="presence-orb"><Sparkles /></span><span><strong>MOSAIC preview</strong><small>Replies are simulated in this workspace</small></span><button type="button" onClick={() => onNotice('Use the command input below to try the preview.')}>Use command input <ChevronRight /></button></div>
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
      <div className="settings-privacy-note"><ShieldCheck /><p><strong>Preview boundaries</strong><br />No model or storage is connected. Microphone input is requested only when you press the voice control, sampled locally, and never recorded or sent.</p></div>
    </section>
  )
}

function FocusScreen({ assistantState, onChangeState, onExit, message, setMessage, onSubmit, onKeyDown, onMic, onAttachment }: { assistantState: AssistantState; onChangeState: () => void; onExit: () => void; message: string; setMessage: (value: string) => void; onSubmit: (event?: FormEvent<HTMLFormElement>) => void; onKeyDown: (event: ReactKeyboardEvent<HTMLTextAreaElement>) => void; onMic: () => void; onAttachment: () => void }) {
  return (
    <div className="focus-screen"><div className="focus-header"><span className="focus-kicker"><span className="focus-dot" /> FOCUS / {stateLabels[assistantState].toUpperCase()}</span><button className="focus-exit" type="button" onClick={onExit}>Return to workspace <ChevronRight /></button></div><div className="focus-core"><div className="focus-copy"><div className="eyebrow">A MOMENT, JUST FOR YOU</div><h1>What’s on your mind<span>?</span></h1><p>{stateDescriptions[assistantState]}</p><StateButton state={assistantState} onClick={onChangeState} /></div></div><div className="focus-footer"><span>MOSAIC <span className="focus-footer-divider">/</span> PERSONAL INTELLIGENCE</span><span>TAKE YOUR TIME</span></div><Composer variant="focus" message={message} setMessage={setMessage} onSubmit={onSubmit} onKeyDown={onKeyDown} onMic={onMic} onAttachment={onAttachment} /></div>
  )
}

function Composer({ message, setMessage, onSubmit, onKeyDown, onMic, onAttachment, variant }: { message: string; setMessage: (value: string) => void; onSubmit: (event?: FormEvent<HTMLFormElement>) => void; onKeyDown: (event: ReactKeyboardEvent<HTMLTextAreaElement>) => void; onMic: () => void; onAttachment: () => void; variant?: 'focus' }) {
  return (
    <div className={`composer-dock ${variant === 'focus' ? 'composer-dock-focus' : ''}`}>
      <form className="composer" onSubmit={onSubmit}>
        <button className="composer-tool" type="button" aria-label="Add attachment" onClick={onAttachment}><Paperclip /></button>
        <label className="sr-only" htmlFor={variant ? 'focus-composer' : 'mosaic-composer'}>Message MOSAIC</label>
        <textarea id={variant ? 'focus-composer' : 'mosaic-composer'} value={message} onChange={(event) => setMessage(event.target.value)} onKeyDown={onKeyDown} placeholder="Ask MOSAIC anything, or tell it what’s on your mind…" rows={1} />
        <div className="composer-actions"><span className="composer-shortcut"><kbd>↵</kbd> to send</span><button className="composer-tool mic-tool" type="button" onClick={onMic} aria-label="Toggle local microphone visualization" title="Microphone audio is sampled locally only"><Mic /></button><button className="send-button" type="submit" aria-label="Send message" disabled={!message.trim()}><ArrowUp /></button></div>
      </form>
      {variant !== 'focus' && <div className="composer-footnote"><span><ShieldCheck /> Page-only session</span><span className="composer-footnote-separator" /><span>Prototype · responses are simulated</span><span className="composer-footnote-right">MOSAIC <span>·</span> PERSONAL AI OS</span></div>}
    </div>
  )
}
