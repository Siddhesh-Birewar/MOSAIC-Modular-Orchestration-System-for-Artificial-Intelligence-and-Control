'use client';
import {useEffect,useRef,useState} from 'react';
import type {PrivateProductivityClient,CaptureSummary,CaptureReview} from '@/lib/productivity/client';

/** Explicit owner review only. No recording or synthetic production fallback. */
export function CaptureRecoveryPanel({client}:{client:PrivateProductivityClient}){
  const [sessions,setSessions]=useState<CaptureSummary[]>([]),[review,setReview]=useState<CaptureReview|null>(null);
  const [title,setTitle]=useState('Capture notes'),[approved,setApproved]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[receipt,setReceipt]=useState('');
  const epoch=useRef(0);
  useEffect(()=>()=>{epoch.current++;},[]);
  async function run(work:()=>Promise<()=>void>){const token=++epoch.current;setBusy(true);setError('');try{const commit=await work();if(token===epoch.current)commit();}catch(e){if(token===epoch.current)setError(e instanceof Error?e.message:'capture_recovery_unavailable');}finally{if(token===epoch.current)setBusy(false);}}
  return <details><summary>Recover durable Capture checkpoints</summary>
    <p>Review completed checkpoints from an explicitly staged recording. Live recording is not available in this recovery view. Unsaved browser dictation is a separate temporary draft.</p>
    <button disabled={busy} onClick={()=>void run(async()=>{const rows=await client.captureSessions();return()=>{setSessions(rows);setReview(null);setApproved(false);setReceipt('');};})}>Find staged recordings</button>
    {sessions.map(row=><button key={row.id} disabled={busy} onClick={()=>void run(async()=>{const value=await client.captureReview(row.id);return()=>{setReview(value);setApproved(false);setReceipt('');};})}>{row.status} · {row.checkpoint_count} checkpoints{row.partial_last_record?' · incomplete final record':''}</button>)}
    {review&&<div><p>Recognition completeness unverified. Deterministic processing; no model inference. Status: {review.status}.</p>
      <details><summary>Raw transcript, timestamps and source checkpoints</summary><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{JSON.stringify(review.raw,null,2)}</pre></details>
      <details><summary>Cleaned transcript</summary><pre style={{whiteSpace:'pre-wrap'}}>{JSON.stringify(review.cleaned,null,2)}</pre></details>
      <details><summary>Structured notes and uncertainty</summary><pre style={{whiteSpace:'pre-wrap'}}>{JSON.stringify(review.notes,null,2)}</pre></details>
      <label>Note title <input value={title} maxLength={200} onChange={e=>setTitle(e.target.value)}/></label>
      <p>Save the source-linked draft, then use the existing Note editor and revision history for corrections.</p>
      <label><input type="checkbox" checked={approved} onChange={e=>setApproved(e.target.checked)}/>I reviewed these checkpoints and approve saving to Notes.</label>
      <button disabled={busy||!approved||!title.trim()} onClick={()=>void run(async()=>{const saved=await client.captureImport(review.id,review.digest,title);return()=>{setReceipt(`Saved and verified · ${saved.id} · revision ${saved.revision}`);setApproved(false);};})}>Save reviewed Capture to Notes</button>
    </div>}
    {receipt&&<p role="status">{receipt}</p>}{error&&<p role="alert">{error==='capture_source_changed'?'Recording changed. Review it again before saving.':error.replaceAll('_',' ')}. Source checkpoints are retained. If saving was interrupted, check Notes before trying again.</p>}
  </details>;
}
