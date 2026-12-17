'use client'

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react'
import { ArrowUp, ArrowUpRight, MessageSquare, Mic, MicOff, Minus, Pin, PinOff, Square } from 'lucide-react'
import { nativeControl, nativeDragControl } from '@/lib/native-assistant'
import { useChat } from './chat/state'
import { ModelChoice } from './chat/model-choice'
import { microphoneLabel } from './voice/live-panel'
import type { LiveVoiceController } from './voice/use-voice-live'

type Props = {
  pinned: boolean
  liveVoice: boolean
  voice: LiveVoiceController
  message: string
  onMessage: (text: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void
  onOpenSection: (section: 'settings' | 'notes' | 'chat') => void
}

const voiceStatus: Record<string, string> = {
  listening: 'Listening', speaking: 'Speaking', permission: 'Starting microphone',
  transcribing: 'Transcribing', thinking: 'Thinking', synthesizing: 'Preparing speech',
  playback_ready: 'Audio ready', deferred: 'Resource deferred', error: 'Voice interrupted',
}
const wakeStatus: Record<string, string> = {
  starting: 'Starting wake microphone', listening: 'Listening for Hey MOSAIC',
  armed: 'Listening for Hey MOSAIC', checking: 'Checking wake phrase',
  audio_paused: 'Waiting for microphone', paused: 'Wake paused', error: 'Wake stopped',
}

export function FloatingAssistant({ pinned, liveVoice, voice, message, onMessage, onSubmit, onKeyDown, onOpenSection }: Props) {
  const chat = useChat()
  const [composerOpen, setComposerOpen] = useState(false)
  const input = useRef<HTMLTextAreaElement>(null)
  const chatButton = useRef<HTMLButtonElement>(null)
  const voiceBusy = voice.busy || voice.rearming
  const canSend = !voiceBusy && !chat.busy && !chat.pendingAction && chat.unlocked
  const canListen = liveVoice && chat.unlocked && !chat.busy && !chat.pendingAction
  const needsMicOff = liveVoice && (
    voice.state.phase === 'listening' || voice.state.phase === 'permission' ||
    voice.micTesting || voice.rearming || voice.wakeEnabled ||
    Boolean(voice.wake?.microphone_active || voice.wake?.microphone_owner || voice.microphoneIssue)
  )
  const stopping = voiceBusy || chat.generating
  const status = chat.pendingAction ? 'Approval needed'
    : voice.rearming ? 'Preparing to listen again'
    : voice.micTesting ? 'Testing microphone'
    : (voiceBusy || voice.state.phase === 'deferred' || voice.state.phase === 'error') && voiceStatus[voice.state.phase] ? voiceStatus[voice.state.phase]
    : chat.generating ? 'Responding'
    : chat.busy ? 'Working'
    : voice.wakeEnabled ? wakeStatus[voice.wakeStatus] ?? 'Hey MOSAIC enabled'
    : chat.unlocked ? 'Ready' : 'Unlock in MOSAIC'
  const voiceError = voice.state.reason === 'microphone_busy' ? 'Microphone in use. Stop the other MOSAIC recording first.'
    : voice.state.reason === 'no_speech' ? 'No speech detected. Try Listen again.'
    : voice.state.reason === 'resource_deferred' ? voice.answer ? 'Answer saved. Speech paused by memory protection.' : 'Memory protection paused this request.'
    : voice.state.phase === 'error' ? 'Open MOSAIC to review this request.' : null
  const answer = voice.state.phase === 'deferred' ? voice.answer
    : !chat.error && chat.messages.at(-1)?.role === 'assistant' ? chat.messages.at(-1)?.content : null

  useEffect(() => {
    if (composerOpen) input.current?.focus()
  }, [composerOpen])

  function closeComposer() {
    setComposerOpen(false)
    chatButton.current?.focus()
  }

  return <section className="floating-assistant-controls" aria-label="Floating assistant">
    <FloatingDragGrip/>
    <div className="floating-content">
      <div className="floating-feedback">
        {chat.pendingAction && <div className="floating-result" role="status">
          <p>{chat.pendingAction.prompt}</p>
          <div className="floating-inline">
            <button className="feature-button" type="button" disabled={chat.busy} onClick={()=>void chat.decideAction(true)}>Allow once</button>
            <button className="feature-button" type="button" disabled={chat.busy} onClick={()=>void chat.decideAction(false)}>Decline</button>
          </div>
        </div>}
        {voice.microphoneIssue && <p className="floating-result" role="alert">{voice.microphoneIssue}</p>}
        {voice.wakeReason && voice.wakeEnabled && <p className="floating-result" role="alert">
          {voice.wakeReason === 'resource_deferred' ? 'Wake paused by memory protection.' : 'Wake stopped. Check readiness in Voice settings.'}
        </p>}
        {chat.error && !chat.pendingAction && <p className="floating-result" role="alert">{chat.error}</p>}
        {voiceError && !chat.pendingAction && !chat.error && <p className="floating-result" role="status">{voiceError}</p>}
        {chat.wakeDiagnostics?.trace?.authorization === 'denied' && <button className="feature-button" type="button" onClick={()=>onOpenSection('settings')}>Open local permissions</button>}
        {voice.noteSave && <div className="floating-result" role={voice.noteSave.status === 'saved' ? 'status' : 'alert'}>
          {voice.noteSave.status === 'saved' ? 'Saved in Notes.' : voice.noteSave.status === 'uncertain' ? 'Save interrupted. Check Notes.' : 'Open Chat to save this answer.'}
          {voice.noteSave.status === 'saved' && <button className="feature-button" type="button" onClick={()=>onOpenSection('notes')}>View Notes</button>}
        </div>}
        {composerOpen && chat.draft && !chat.busy && <button className="feature-button" disabled={!!message.trim()} type="button" onClick={()=>{
          if (!chat.draft || message.trim()) return
          onMessage(chat.draft)
          chat.clearDraft()
        }}>Restore draft</button>}
        {!chat.pendingAction && answer && (composerOpen || voice.state.phase === 'deferred') && <p className="floating-result">{answer}</p>}
      </div>
      <div id="floating-chat-panel" className="floating-composer-shell" data-open={composerOpen} inert={!composerOpen} aria-hidden={!composerOpen}
        onKeyDown={event=>{if(event.key==='Escape'){event.stopPropagation();closeComposer()}}}>
        <div className="floating-composer-inner">
          <form className="floating-composer" onSubmit={event=>{if(canSend)onSubmit(event);else event.preventDefault()}}>
            <textarea ref={input} rows={2} maxLength={20000} aria-label="Message MOSAIC" placeholder="Message MOSAIC…" value={message}
              onChange={event=>onMessage(event.target.value)} onKeyDown={event=>{if(canSend)onKeyDown(event)}}/>
            <button className="floating-icon floating-send" title="Send message" aria-label="Send message" disabled={!canSend || !message.trim()}><ArrowUp/></button>
          </form>
          {chat.desktop && chat.unlocked && <details className="floating-options">
            <summary title="Chat settings">Chat settings</summary>
            <div className="floating-inline">
              <ModelChoice compact disabled={voiceBusy || chat.busy}/>
              {voice.wakeEnabled && <button className="feature-button" type="button" onClick={()=>voice.setWakePreferences({enabled:false})}>Disable wake mic</button>}
            </div>
          </details>}
        </div>
      </div>
      <div className="floating-status-row">
        <span className="floating-status" role="status" title={liveVoice ? microphoneLabel(voice) : undefined}>{status}</span>
        {needsMicOff && <button className="floating-icon" type="button" title="Turn off microphone and disable Hey MOSAIC" aria-label="Turn off microphone and disable Hey MOSAIC" onClick={()=>void voice.microphoneOff()}><MicOff/></button>}
      </div>
      <div className="floating-tools" aria-label="Assistant controls" data-visible={composerOpen || stopping || !!chat.pendingAction}>
        <button className="floating-icon" type="button" title={stopping?'Stop':'Listen'} aria-label={stopping?'Stop assistant':'Listen'}
          disabled={!stopping&&!canListen} onClick={()=>{
            if(voiceBusy){voice.cancel();return}
            if(chat.generating){chat.stop();return}
            voice.setAutomatic(true)
            voice.start(true)
          }}>{stopping?<Square/>:<Mic/>}</button>
        <button ref={chatButton} className="floating-icon" type="button" aria-label="Chat" title="Chat" aria-expanded={composerOpen} aria-controls="floating-chat-panel"
          onClick={()=>composerOpen?closeComposer():setComposerOpen(true)}><MessageSquare/></button>
        <button className="floating-icon" type="button" aria-label={pinned?'Unpin floating assistant':'Pin floating assistant'} title={pinned?'Unpin':'Pin'} aria-pressed={pinned}
          onClick={()=>nativeControl(pinned?'unpin':'pin')}>{pinned?<PinOff/>:<Pin/>}</button>
        <button className="floating-icon" type="button" aria-label="Open MOSAIC dashboard" title="Open MOSAIC" onClick={()=>nativeControl('dashboard')}><ArrowUpRight/></button>
        <button className="floating-icon" type="button" aria-label="Hide floating assistant" title="Hide" onClick={()=>nativeControl('hide')}><Minus/></button>
      </div>
    </div>
  </section>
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
    onPointerUp={finish} onPointerCancel={finish}>MOSAIC</div>
}
