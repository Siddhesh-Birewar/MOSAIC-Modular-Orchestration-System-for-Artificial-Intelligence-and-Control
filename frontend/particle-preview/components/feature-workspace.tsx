'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { VoiceFixturePanel } from '@/components/voice/fixture-panel'
import type { VoiceFixtureController } from '@/components/voice/use-voice-fixture'
import { LiveVoicePanel } from '@/components/voice/live-panel'
import type { LiveVoiceController } from '@/components/voice/use-voice-live'
import { useExperience } from '@/components/experience'
import { capabilityFor } from '@/lib/integration/capabilities'
import {
  Activity, AudioLines, BookOpen, BrainCircuit, CalendarDays, Check, ChevronLeft, ChevronRight,
  Clock3, Cpu, FileText, Headphones, Library, Mic, Pause, Play, Plug, Plus, Search,
  ShieldCheck, Sparkles, Square, Workflow,
  type LucideIcon,
} from 'lucide-react'

export type FeatureSection = 'capture' | 'calendar' | 'documents' | 'automations' | 'models' | 'resources' | 'privacy' | 'memory' | 'knowledge' | 'plugins' | 'voice' | 'activity'

type FeatureWorkspaceProps = { section: FeatureSection; onNotice: (text: string) => void; voiceFixture?: VoiceFixtureController; liveVoice?: LiveVoiceController }

const details: Record<FeatureSection, { title: string; description: string; icon: LucideIcon }> = {
  capture: { title: 'Capture', description: 'Turn a focused session into a transcript and reviewable notes.', icon: Mic },
  calendar: { title: 'Calendar', description: 'See the tasks and reminders you have planned.', icon: CalendarDays },
  documents: { title: 'Documents', description: 'Keep reference files organized and ready to index.', icon: FileText },
  automations: { title: 'Automations', description: 'Review routines, approval steps, and recent run receipts.', icon: Workflow },
  models: { title: 'Models', description: 'Choose a local model profile for each kind of work.', icon: Cpu },
  resources: { title: 'Resources', description: 'See sample background work and its current queue state.', icon: Activity },
  privacy: { title: 'Privacy & permissions', description: 'Review the local-first boundaries before connecting tools.', icon: ShieldCheck },
  memory: { title: 'Memory', description: 'Review what MOSAIC could remember and control each item.', icon: BrainCircuit },
  knowledge: { title: 'Knowledge base', description: 'Explore your reference library and its indexing state.', icon: Library },
  plugins: { title: 'Plugins', description: 'Review tools, health, permissions, and approval requirements.', icon: Plug },
  voice: { title: 'Voice', description: 'Configure the local voice experience and inspect its limits.', icon: Headphones },
  activity: { title: 'Activity', description: 'A content-free timeline of actions in this sample workspace.', icon: Activity },
}

const sampleMemories = [
  { title: 'Writing preference', detail: 'Prefer concise answers with clear next steps.', kind: 'Preference' },
  { title: 'Current project', detail: 'Northstar is the active product strategy workspace.', kind: 'Project' },
  { title: 'Learning goal', detail: 'Study systems thinking in short sessions.', kind: 'Learning' },
]

const sampleDocuments = [
  { name: 'Northstar brief.pdf', group: 'Northstar', pages: 12, status: 'Indexed' },
  { name: 'Field interview notes.md', group: 'Field Notes', pages: 4, status: 'Indexed' },
  { name: 'Reading list.pdf', group: 'Personal', pages: 8, status: 'Needs review' },
]

const sampleTasks = [
  { title: 'Review the Northstar outline', date: 'Dec 5', kind: 'Task' },
  { title: 'Collect Field Notes references', date: 'Dec 8', kind: 'Reminder' },
  { title: 'Systems thinking study session', date: 'Dec 11', kind: 'Learning' },
]

