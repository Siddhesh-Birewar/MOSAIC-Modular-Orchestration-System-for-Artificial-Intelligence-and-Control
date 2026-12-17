'use client';
import {WorkspaceHeader,WorkspaceFeedback} from './workspace-ui';

import {useCallback,useEffect,useRef,useState} from 'react';
import {useChat} from '@/components/chat/state';
import {PrivateProductivityClient,type CaptureSummary,type CaptureReview,type LiveCaptureStatus} from '@/lib/productivity/client';

type Tab = 'raw' | 'cleaned' | 'structured';
type Block = {id:string;heading:string;text:string;review_flags?:{category:string}[]};
const states:Record<string,string> = {
  starting:'Opening microphone', recording:'Recording', pausing:'Pausing', paused:'Paused', resuming:'Resuming',
  stopping:'Stopping', draining:'Finishing transcription', cancelling:'Cancelling',
  releasing:'Releasing microphone', completed:'Ready to review', failed:'Interrupted',
  cancelled:'Cancelled', interrupted:'Interrupted',
};
const errors:Record<string,string> = {
  capture_resource_deferred:'Local memory protection paused Capture. Your completed transcript can be reviewed.',
  capture_backpressure:'Transcription fell behind. Completed text is available to review.',
  capture_saved_note_source:'This recording is linked to a saved Note. You can remove it from Recent recordings and keep the source.',
  capture_source_changed:'The recording changed. Open it again before saving.',
  capture_recovery_unavailable:'This recording has no reviewable transcript or could not be opened.',
  microphone_master_off:'The microphone is off. Re-enable it in Voice settings before recording.',
  microphone_busy:'The microphone is in use. Stop the other MOSAIC recording before starting Capture.',
  productivity_locked:'Unlock private data to use Capture.',
  capture_no_transcript_checkpoints:'There is no completed transcript for this recording.',
};
function clock(seconds:number){
  const total=Math.max(0,Math.floor(seconds));
  return `${Math.floor(total/60)}:${String(total%60).padStart(2,'0')}`;
}
function name(row:CaptureSummary){
  return row.title || `Recording · ${new Date(row.created_at_unix*1000).toLocaleString()}`;
}
function transcript(review:CaptureReview,tab:Tab):string{
  if(tab==='raw')return review.raw.map(row=>`[${clock(Number(row.start_frame)/16000)}] ${row.text}`).join('\n\n');
  const doc=tab==='cleaned'?review.cleaned:review.notes;
  let previous='';
  const paragraphs=(doc.blocks as Block[]).flatMap(block=>{
    const heading=tab==='structured'&&previous!==block.heading?'## '+block.heading:null;
    previous=block.heading;
    return [heading,block.text].filter(Boolean);
  });
  return (tab==='structured'&&Array.isArray(doc.topics)&&doc.topics.length?['## Topics',doc.topics.join(' · '),...paragraphs]:paragraphs).join('\n\n');
}

