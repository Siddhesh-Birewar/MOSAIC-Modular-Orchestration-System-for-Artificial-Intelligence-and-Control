'use client';
import {WorkspaceHeader,WorkspaceFeedback} from './workspace-ui';
import {LibraryImport} from './library-import';
import {TextNotesPanel} from '@/components/text-notes';

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { PrivateProductivityClient, type Subject, type Memory, type Note, type Task, type KnowledgeDocument, type NoteInput, type TaskInput } from '@/lib/productivity/client';
import { ProductivityFixture } from '@/lib/productivity/fixture';
import { useConnection } from '@/components/integration/connection';
import { useExperience } from '@/components/experience';
import { capabilityFor } from '@/lib/integration/capabilities';
import { dueAtUtc, dueDateInput } from '@/lib/productivity/task-date';
import { LongDictation, type DictationSnapshot } from '@/lib/voice/dictation';
import type { LiveVoiceController } from '@/components/voice/use-voice-live';

type Section='notes'|'tasks'|'memory'|'knowledge';
type Mode='fixture'|'private';
export type NoteEditorDraft={value:NoteInput;selected:Note|null;tags:string;requestId:string};
const glass:CSSProperties={border:'1px solid rgba(255,255,255,.11)',borderRadius:26,
  background:'var(--surface-card, rgba(255,255,255,.065))',
  boxShadow:'0 20px 60px rgba(0,0,0,.22)',padding:24};
const action:CSSProperties={border:'1px solid rgba(255,255,255,.16)',borderRadius:999,
  background:'rgba(255,255,255,.07)',color:'inherit',padding:'9px 16px',cursor:'pointer'};
const field:CSSProperties={width:'100%',border:'1px solid rgba(255,255,255,.15)',borderRadius:14,
  background:'rgba(255,255,255,.045)',color:'inherit',padding:'11px 14px'};
const EMPTY_NOTE:NoteInput={title:'',content:'',category:null,subject_id:null,tags:[],archived:false};
const EMPTY_TASK:TaskInput={title:'',description:'',note_id:null,priority:'normal'};
function provenance(value:unknown):string|null {
  if(!value||typeof value!=='object'||Array.isArray(value))return null;
  if((value as {source_kind?:unknown}).source_kind==='desktop_text')return 'Desktop text source · audio/provider unverified';
  const checkpoints=(value as {checkpoints?:unknown}).checkpoints;
  if(!Array.isArray(checkpoints))return 'Capture provenance attached · review required';
  const ids=checkpoints.map(row=>row&&typeof row==='object'?(row as {source_id?:unknown}).source_id:null)
    .filter((id):id is string=>typeof id==='string'&&/^C[0-9]{4}$/.test(id)).slice(0,8);
  return ids.length?`Capture sources ${ids.join(', ')} · recognition unverified`:'Capture provenance attached · review required';
}