export function FeatureWorkspace({ section, onNotice, voiceFixture, liveVoice }: FeatureWorkspaceProps) {
  const {developer}=useExperience()
  const { title, description, icon: Icon } = details[section]
  if(!developer && section!=='voice')return <div className="screen-content work-content"><div className="work-heading"><div><h1>{title}<span>.</span></h1><p>{description}</p></div></div><p role="status">This workflow is not connected yet.</p></div>
  const capability = capabilityFor(section, { liveVoice: Boolean(liveVoice) })
  return (
    <div className="screen-content work-content feature-workspace">
      <div className="work-heading">
        <div><div className="eyebrow"><span className="eyebrow-line" /> YOUR WORKSPACE</div><h1>{title}<span>.</span></h1><p>{description}</p><span className="capability-line developer-only" role="status" data-capability={capability.kind}>{capability.label} · {capability.detail}</span></div>
        <span className="feature-page-mark"><Icon aria-hidden="true" /></span>
      </div>
      {section === 'capture' && <CaptureFeature onNotice={onNotice} />}
      {section === 'calendar' && <CalendarFeature />}
      {section === 'documents' && <DocumentsFeature onNotice={onNotice} />}
      {section === 'automations' && <AutomationsFeature onNotice={onNotice} />}
      {section === 'models' && <ModelsFeature onNotice={onNotice} />}
      {section === 'resources' && <ResourcesFeature />}
      {section === 'privacy' && <PrivacyFeature />}
      {section === 'memory' && <MemoryFeature onNotice={onNotice} />}
      {section === 'knowledge' && <KnowledgeFeature onNotice={onNotice} />}
      {section === 'plugins' && <PluginsFeature onNotice={onNotice} />}
      {section === 'voice' && (liveVoice ? <LiveVoicePanel voice={liveVoice} /> : <><VoiceFeature onNotice={onNotice} />{voiceFixture && <VoiceFixturePanel fixture={voiceFixture} />}</>)}
      {section === 'activity' && <ActivityFeature />}
      <div className="feature-disclosure developer-only"><ShieldCheck aria-hidden="true" /><span>{section === 'voice' && liveVoice ? 'REAL LOCAL VOICE ACCEPTANCE · EXPLICIT OWNER ACTIONS · DISPOSABLE DATA' : 'LOCAL PREVIEW · sample content only · no service is connected'}</span></div>
    </div>
  )
}

function CaptureFeature({ onNotice }: { onNotice: (text: string) => void }) {
  const [recording, setRecording] = useState(false)
  const [paused, setPaused] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [saved, setSaved] = useState(false)
  const [title, setTitle] = useState('Weekly planning')
  useEffect(() => {
    if (!recording || paused) return
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000)
    return () => window.clearInterval(timer)
  }, [recording, paused])
  const time = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
  return <div className="feature-columns">
    <FeatureCard eyebrow="RECORDER" title={recording ? paused ? 'Capture paused' : 'Sample timer running' : saved ? 'Session saved' : 'Ready when you are'} icon={AudioLines}>
      <div className="capture-clock">{time}</div><p className="feature-muted">Synthetic session timer · microphone is not requested in this preview.</p>
      {!recording && <label className="feature-field"><span>Session title</span><input value={title} onChange={(event) => setTitle(event.target.value)} aria-label="Session title" /></label>}
      <div className="feature-actions">
        {!recording && <FeatureButton primary onClick={() => { setSeconds(0); setRecording(true); setPaused(false); setSaved(false); onNotice('Synthetic capture started. No audio was recorded.') }}><Mic />Start capture</FeatureButton>}
        {recording && <FeatureButton onClick={() => setPaused((value) => !value)}>{paused ? <Play /> : <Pause />}{paused ? 'Resume' : 'Pause'}</FeatureButton>}
        {recording && <FeatureButton primary onClick={() => { setRecording(false); setPaused(false); setSaved(true); onNotice('Sample capture saved to this page preview.') }}><Square />Stop and save</FeatureButton>}
        {recording && <FeatureButton onClick={() => { setRecording(false); setPaused(false); setSeconds(0); onNotice('Sample capture cancelled.') }}>Cancel</FeatureButton>}
      </div>
      <FeatureNotice>In MOSAIC, capture and transcripts are reviewed before notes are kept. This prototype does not record or transcribe audio.</FeatureNotice>
    </FeatureCard>
    <FeatureCard eyebrow="RECENT SESSION" title={saved ? title || 'Weekly planning' : 'Product planning'} icon={FileText}>
      <div className="feature-meta-row"><span>Today · 09:42</span><span className="feature-badge">{saved ? 'Awaiting review' : 'Sample'}</span></div>
      <div className="transcript-sample"><span>00:14</span><p>Let’s start by listing the decisions we need to make this week.</p></div>
      <div className="transcript-sample"><span>00:38</span><p>Keep the next step small enough to finish in one focused block.</p></div>
      <div className="feature-actions"><FeatureButton onClick={() => onNotice('Transcript opened in the local preview.')}>Review transcript</FeatureButton><FeatureButton onClick={() => onNotice('Notes need approval before they are kept.')}>Approve notes</FeatureButton></div>
    </FeatureCard>
  </div>
}

