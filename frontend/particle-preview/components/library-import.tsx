'use client';
import {useEffect,useRef,useState} from 'react';
import type {PrivateProductivityClient,Subject} from '@/lib/productivity/client';

export function LibraryImport({client,refresh}:{client:PrivateProductivityClient;refresh:()=>Promise<void>}){
 const [collections,setCollections]=useState<Subject[]>([]),[selected,select]=useState(''),[name,setName]=useState('');
 const [file,setFile]=useState<File|null>(null),[ocr,setOcr]=useState(false),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 const active=useRef<AbortController|null>(null);
 useEffect(()=>{
   let mounted=true;
   void client.collections().then(rows=>{if(mounted){setCollections(rows);select(rows[0]?.id||'');}}).catch(()=>{if(mounted)setMessage('Could not load collections.');});
   return()=>{mounted=false;active.current?.abort();};
 },[client]);
 async function create(){
   setBusy(true);
   try{const id=await client.createCollection(name);setCollections(await client.collections());select(id);setName('');setMessage('Collection created.');}
   catch{setMessage('Could not confirm collection creation. Check the name and refresh.');}finally{setBusy(false);}
 }
 async function submit(){
   if(!file||!selected||active.current)return;
   if(file.size<1||file.size>10000000){setMessage('Choose a nonempty file up to 10 MB.');return;}
   const controller=new AbortController();active.current=controller;setBusy(true);setMessage('Indexing locally…');
   try{
     const duplicate=await client.importFile(file,selected,ocr&&/\.pdf$/i.test(file.name),controller.signal);
     setMessage(duplicate?'Already indexed in this collection.':'Document indexed.');
   }catch(e){const reason=e instanceof Error?e.message:'';
     setMessage(controller.signal.aborted?'Cancellation requested. Check document status before retrying.':
       reason==='needs_ocr'?'This PDF needs OCR. Enable local OCR before retrying.':
       reason.startsWith('resource_')?'Indexing deferred by resource protection.':
       'Could not verify indexing. Check the file and local embedding model.');
   }finally{active.current=null;setBusy(false);await refresh();}
 }
 return <details className="settings-group"><summary>Import a document</summary>
   <p>PDF, DOCX, Markdown or text up to 10 MB. Import runs local extraction and embedding. The original stays in place.</p>
   <div className="feature-actions"><input aria-label="Collection name" value={name} maxLength={100} onChange={e=>setName(e.target.value)}/>
   <button className="feature-button" onClick={()=>void create()} disabled={busy||!name.trim()}>New collection</button></div>
   <label>Collection <select value={selected} disabled={busy} onChange={e=>select(e.target.value)}>{collections.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
   <input type="file" aria-label="Choose local document" disabled={busy} accept=".pdf,.docx,.txt,.md" onChange={e=>{setFile(e.target.files?.[0]||null);setMessage('');setOcr(false)}}/>
   {file&&/\.pdf$/i.test(file.name)&&<label><input type="checkbox" checked={ocr} disabled={busy} onChange={e=>setOcr(e.target.checked)}/>Use local OCR for pages without text</label>}
   <button className="feature-button" onClick={()=>void submit()} disabled={!selected||!file||busy}>Import and index</button>
   {active.current&&<button className="feature-button" onClick={()=>active.current?.abort()}>Cancel indexing</button>}
   <p role="status">{message}</p></details>
}
