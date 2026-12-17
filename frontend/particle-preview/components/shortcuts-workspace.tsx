'use client';
import {WorkspaceHeader,WorkspaceFeedback} from './workspace-ui';

import {useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent} from 'react';
import {useChat} from '@/components/chat/state';
import {bindingLabel, keyboardBinding, shortcutFeedbackEvent} from '@/lib/shortcut-binding';
import {PrivateProductivityClient, type Shortcut, type ShortcutRun} from '@/lib/productivity/client';

const actions: Record<string,string> = {
  system_clock:'Read local time', system_memory:'Show available memory', system_battery:'Show battery level',
  system_cpu_usage:'Show CPU usage', system_disk:'Show free storage', system_uptime:'Show system uptime',
  system_macos_version:'Show macOS version', applications_launch:'Open an application',
  display_awake_start:'Keep display awake', display_awake_stop:'Stop keeping the display awake',
  display_awake_status:'Show keep-awake status',
};
const appNames=['Calculator','Finder','Notes','Safari','Google Chrome','Visual Studio Code','Ollama'];
const outcomes: Record<string,string> = {
  verified:'Verified result', submitted:'Launch requested', failed:'Failed', permission_denied:'Permission denied', declined:'Declined',
};
const sources: Record<string,string> = {run:'Run button',keyboard:'Keyboard',chat:'Chat',voice:'Voice',wake:'Hey MOSAIC'};
const newDraft=(): Omit<Shortcut,'id'|'revision'>=>({name:'',description:'',tool_id:'system_memory',enabled:true,binding:null,arguments:{},triggers:[]});

function KeyboardCapture({binding,onChange,conflict,testOnly=false}: {
  binding:string|null;onChange?:(binding:string|null)=>void;conflict?:(binding:string)=>string|undefined;testOnly?:boolean;
}) {
  const [mode,setMode]=useState<'record'|'test'|null>(null);
  const [message,setMessage]=useState('');
  const [modifiers,setModifiers]=useState<string[]>([]);
  const [letter,setLetter]=useState('');
  const [diagnostics,setDiagnostics]=useState(false);
  const [eventDetail,setEventDetail]=useState('');
  const target=useRef<HTMLDivElement>(null);
  function begin(next:'record'|'test'){
    setMessage('');setModifiers([]);setLetter('');setEventDetail('');setMode(next);
  }
  useEffect(()=>{if(mode)target.current?.focus();},[mode]);

  function capture(event:KeyboardEvent<HTMLDivElement>){
    if(!mode||event.nativeEvent.isComposing||event.repeat)return;
    if(event.code==='Tab'){setMode(null);return;}
    event.preventDefault();
    event.stopPropagation();
    if(event.code==='Escape'){setMode(null);setMessage('Keyboard capture cancelled.');return;}
    const held=[event.ctrlKey&&'Control',event.altKey&&'Option',event.metaKey&&'Command',event.shiftKey&&'Shift'].filter((item):item is string=>!!item);
    setModifiers(held);
    const code=/^Key[A-Z]$/.test(event.code)?event.code:'';
    setLetter(code.slice(3));
    if(diagnostics && held.length) setEventDetail(
      'Focused capture · '+(code || (/^(Control|Alt|Meta|Shift)(Left|Right)$/.test(event.code)?event.code:'Unsupported key'))+
      ' · '+held.join(' + '),
    );
    if(/^(Control|Alt|Meta|Shift)(Left|Right)$/.test(event.code))return;
    const detected=keyboardBinding(event);
    if(!detected){setMessage('Use Control + Option + one letter.');return;}
    if(mode==='test'){
      setMessage(detected===binding ? 'Detected '+bindingLabel(detected)+'. No action ran.' : 'Detected '+bindingLabel(detected)+'. Expected '+bindingLabel(binding)+'.');
      return;
    }
    const collision=conflict?.(detected);
    if(collision){setMessage('Already assigned to '+collision+'.');return;}
    onChange?.(detected);setMode(null);setMessage('Recorded '+bindingLabel(detected)+'. Save to apply.');
  }

  return <div className="shortcut-keyboard">
    {!testOnly&&<p>{bindingLabel(binding)} · MOSAIC focused</p>}
    <div className="shortcut-actions">
      {onChange&&<button type="button" className="feature-button" onClick={()=>begin('record')}>{binding?'Change keys':'Record keys'}</button>}
      {binding&&<button type="button" className="feature-button" onClick={()=>begin('test')}>Test Shortcut</button>}
      {onChange&&binding&&<button type="button" className="feature-button" onClick={()=>{setMode(null);setMessage('');onChange(null);}}>Clear binding</button>}
    </div>
    {mode&&<div className="shortcut-capture" tabIndex={0} ref={target} data-shortcut-capture onKeyDown={capture}
      onKeyUp={event=>setModifiers([event.ctrlKey&&'Control',event.altKey&&'Option',event.metaKey&&'Command',event.shiftKey&&'Shift'].filter((item):item is string=>!!item))}
      onBlur={()=>{setMode(null);setModifiers([]);}}
      aria-label={mode==='record'?'Record keyboard shortcut':'Detect keyboard shortcut without running it'}>
      <p>{mode==='record'?'Press Control + Option and a letter.':'Press the saved shortcut. This test only detects keys.'}</p>
      <div className="shortcut-actions" aria-live="polite">{[...modifiers,...(letter?[letter]:[])].map(key=><kbd key={key}>{key}</kbd>)}</div>
    </div>}
    {<label className="shortcut-check"><input type="checkbox" checked={diagnostics} onChange={event=>{setDiagnostics(event.target.checked);setEventDetail('');if(event.target.checked)begin(binding?'test':'record');}}/>Show received modifier events in this control</label>}
    {diagnostics&&eventDetail&&<p>{eventDetail}</p>}
    {message&&<p role="status">{message}</p>}
  </div>;
}