function CalendarFeature() {
  const [month, setMonth] = useState(new Date(2026, 11, 1))
  const year = month.getFullYear()
  const monthIndex = month.getMonth()
  const offset = new Date(year, monthIndex, 1).getDay()
  const days = new Date(year, monthIndex + 1, 0).getDate()
  const cells = [...Array(offset).fill(0), ...Array.from({ length: days }, (_, index) => index + 1)]
  return <div className="feature-columns calendar-layout">
    <FeatureCard eyebrow="MONTH VIEW" title={month.toLocaleDateString('en', { month: 'long', year: 'numeric' })} icon={CalendarDays} actions={<div className="month-switch"><button aria-label="Previous month" onClick={() => setMonth(new Date(year, monthIndex - 1, 1))}><ChevronLeft /></button><button aria-label="Next month" onClick={() => setMonth(new Date(year, monthIndex + 1, 1))}><ChevronRight /></button></div>}>
      <div className="calendar-grid">{['S','M','T','W','T','F','S'].map((day, index) => <span className="calendar-weekday" key={`${day}-${index}`}>{day}</span>)}{cells.map((day, index) => <span key={`${day}-${index}`} className={`calendar-day ${day === 5 && monthIndex === 11 && year === 2026 ? 'today' : ''} ${year === 2026 && monthIndex === 11 && [5,8,11].includes(day) ? 'has-event' : ''}`}>{day || ''}</span>)}</div>
      <FeatureNotice>Calendar is a local agenda preview. No calendar account is connected.</FeatureNotice>
    </FeatureCard>
    <FeatureCard eyebrow="UP NEXT" title="Your agenda" icon={Clock3}>
      {sampleTasks.map((item) => <div className="feature-list-row" key={item.title}><span className="agenda-date">{item.date}</span><span className="feature-list-copy"><strong>{item.title}</strong><small>{item.kind} · Personal workspace</small></span><span className="feature-dot" /></div>)}
    </FeatureCard>
  </div>
}

function DocumentsFeature({ onNotice }: { onNotice: (text: string) => void }) {
  const [query, setQuery] = useState('')
  const [items, setItems] = useState(sampleDocuments)
  const filtered = items.filter((item) => item.name.toLowerCase().includes(query.toLowerCase()))
  return <>
    <div className="feature-toolbar"><label className="feature-search"><Search /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search documents" /></label><FeatureButton primary onClick={() => { setItems((all) => [{ name: `New reference ${all.length + 1}.pdf`, group: 'Personal', pages: 3, status: 'Not indexed' }, ...all]); onNotice('Added a sample document. File access is not enabled.') }}><Plus />Add sample document</FeatureButton></div>
    <FeatureCard eyebrow="LIBRARY" title={`${filtered.length} references`} icon={FileText}>
      {filtered.map((item) => <div className="feature-list-row" key={item.name}><span className="document-icon"><FileText /></span><span className="feature-list-copy"><strong>{item.name}</strong><small>{item.group} · {item.pages} pages</small></span><span className={`feature-badge ${item.status === 'Indexed' ? 'is-good' : ''}`}>{item.status}</span><button className="feature-text-button" onClick={() => onNotice(`${item.name} opened in sample preview.`)}>Open</button></div>)}
      {!filtered.length && <p className="feature-muted">No matching documents.</p>}
    </FeatureCard>
  </>
}