export function CaptureWorkspace({onNotes,onChat,recordingId}:{onNotes:(id?:string)=>void;onChat:()=>void;recordingId?:string}){
  const chat=useChat();
  const [client]=useState(()=>new PrivateProductivityClient());
  const [minutes,setMinutes]=useState(30),[retain,setRetain]=useState(false);
  const [live,setLive]=useState<LiveCaptureStatus|null>(null);
  const [sessions,setSessions]=useState<CaptureSummary[]>([]);
  const [review,setReview]=useState<CaptureReview|null>(null);
  const [title,setTitle]=useState(''),[tab,setTab]=useState<Tab>('cleaned');
  const [edits,setEdits]=useState<Partial<Record<Tab,string>>>({});
  const [rawTarget,setRawTarget]=useState<string|null>(null);
  const [editing,setEditing]=useState(false),[busy,setBusy]=useState(false);
  const [error,setError]=useState(''),[notice,setNotice]=useState('');
  const [audio,setAudio]=useState<{url:string;label:string}|null>(null);
  const lastReviewed=useRef<string|null>(null),revision=useRef(0),inAction=useRef(false);
  const audioUrl=useRef<string|null>(null);
  const generation=useRef<AbortController|null>(null);
  const refresh=useCallback(async()=>{setSessions(await client.captureSessions());},[client]);
  const accept=(value:LiveCaptureStatus)=>setLive(previous=>previous?.session&&value.session&&previous.session.id===value.session.id&&value.session.control_revision<previous.session.control_revision?previous:value);
  useEffect(()=>{
    let alive=true,reading=false;
    const poll=async()=>{
      if(reading||inAction.current)return;
      const started=revision.current;
      reading=true;
      try{
        const status=await client.captureLiveStatus();
        if(alive&&started===revision.current)accept(status);
      }catch(reason){
        if(alive&&started===revision.current){
          setLive(null);
          setError(reason instanceof Error?reason.message:'capture_unavailable');
        }
      }finally{reading=false;}
    };
    void poll();void refresh().catch(()=>{});
    const timer=setInterval(()=>{if(!document.hidden)void poll();},1200);
    const resume=()=>{if(!document.hidden)void poll();};
    document.addEventListener('visibilitychange',resume);
    return()=>{
      alive=false;revision.current++;generation.current?.abort();
      clearInterval(timer);document.removeEventListener('visibilitychange',resume);
      if(audioUrl.current)URL.revokeObjectURL(audioUrl.current);
      void client.dispose();
    };
  },[client,refresh]);
  const run=useCallback(async(action:()=>Promise<void>)=>{
    if(inAction.current)return;
    inAction.current=true;revision.current++;setBusy(true);setError('');
    try{await action();}
    catch(reason){setError(reason instanceof Error?reason.message:'capture_unavailable');}
    finally{inAction.current=false;setBusy(false);}
  },[]);
  const open=useCallback((id:string)=>run(async()=>{
    const result=await client.captureReview(id);
    if(audioUrl.current){URL.revokeObjectURL(audioUrl.current);audioUrl.current=null;}
    setAudio(null);setTitle(name(result));setTab('cleaned');setNotice('');setEditing(false);setEdits({});
    lastReviewed.current=id;setReview(result);
  }),[client,run]);
  useEffect(()=>{
    if(tab==='raw'&&rawTarget){
      const target=document.getElementById('capture-source-'+rawTarget);
      target?.scrollIntoView({block:'nearest'});
      target?.focus();
    }
  },[tab,rawTarget]);
  const session=live?.session;
  useEffect(()=>{
    const id=recordingId||(session?.review_ready&&session.checkpoints.length?session.id:null);
    if(!id||busy||lastReviewed.current===id)return;
    lastReviewed.current=id;
    void open(id);
    void refresh().catch(()=>{});
  },[busy,open,recordingId,refresh,session?.checkpoints.length,session?.id,session?.review_ready]);

  const active=!!session&&!session.review_ready;
  const activeSeconds=(session?.captured_frames??0)/16000;
  const draft=review?(edits[tab]??transcript(review,tab)):'';
  const start=()=>void run(async()=>{
    setReview(null);setNotice('');
    accept(await client.captureLiveStart(minutes,retain));
  });
  const control=(action:'pause'|'resume'|'stop'|'cancel')=>{
    if(!session||action==='cancel'&&!window.confirm('Cancel this recording? Completed transcript passages remain available for review.'))return;
    void run(async()=>accept(await client.captureLiveControl(session.id,action,session.control_revision)));
  };
  const exportDraft=()=>{
    const url=URL.createObjectURL(new Blob([`# ${title}\n\n${draft}`],{type:'text/markdown'}));
    const link=document.createElement('a');link.href=url;link.download='mosaic-recording.md';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  return <div className="screen-content work-content shortcuts-workspace capture-workspace">
    <WorkspaceHeader title="Capture"><button className="feature-button" onClick={()=>onNotes()}>Open Notes</button></WorkspaceHeader>
    <div className="capture-layout"><div className="capture-main">
    <section className="shortcut-surface shortcut-editor" aria-label="Record audio">
      {active&&session?<><h2>{states[session.state]??'Waiting for recording'}</h2>
        <p role="timer" style={{fontSize:'2rem',fontVariantNumeric:'tabular-nums'}}>{clock(activeSeconds)}</p>
        {session.state==='recording'&&!!session.levels?.length&&<div aria-label="Measured microphone level" role="img" style={{height:40,display:'flex',alignItems:'center',gap:4}}>
          {session.levels.map((level,index)=><span key={index} style={{width:3,height:Math.max(2,Math.min(40,Math.sqrt(level)*65)),borderRadius:3,background:'currentColor'}}/>)}
        </div>}
        <div className="shortcut-actions">
          {session.state==='recording'&&<button className="feature-button" disabled={busy} onClick={()=>control('pause')}>Pause</button>}
          {session.state==='paused'&&<button className="feature-button" disabled={busy} onClick={()=>control('resume')}>Resume</button>}
          {['recording','pausing','paused','resuming','starting'].includes(session.state)&&<><button className="feature-button" disabled={busy} onClick={()=>control('stop')}>Stop and review</button><button className="feature-button" disabled={busy} onClick={()=>control('cancel')}>Cancel recording</button></>}
        </div>
        <p role="status">{session.checkpoints.length ? `Transcript saved locally through ${clock((session.transcribed_through_frame??0)/16000)}.`:'Waiting for the first local transcript passage.'}</p>
        {!!session.checkpoints.length&&<p style={{whiteSpace:'pre-wrap'}}>{session.checkpoints.slice(-3).map(row=>String(row.display_text??row.text??'')).join('\n\n')}</p>}
      </>:<>
        <button className="feature-button primary workspace-primary" onClick={start} disabled={busy||!live?.ready||(live.ownership.blocked&&live.ownership.owner!=='native_wake')}>Start recording</button>
        <p role="status">{!live?'Checking local microphone readiness…':!live.ready?'Recording needs the native voice profile and local Whisper.':live.ownership.blocked&&live.ownership.owner!=='native_wake'?'Microphone in use. Finish the other recording first.':'Microphone ready for Capture.'}</p>
        <p>Recording language · English</p>
        <label className="feature-field">Maximum duration<select value={minutes} onChange={e=>setMinutes(Number(e.target.value))}>{[2,5,10,15,20,30].map(m=><option key={m} value={m}>{m} minutes</option>)}</select></label>
        <label className="shortcut-check"><input type="checkbox" checked={retain} onChange={e=>setRetain(e.target.checked)}/>Keep source audio for this recording</label>
      </>}
      {session?.category&&<p role="alert">{errors[session.category]??'Capture was interrupted. Check recent recordings for recoverable text.'}</p>}
    </section>

    {review&&<section className="shortcut-surface shortcut-editor" aria-label="Review recording">
      <h2>Review recording</h2>
      <p>{clock(review.duration_seconds)} · {states[review.status]??review.status} · {review.audio_coverage_complete?'Audio coverage verified.':'Some audio may be missing.'} Recognition accuracy requires review.</p>
      <label className="feature-field">Recording title<input value={title} maxLength={200} onChange={e=>setTitle(e.target.value)}/></label>
      <div role="group" aria-label="Transcript view" className="shortcut-actions">{(['raw','cleaned','structured'] as const).map(value=><button type="button" className="feature-button" aria-pressed={tab===value} key={value} onClick={()=>{setTab(value);setEditing(false);}}>{value==='structured'?'Structured notes':value==='raw'?'Raw':'Cleaned'}</button>)}</div>
      {!review.audio_retained&&<p className="feature-muted">Source audio wasn’t retained. Timestamps identify the original passages.</p>}
      {tab==='raw'&&!editing&&review.raw.map(row=><article className="shortcut-history" tabIndex={-1} id={'capture-source-'+String(row.id)} key={String(row.id)}>
        <strong>{clock(Number(row.start_frame)/16000)}–{clock(Number(row.end_frame)/16000)}</strong>
        {review.audio_retained&&<button className="feature-button" disabled={busy} onClick={()=>void run(async()=>{
          const clip=await client.captureAudio(review.id,Number(String(row.id).slice(1)));
          if(audioUrl.current)URL.revokeObjectURL(audioUrl.current);
          audioUrl.current=URL.createObjectURL(clip);setAudio({url:audioUrl.current,label:clock(Number(row.start_frame)/16000)});
        })}>Load audio clip</button>}
        <p>{String(row.text)||'No speech transcribed'}</p>
        {Array.isArray(row.warnings)&&row.warnings.length>0&&<small>Uncertain recognition · compare with the original speech</small>}
      </article>)}
      {review.audio_retained&&<aside className="capture-source" aria-label="Retained audio">
        <strong>Source audio</strong>
        {audio?<audio controls src={audio.url} aria-label={`Recording audio at ${audio.label}`}/>:<p>Load a timestamped clip from Raw.</p>}
      </aside>}
      {editing?<label className="feature-field">Reviewed note text<textarea rows={14} value={draft} maxLength={50000} onChange={e=>setEdits({...edits,[tab]:e.target.value})}/></label>:tab!=='raw'&&(edits[tab]!==undefined?<p style={{whiteSpace:'pre-wrap'}}>{draft}</p>:
        (tab==='cleaned'?review.cleaned:review.notes).blocks instanceof Array&&
        ((tab==='cleaned'?review.cleaned:review.notes).blocks as Block[]).map((block,index,rows)=>{
          const source=review.raw.find(row=>row.id===block.id);
          const uncertain=block.review_flags?.some(flag=>['sparse_transcript','overlap_uncertain','possible_incomplete_phrase'].includes(flag.category));
          return <article className="shortcut-history" key={block.id}>
            {tab==='structured'&&(index===0||rows[index-1].heading!==block.heading)&&<h3>{block.heading}</h3>}
            <p>{block.text}</p>
            {source&&<button className="feature-button" onClick={()=>{setRawTarget(block.id);setTab('raw');}}>Raw · {clock(Number(source.start_frame)/16000)}</button>}
            {uncertain&&<small> Passage may be incomplete.</small>}
          </article>;
        }))}
      {tab!=='raw'&&review.raw.some(row=>Array.isArray(row.warnings)&&row.warnings.length>0)&&
        <p className="feature-muted">Some passages are uncertain. Open Raw to see timestamps and flagged passages.</p>}
      <div className="shortcut-actions">
        <button className="feature-button" onClick={()=>setEditing(!editing)}>{editing?'Finish editing':'Edit note draft'}</button>
        <button className="feature-button" disabled={!draft.trim()} onClick={exportDraft}>Export Markdown</button>
        {review.saved_note?<button className="feature-button" onClick={()=>onNotes(review.saved_note?.id)}>Open saved note</button>:<button className="feature-button" disabled={busy||!draft.trim()||draft.length>50000||!title.trim()} onClick={()=>void run(async()=>{
          const saved=await client.captureImport(review.id,review.digest,title,tab,edits[tab]);
          setReview({...review,saved_note:{id:saved.id,title:saved.title}});
          setNotice(`Saved to Notes · ${saved.title}`);await refresh();
        })}>Save to Notes</button>}
        <button className="feature-button" disabled={!chat.model||chat.busy||!chat.unlocked||busy||active||!draft.trim()} onClick={()=>void run(async()=>{
          const controller=new AbortController();
          generation.current=controller;
          setNotice('Generating a lecture draft with the local model…');
          let generated='';
          try{
            const completed=await chat.send(`Organize recording ${review.id}`,{signal:controller.signal,source:'chat',
              onComplete:text=>{
                const end=text.lastIndexOf('\n\nSources · bounded local excerpts');
                if(end>=0)generated=text.slice(0,end).trim();
              },
            });
            if(controller.signal.aborted)return;
            if(!completed||!generated){
              setNotice('The local model did not produce a source-linked draft. You can still save any transcript view.');
              return;
            }
            setEdits(previous=>({...previous,structured:generated}));
            setTab('structured');setEditing(true);
            setNotice('AI-assisted draft from bounded excerpts. Review it against Raw before saving.');
          }finally{
            if(generation.current===controller)generation.current=null;
          }
        })}>Generate lecture notes</button>
        {generation.current&&<button className="feature-button" onClick={()=>{generation.current?.abort();setNotice('Generation cancelled. The transcript is still available.');}}>Stop generation</button>}
        {edits[tab]!==undefined&&!busy&&<button className="feature-button" onClick={()=>setEdits(previous=>({...previous,[tab]:undefined}))}>Restore original draft</button>}
        <button className="feature-button" disabled={!!generation.current} onClick={onChat}>Open Chat</button>
      </div>
      <p className="feature-muted">AI-assisted notes use the selected local model and reads a bounded excerpt. Raw and cleaned transcripts are available without a model.</p>
      <details><summary>Advanced recording details</summary><pre style={{whiteSpace:'pre-wrap'}}>{JSON.stringify({provider:review.provider_metadata,checkpoints:review.checkpoint_count,partial:review.partial_last_record},null,2)}</pre></details>
    </section>}

    </div>
    <section className="shortcut-surface capture-recordings" aria-label="Recent recordings">
      <div className="shortcut-actions"><h2>Recent recordings</h2><button className="feature-button" disabled={busy} onClick={()=>void run(refresh)}>Refresh</button></div>
      {!sessions.length&&<p className="feature-muted">Completed recordings and recovered transcripts appear here.</p>}
      {sessions.map(row=><article className="shortcut-history" key={row.id}><strong>{row.title||'Lecture recording'}</strong>
        <p>{new Date(row.created_at_unix*1000).toLocaleString()} · {clock(row.duration_seconds)} · {states[row.status]??row.status} · {row.saved_note?'Saved to Notes':'Unsaved'}</p>
        <div className="shortcut-actions"><button className="feature-button" disabled={busy} onClick={()=>void open(row.id)}>{row.status==='completed'?'Review':'Review recovered text'}</button>
          {row.saved_note&&<button className="feature-button" onClick={()=>onNotes(row.saved_note?.id)}>Open note</button>}
          <button className="feature-button" disabled={busy} onClick={()=>{if(window.confirm(row.saved_note?'Remove this entry from Recent recordings? Its source and saved Note will be kept.':'Delete this unsaved recording, including its transcript and retained audio?'))void run(async()=>{
            await client.captureRemove(row.id,row.digest,!row.saved_note);
            if(review?.id===row.id){
              setReview(null);
              if(audioUrl.current)URL.revokeObjectURL(audioUrl.current);
              audioUrl.current=null;setAudio(null);
            }
            await refresh();setNotice(row.saved_note?'Recording removed from Recent recordings.':'Recording deleted.');
          });}}>{row.saved_note?'Remove from recent':'Delete recording'}</button></div>
      </article>)}
    </section>
    </div>
    {notice&&<WorkspaceFeedback>{notice}</WorkspaceFeedback>}
    {error&&<p role="alert">{errors[error]??'Capture could not complete that request. Check the microphone and local backend, then try again.'}</p>}
  </div>;
}
