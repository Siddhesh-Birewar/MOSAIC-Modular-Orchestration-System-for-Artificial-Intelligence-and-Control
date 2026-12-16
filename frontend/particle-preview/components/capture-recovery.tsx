'use client';
import {useEffect,useRef,useState,useMemo} from 'react';
import {PrivateProductivityClient,type CaptureSummary,type CaptureReview,type LiveCaptureStatus} from '@/lib/productivity/client';

/** Backend-confirmed live Capture and explicit review; no synthetic production fallback. */
export function CaptureWorkspace({onNotes}:{onNotes:()=>void}){
  const client=useMemo(()=>new PrivateProductivityClient(),[]);
  useEffect(()=>()=>{void client.dispose()},[client]);
  return <div className="screen-content work-content">
    <div className="work-heading"><h1>Capture<span>.</span></h1><button className="feature-button" onClick={onNotes}>Open Notes</button></div>
    <CaptureRecoveryPanel client={client} expanded/>
  </div>;
}
export function CaptureRecoveryPanel({client,expanded=false}:{client:PrivateProductivityClient;expanded?:boolean}){
  const [minutes,setMinutes]=useState(30);
  const [visible,setVisible]=useState(expanded);
  const [sessions,setSessions]=useState<CaptureSummary[]>([]),[review,setReview]=useState<CaptureReview|null>(null);
  const [title,setTitle]=useState('Capture notes'),[approved,setApproved]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[receipt,setReceipt]=useState('');
  const [live,setLive]=useState<LiveCaptureStatus|null>(null);
  const accept=(value:LiveCaptureStatus)=>setLive(previous=>previous?.session&&value.session&&previous.session.id===value.session.id&&value.session.last_event_sequence<previous.session.last_event_sequence?previous:value);
  useEffect(()=>{let alive=true,pending=false;const poll=async()=>{if(pending)return;pending=true;const token=epoch.current;try{const value=await client.captureLiveStatus();if(alive&&token===epoch.current)accept(value);}catch{if(alive&&token===epoch.current){setLive(null);setError('Live Capture disconnected. Ownership remains blocked until cleanup is confirmed.');}}finally{pending=false;}};void poll();const timer=setInterval(()=>{if(!document.hidden&&(visible||live?.ownership.blocked))void poll();},1500);return()=>{alive=false;clearInterval(timer);};},[client,visible,live?.ownership.blocked]);
  const epoch=useRef(0);
  useEffect(()=>()=>{epoch.current++;},[]);
  async function run(work:()=>Promise<()=>void>){const token=++epoch.current;setBusy(true);setError('');try{const commit=await work();if(token===epoch.current)commit();}catch(e){if(token===epoch.current)setError(e instanceof Error?e.message:'capture_recovery_unavailable');}finally{if(token===epoch.current)setBusy(false);}}
  return <details open={visible} onToggle={e=>setVisible(e.currentTarget.open)}><summary>Recording and recovery</summary>
    <label>Maximum duration <select value={minutes} onChange={e=>setMinutes(Number(e.target.value))} disabled={busy||live?.ownership.blocked}>{[5,10,15,20,30].map(m=><option key={m} value={m}>{m} minutes</option>)}</select></label>
    <p>Microphone: {!live?'checking readiness':!live.ready?'unavailable — launch the explicit desktop voice profile':live.ownership.owner||'available'}. {live?.session?`${live.session.state} · ${Math.floor(live.session.elapsed_seconds)} seconds`:'Ready for an explicit recording request.'}</p>
    <button disabled={busy||!live||!live.ready||live.ownership.blocked} onClick={()=>void run(async()=>{const result=await client.captureLiveStart(minutes);return()=>accept(result);})}>Record durable note</button>
    {live?.session&&!live.session.review_ready&&(['pause','resume','stop','cancel'] as const).map(action=><button key={action} disabled={busy||(action==='pause'&&live.session!.state!=='recording')||(action==='resume'&&live.session!.state!=='paused')} onClick={()=>void run(async()=>{const result=await client.captureLiveControl(live.session!.id,action,live.session!.control_revision);return()=>accept(result);})}>{action}</button>)}
    {live?.session?.category&&<p role="alert">{live.session.category.replaceAll('_',' ')}</p>}
    {live?.session&&<details><summary>Durable live checkpoints</summary><pre style={{whiteSpace:'pre-wrap'}}>{JSON.stringify(live.session.checkpoints,null,2)}</pre></details>}
    {live?.session?.review_ready&&<button disabled={busy} onClick={()=>void run(async()=>{const value=await client.captureReview(live.session!.id);return()=>{setReview(value);setApproved(false);setReceipt('');};})}>Review finalized recording</button>}
    <p>Review completed checkpoints from an explicitly staged recording. Live sessions become reviewable only after confirmed worker cleanup and journal finalization. Unsaved browser dictation is a separate temporary draft.</p>
    <button disabled={busy} onClick={()=>void run(async()=>{const rows=await client.captureSessions();return()=>{setSessions(rows);setReview(null);setApproved(false);setReceipt('');};})}>Find staged recordings</button>
    {sessions.map(row=><button key={row.id} disabled={busy} onClick={()=>void run(async()=>{const value=await client.captureReview(row.id);return()=>{setReview(value);setApproved(false);setReceipt('');};})}>{row.status} · {row.checkpoint_count} checkpoints{row.partial_last_record?' · incomplete final record':''}</button>)}
    {review&&<div>
      {Array.isArray(review.notes.blocks)&&review.notes.blocks.map((b:{heading:string;text:string},index:number)=><article key={index}><h3>{b.heading}</h3><p style={{whiteSpace:'pre-wrap'}}>{b.text}</p></article>)}
      <details><summary>Source details</summary>{JSON.stringify(review.provider_metadata)}</details><p>Recognition completeness unverified. Deterministic processing; no model inference. Status: {review.status}.</p>
      <details><summary>Raw transcript, timestamps and source checkpoints</summary><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{JSON.stringify(review.raw,null,2)}</pre></details>
      <details><summary>Cleaned transcript</summary><pre style={{whiteSpace:'pre-wrap'}}>{JSON.stringify(review.cleaned,null,2)}</pre></details>
      <details><summary>Structured notes and uncertainty</summary><pre style={{whiteSpace:'pre-wrap'}}>{JSON.stringify(review.notes,null,2)}</pre></details>
      <label>Note title <input value={title} maxLength={200} onChange={e=>setTitle(e.target.value)}/></label>
      <p>Save the source-linked draft, then use the existing Note editor and revision history for corrections.</p>
      <label><input type="checkbox" checked={approved} onChange={e=>setApproved(e.target.checked)}/>I reviewed these checkpoints and approve saving to Notes.</label>
      <button disabled={busy||!approved||!title.trim()} onClick={()=>void run(async()=>{const saved=await client.captureImport(review.id,review.digest,title);return()=>{setReceipt(`Verified in Notes · ${saved.title} · revision ${saved.revision}`);setApproved(false);};})}>Save reviewed Capture to Notes</button>
    </div>}
    {receipt&&<p role="status">{receipt}</p>}{error&&<p role="alert">{error==='capture_source_changed'?'Recording changed. Review it again before saving.':error.replaceAll('_',' ')}. Source checkpoints are retained. If saving was interrupted, check Notes before trying again.</p>}
  </details>;
}