function AutomationsFeature({ onNotice }: { onNotice: (text: string) => void }) {
  const [enabled, setEnabled] = useState([true, false])
  const [runs, setRuns] = useState(2)
  const flows = [
    { name: 'Morning briefing', trigger: 'Weekdays · 8:30 AM', steps: ['Review today’s tasks', 'Summarize saved notes', 'Prepare a short briefing'], approval: false },
    { name: 'Capture follow-up', trigger: 'After a capture is approved', steps: ['Extract action items', 'Draft suggested tasks', 'Wait for your approval'], approval: true },
  ]
  return <div className="feature-columns">
    <div className="feature-stack">{flows.map((flow, index) => <FeatureCard key={flow.name} eyebrow={flow.trigger} title={flow.name} icon={Workflow} actions={<button className={`feature-switch ${enabled[index] ? 'on' : ''}`} aria-label={`${enabled[index] ? 'Disable' : 'Enable'} ${flow.name}`} aria-pressed={enabled[index]} onClick={() => setEnabled((all) => all.map((value, at) => at === index ? !value : value))}><span /></button>}>
      <ol className="feature-steps">{flow.steps.map((step) => <li key={step}>{step}</li>)}</ol><div className="feature-meta-row"><span>{flow.approval ? 'Approval required before changes' : 'Read-only sample workflow'}</span><button className="feature-text-button" onClick={() => { setRuns((value) => value + 1); onNotice('Automation run simulated. No external action was taken.') }}>Run preview</button></div>
    </FeatureCard>)}</div>
    <FeatureCard eyebrow="RUN HISTORY" title={`${runs} sample receipts`} icon={Check}><div className="feature-list-row"><span className="feature-status-dot success" /><span className="feature-list-copy"><strong>Morning briefing</strong><small>Today · completed in preview</small></span><span className="feature-badge is-good">Simulated</span></div><div className="feature-list-row"><span className="feature-status-dot warning" /><span className="feature-list-copy"><strong>Capture follow-up</strong><small>Yesterday · waiting for approval</small></span><span className="feature-badge">Review</span></div></FeatureCard>
  </div>
}

function ModelsFeature({ onNotice }: { onNotice: (text: string) => void }) {
  const [selected, setSelected] = useState('Local general profile')
  const models = [
    { name: 'Local general profile', role: 'Conversation and planning', status: 'Example profile' },
    { name: 'Local fast profile', role: 'Short summaries and routing', status: 'Example profile' },
    { name: 'Embedding profile', role: 'Reference search', status: 'Not connected' },
  ]
  return <FeatureCard eyebrow="LOCAL ROUTING" title="Model profiles" icon={Cpu}>
    <FeatureNotice>No model provider is connected. These are sample routing profiles; choosing one changes this preview only.</FeatureNotice>
    {models.map((model) => <label className="feature-list-row selectable-row" key={model.name}><input type="radio" name="model-profile" checked={selected === model.name} onChange={() => { setSelected(model.name); onNotice(`${model.name} selected for this preview.`) }} /><span className="feature-list-copy"><strong>{model.name}</strong><small>{model.role}</small></span><span className={`feature-badge ${selected === model.name ? 'is-good' : ''}`}>{selected === model.name ? 'Selected' : model.status}</span></label>)}
    <div className="feature-meta-row"><span>Current profile</span><strong>{selected}</strong></div>
  </FeatureCard>
}

