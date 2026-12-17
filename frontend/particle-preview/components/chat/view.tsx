'use client';

import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ChevronDown, Copy, MoreHorizontal, Plus, Sparkles } from 'lucide-react';
import { useChat } from './state';
import { useConnection } from '@/components/integration/connection';
import {ModelChoice} from './model-choice';
import { ResourceAssessmentNotice, ResourceDeferredNotice } from './resource-deferred-notice';
import type { Model } from '@/lib/integration/types';
import { chatStatusCopy, visibleMessages } from '@/lib/chat/view-model';
import type { LiveVoiceController } from '@/components/voice/use-voice-live';
import { capabilityFor } from '@/lib/integration/capabilities';
import { PrivateProductivityClient } from '@/lib/productivity/client';
import { saveAssistantAnswer } from '@/lib/chat/save-note';

export function safeLink(url: string): string | undefined {
  try {
    const parsed = new URL(url);
    return ['http:', 'https:'].includes(parsed.protocol) ? parsed.href : undefined;
  } catch {
    return undefined;
  }
}

function inline(text: string): ReactNode[] {
  if (text.length > 4096) return [text];
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^\s)]+\))/g).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith('`') && part.endsWith('`')) return <code key={index}>{part.slice(1, -1)}</code>;
    const match = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (match) {
      const source=match[2].match(/^mosaic-source:\/\/(notes|capture)\/([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i);
      if(source)return <button key={index} type="button" className="feature-button" onClick={()=>window.dispatchEvent(
        new CustomEvent('mosaic-open-local-source',{detail:{kind:source[1],id:source[2]}}))}>{match[1]}</button>;
      const href = safeLink(match[2]);
      return href ? <a key={index} href={href} target="_blank" rel="noopener noreferrer">{match[1]}</a> : part;
    }
    return part;
  });
}

function CodeBlock({ source }: { source: string }) {
  const [copied, setCopied] = useState(false);
  const code = source.replace(/^[^\n]*\n/, '');
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  }
  return <div className="chat-code-block"><button type="button" className="chat-copy-code" onClick={() => void copy()} aria-label={copied ? 'Code copied' : 'Copy code'}><Copy aria-hidden="true" />{copied ? 'Copied' : 'Copy'}</button><pre><code>{code}</code></pre></div>;
}

function textBlocks(source: string, keyPrefix: string): ReactNode[] {
  const lines = source.split('\n');
  const result: ReactNode[] = [];
  let index = 0;
  while (index < lines.length) {
    const line = lines[index];
    const unordered = line.match(/^\s*[-*]\s+(.+)$/);
    const ordered = line.match(/^\s*\d+[.)]\s+(.+)$/);
    if (unordered || ordered) {
      const orderedList = Boolean(ordered);
      const items: string[] = [];
      while (index < lines.length) {
        const item = lines[index].match(orderedList ? /^\s*\d+[.)]\s+(.+)$/ : /^\s*[-*]\s+(.+)$/);
        if (!item) break;
        items.push(item[1]);
        index += 1;
      }
      const List = orderedList ? 'ol' : 'ul';
      result.push(<List key={`${keyPrefix}-list-${index}`}>{items.map((item, itemIndex) => <li key={itemIndex}>{inline(item)}</li>)}</List>);
      continue;
    }
    if (!line.trim()) { index += 1; continue; }
    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      const Tag = heading[1].length === 1 ? 'h2' : heading[1].length === 2 ? 'h3' : 'h4';
      result.push(<Tag key={`${keyPrefix}-heading-${index}`}>{inline(heading[2])}</Tag>);
      index += 1;
      continue;
    }
    if (line.startsWith('> ')) {
      result.push(<blockquote key={`${keyPrefix}-quote-${index}`}>{inline(line.slice(2))}</blockquote>);
      index += 1;
      continue;
    }
    const paragraph = [line];
    index += 1;
    while (index < lines.length && lines[index].trim() && !/^(#{1,3})\s+|^\s*[-*]\s+|^\s*\d+[.)]\s+|^> /.test(lines[index])) {
      paragraph.push(lines[index]);
      index += 1;
    }
    result.push(<p key={`${keyPrefix}-p-${index}`}>{paragraph.map((part, partIndex) => <span key={partIndex}>{partIndex > 0 && <br />}{inline(part)}</span>)}</p>);
  }
  return result;
}