export function ShortcutsWorkspace(){
  const chat=useChat();
  const client=useMemo(()=>new PrivateProductivityClient(),[]);
  const [rows,setRows]=useState<Shortcut[]>([]);
  const [history,setHistory]=useState<ShortcutRun[]>([]);
  const [storage,setStorage]=useState<'persistent'|'disposable'|null>(null);
  const [access,setAccess]=useState<'loading'|'ready'|'locked'|'error'>('loading');
  const [query,setQuery]=useState('');
  const [feedback,setFeedback]=useState('');
  const [message,setMessage]=useState('');
  const [draft,setDraft]=useState<ReturnType<typeof newDraft>|null>(null);
  const [editing,setEditing]=useState<Shortcut|null>(null);
  const [deleting,setDeleting]=useState<Shortcut|null>(null);
  const [busy,setBusy]=useState(false);
  const [power,setPower]=useState<Awaited<ReturnType<PrivateProductivityClient['powerStatus']>>|null>(null);
  const [duration,setDuration]=useState('15');
  const [custom,setCustom]=useState('');
  const approval=useRef<HTMLDialogElement>(null);
  const editorName=useRef<HTMLInputElement>(null);
  const editorOpen=draft!==null;
  useEffect(()=>{if(editorOpen)editorName.current?.focus();},[editorOpen]);
  const request=useRef(0);
  const refresh=useCallback(async()=>{
    const epoch=++request.current;
    try{
      const status=await client.status();
      if(epoch!==request.current)return;
      if(!status.unlocked){setAccess('locked');return;}
      const [saved,runs]=await Promise.all([client.shortcuts(),client.shortcutHistory()]);
      if(epoch!==request.current)return;
      setRows(saved);setHistory(runs);setStorage(status.storage);setAccess('ready');
    }catch{if(epoch===request.current)setAccess('error');}
  },[client]);
  useEffect(()=>{
    if(chat.demo){setAccess('locked');return;}
    void refresh();
    const onFeedback=(event:Event)=>setFeedback(String((event as CustomEvent).detail));
    const onRun=()=>{void refresh();};
    window.addEventListener(shortcutFeedbackEvent,onFeedback);
    window.addEventListener('mosaic-shortcut-run',onRun);
    return()=>{request.current++;window.removeEventListener(shortcutFeedbackEvent,onFeedback);window.removeEventListener('mosaic-shortcut-run',onRun);void client.dispose();};
  },[client,refresh,chat.demo,chat.unlocked]);
  const refreshPower=useCallback(async()=>{
    try{setPower(await client.powerStatus());}catch{setPower(null);}
  },[client]);
  useEffect(()=>{
    if(access!=='ready')return;
    void refreshPower();
    const timer=setInterval(()=>{if(!document.hidden)void refreshPower();},2000);
    return()=>clearInterval(timer);
  },[access,refreshPower]);
  useEffect(()=>{
    const dialog=approval.current;
    if(chat.pendingAction&&!dialog?.open)dialog?.showModal();
    else if(!chat.pendingAction&&dialog?.open)dialog.close();
  },[chat.pendingAction]);
  async function mutate(action:()=>Promise<void>){
    setBusy(true);setMessage('');
    try{await action();}
    catch(error){const code=error instanceof Error?error.message:'unavailable';
      setMessage(code==='shortcut_name_or_key_conflict'?'This name or keyboard binding is already saved.':
        code==='shortcut_trigger_conflict'?'One of these triggers is already assigned.':
        code==='shortcut_changed'?'This shortcut has changed. Refresh and reopen it before saving.':code.replaceAll('_',' '));}
    finally{setBusy(false);}
  }
  const matched=rows.filter(row=>[row.name,row.description,actions[row.tool_id],...row.triggers??[]]
    .some(value=>value?.toLowerCase().includes(query.trim().toLowerCase())));
  const minutes=duration==='custom'?Number(custom):Number(duration);
  const timedValid=duration==='until'||(Number.isInteger(minutes)&&minutes>=1&&minutes<=1440);
  const durationDraft=draft?.arguments.minutes;
  return <section className="screen-content work-content shortcuts-workspace" aria-label="Shortcuts">
    <WorkspaceHeader title="Shortcuts">
      <button className="feature-button" disabled={access!=='ready'||busy||!!draft} onClick={()=>{setEditing(null);setDraft(newDraft());setMessage('');}}>New shortcut</button></WorkspaceHeader>
    {access==='loading'&&<WorkspaceFeedback>Loading saved shortcuts…</WorkspaceFeedback>}
    {access==='locked'&&<p role="status">Open an unlocked native session to manage shortcuts.</p>}
    {access==='error'&&<p role="alert">Saved shortcuts could not be loaded. <button className="feature-button" onClick={()=>void refresh()}>Retry</button></p>}
    {access==='ready'&&<>
      <p>{storage==='persistent'?'Persistent personal collection':'Disposable inspection collection'} · Keyboard bindings work while MOSAIC is focused and outside text fields.</p>
      <label className="feature-field">Search saved shortcuts<input value={query} onChange={event=>setQuery(event.target.value)} /></label>
      <div className="shortcut-list">
      {matched.map(row=>{
        const latest=history.find(run=>run.shortcut_id===row.id);
        return <article className="shortcut-surface" key={row.id}>
          <div className="shortcut-row"><div><h2>{row.name}</h2>{row.description&&<p>{row.description}</p>}
          <p>{actions[row.tool_id]||'Registered action'} · {row.enabled?'Enabled':'Disabled'}</p>
          {row.triggers?.length?<p>Say or type {row.triggers.map(trigger=>'“'+trigger+'”').join(', ')}</p>:<p>Use “Run shortcut {row.name}”.</p>}
          <p>{bindingLabel(row.binding)}</p>{latest&&<p>{outcomes[latest.status]} · {latest.result}</p>}</div>
          <div className="shortcut-actions">
            <button className="feature-button" disabled={!row.enabled||chat.busy||!!chat.pendingAction} onClick={()=>void chat.runShortcut(row.id,row.revision,row.name)}>Run</button>
            <button className="feature-button" disabled={busy||!!draft} onClick={()=>{setEditing(row);setDraft({name:row.name,description:row.description,tool_id:row.tool_id,arguments:row.arguments,binding:row.binding,triggers:row.triggers,enabled:row.enabled});setMessage('');}}>Edit</button>
            <button className="feature-button" disabled={busy} onClick={()=>setDeleting(row)}>Delete</button>
          </div></div>
          {row.binding&&<KeyboardCapture binding={row.binding} testOnly/>}
          {deleting?.id===row.id&&<div className="shortcut-actions"><span>Delete {row.name}?</span><button disabled={busy} className="feature-button" onClick={()=>void mutate(async()=>{await client.deleteShortcut(row);setDeleting(null);await refresh();window.dispatchEvent(new Event('mosaic-shortcuts-changed'));})}>Confirm deletion</button><button className="feature-button" onClick={()=>setDeleting(null)}>Keep shortcut</button></div>}
        </article>;
      })}
      {!matched.length&&<p>{rows.length?'No shortcuts match the search.':'No saved shortcuts. Create one to get started.'}</p>}
      </div>
    </>}
    {draft&&<form className="shortcut-surface shortcut-editor" onSubmit={event=>{event.preventDefault();void mutate(async()=>{
      const saved=await client.saveShortcut({...draft,triggers:draft.triggers?.map(trigger=>trigger.trim()).filter(Boolean)},editing??undefined);
      const verified=(await client.shortcuts()).find(row=>row.id===saved.id&&row.revision===saved.revision);
      if(!verified)throw Error('Save could not be confirmed. Refresh before trying again.');
      setDraft(null);setEditing(null);setMessage('Saved '+verified.name+'.');
      await refresh();window.dispatchEvent(new Event('mosaic-shortcuts-changed'));
    });}}>
      <h2>{editing?'Edit shortcut':'New shortcut'}</h2>
      <label className="feature-field">Name<input ref={editorName} required maxLength={80} value={draft.name} onChange={event=>setDraft({...draft,name:event.target.value})}/></label>
      <label className="feature-field">What does it do? (optional)<input maxLength={240} value={draft.description??''} onChange={event=>setDraft({...draft,description:event.target.value})}/></label>
      <label className="feature-field">Action<select value={draft.tool_id} onChange={event=>{
        const tool=event.target.value;setDraft({...draft,tool_id:tool,arguments:tool==='applications_launch'?{application:'Calculator'}:{}});
      }}>{Object.entries(actions).map(([id,label])=><option value={id} key={id}>{label}</option>)}</select></label>
      {draft.tool_id==='applications_launch'&&<label className="feature-field">Application<select value={String(draft.arguments.application||'Calculator')} onChange={event=>setDraft({...draft,arguments:{application:event.target.value}})}>{appNames.map(name=><option key={name}>{name}</option>)}</select></label>}
      {draft.tool_id==='display_awake_start'&&<label className="feature-field">Duration in minutes (blank until stopped)<input type="number" min={1} max={1440} value={typeof durationDraft==='number'?durationDraft:''} onChange={event=>setDraft({...draft,arguments:event.target.value?{minutes:Number(event.target.value)}:{}})}/></label>}
      <label className="feature-field">Voice or text triggers (one per line)<textarea rows={3} maxLength={809} value={draft.triggers?.join('\n')??''} onChange={event=>setDraft({...draft,triggers:event.target.value.split('\n')})}/></label>
      <KeyboardCapture binding={draft.binding} onChange={binding=>setDraft({...draft,binding})}
        conflict={binding=>rows.find(row=>row.id!==editing?.id&&row.binding===binding)?.name}/>
      <label className="shortcut-check"><input type="checkbox" checked={draft.enabled} onChange={event=>setDraft({...draft,enabled:event.target.checked})}/>Enabled</label>
      <p>{draft.tool_id==='applications_launch'?'Choose how app launches are approved in Settings → Local action permissions.':draft.tool_id==='display_awake_start'?'Uses your display keep-awake permission in Settings.':'Uses the permissions of the registered action.'}</p>
      <div className="shortcut-actions"><button className="feature-button" disabled={busy||!draft.name.trim()} type="submit">Save shortcut</button>
      <button className="feature-button" type="button" disabled={busy} onClick={()=>{setDraft(null);setEditing(null);setMessage('');}}>Cancel</button></div>
    </form>}
    {message&&<p role="status">{message}</p>}
    {feedback&&<p className="shortcut-surface" role="status">{feedback}</p>}
    {chat.error&&<p role="alert">{chat.error}</p>}
    {access==='ready'&&<>
      <section className="shortcut-surface shortcut-editor" aria-label="Display keep-awake">
        <h2>Display keep-awake</h2><p>{!power?'Status unavailable':!power.supported?'Unavailable in this session':power.active?
          power.expires_at?'Active · about '+Math.max(0,Math.ceil((power.expires_at-Date.now()/1000)/60))+' minutes remaining':'Active until stopped or MOSAIC quits':'Inactive'}</p>
        <label className="feature-field">Duration<select value={duration} onChange={event=>setDuration(event.target.value)}>
          <option value="15">15 minutes</option><option value="30">30 minutes</option><option value="60">One hour</option><option value="until">Until stopped</option><option value="custom">Custom</option>
        </select></label>
        {duration==='custom'&&<label className="feature-field">Minutes<input type="number" min={1} max={1440} value={custom} onChange={event=>setCustom(event.target.value)}/></label>}
        <div className="shortcut-actions"><button className="feature-button" disabled={!timedValid||!power?.supported||power.active||chat.busy||!!chat.pendingAction}
          onClick={()=>void chat.send(duration==='until'?'Keep display awake':'Keep display awake for '+minutes+' minutes')}>Request keep-awake</button>
          <button className="feature-button" disabled={busy||!power?.active} onClick={()=>void mutate(async()=>{const status=await client.powerStop();setPower(status);setMessage(status.active?'Stop could not be confirmed.':'MOSAIC’s keep-awake process stopped.');})}>Stop</button>
          <button className="feature-button" onClick={()=>void refreshPower()}>Refresh status</button></div>
      </section>
      <section className="shortcut-surface" aria-label="Recent shortcut activity"><h2>Recent shortcut activity</h2>
        {!history.length&&<p>No recorded runs yet.</p>}
        {history.map(run=><article key={run.id} className="shortcut-history"><strong>{run.name} · {outcomes[run.status]??run.status}</strong>
          <p>{sources[run.source]} · {new Date(run.created_at*1000).toLocaleString()} · {actions[run.tool_id]||'Registered action'}</p><p>{run.result}</p></article>)}
      </section>
    </>}
    <dialog ref={approval} className="chat-confirm-dialog" aria-label="Approve local action" onCancel={event=>{event.preventDefault();void chat.decideAction(false);}}>
      <h2>Approve local action</h2><p>{chat.pendingAction?.prompt}</p>
      <div className="shortcut-actions"><button className="feature-button" disabled={chat.busy} onClick={()=>void chat.decideAction(false)}>Decline</button>
      <button className="feature-button" disabled={chat.busy} onClick={()=>void chat.decideAction(true)}>Allow once</button></div>
    </dialog>
  </section>;
}