function ResourcesFeature() {
  const [paused, setPaused] = useState(false)
  const jobs = [
    { name: 'Capture transcript cleanup', detail: 'Waiting for approval · sample job', value: 'Deferred' },
    { name: 'Reference indexing', detail: 'Northstar brief · sample job', value: paused ? 'Paused' : 'Ready' },
    { name: 'Learning progress summary', detail: 'Personal workspace · sample job', value: 'Idle' },
  ]
  return <div className="feature-columns">
    <FeatureCard eyebrow="BACKGROUND WORK" title="Resource queue" icon={Activity} actions={<FeatureButton onClick={() => setPaused((value) => !value)}>{paused ? <Play /> : <Pause />}{paused ? 'Resume queue' : 'Pause queue'}</FeatureButton>}>
      {jobs.map((job) => <div className="feature-list-row" key={job.name}><span className={`feature-status-dot ${job.value === 'Ready' ? 'success' : 'warning'}`} /><span className="feature-list-copy"><strong>{job.name}</strong><small>{job.detail}</small></span><span className="feature-badge">{job.value}</span></div>)}
      <FeatureNotice>Queue entries are illustrative. No device metrics or background jobs are being reported.</FeatureNotice>
    </FeatureCard>
    <FeatureCard eyebrow="POLICY" title="When work can run" icon={ShieldCheck}><div className="feature-list-row"><span className="feature-list-copy"><strong>On battery</strong><small>Defer longer sample jobs</small></span><span className="feature-badge">Defer</span></div><div className="feature-list-row"><span className="feature-list-copy"><strong>Approval-gated actions</strong><small>Always wait for confirmation</small></span><span className="feature-badge is-good">On</span></div></FeatureCard>
  </div>
}

function PrivacyFeature() {
  const [retention, setRetention] = useState('Delete after transcription')
  const [showAudit, setShowAudit] = useState(false)
  return <div className="feature-columns">
    <FeatureCard eyebrow="DEFAULT DENY" title="Permissions" icon={ShieldCheck}>
      {[
        ['Filesystem roots', 'None allowed'], ['Application launches', 'Ask each time'], ['Registered tools', 'Only typed, reviewed actions'], ['Local API token', 'Not present in this frontend'],
      ].map(([name, value]) => <div className="feature-list-row" key={name}><span className="feature-list-copy"><strong>{name}</strong><small>{value}</small></span><span className="feature-badge is-good">Restricted</span></div>)}
      <FeatureNotice>This screen documents the intended policy. It does not change operating-system permissions.</FeatureNotice>
    </FeatureCard>
    <FeatureCard eyebrow="DATA LIFECYCLE" title="Retention and audit" icon={FileText}>
      <label className="feature-field"><span>Audio retention sample</span><select value={retention} onChange={(event) => setRetention(event.target.value)}><option>Delete after transcription</option><option>Keep for 7 days</option><option>Keep until deleted</option></select></label>
      <label className="feature-toggle-row"><span><strong>Show content-free audit sample</strong><small>No prompts or personal text are displayed.</small></span><input type="checkbox" checked={showAudit} onChange={(event) => setShowAudit(event.target.checked)} /></label>
      {showAudit && <div className="feature-audit-row"><Clock3 /><span>Today · local preview action · no content stored</span></div>}
    </FeatureCard>
  </div>
}

function MemoryFeature({ onNotice }: { onNotice: (text: string) => void }) {
  const [items, setItems] = useState(sampleMemories.map((item) => ({ ...item, enabled: true })))
  const [memoryEnabled, setMemoryEnabled] = useState(true)
  return <>
    <FeatureNotice>Memory is private context that a person can inspect and control. These entries are synthetic and stay in this page session.</FeatureNotice>
    <FeatureCard eyebrow="PERSONAL CONTEXT" title={memoryEnabled ? `${items.filter((item) => item.enabled).length} active memories` : 'Memory is paused'} icon={BrainCircuit} actions={<button className={`feature-switch ${memoryEnabled ? 'on' : ''}`} aria-label={memoryEnabled ? 'Pause memory' : 'Enable memory'} aria-pressed={memoryEnabled} onClick={() => setMemoryEnabled((value) => !value)}><span /></button>}>
      {items.map((item) => <div className="feature-list-row" key={item.title}><span className="memory-type">{item.kind}</span><span className="feature-list-copy"><strong>{item.title}</strong><small>{item.detail}</small></span><button className={`feature-switch ${item.enabled && memoryEnabled ? 'on' : ''}`} aria-label={`${item.enabled ? 'Forget' : 'Restore'} ${item.title}`} aria-pressed={item.enabled} onClick={() => setItems((all) => all.map((entry) => entry.title === item.title ? { ...entry, enabled: !entry.enabled } : entry))}><span /></button></div>)}
      <div className="feature-actions"><FeatureButton onClick={() => onNotice('Memory review opened in preview.')}>Review suggestions</FeatureButton><FeatureButton onClick={() => { setItems([]); onNotice('Sample memories cleared from this page session.') }}>Clear samples</FeatureButton></div>
    </FeatureCard>
  </>
}