export function ProductivityWorkspace({section,voice,openNoteId,rememberDraft}:{section:Section;voice?:LiveVoiceController;openNoteId?:string;rememberDraft?:RefObject<NoteEditorDraft|null>}) {
  const {developer}=useExperience();
  const connection=useConnection();
  const fixture=useMemo(()=>new ProductivityFixture(),[]);
  const privateClient=useMemo(()=>new PrivateProductivityClient(),[]);
  const [mode,setMode]=useState<Mode>(connection.mode==='demo'?'fixture':'private');
  const [desktop,setDesktop]=useState(false);
  const [storage,setStorage]=useState<'persistent'|'disposable'|null>(null);
  const [unlocked,setUnlocked]=useState(false);
  const [enabled,setEnabled]=useState<boolean|null>(null);
  const [code,setCode]=useState('');
  const [query,setQuery]=useState('');
  const [searchTerm,setSearchTerm]=useState('');
  const [showArchived,setShowArchived]=useState(false);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [notes,setNotes]=useState<Note[]>([]);
  const [tasks,setTasks]=useState<Task[]>([]);
  const [memories,setMemories]=useState<Memory[]>([]);
  const [documents,setDocuments]=useState<KnowledgeDocument[]>([]);
  const [retrieval,setRetrieval]=useState('keyword');
  const [hits,setHits]=useState<unknown[]>([]);
  const [openedNote,setOpenedNote]=useState<Note|null>(null);
  const [selected,setSelected]=useState<Note|null>(()=>rememberDraft?.current?.selected??null);
  const [markdown,setMarkdown]=useState('');
  const [history,setHistory]=useState<Note[]|null>(null);
  const [noteDraft,setNoteDraft]=useState<NoteInput>(()=>rememberDraft?.current?.value??EMPTY_NOTE);
  const [tagsText,setTagsText]=useState(()=>rememberDraft?.current?.tags??'');
  const [taskDraft,setTaskDraft]=useState<TaskInput>(EMPTY_TASK);
  const [subjects,setSubjects]=useState<Subject[]>([]);
  const [remind,setRemind]=useState(false),[taskSearch,setTaskSearch]=useState(''),[taskView,setTaskView]=useState('all');
  const filteredTasks=tasks.filter(t=>(taskView==='all'||t.state===taskView)&&[t.title,t.description].join(' ').toLowerCase().includes(taskSearch.trim().toLowerCase()));
  const [dueDraft,setDueDraft]=useState('');
  const [editingTask,setEditingTask]=useState<Task|null>(null);
  const [memoryDraft,setMemoryDraft]=useState('');
  const [editingMemory,setEditingMemory]=useState<Memory|null>(null);
  const [pendingDelete,setPendingDelete]=useState<string|null>(null);
  const [editing,setEditing]=useState(()=>!!rememberDraft?.current);
  const [dictation,setDictation]=useState<DictationSnapshot>({phase:'idle',seconds:0,transcript:'',reason:null});
  const dictationRef=useRef<LongDictation|null>(null);
  const generation=useRef(0);
  const readSequence=useRef(0);
  const draftNoteRequest=useRef(rememberDraft?.current?.requestId??crypto.randomUUID());
  useEffect(()=>{
    if(rememberDraft&&mode==='private'&&unlocked)
      rememberDraft.current=editing?{value:noteDraft,selected,tags:tagsText,requestId:draftNoteRequest.current}:null;
  },[rememberDraft,mode,unlocked,editing,noteDraft,selected,tagsText]);
  const port=mode==='fixture'?fixture:privateClient;
  const filterKey=JSON.stringify([mode,section,searchTerm,showArchived]);
  const visibleFilter=useRef(filterKey);visibleFilter.current=filterKey;

  const refresh=useCallback(async()=>{
    if(visibleFilter.current!==filterKey)return;
    const current=generation.current,sequence=++readSequence.current;
    if(mode==='private'&&!unlocked){setNotes([]);setTasks([]);setMemories([]);setDocuments([]);return;}
    setLoading(true);setError('');
    try {
      if(section==='notes'){const rows=await port.notes(searchTerm,showArchived);if(generation.current===current&&readSequence.current===sequence&&visibleFilter.current===filterKey)setNotes(rows);}
      if(section==='tasks'){const rows=await port.tasks();if(generation.current===current&&readSequence.current===sequence&&visibleFilter.current===filterKey)setTasks(rows);}
      if(section==='memory'){const rows=searchTerm?await port.searchMemories(searchTerm):await port.memories();if(generation.current===current&&readSequence.current===sequence&&visibleFilter.current===filterKey)setMemories(rows);}
      if(section==='knowledge'){const rows=await port.knowledgeDocuments();if(generation.current===current&&readSequence.current===sequence&&visibleFilter.current===filterKey)setDocuments(rows);}
    }catch(e){if(generation.current===current&&readSequence.current===sequence&&visibleFilter.current===filterKey)setError(e instanceof Error?e.message:'backend_unavailable');}
    finally{if(generation.current===current&&readSequence.current===sequence&&visibleFilter.current===filterKey)setLoading(false);}
  },[mode,unlocked,section,port,searchTerm,showArchived,filterKey]);
  useEffect(()=>{if(connection.mode==='demo')return;let alive=true;void privateClient.status().then(v=>{if(alive){setEnabled(v.enabled);setUnlocked(v.unlocked);setDesktop(v.desktop);setStorage(v.storage);}}).catch(()=>{});return()=>{alive=false;};},[privateClient,connection.mode]);
  useEffect(()=>{switchMode(connection.mode==='demo'?'fixture':'private');},[connection.mode]);
  useEffect(()=>{void refresh();},[refresh]);
  useEffect(()=>{
    if(section!=='notes'||mode!=='private'||!unlocked||!openNoteId){setOpenedNote(null);return;}
    let active=true;
    void privateClient.readNote(openNoteId).then(row=>{if(active)setOpenedNote(row);}).catch(()=>{if(active)setError('Could not open this private note.');});
    return()=>{active=false;};
  },[openNoteId,section,mode,unlocked,privateClient]);
  useEffect(()=>{
    if(section==='tasks'&&mode==='private'&&unlocked){
      const changed=()=>void refresh();
      window.addEventListener('mosaic-tasks-changed',changed);
      return()=>window.removeEventListener('mosaic-tasks-changed',changed);
    }
  },[section,mode,unlocked,refresh]);
  useEffect(()=>{
    if(!editing||mode!=='private'||!unlocked)return;
    let active=true;void privateClient.subjects().then(rows=>{if(active)setSubjects(rows)}).catch(()=>{if(active)setError('Could not load subjects.')});
    return()=>{active=false;};
  },[editing,privateClient,mode,unlocked]);
  useEffect(()=>{
    const changed=()=>{if(section==='notes'&&mode==='private'&&unlocked){setQuery('');setSearchTerm('');setShowArchived(false);void refresh();}};
    window.addEventListener('mosaic-notes-changed',changed);
    return()=>window.removeEventListener('mosaic-notes-changed',changed);
  },[section,mode,unlocked,refresh]);
  useEffect(()=>()=>{void privateClient.dispose();},[privateClient]);
  useEffect(()=>()=>{dictationRef.current?.cancel();voice?.releaseDictation();},[voice?.releaseDictation]);
  useEffect(()=>{if(section!=='notes')dictationRef.current?.cancel();},[section]);

  async function run(work:()=>Promise<unknown>,after='Saved'){
    const current=generation.current;
    setError('');setNotice('');setLoading(true);
    try {await work();if(generation.current!==current)return false;setNotice(after);await refresh();return true;}
    catch(e){if(generation.current===current)setError(e instanceof Error?e.message:'backend_unavailable');return false;}
    finally{if(generation.current===current)setLoading(false);}
  }
  async function unlockPrivate(){
    const current=generation.current;setError('');
    try {await privateClient.unlock(code);if(generation.current!==current){void privateClient.lock();return;}setCode('');setUnlocked(true);setNotice('Private collection unlocked for this session.');}
    catch(e){if(generation.current===current)setError(e instanceof Error?e.message:'unlock_rejected');}
  }
  function switchMode(next:Mode){
    if(next===mode)return;
    if(rememberDraft)rememberDraft.current=null;
    generation.current++;readSequence.current++;
    if(mode==='private'){void privateClient.lock();setUnlocked(false);}
    setMode(next);setNotes([]);setTasks([]);setMemories([]);setDocuments([]);setHits([]);
    setOpenedNote(null);setSelected(null);setMarkdown('');setHistory(null);setEditing(false);setEditingTask(null);setEditingMemory(null);
    setNoteDraft(EMPTY_NOTE);setTaskDraft(EMPTY_TASK);setDueDraft('');setRemind(false);setMemoryDraft('');setTagsText('');setQuery('');setSearchTerm('');setShowArchived(false);setCode('');
    setError('');setNotice('');setPendingDelete(null);setLoading(false);
    if(next==='private')void privateClient.status().then(v=>{setEnabled(v.enabled);setUnlocked(v.unlocked);setDesktop(v.desktop);setStorage(v.storage);}).catch(()=>setEnabled(false));
  }
  function editNote(row:Note|null){draftNoteRequest.current=crypto.randomUUID();setSelected(row);setNoteDraft(row?{title:row.title,content:row.content,category:row.category,subject_id:row.subject_id,tags:row.tags,archived:row.archived}:EMPTY_NOTE);setTagsText(row?.tags.join(', ')||'');setEditing(true);setHistory(null);}
  function reviewDictation(text:string){
    if(!text.trim())return;
    draftNoteRequest.current=crypto.randomUUID();
    setSelected(null);setNoteDraft({...EMPTY_NOTE,title:'Voice note',content:text});setTagsText('voice');setEditing(true);
    setNotice('Transcript ready for review. Edit and save it to Notes.');
  }
  useEffect(()=>{
    const off=()=>dictationRef.current?.cancel();
    window.addEventListener('mosaic-microphone-master-off',off);
    return()=>window.removeEventListener('mosaic-microphone-master-off',off);
  },[]);
  async function startDictation(){
    if(mode!=='private'||!unlocked||!voice?.prepareDictation()){setError('Unlock private Notes and check local voice readiness before dictating.');return;}
    dictationRef.current?.cancel();setError('');setNotice('');
    const capture=new LongDictation(voice.transcribeForNotes,snapshot=>{
      setDictation(snapshot);
      if(['completed','cancelled','error'].includes(snapshot.phase))voice.releaseDictation();
    },reviewDictation);
    dictationRef.current=capture;
    await capture.start();
  }
  async function saveNote(){
    if(!noteDraft.title.trim()||!noteDraft.content.trim()){setError('A title and content are required.');return;}
    const tags=tagsText.split(',').map(t=>t.trim()).filter(Boolean);
    if(tags.length>20||tags.some(t=>t.length>40)){setError('Use at most 20 tags, each up to 40 characters.');return;}
    const input={...noteDraft,tags};
    let saved: Note | null = null;
    const okay=await run(async()=>{
      saved=selected?await port.updateNote(selected.id,input,selected.revision):await port.createNote(input,draftNoteRequest.current);
    },'Note saved.');
    if(okay&&saved){setOpenedNote(saved);setSearchTerm('');setQuery('');setEditing(false);setSelected(null);setNoteDraft(EMPTY_NOTE);setTagsText('');setShowArchived(false);}
  }
  async function saveTask(){
    if(!taskDraft.title.trim()){setError('A task title is required.');return;}
    let due_at:string|null;
    try {due_at=dueAtUtc(dueDraft);}catch{setError('Choose a valid due date and time.');return;}
    const input={...taskDraft,due_at};
    if(remind&&mode==='private'&&(!due_at||Date.parse(due_at)<=Date.now())){setError('Choose a future reminder time.');return;}
    const reminder=remind&&mode==='private';
    const okay=await run(()=>reminder?privateClient.reminder(input,editingTask):editingTask?port.updateTask(editingTask.id,input,editingTask.revision):port.createTask(input),reminder?'Task saved. Approve the reminder below to schedule it.':'Task saved.');
    if(okay){setTaskDraft(EMPTY_TASK);setDueDraft('');setRemind(false);setEditingTask(null);}
  }
  async function exportNote(row:Note){
    if(desktop){await run(async()=>setMarkdown(await port.exportNote(row.id)),'Markdown ready to copy.');return;}
    await run(async()=>{const markdown=await port.exportNote(row.id);const url=URL.createObjectURL(new Blob([markdown],{type:'text/markdown'}));
      const link=document.createElement('a');link.href=url;link.download='mosaic-note.md';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);},'Note exported.');
  }
  const inspectedNote=editing?selected:openedNote;
  const dictating=['starting','recording','paused','finishing'].includes(dictation.phase);
  const title={notes:'Notes',tasks:'Tasks',memory:'Memory',knowledge:'Library'}[section];
  const capability=capabilityFor(section,{demo:mode==='fixture',privateUnlocked:unlocked});
  return <div className="screen-content work-content" aria-label={`${title} productivity workspace`}>
    <WorkspaceHeader title={title}>{section==='notes'&&(mode==='fixture'||unlocked)&&
      <button className="feature-button primary" type="button" disabled={editing||dictating||loading} onClick={()=>editNote(null)}>New note</button>
    }</WorkspaceHeader>
    <div className="capability-line developer-only" role="status" data-capability={capability.kind}>{capability.label} · {capability.detail}</div>
    {developer&&<div className="feature-actions">
      <button hidden={!developer} style={action} type="button" aria-pressed={mode==='fixture'} onClick={()=>switchMode('fixture')}>Fixture preview</button>
      <button hidden={!developer} style={action} type="button" aria-pressed={mode==='private'} onClick={()=>switchMode('private')}>Private local collection</button>
      {developer&&mode==='private'&&unlocked&&<button style={action} type="button" onClick={()=>{generation.current++;readSequence.current++;void privateClient.lock();if(rememberDraft)rememberDraft.current=null;setUnlocked(false);setNotes([]);setTasks([]);setMemories([]);setDocuments([]);setHits([]);setOpenedNote(null);setSelected(null);setMarkdown('');setHistory(null);setEditing(false);setEditingTask(null);setEditingMemory(null);setNoteDraft(EMPTY_NOTE);setTaskDraft(EMPTY_TASK);setDueDraft('');setRemind(false);setMemoryDraft('');setTagsText('');setQuery('');setSearchTerm('');setCode('');}}>Lock private data</button>}
    </div>}
    {mode==='private'&&enabled===null&&<p role="status">Connecting your collection…</p>}
    {mode==='fixture'&&<p role="status">Demo records are temporary and disappear when you leave this screen.</p>}
    {mode==='private'&&desktop&&storage==='disposable'&&<p role="status">This native acceptance collection is temporary. Notes disappear when MOSAIC closes. Use the explicit personal-data launch mode for notes you want to keep.</p>}
    {mode==='private'&&desktop&&storage==='persistent'&&<p role="status">Personal collection on this Mac · saved notes remain after MOSAIC restarts.</p>}
    {mode==='private'&&!unlocked&&desktop&&<p role="status">Restart MOSAIC to reconnect your collection.</p>}
    {mode==='private'&&!unlocked&&!desktop&&enabled!==null&&<form style={glass} onSubmit={e=>{e.preventDefault();void unlockPrivate();}}>
      <h2>Connect your collection</h2><p className="feature-muted">Open the trusted desktop session to connect automatically, or use your developer unlock.</p>
      {enabled===false&&<p role="status">Private productivity is not configured on this local server.</p>}
      <input style={field} type="password" aria-label="Private productivity passphrase" autoComplete="off" value={code} onChange={e=>setCode(e.target.value)} maxLength={256}/>
      <button style={{...action,marginTop:12}} type="submit" disabled={enabled!==true||!code}>Unlock</button>
    </form>}
    {(mode==='fixture'||unlocked)&&<>
      {section!=='notes'&&<div className="feature-actions">
        {(section==='memory'||section==='knowledge')&&<input style={{...field,maxWidth:370}} aria-label={`Search ${title}`} value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing&&e.keyCode!==229&&section!=='knowledge'){const term=query.trim();if(term===searchTerm)void refresh();else setSearchTerm(term);}}} placeholder={section==='knowledge'?'Search your documents':'Search by keyword'}/>}
        {section==='knowledge'&&mode==='private'&&<label>Search method <select value={retrieval} onChange={e=>{setHits([]);setRetrieval(e.target.value)}}><option value="keyword">Keyword · no model</option><option value="semantic">Semantic · local embeddings</option><option value="hybrid">Hybrid · local embeddings</option></select></label>}
        {section==='knowledge'?<button style={action} type="button" onClick={()=>{void run(async()=>setHits(mode==='private'?await privateClient.searchLibrary(query,retrieval):await port.keywordKnowledge(query)),'Search finished.');}} disabled={loading||!query.trim()}>Search</button>:section==='memory'&&<button style={action} type="button" onClick={()=>{const value=query.trim();if(value===searchTerm)void refresh();else setSearchTerm(value);}}>Search</button>}
        <button style={action} type="button" onClick={()=>{void refresh();}}>Refresh</button>
      </div>}
      {loading&&<p role="status">Loading {title.toLowerCase()}…</p>}
      {section==='notes'&&<>
        <div className="notes-workbench">
          <aside className="workspace-surface notes-collection" aria-label="Note collection">
            <form className="notes-search" onSubmit={event=>{
              event.preventDefault();
              if(editing||dictating)return;
              const term=query.trim();
              if(term===searchTerm)void refresh();else setSearchTerm(term);
            }}>
              <input type="search" className="notes-field" aria-label="Search Notes" placeholder="Search notes" value={query} onChange={event=>setQuery(event.target.value)}/>
              <button className="feature-button" type="submit" disabled={editing||dictating}>Search</button>
            </form>
            <div className="feature-actions notes-filters" aria-label="Filter notes">
              <button className="feature-button" type="button" aria-pressed={!showArchived} disabled={editing||dictating} onClick={()=>setShowArchived(false)}>Active</button>
              <button className="feature-button" type="button" aria-pressed={showArchived} disabled={editing||dictating} onClick={()=>setShowArchived(true)}>Archived</button>
            </div>
            {!loading&&notes.length===0&&<WorkspaceFeedback>{showArchived?'No archived notes found.':'No active notes found.'}</WorkspaceFeedback>}
            <ul className="note-index">
              {notes.map(row=><li key={row.id}><button type="button" disabled={editing||dictating}
                aria-current={inspectedNote?.id===row.id?'true':undefined} onClick={()=>{setOpenedNote(row);setHistory(null);setMarkdown('');}}>
                <strong>{row.title}</strong><span>{row.content.slice(0,140)}</span>
                <small>{new Date(row.updated_at).toLocaleDateString()}{row.tags.length>0&&' · '+row.tags.join(', ')}</small>
              </button></li>)}
            </ul>
          </aside>
          <div className="notes-main">
            {inspectedNote&&<details className="workspace-surface notes-inspector">
              <summary>Note details</summary>
              <dl>
                {inspectedNote.created_at&&<><dt>Created</dt><dd>{new Date(inspectedNote.created_at).toLocaleString()}</dd></>}
                <dt>Last modified</dt><dd>{new Date(inspectedNote.updated_at).toLocaleString()}</dd>
                <dt>Revision</dt><dd>{inspectedNote.revision}</dd>
                {inspectedNote.tags.length>0&&<><dt>Tags</dt><dd>{inspectedNote.tags.join(', ')}</dd></>}
                {provenance(inspectedNote.capture)&&<><dt>Source</dt><dd>{provenance(inspectedNote.capture)}</dd></>}
              </dl>
              <div className="feature-actions">
                <button className="feature-button" type="button" disabled={loading} onClick={()=>void run(async()=>setHistory(await port.revisions(inspectedNote.id)),'Revision history loaded.')}>Show revisions</button>
                {!editing&&<button className="feature-button" type="button" disabled={loading||dictating} onClick={()=>void run(async()=>{
                  setOpenedNote(await port.archiveNote(inspectedNote.id,inspectedNote.revision,!inspectedNote.archived));
                },inspectedNote.archived?'Note restored.':'Note archived.')}>{inspectedNote.archived?'Restore':'Archive'}</button>}
              </div>
              {history&&<div className="note-revisions"><h3>Revision history</h3>{history.map(row=><details key={row.revision}><summary>Revision {row.revision} · {row.title}</summary><p className="note-content">{row.content}</p></details>)}</div>}
            </details>}
            {openedNote&&!editing&&<article className="workspace-surface note-reader" aria-label="Opened note">
              <header className="note-title-row"><div><h2>{openedNote.title}</h2><span className="feature-muted">{openedNote.archived?'Archived':'Saved'}</span></div>
                <div className="feature-actions">
                  {!openedNote.archived&&<button className="feature-button primary" disabled={loading||dictating} onClick={()=>editNote(openedNote)}>Edit note</button>}
                  <button className="feature-button" disabled={loading} onClick={()=>void exportNote(openedNote)}>Export</button>
                </div>
              </header>
              <p className="note-content">{openedNote.content}</p>
            </article>}
            {editing&&<form className="workspace-surface note-reader" onSubmit={event=>{event.preventDefault();void saveNote();}}>
              <header className="note-title-row"><div><h2>{selected?'Edit note':'New note'}</h2><span className="feature-muted">Unsaved draft</span></div>
                <div className="feature-actions"><button className="feature-button primary" type="submit" disabled={loading}>Save note</button>
                <button className="feature-button" type="button" disabled={loading} onClick={()=>{setEditing(false);setSelected(null);setNoteDraft(EMPTY_NOTE);setTagsText('');}}>Discard edit</button></div>
              </header>
              <input className="notes-field note-title-input" aria-label="Note title" maxLength={200} value={noteDraft.title} onChange={event=>setNoteDraft({...noteDraft,title:event.target.value})} placeholder="Title"/>
              <textarea className="notes-field note-editor" aria-label="Note content" maxLength={50000} value={noteDraft.content} onChange={event=>setNoteDraft({...noteDraft,content:event.target.value})} placeholder="Write your note"/>
              <div className="note-fields">
                <label className="feature-field">Category<input value={noteDraft.category??''} maxLength={80} onChange={event=>setNoteDraft({...noteDraft,category:event.target.value||null})}/></label>
                {mode==='private'&&<label className="feature-field">Subject<select value={noteDraft.subject_id??''} onChange={event=>setNoteDraft({...noteDraft,subject_id:event.target.value||null})}><option value="">No subject</option>{subjects.map(subject=><option key={subject.id} value={subject.id}>{subject.name}</option>)}</select></label>}
                <label className="feature-field">Tags<input value={tagsText} onChange={event=>setTagsText(event.target.value)} placeholder="Comma-separated tags"/></label>
              </div>
            </form>}
            {!openedNote&&!editing&&<section className="workspace-surface note-reader"><h2>Select a note</h2><p className="feature-muted">Choose a saved note or create a new one.</p></section>}
            {markdown&&<section className="workspace-surface note-reader"><textarea className="notes-field" rows={8} aria-label="Exported Markdown" readOnly value={markdown} onFocus={event=>event.target.select()}/><button className="feature-button" type="button" onClick={()=>setMarkdown('')}>Close Markdown</button></section>}
          </div>
        </div>
        {mode==='private'&&unlocked&&<details className="workspace-surface notes-support"><summary>Import desktop text</summary><TextNotesPanel client={privateClient}/></details>}
        {mode==='private'&&unlocked&&<details className="workspace-surface notes-support"><summary onClick={event=>{if(dictating)event.preventDefault();}}>Dictate a note</summary><p className="feature-muted">Unsaved text is temporary until you save a Note. Record up to 5 minutes. MOSAIC transcribes short chunks locally; review the text before saving. This is separate from the Chat microphone.</p><div className="feature-actions"><button style={action} type="button" disabled={editing||!voice?.canDictate||['starting','recording','paused','finishing'].includes(dictation.phase)} onClick={()=>{void startDictation();}}>Start dictation</button>{dictation.phase==='recording'&&<button style={action} type="button" onClick={()=>dictationRef.current?.pause()}>Pause</button>}{dictation.phase==='paused'&&<button style={action} type="button" onClick={()=>dictationRef.current?.resume()}>Resume</button>}{['recording','paused'].includes(dictation.phase)&&<button style={action} type="button" onClick={()=>{void dictationRef.current?.finish();}}>Stop and review</button>}{['starting','recording','paused','finishing'].includes(dictation.phase)&&<button style={action} type="button" onClick={()=>dictationRef.current?.cancel()}>Cancel</button>}</div><p role="status">{dictation.phase==='recording'||dictation.phase==='paused'?`${dictation.phase==='paused'?'Paused':'Recording'} · ${Math.floor(dictation.seconds/60)}:${String(dictation.seconds%60).padStart(2,'0')}`:dictation.phase==='finishing'?'Finishing local transcription…':dictation.phase==='completed'?'Transcript ready for review.':dictation.phase==='error'?'Dictation stopped. Review the error below.':'Microphone is off.'}</p>{dictation.transcript&&<p className="feature-muted">Transcript so far: {dictation.transcript.slice(-350)}</p>}{dictation.phase==='error'&&<p role="alert">{dictation.reason==='resource_deferred'?'Local speech recognition was deferred by memory protection. Your completed text is still available below.':dictation.reason==='microphone_interrupted'?'The microphone was interrupted. You can review the completed text or start a new dictation.':dictation.reason==='dictation_audio_inactive'?'Microphone opened but delivered no audio samples. Try again while this window is visible.':dictation.reason==='dictation_backpressure'?'Transcription fell behind recording. The microphone stopped to protect memory.':dictation.reason==='dictation_no_speech'?'No speech was transcribed.':'Dictation could not complete. Your completed text is preserved below.'}</p>}{dictation.phase==='error'&&dictation.transcript&&<button style={action} type="button" onClick={()=>reviewDictation(dictation.transcript)}>Review partial transcript</button>}</details>}
      </>}
      {section==='tasks'&&<><div style={glass}><h2>{editingTask?'Edit task':'New task'}</h2><p className="feature-muted">Reminders appear in the local inbox while MOSAIC is running. Editing a task cancels its old reminder.</p><input style={field} aria-label="Task title" maxLength={200} value={taskDraft.title} onChange={e=>setTaskDraft({...taskDraft,title:e.target.value})} placeholder="Task title"/><textarea style={{...field,marginTop:10}} aria-label="Task description" maxLength={4000} value={taskDraft.description} onChange={e=>setTaskDraft({...taskDraft,description:e.target.value})} placeholder="Details (optional)"/><label className="feature-muted" style={{display:'block',marginTop:10}}>Due date and time (optional)<input style={{...field,marginTop:6}} type="datetime-local" aria-label="Task due date" value={dueDraft} onChange={e=>setDueDraft(e.target.value)}/></label>
        <label>Priority <select value={taskDraft.priority} onChange={e=>setTaskDraft({...taskDraft,priority:e.target.value as TaskInput['priority']})}>{['low','normal','high'].map(p=><option key={p}>{p}</option>)}</select></label>
        {mode==='private'&&storage==='persistent'&&<label><input type="checkbox" checked={remind} onChange={e=>setRemind(e.target.checked)}/> Request a reminder at the due time</label>}<div style={{display:'flex',gap:8,marginTop:10}}><button style={action} type="button" onClick={()=>{void saveTask();}}>{editingTask?'Save task':'Create task'}</button>{editingTask&&<button style={action} type="button" onClick={()=>{setEditingTask(null);setTaskDraft(EMPTY_TASK);setDueDraft('');setRemind(false);}}>Cancel edit</button>}</div></div>
        <input style={field} aria-label="Search tasks" placeholder="Search tasks" value={taskSearch} onChange={e=>setTaskSearch(e.target.value)}/>
        <select aria-label="Task status" value={taskView} onChange={e=>setTaskView(e.target.value)}>{['all','open','completed','cancelled','proposed'].map(v=><option key={v}>{v}</option>)}</select>
        {!loading&&filteredTasks.length===0&&<p role="status">No matching tasks.</p>}{filteredTasks.map(row=><div className="task-row" key={row.id}><span className="task-copy"><strong>{row.title}</strong><small>{row.description||row.priority} · {row.state}{row.due_at?` · Due ${new Date(row.due_at).toLocaleString()}`:''} · {row.reminder_state}{row.remind_at?' · '+new Date(row.remind_at).toLocaleString():''}</small></span><div style={{display:'flex',gap:6}}>{row.state==='open'&&<>{row.origin==='manual'&&mode==='private'&&row.reminder_state==='needs_approval'&&<button style={action} disabled={loading} onClick={()=>void run(()=>privateClient.approveReminder(row),'Reminder scheduled in the local inbox.')}>Approve reminder</button>}{row.origin==='manual'&&<button style={action} type="button" onClick={()=>{setEditingTask(row);setRemind(!!row.remind_at);setTaskDraft({title:row.title,description:row.description,note_id:row.note_id,priority:row.priority,due_at:row.due_at});setDueDraft(dueDateInput(row.due_at));}}>Edit</button>}<button style={action} type="button" onClick={()=>{void run(()=>port.completeTask(row.id,row.revision),'Task completed.');}}>Complete</button><button style={action} type="button" onClick={()=>{void run(()=>port.cancelTask(row.id,row.revision),'Task cancelled.');}}>Cancel</button></>}</div></div>)}</>}
      {section==='memory'&&<><div style={glass}><h2>{editingMemory?'Edit manual memory':'Memory'}</h2><p className="feature-muted">Save only what you want MOSAIC to remember.</p><textarea style={field} aria-label="Memory text" maxLength={4000} value={memoryDraft} onChange={e=>setMemoryDraft(e.target.value)} placeholder="A fact you choose to retain"/><div style={{display:'flex',gap:8,marginTop:10}}><button style={action} type="button" onClick={()=>{if(!memoryDraft.trim()){setError('Memory text is required.');return;}void run(()=>editingMemory?port.updateMemory(editingMemory.id,{text:memoryDraft,category:editingMemory.category,source:editingMemory.source,enabled:editingMemory.enabled,importance:editingMemory.importance}):port.createMemory({text:memoryDraft,category:null,source:'manual',enabled:true,importance:null}),'Memory saved.').then(ok=>{if(ok){setMemoryDraft('');setEditingMemory(null);}});}}>{editingMemory?'Save edit':'Save memory'}</button>{editingMemory&&<button style={action} type="button" onClick={()=>{setEditingMemory(null);setMemoryDraft('');}}>Cancel edit</button>}</div></div>
        {!loading&&memories.length===0&&<p role="status">No memories found.</p>}{memories.map(row=><div style={{...glass,marginTop:10}} key={row.id}><p>{row.text}</p><small>{row.enabled?'Active':'Disabled'} · {row.category||'Uncategorized'}{row.source?' · Source: '+row.source:''}</small><div style={{display:'flex',gap:8,marginTop:10}}><button style={action} type="button" onClick={()=>{setEditingMemory(row);setMemoryDraft(row.text);}}>Edit</button><button style={action} type="button" onClick={()=>{void run(()=>port.updateMemory(row.id,{text:row.text,category:row.category,source:row.source,enabled:!row.enabled,importance:row.importance}),'Memory updated.');}}>{row.enabled?'Disable':'Enable'}</button><button style={action} type="button" onClick={()=>setPendingDelete(row.id)}>Delete</button></div>{pendingDelete===row.id&&<div role="alert" style={{marginTop:10}}>Delete this memory permanently? <button style={action} type="button" onClick={()=>{void run(()=>port.deleteMemory(row.id,true),'Memory deleted.');setPendingDelete(null);}}>Confirm delete</button> <button style={action} type="button" onClick={()=>setPendingDelete(null)}>Keep memory</button></div>}</div>)}</>}
      {section==='knowledge'&&<>{mode==='private'&&<LibraryImport client={privateClient} refresh={refresh}/>}{!loading&&documents.length===0&&<p role="status">No knowledge documents found.</p>}{documents.map(row=><div style={{...glass,marginTop:10}} key={row.id}><strong>{row.title}</strong><small> · {row.status}</small></div>)}{hits.length>0&&<><p role="status">{hits.length} results</p>{hits.map((value,index)=>{const hit=value as {title?:string;text?:string;page?:number;filename?:string};return <article className="feature-list-row" key={index}><div><strong>{hit.title||hit.filename||'Source document'}</strong><p>{hit.text}</p>{hit.page!=null&&<small>Page {hit.page}</small>}</div></article>;})}</>}</>}
    </>}
    {notice&&<p role="status">{notice}</p>}
    {error&&<p role="alert">{error==='productivity_locked'||error==='unlock_rejected'?'Unlock private productivity again.':error==='backend_unavailable'?'Local backend disconnected. Your pending input remains here.':error==='note_revision_changed'||error==='task_revision_changed'?'Record changed elsewhere. Refresh and review before saving again.':error.startsWith('resource_')?'AI feature deferred by resource safeguards. Manual operations remain available.':error.replaceAll('_',' ')}</p>}
  </div>;
}