export const SafeMarkdown = memo(function SafeMarkdown({ text }: { text: string }) {
  const blocks = text.split(/(```[\s\S]*?(?:```|$))/g);
  return <>{blocks.map((block, index) => block.startsWith('```')
    ? <CodeBlock key={index} source={block.slice(3, block.endsWith('```') ? -3 : undefined)} />
    : textBlocks(block, String(index)))}</>;
});

function modelSize(size: number | null | undefined) {
  if (size == null || !Number.isFinite(size)) return 'Size unavailable';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let value = size, unit = 0;
  while (value >= 1024 && unit < units.length - 1) { value /= 1024; unit += 1; }
  return `${value >= 10 || unit === 0 ? Math.round(value) : value.toFixed(1)} ${units[unit]}`;
}

export function RealChatScreen({ onRestoreDraft, onViewResources, onOpenNotes, voice }: { voice?:LiveVoiceController; onRestoreDraft: (draft: string) => void; onViewResources: () => void; onOpenNotes:()=>void }) {
  const chat = useChat(), connection = useConnection(), [code, setCode] = useState(''), [confirm, setConfirm] = useState<'reset' | 'delete' | null>(null);
  const notesClient=useMemo(()=>new PrivateProductivityClient(),[]);
  const [noteDraft,setNoteDraft]=useState<{content:string;title:string;requestId:string}|null>(null);
  const [noteSaving,setNoteSaving]=useState(false);
  const [noteResult,setNoteResult]=useState('');
  const [noteUnlock,setNoteUnlock]=useState('');
  const manuallyUnlockedNotes=useRef(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => setConfirm(null), [chat.demo, chat.current?.id]);
  useEffect(()=>{setNoteDraft(null);setNoteResult('');},[chat.current?.id,chat.demo]);
  useEffect(()=>()=>{if(manuallyUnlockedNotes.current)void notesClient.lock();},[notesClient]);
  async function saveAnswerNote(){
    if(!noteDraft||!noteDraft.title.trim()||!noteDraft.content.trim()||noteSaving)return;
    setNoteSaving(true);setNoteResult('');
    try{
      const storage=await saveAssistantAnswer(notesClient,noteDraft.title,noteDraft.content,noteDraft.requestId);
      setNoteDraft(null);setNoteResult(storage==='persistent'?'Saved in Notes on this Mac. Open Notes to review it.':storage==='disposable'?'Saved in Notes for this session. This acceptance collection is deleted when MOSAIC closes.':'Saved in Notes. Open Notes to review it.');
    }catch(error){
      const code=error instanceof Error?error.message:'';
      setNoteResult(code==='productivity_locked'||code==='unlock_rejected'?'Open Notes and unlock your private collection, then try saving again.':code==='note_readback_failed'||code==='backend_unavailable'?'Save confirmation was interrupted. Check Notes before retrying. Your summary is still in Chat.':'Could not save to Notes. Your summary is still in Chat; try again.');
    }finally{setNoteSaving(false);}
  }
  async function unlockNotesAndSave(){
    if(!noteUnlock||!noteDraft||noteSaving)return;
    setNoteSaving(true);setNoteResult('');
    try{
      await notesClient.unlock(noteUnlock);manuallyUnlockedNotes.current=true;setNoteUnlock('');
      const storage=await saveAssistantAnswer(notesClient,noteDraft.title,noteDraft.content,noteDraft.requestId);
      setNoteDraft(null);setNoteResult(storage==='persistent'?'Saved in Notes on this Mac. Open Notes to review it.':storage==='disposable'?'Saved in Notes for this session. This acceptance collection is deleted when MOSAIC closes.':'Saved in Notes. Open Notes to review it.');
    }catch{setNoteUnlock('');setNoteResult('Notes unlock or save failed. Your summary is still in Chat; check the private Notes unlock and try again.');}
    finally{setNoteSaving(false);}
  }
  useEffect(() => {
    const dialog = dialogRef.current;
    if (confirm && dialog && !dialog.open) dialog.showModal();
    else if (!confirm && dialog?.open) dialog.close();
  }, [confirm]);
  const models: Model[] = chat.demo ? [{ name: 'demo-local', loaded: false, size: null }] : connection.snapshot?.models.ok ? connection.snapshot.models.data : [];
  const ready = chat.demo || chat.unlocked;
  const selectedModel = models.find(model => model.name === chat.model);

  const status = chatStatusCopy(chat.error, chat.phase);
  const renderedMessages = visibleMessages(chat.messages);
  const lastUserMessage=[...renderedMessages].reverse().find(message=>message.role==='user');
  const voiceNoteStatus=voice&&lastUserMessage?.content===voice.transcript?voice.noteSave:null;
  const pendingUserIndex = chat.busy ? renderedMessages.reduce((found, message, index) => message.role === 'user' ? index : found, -1) : -1;
  const runtime = connection.snapshot?.runtime;
  const runtimeStatus = !runtime ? 'Unknown' : runtime.ok ? 'Available' : runtime.reason;
  const capability = capabilityFor('chat',{demo:chat.demo,deferred:chat.phase==='deferred'});

  return <div className="screen-content chat-content">
    <div className="chat-heading"><div><div className="eyebrow"><span className="eyebrow-line" />CONVERSATION / {chat.demo ? 'DEMO' : 'LOCAL'}</div><h1>Let’s think together<span>.</span></h1><p>{chat.demo ? 'Synthetic history · separate from real conversations.' : 'A place to think out loud.'}</p><span className="capability-line developer-only" role="status" data-capability={capability.kind}>{capability.label} · {capability.detail}</span></div><button className="icon-button" aria-label="Start a new conversation" onClick={chat.fresh} disabled={chat.busy || !!chat.pendingAction}><Plus /></button></div>

    {!chat.demo && !chat.unlocked && chat.desktop && <p role="status">Your local session is locked or expired. Restart MOSAIC to reconnect.</p>}
    {!chat.demo && !chat.unlocked && !chat.desktop && chat.assessed && <form className="feature-toolbar chat-unlock" onSubmit={event => { event.preventDefault(); const value = code; setCode(''); void chat.unlock(value); }}><label className="feature-field">{chat.enabled ? 'Owner chat unlock' : 'Private chat disabled · provision a server-side owner unlock first'}<input aria-label="Owner chat unlock" type="password" value={code} autoComplete="off" onChange={event => setCode(event.target.value)} disabled={!chat.enabled} /></label><button className="feature-button" type="submit" disabled={!chat.enabled || !code}>Unlock private chat</button></form>}

    {!chat.demo && connection.snapshot?.health.ok && !connection.snapshot.runtime.ok && <p role="status">Ollama is unavailable. Model discovery refreshes automatically after it starts. <button className="feature-button" disabled={chat.busy||!chat.unlocked||!!chat.pendingAction} onClick={()=>void chat.send('Start Ollama')}>Request Start Ollama</button> <button className="feature-button" onClick={connection.refresh}>Refresh connection</button><br/>Allow Ollama under Settings → Local action permissions before requesting a launch.</p>}
    {ready && <div className="chat-toolbar">
      <ModelChoice disabled={voice?.busy}/>
      <label className="feature-field">Conversation history<select aria-label="Conversation history" value={chat.current?.id || ''} disabled={chat.busy || !!chat.pendingAction} onChange={event => event.target.value ? void chat.select(event.target.value) : chat.fresh()}><option value="">New conversation</option>{chat.history.map(conversation => <option key={conversation.id} value={conversation.id}>{conversation.model} · {new Date(conversation.created_at).toLocaleString()}</option>)}</select></label>
      {selectedModel && <details className="chat-model-details developer-only"><summary>Model details <ChevronDown aria-hidden="true" /></summary><dl><div><dt>Installed</dt><dd>Yes</dd></div><div><dt>Loaded</dt><dd>{selectedModel.loaded == null ? 'Unknown' : selectedModel.loaded ? 'Yes' : 'No'}</dd></div><div><dt>Model size</dt><dd>{modelSize(selectedModel.size)}</dd></div><div><dt>Runtime</dt><dd>{runtimeStatus}</dd></div>{connection.snapshot?.resources.ok && <><div><dt>Resource policy</dt><dd>{connection.snapshot.resources.data.policy_enabled == null ? 'Unknown' : connection.snapshot.resources.data.policy_enabled ? 'Enabled' : 'Disabled'}</dd></div>{connection.snapshot.resources.data.last_reason && <div><dt>Latest resource decision</dt><dd>{connection.snapshot.resources.data.last_reason}</dd></div>}</>}</dl></details>}
      <button className="feature-button" onClick={() => void chat.refresh()} disabled={chat.busy}>Refresh history</button>
      {chat.current && <details className="chat-actions-menu"><summary aria-label="Conversation actions" title="Conversation actions"><MoreHorizontal aria-hidden="true" /></summary><div className="chat-actions-popover"><button type="button" aria-label="Clear conversation messages" onClick={() => setConfirm('reset')} disabled={chat.busy}>Clear messages</button><button type="button" aria-label="Delete conversation" onClick={() => setConfirm('delete')} disabled={chat.busy}>Delete conversation</button>{!chat.demo && <button type="button" aria-label="Lock private chat" onClick={chat.relock}>Lock private chat</button>}</div></details>}
    </div>}
    {voice && <label className="motion-setting"><span>Speak responses</span><input type="checkbox" checked={voice.speakResponses} onChange={e=>voice.setSpeakResponses(e.target.checked)}/></label>}
    {voice?.busy && <p role="status">{voice.state.phase==='listening'?'Listening — press the microphone again to send.':voice.state.phase==='speaking'?'Speaking':'Thinking'} <button className="feature-button" onClick={()=>voice.cancel()}>Stop</button></p>}
    {voice?.state.reason && <p role="alert">Voice paused: {voice.state.reason.replaceAll('_',' ')}. Open Settings → Advanced → Diagnostics for details.</p>}
    {voice?.state.phase==='playback_ready' && <button className="feature-button" onClick={voice.speakResponse}>Play audio</button>}
    {voice?.responseReady && !voice.busy && <button className="feature-button" onClick={voice.replayResponse}>Replay last response</button>}
    {ready && !chat.demo && chat.model && <ResourceAssessmentNotice model={chat.model} />}
    {chat.pendingAction && <section className="chat-status-card" role="status" aria-label="Approve desktop action"><div><strong>Approval needed</strong><p>{chat.pendingAction.prompt}</p></div><div className="chat-status-actions"><button className="feature-button primary" type="button" disabled={chat.busy} onClick={()=>void chat.decideAction(true)}>Allow once</button><button className="feature-button" type="button" disabled={chat.busy} onClick={()=>void chat.decideAction(false)}>Decline</button></div></section>}

    <dialog ref={dialogRef} className="chat-confirm-dialog" aria-labelledby="chat-confirm-title" onCancel={event => { event.preventDefault(); setConfirm(null); }}><h2 id="chat-confirm-title">{confirm === 'delete' ? 'Delete this conversation?' : 'Clear this conversation?'}</h2><p>{confirm === 'delete' ? 'This permanently deletes its stored history.' : 'This removes the messages from the stored conversation.'}</p><div><button className="feature-button" type="button" onClick={() => setConfirm(null)}>Keep conversation</button><button className="feature-button danger" type="button" onClick={() => { if (confirm) void chat.mutate(confirm); setConfirm(null); }}>Confirm {confirm}</button></div></dialog>

    <section className="conversation-panel" aria-label="Conversation with MOSAIC">
      <div className="conversation-header"><div className="conversation-avatar"><Sparkles aria-hidden="true" /></div><div><strong>MOSAIC</strong><small>{chat.demo ? 'Explicit demo' : chat.current?.model || 'Select a model'}</small></div><span className={`chat-generation-state ${chat.generating ? 'is-active' : ''}`} role="status">{chat.phase === 'queued' ? 'Waiting for local AI…' : chat.phase === 'thinking' ? 'Preparing response…' : chat.phase === 'responding' ? 'Responding…' : chat.phase === 'approval' ? 'Approval needed' : chat.phase === 'deferred' ? 'Paused' : chat.phase === 'cancelled' ? 'Stopped' : chat.phase === 'error' ? 'Turn incomplete' : chat.phase === 'disconnected' ? 'Disconnected' : 'Ready'}</span>{chat.generating && <button className="feature-button chat-stop" onClick={chat.stop} aria-label="Stop generation">Stop</button>}</div>
      <div className="message-list" aria-live="off">
        {renderedMessages.length === 0 ? <p className="empty-chat">Start with a question or open an existing conversation.</p> : renderedMessages.map((message, index) => <article className={`message-row ${message.role === 'user' ? 'message-from-user' : 'message-from-assistant'}`} key={`${chat.current?.id || 'new'}-${index}`}><div className="message-body"><span className="message-author">{message.role === 'user' ? 'You' : 'MOSAIC'}</span><SafeMarkdown text={message.content} />{message.role==='assistant' && voice && <button className="feature-button" type="button" disabled={voice.busy || chat.busy} onClick={()=>voice.readAloud(message.content)}>Read aloud</button>}{message.role==='assistant'&&!chat.demo&&<button className="feature-button" type="button" disabled={chat.busy||noteSaving} onClick={()=>{setNoteDraft({title:'Conversation summary',content:message.content,requestId:crypto.randomUUID()});setNoteResult('');}}>Save to Notes</button>}{message.role === 'user' && index === pendingUserIndex && <span className="message-delivery">Sending</span>}</div></article>)}
      </div>
      {noteDraft&&<section className="chat-status-card chat-note-review" aria-label="Review note before saving"><div><strong>Save answer to Notes</strong><p>Review this title and text before saving to your private collection.</p><label className="feature-field">Title<input aria-label="Note title" maxLength={200} value={noteDraft.title} onChange={event=>setNoteDraft({...noteDraft,title:event.target.value})}/></label><label className="feature-field">Content<textarea aria-label="Note content" maxLength={50000} value={noteDraft.content} onChange={event=>setNoteDraft({...noteDraft,content:event.target.value})}/></label></div><div className="chat-status-actions"><button type="button" className="feature-button primary" disabled={noteSaving||!noteDraft.title.trim()||!noteDraft.content.trim()} onClick={()=>void saveAnswerNote()}>{noteSaving?'Saving…':'Save note'}</button><button type="button" className="feature-button" onClick={()=>setNoteDraft(null)} disabled={noteSaving}>Cancel</button></div></section>}
      {noteResult&&<div role="status"><p>{noteResult} {noteResult.startsWith('Saved')&&<button type="button" className="feature-button" onClick={onOpenNotes}>Open Notes</button>}</p>{noteDraft&&noteResult.startsWith('Open Notes and unlock')&&<label className="feature-field">Private Notes unlock<input type="password" autoComplete="off" value={noteUnlock} onChange={event=>setNoteUnlock(event.target.value)} /><button type="button" className="feature-button" disabled={!noteUnlock||noteSaving} onClick={()=>void unlockNotesAndSave()}>Unlock Notes and save</button></label>}</div>}
      {voiceNoteStatus&&<p role={voiceNoteStatus.status==='saved'?'status':'alert'}>{voiceNoteStatus.status==='saved'?'This spoken note was saved to Notes.':voiceNoteStatus.status==='uncertain'?'The note save was interrupted. Check Notes before retrying.':'This answer was not saved to Notes. Review it and use Save to Notes.'}{voiceNoteStatus.status==='saved'&&<button type="button" className="feature-button" onClick={onOpenNotes}>Open Notes</button>}</p>}
      {chat.phase === 'deferred' && chat.error.startsWith('resource_') ? <><ResourceDeferredNotice error={chat.error} model={chat.model} />
        {chat.draft&&<button className="feature-button" disabled={chat.busy} onClick={()=>void chat.send(chat.draft!)}>Retry saved draft</button>}
        {chat.desktop&&chat.model!=='qwen3:1.7b'&&<button className="feature-button" disabled={chat.busy} onClick={()=>void chat.chooseModel('qwen3:1.7b')}>Select Qwen3 1.7B</button>}{chat.draft && <button type="button" className="feature-button" onClick={() => onRestoreDraft(chat.draft!)}>Restore draft</button>}</> : status.title && <section className="chat-status-card" aria-live="polite"><div><strong>{status.title}</strong><p>{status.message}</p></div><div className="chat-status-actions">{chat.draft && <button type="button" className="feature-button primary" onClick={() => onRestoreDraft(chat.draft!)}>Restore draft</button>}{status.code.includes('resource_') && <button type="button" className="feature-button" onClick={onViewResources}>View resources</button>}<button type="button" className="feature-button" onClick={() => void chat.refresh()} disabled={chat.busy}>Refresh conversation history</button></div>{status.code && <details className="chat-error-details developer-only"><summary>Technical details</summary><code>{status.code}</code></details>}</section>}
      {chat.draft && !chat.busy && !status.title && <div className="chat-draft-recovery" role="status"><span>Unsent message saved for recovery.</span><button type="button" className="feature-button" onClick={() => onRestoreDraft(chat.draft!)}>Restore draft</button></div>}
      {!status.title && <div className="conversation-footnote">{chat.demo ? 'Demo only · synthetic responses' : 'Recent conversations'} · {chat.history.length} recent conversations</div>}
    </section>
  </div>;
}