function KnowledgeFeature({ onNotice }: { onNotice: (text: string) => void }) {
  const [tab, setTab] = useState<'All sources' | 'Collections'>('All sources')
  return <>
    <div className="feature-toolbar"><div className="feature-tabs">{(['All sources', 'Collections'] as const).map((item) => <button className={tab === item ? 'selected' : ''} key={item} onClick={() => setTab(item)}>{item}</button>)}</div><FeatureButton primary onClick={() => onNotice('Add a sample reference from Documents. Local file access is not enabled.') }><Plus />Add source</FeatureButton></div>
    <div className="feature-columns">
      <FeatureCard eyebrow={tab.toUpperCase()} title={tab === 'All sources' ? 'Reference library' : 'Collections'} icon={Library}>
        {(tab === 'All sources' ? sampleDocuments.map((item) => ({ title: item.name, detail: `${item.group} · ${item.pages} pages`, status: item.status })) : [{ title: 'Northstar', detail: '2 sample sources · refreshed today', status: 'Ready' }, { title: 'Personal reading', detail: '1 sample source · refreshed yesterday', status: 'Ready' }]).map((item) => <button className="feature-list-row feature-row-button" key={item.title} onClick={() => onNotice(`${item.title} opened in the local knowledge preview.`)}><span className="document-icon"><BookOpen /></span><span className="feature-list-copy"><strong>{item.title}</strong><small>{item.detail}</small></span><span className="feature-badge is-good">{item.status}</span><ChevronRight /></button>)}
      </FeatureCard>
      <FeatureCard eyebrow="INDEX STATUS" title="Search readiness" icon={Sparkles}><div className="feature-big-stat">2 <span>of 3</span></div><p className="feature-muted">sample sources indexed</p><div className="feature-progress"><span style={{ width: '67%' }} /></div><FeatureNotice>Search and retrieval are not connected in this prototype.</FeatureNotice></FeatureCard>
    </div>
  </>
}

function PluginsFeature({ onNotice }: { onNotice: (text: string) => void }) {
  const [enabled, setEnabled] = useState([false, false, true])
  const plugins = [
    { name: 'Filesystem reader', type: 'Local tool', risk: 'High', permissions: 'Disabled until narrow roots are configured', approval: 'Read access only' },
    { name: 'Application launcher', type: 'Local tool', risk: 'High', permissions: 'Allowlisted apps only', approval: 'Ask each time' },
    { name: 'Reference index', type: 'MOSAIC tool', risk: 'Low', permissions: 'Sample collection only', approval: 'Preview mode' },
  ]
  return <div className="feature-plugin-grid">{plugins.map((plugin, index) => <FeatureCard key={plugin.name} eyebrow={plugin.type} title={plugin.name} icon={Plug} actions={<button className={`feature-switch ${enabled[index] ? 'on' : ''}`} aria-label={`${enabled[index] ? 'Disable' : 'Enable'} ${plugin.name}`} aria-pressed={enabled[index]} onClick={() => { setEnabled((all) => all.map((value, at) => at === index ? !value : value)); onNotice('Plugin setting changed in this page preview only.') }}><span /></button>}>
    <div className="feature-badge-row"><span className={`feature-badge ${plugin.risk === 'Low' ? 'is-good' : 'is-caution'}`}>{plugin.risk} risk</span><span className="feature-badge">{enabled[index] ? 'Enabled in preview' : 'Disabled'}</span></div><div className="plugin-permission"><small>PERMISSIONS</small><p>{plugin.permissions}</p></div><div className="plugin-permission"><small>APPROVAL</small><p>{plugin.approval}</p></div>
  </FeatureCard>)}</div>
}

