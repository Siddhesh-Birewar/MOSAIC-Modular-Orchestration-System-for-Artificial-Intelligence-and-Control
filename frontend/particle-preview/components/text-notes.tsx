'use client';
import {useRef,useState} from 'react';
import type {PrivateProductivityClient,TextReview} from '@/lib/productivity/client';
export function TextNotesPanel({client}:{client:PrivateProductivityClient}){
 const [text,setText]=useState(''),[title,setTitle]=useState('Desktop dictation note'),[review,setReview]=useState<TextReview|null>(null),[sources,setSources]=useState<{id:string;created_at:string}[]>([]),[approved,setApproved]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const requestId=useRef(crypto.randomUUID());
 async function run(work:()=>Promise<void>){setBusy(true);setMessage('');try{await work();}catch(e){setMessage(e instanceof Error?e.message:'capture_text_unavailable');}finally{setBusy(false);}}
 return <details className="settings-group"><summary>Desktop dictation or pasted text</summary><p>Focus this field and use your existing Wispr Flow desktop shortcut, paste, or type. MOSAIC receives only inserted text. Your external provider controls its audio processing; no MOSAIC microphone or model is started here.</p>
 <textarea aria-label="Desktop dictation source text" placeholder="Dictate, paste or type here…" value={text} disabled={busy||!!review} onChange={e=>setText(e.target.value)} style={{width:'100%',minHeight:140,background:'transparent',color:'inherit'}}/>
 {text.length>20000&&<p role="alert">This source exceeds 20,000 characters. Split it into smaller sources; nothing has been silently trimmed or saved.</p>}
 <button disabled={busy||!!review||!text.trim()||text.length>20000} onClick={()=>void run(async()=>{setReview(await client.createTextSource(text,requestId.current));setApproved(false);setMessage('Source preserved. Review it before saving a Note.');})}>Preserve source and review</button>
 <button disabled={busy} onClick={()=>{requestId.current=crypto.randomUUID();setReview(null);setText('');setApproved(false);setMessage('');}}>New text source</button>
 <button disabled={busy} onClick={()=>void run(async()=>setSources(await client.textSources()))}>Recover preserved text</button>
 {sources.map(row=><button key={row.id} disabled={busy} onClick={()=>void run(async()=>{const value=await client.textSource(row.id);setReview(value);setText(value.raw);setApproved(false);})}>Text source · {new Date(row.created_at).toLocaleString()}</button>)}
 {review&&<><details><summary>Original inserted text</summary><pre style={{whiteSpace:'pre-wrap'}}>{review.raw}</pre></details><details><summary>Cleaned transcript</summary><pre style={{whiteSpace:'pre-wrap'}}>{JSON.stringify(review.cleaned,null,2)}</pre></details><details><summary>Structured review</summary><pre style={{whiteSpace:'pre-wrap'}}>{JSON.stringify(review.notes,null,2)}</pre></details><p>Audio, provider identity and timing are unverified. The exact text received is retained. Corrections to a saved Note use the existing editor and revision history.</p><label>Note title <input value={title} maxLength={200} onChange={e=>setTitle(e.target.value)}/></label><label><input type="checkbox" checked={approved} onChange={e=>setApproved(e.target.checked)}/>I reviewed this source and approve saving.</label><button disabled={busy||!approved||!title.trim()} onClick={()=>void run(async()=>{const saved=await client.importTextSource(review.id,review.digest,title);setApproved(false);setMessage(`Saved and verified · revision ${saved.revision}`);})}>Save reviewed text to Notes</button></>}
 {message&&<p role="status">{message.replaceAll('_',' ')}</p>}
 </details>;
}
