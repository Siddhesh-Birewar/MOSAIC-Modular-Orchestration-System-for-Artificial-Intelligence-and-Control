'use client';

import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowDown, Copy, MoreHorizontal, PanelLeft, Plus } from 'lucide-react';
import { useChat } from './state';
import { useConnection } from '@/components/integration/connection';
import {ModelChoice} from './model-choice';
import { ResourceDeferredNotice } from './resource-deferred-notice';
import type { Model } from '@/lib/integration/types';
import { chatStatusCopy, visibleMessages } from '@/lib/chat/view-model';
import type { LiveVoiceController } from '@/components/voice/use-voice-live';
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
    if(line.includes('|')&&/^\s*\|?[ :|\-]*-{3,}[ :|\-]*$/.test(lines[index+1]||'')){
      const cells=(row:string)=>row.trim().replace(/^\||\|$/g,'').split('|').map(cell=>cell.trim());
      const columns=cells(line);
      const rows:string[][]=[];
      index+=2;
      while(index<lines.length&&lines[index].includes('|')&&cells(lines[index]).length===columns.length){
        rows.push(cells(lines[index++]));
      }
      result.push(<div className="chat-table" key={`${keyPrefix}-table-${index}`}>
        <table><thead><tr>{columns.map((cell,i)=><th scope="col" key={i}>{inline(cell)}</th>)}</tr></thead>
          <tbody>{rows.map((row,i)=><tr key={i}>{row.map((cell,j)=><td key={j}>{inline(cell)}</td>)}</tr>)}</tbody></table>
      </div>);
      continue;
    }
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