function VoiceFeature({ onNotice }: { onNotice: (text: string) => void }) {
  const [language, setLanguage] = useState('Automatic')
  const [voice, setVoice] = useState('Warm · feminine')
  const [previewing, setPreviewing] = useState(false)
  return <div className="feature-columns">
    <FeatureCard eyebrow="VOICE PREFERENCES" title="Input and response" icon={Headphones}>
      <label className="feature-field"><span>Recognition language</span><select value={language} onChange={(event) => setLanguage(event.target.value)}><option>Automatic</option><option>English</option><option>Hindi</option><option>Hinglish</option></select></label>
      <label className="feature-field"><span>Response voice</span><select value={voice} onChange={(event) => setVoice(event.target.value)}><option>Warm · feminine</option><option>Clear · neutral</option><option>Quiet · masculine</option></select></label>
      <label className="feature-field"><span>Speech speed</span><input type="range" min="0.7" max="1.3" step="0.1" defaultValue="1" /></label>
      <FeatureButton primary onClick={() => { setPreviewing(true); window.setTimeout(() => setPreviewing(false), 1400); onNotice('Voice preview is visual only; no audio was played.') }}><AudioLines />{previewing ? 'Previewing…' : 'Preview voice'}</FeatureButton>
    </FeatureCard>
    <FeatureCard eyebrow="VOICE SAFETY" title="Session behavior" icon={ShieldCheck}><div className="feature-list-row"><span className="feature-list-copy"><strong>Microphone</strong><small>Requested only after you press the control</small></span><span className="feature-badge is-good">Off</span></div><div className="feature-list-row"><span className="feature-list-copy"><strong>Audio retention</strong><small>Delete after transcription</small></span><span className="feature-badge">Default</span></div><div className="feature-list-row"><span className="feature-list-copy"><strong>Transcript preview</strong><small>Review recognized text before sending</small></span><span className="feature-badge">Optional</span></div><FeatureNotice>Voice settings are local preview controls. No voice provider is connected.</FeatureNotice></FeatureCard>
  </div>
}

function ActivityFeature() {
  const events = [
    ['09:42', 'Opened Personal workspace', 'Navigation · local preview'],
    ['09:18', 'Reviewed Northstar reference', 'Knowledge · sample action'],
    ['Yesterday', 'Capture notes approved', 'Capture · sample receipt'],
    ['Dec 3', 'Graphics set to Balanced', 'Settings · this device only'],
  ]
  return <FeatureCard eyebrow="RECENT EVENTS" title="Activity timeline" icon={Activity}>
    {events.map(([time, title, detail]) => <div className="activity-event" key={title}><span className="activity-time">{time}</span><span className="activity-line"><span /></span><span className="feature-list-copy"><strong>{title}</strong><small>{detail}</small></span><span className="feature-badge">Sample</span></div>)}
    <FeatureNotice>Activity examples are synthetic. Real audit records should not contain prompts or personal content.</FeatureNotice>
  </FeatureCard>
}

function FeatureCard({ eyebrow, title, icon: Icon, actions, children }: { eyebrow: string; title: string; icon: LucideIcon; actions?: ReactNode; children: ReactNode }) {
  return <section className="feature-card"><header className="feature-card-heading"><span className="feature-card-icon"><Icon aria-hidden="true" /></span><div className="feature-card-title"><small>{eyebrow}</small><h2>{title}</h2></div>{actions}</header><div className="feature-card-body">{children}</div></section>
}

function FeatureButton({ children, onClick, primary = false }: { children: ReactNode; onClick: () => void; primary?: boolean }) {
  return <button className={`feature-button ${primary ? 'primary' : ''}`} type="button" onClick={onClick}>{children}</button>
}

function FeatureNotice({ children }: { children: ReactNode }) {
  return <p className="feature-notice"><ShieldCheck aria-hidden="true" />{children}</p>
}