export function RealChatScreen({ composer, onRestoreDraft, onViewResources, onOpenNotes, voice }: { composer:ReactNode; voice?:LiveVoiceController; onRestoreDraft: (draft: string) => void; onViewResources: () => void; onOpenNotes:()=>void }) {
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
  const [historyOpen,setHistoryOpen]=useState(false),[historyQuery,setHistoryQuery]=useState('');
  const [away,setAway]=useState(false);
  const thread=useRef<HTMLDivElement>(null);
  const following=useRef(true);
  const jump=()=>{
    following.current=true;setAway(false);
    if(thread.current)thread.current.scrollTop=thread.current.scrollHeight;
  };
  useLayoutEffect(()=>{jump();},[chat.current?.id]);
  useLayoutEffect(()=>{
    if(following.current&&thread.current)thread.current.scrollTop=thread.current.scrollHeight;
  },[chat.messages,chat.phase]);
  const historyRows=chat.history.filter(row=>
    ((row.title||'')+' '+row.model+' '+new Date(row.created_at).toLocaleString()).toLocaleLowerCase().includes(historyQuery.trim().toLocaleLowerCase()));
  const dayFormat=new Intl.DateTimeFormat(undefined,{dateStyle:'medium'});
  const groups=new Map<string,typeof historyRows>();
  for(const row of historyRows){
    const date=new Date(row.created_at);
    const day=Number.isFinite(date.getTime())?dayFormat.format(date):'Date unavailable';
    const rows=groups.get(day);
    if(rows)rows.push(row);else groups.set(day,[row]);
  }
  const title=chat.messages.find(message=>message.role==='user')?.content.trim().replace(/\s+/g,' ').slice(0,72)||'New conversation';
  const selectedModel = models.find(model => model.name === chat.model);

  const status = chatStatusCopy(chat.error, chat.phase);
  const renderedMessages = visibleMessages(chat.messages);
  const lastUserMessage=[...renderedMessages].reverse().find(message=>message.role==='user');
  const voiceNoteStatus=voice&&lastUserMessage?.content===voice.transcript?voice.noteSave:null;
  const pendingUserIndex = chat.busy ? renderedMessages.reduce((found, message, index) => message.role === 'user' ? index : found, -1) : -1;
  const runtime=connection.snapshot?.runtime;
  const runtimeState=chat.demo?'Demo':connection.snapshot?.health.ok===false?'Backend disconnected':
    runtime?.ok===false?'Ollama unavailable':chat.phase==='deferred'?'Request deferred':
    chat.phase==='cancelled'?'Stopped':chat.phase==='error'?'Turn incomplete':
    chat.phase==='responding'?'Generating':chat.phase==='thinking'?'Preparing response':
    chat.phase==='queued'?'Waiting for the model':selectedModel?.loaded?'Model resident':
    selectedModel?'Installed · unloaded':connection.snapshot?.models.ok&&chat.model?'Model not installed':'Local session';

  return <div className="screen-content chat-content obsidian-chat">
    <header className="chat-compact-header">
      <div className="chat-title"><span>Conversation</span><h1 title={title}>{title}</h1><p role="status">{runtimeState}</p></div>
      <div className="chat-header-actions">
        {ready&&<><button className="feature-button" type="button" aria-pressed={historyOpen} onClick={()=>setHistoryOpen(!historyOpen)}><PanelLeft/>History</button>
          <ModelChoice compact disabled={voice?.busy}/>
          <button className="feature-button primary" type="button" onClick={chat.fresh} disabled={chat.busy||!!chat.pendingAction}><Plus/>New chat</button></>}
        <details className="chat-actions-menu"><summary aria-label="Conversation options"><MoreHorizontal/></summary><div className="chat-actions-popover">
          <button type="button" onClick={()=>setConfirm('reset')} disabled={!chat.current||chat.busy}>Clear messages</button>
          <button type="button" onClick={()=>setConfirm('delete')} disabled={!chat.current||chat.busy}>Delete conversation</button>
          {voice&&<label className="chat-voice-toggle"><input type="checkbox" checked={voice.speakResponses} onChange={e=>voice.setSpeakResponses(e.target.checked)}/> Speak responses</label>}
          {voice?.responseReady&&!voice.busy&&<button type="button" onClick={voice.replayResponse}>Replay response</button>}
          <button type="button" onClick={onViewResources}>Models and resources</button>
          {!chat.demo&&ready&&<button type="button" onClick={chat.relock}>Lock private chat</button>}
        </div></details>
      </div>
    </header>
    {!chat.demo && !chat.unlocked && chat.desktop && <p role="status">Your local session is locked or expired. Restart MOSAIC to reconnect.</p>}
    {!chat.demo && !chat.unlocked && !chat.desktop && chat.assessed && <form className="feature-toolbar chat-unlock" onSubmit={event => { event.preventDefault(); const value = code; setCode(''); void chat.unlock(value); }}><label className="feature-field">{chat.enabled ? 'Owner chat unlock' : 'Private chat disabled · provision a server-side owner unlock first'}<input aria-label="Owner chat unlock" type="password" value={code} autoComplete="off" onChange={event => setCode(event.target.value)} disabled={!chat.enabled} /></label><button className="feature-button" type="submit" disabled={!chat.enabled || !code}>Unlock private chat</button></form>}

    {!chat.demo && connection.snapshot?.health.ok && !connection.snapshot.runtime.ok && <section className="chat-runtime-notice" aria-label="Ollama recovery">
      <p role="status">Ollama is unavailable. Local commands still work.</p>
      <div className="feature-actions">
        <button className="feature-button" disabled={chat.busy||!chat.unlocked||!!chat.pendingAction} onClick={()=>void chat.send('Start Ollama')}>Request Start Ollama</button>
        <button className="feature-button" onClick={connection.refresh}>Refresh connection</button>
      </div>
    </section>}
    {voice?.busy&&<div className="chat-voice-status" role="status">{voice.state.phase==='listening'?'Listening':voice.state.phase==='speaking'?'Speaking':'Processing voice'} <button type="button" className="feature-button" onClick={()=>voice.cancel()}>{voice.state.phase==='speaking'?'Stop speaking':'Stop voice'}</button></div>}
    {voice?.state.reason==='transcription_language_mismatch'&&<p className="chat-voice-status" role="alert">The transcript did not match the selected language. Review the words in Voice, then choose Hindi or Auto for mixed speech.</p>}
    {voice?.state.phase==='playback_ready'&&<button className="feature-button" onClick={voice.speakResponse}>Play audio</button>}
    {chat.pendingAction && <section className="chat-status-card" role="status" aria-label="Approve desktop action"><div><strong>Approval needed</strong><p>{chat.pendingAction.prompt}</p></div><div className="chat-status-actions"><button className="feature-button primary" type="button" disabled={chat.busy} onClick={()=>void chat.decideAction(true)}>Allow once</button><button className="feature-button" type="button" disabled={chat.busy} onClick={()=>void chat.decideAction(false)}>Decline</button></div></section>}

    <dialog ref={dialogRef} className="chat-confirm-dialog" aria-labelledby="chat-confirm-title" onCancel={event => { event.preventDefault(); setConfirm(null); }}><h2 id="chat-confirm-title">{confirm === 'delete' ? 'Delete this conversation?' : 'Clear this conversation?'}</h2><p>{confirm === 'delete' ? 'This permanently deletes its stored history.' : 'This removes the messages from the stored conversation.'}</p><div><button className="feature-button" type="button" onClick={() => setConfirm(null)}>Keep conversation</button><button className="feature-button danger" type="button" onClick={() => { if (confirm) void chat.mutate(confirm); setConfirm(null); }}>Confirm {confirm}</button></div></dialog>

    <div className={`chat-layout ${historyOpen?'show-history':''}`}>
      {historyOpen&&ready&&<aside className="chat-history" aria-label="Conversation history">
        <label className="feature-field">Search history<input type="search" placeholder="Search title, model or date" value={historyQuery} onChange={e=>setHistoryQuery(e.target.value)}/></label>
        <div className="feature-actions">
          <button className="feature-button" type="button" onClick={chat.fresh} disabled={chat.busy||!!chat.pendingAction}>New conversation</button>
          <button className="feature-button" type="button" onClick={()=>void chat.refresh()} disabled={chat.busy}>Refresh</button>
        </div>
        {historyRows.length===0&&<p className="chat-history-empty">No matching conversations.</p>}
        {[...groups].map(([day,rows])=><section key={day}><h2>{day}</h2><ul>{rows.map(row=><li key={row.id}>
          <button type="button" aria-current={chat.current?.id===row.id?'true':undefined}
            disabled={chat.busy||!!chat.pendingAction} onClick={()=>{void chat.select(row.id);if(window.matchMedia('(max-width: 760px)').matches)setHistoryOpen(false);}}>
            <strong>{row.title||'Untitled conversation'}</strong><span>{row.model}</span>
          </button>
        </li>)}</ul></section>)}
      </aside>}
      <section className="conversation-panel" aria-label="Conversation with MOSAIC">
        <div ref={thread} className="message-list" aria-live="off" onScroll={e=>{
          const node=e.currentTarget;
          const near=node.scrollHeight-node.clientHeight-node.scrollTop<72;
          following.current=near;setAway(!near);
        }}>
          <div className="conversation-column">
        {renderedMessages.length === 0 ? <div className="empty-chat"><h2>What’s on your mind?</h2><p>Ask a question, find a saved note, or run a local action.</p></div> : renderedMessages.map((message, index) => <article className={`message-row ${message.role === 'user' ? 'message-from-user' : 'message-from-assistant'}`} key={`${chat.current?.id || 'new'}-${index}`}><div className="message-body"><span className="message-author">{message.role === 'user' ? 'You' : 'MOSAIC'}</span><SafeMarkdown text={message.content} />{message.role==='assistant'&&<div className="chat-message-actions">
          <button className="feature-button" type="button" onClick={async()=>{try{await navigator.clipboard.writeText(message.content);setNoteResult('Message copied.');}catch{setNoteResult('Select the text to copy it.');}}}>Copy</button>
          {message.role==='assistant' && voice && <button className="feature-button" type="button" disabled={voice.busy || chat.busy} onClick={()=>voice.readAloud(message.content)}>Read aloud</button>}{message.role==='assistant'&&!chat.demo&&<button className="feature-button" type="button" disabled={chat.busy||noteSaving} onClick={()=>{setNoteDraft({title:'Conversation summary',content:message.content,requestId:crypto.randomUUID()});setNoteResult('');}}>Save to Notes</button>}</div>}{message.role === 'user' && index === pendingUserIndex && <span className="message-delivery">Sending</span>}</div></article>)}
      {noteDraft&&<section className="chat-status-card chat-note-review" aria-label="Review note before saving"><div><strong>Save answer to Notes</strong><p>Review this title and text before saving to your private collection.</p><label className="feature-field">Title<input aria-label="Note title" maxLength={200} value={noteDraft.title} onChange={event=>setNoteDraft({...noteDraft,title:event.target.value})}/></label><label className="feature-field">Content<textarea aria-label="Note content" maxLength={50000} value={noteDraft.content} onChange={event=>setNoteDraft({...noteDraft,content:event.target.value})}/></label></div><div className="chat-status-actions"><button type="button" className="feature-button primary" disabled={noteSaving||!noteDraft.title.trim()||!noteDraft.content.trim()} onClick={()=>void saveAnswerNote()}>{noteSaving?'Saving…':'Save note'}</button><button type="button" className="feature-button" onClick={()=>setNoteDraft(null)} disabled={noteSaving}>Cancel</button></div></section>}
      {noteResult&&<div role="status"><p>{noteResult} {noteResult.startsWith('Saved')&&<button type="button" className="feature-button" onClick={onOpenNotes}>Open Notes</button>}</p>{noteDraft&&noteResult.startsWith('Open Notes and unlock')&&<label className="feature-field">Private Notes unlock<input type="password" autoComplete="off" value={noteUnlock} onChange={event=>setNoteUnlock(event.target.value)} /><button type="button" className="feature-button" disabled={!noteUnlock||noteSaving} onClick={()=>void unlockNotesAndSave()}>Unlock Notes and save</button></label>}</div>}
      {voiceNoteStatus&&<p role={voiceNoteStatus.status==='saved'?'status':'alert'}>{voiceNoteStatus.status==='saved'?'This spoken note was saved to Notes.':voiceNoteStatus.status==='uncertain'?'The note save was interrupted. Check Notes before retrying.':'This answer was not saved to Notes. Review it and use Save to Notes.'}{voiceNoteStatus.status==='saved'&&<button type="button" className="feature-button" onClick={onOpenNotes}>Open Notes</button>}</p>}
      {chat.phase==='deferred'&&chat.error.startsWith('resource_')?
        <ResourceDeferredNotice error={chat.error} model={chat.model} grant={chat.desktop&&voice?chat.voiceGrant():undefined} actions={<>
          {chat.draft&&<><button className="feature-button primary" disabled={chat.busy} onClick={()=>void chat.send(chat.draft!)}>Retry saved draft</button>
            <button className="feature-button" onClick={()=>onRestoreDraft(chat.draft!)}>Restore draft</button></>}
          {chat.desktop&&chat.model!=='qwen3:1.7b'&&models.some(row=>row.name==='qwen3:1.7b')&&
            <button className="feature-button" disabled={chat.busy} onClick={()=>void chat.chooseModel('qwen3:1.7b')}>Select Qwen3 1.7B</button>}
        </>}/> : status.title && <section className="chat-status-card" aria-live="polite"><div><strong>{status.title}</strong><p>{status.message}</p></div><div className="chat-status-actions">{chat.draft && <button type="button" className="feature-button primary" onClick={() => onRestoreDraft(chat.draft!)}>Restore draft</button>}{status.code.includes('resource_') && <button type="button" className="feature-button" onClick={onViewResources}>View resources</button>}<button type="button" className="feature-button" onClick={() => void chat.refresh()} disabled={chat.busy}>Refresh conversation history</button></div>{status.code && <details className="chat-error-details developer-only"><summary>Technical details</summary><code>{status.code}</code></details>}</section>}
      {chat.draft && !chat.busy && !status.title && <div className="chat-draft-recovery" role="status"><span>Unsent message saved for recovery.</span><button type="button" className="feature-button" onClick={() => onRestoreDraft(chat.draft!)}>Restore draft</button></div>}
              </div>
      </div>
      {away&&<button className="feature-button chat-jump" type="button" onClick={jump}><ArrowDown/>Latest message</button>}
      <div className="chat-dock">{composer}</div>
      </section>
    </div>
  </div>;
}
