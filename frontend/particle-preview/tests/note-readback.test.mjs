import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PrivateProductivityClient} from '../lib/productivity/client.ts';

test('createNote confirms DB readback before notifying mounted Notes; retry keeps write identity',async()=>{
  const previous=globalThis.fetch,previousWindow=globalThis.window;
  const target=new EventTarget();globalThis.window=target;
  let notifications=0;target.addEventListener('mosaic-notes-changed',()=>notifications++);
  const calls=[],input={title:'Synthetic',content:'Fixture',category:null,subject_id:null,tags:[],archived:false};
  const saved={...input,id:'fixture-note',revision:1,capture:null,updated_at:'2030-01-01'};
  globalThis.fetch=async(url,init)=>{
    if(url.endsWith('/session'))return Response.json({enabled:true,unlocked:true,session:'fixture-grant',storage:'persistent'});
    const body=JSON.parse(init.body);calls.push(body);assert.equal(notifications,calls.length<3?0:1);
    return Response.json(saved);
  };
  try{
    const client=new PrivateProductivityClient();
    assert.equal((await client.createNote(input,'fixed-request-id')).id,saved.id);
    assert.equal(notifications,1);assert.deepEqual(calls.map(v=>v.op),['createNote','note']);
    await client.createNote(input,'fixed-request-id');
    assert.equal(calls[0].requestId,calls[2].requestId);assert.equal(notifications,2);
  }finally{globalThis.fetch=previous;globalThis.window=previousWindow;}
});

test('a committed write followed by failed readback reports uncertainty without a saved notification',async()=>{
  const previous=globalThis.fetch,previousWindow=globalThis.window;
  const target=new EventTarget();globalThis.window=target;let notified=0;
  target.addEventListener('mosaic-notes-changed',()=>notified++);
  const input={title:'Synthetic',content:'Fixture',category:null,subject_id:null,tags:[],archived:false};
  globalThis.fetch=async(url,init)=>{
    if(url.endsWith('/session'))return Response.json({enabled:true,unlocked:true,session:'fixture-grant',storage:'persistent'});
    if(JSON.parse(init.body).op==='note')throw Error('offline');
    return Response.json({...input,id:'fixture-note',revision:1,capture:null,updated_at:'2030-01-01'});
  };
  try{await assert.rejects(new PrivateProductivityClient().createNote(input,'same-save-id'),/note_readback_failed/);assert.equal(notified,0);}
  finally{globalThis.fetch=previous;globalThis.window=previousWindow;}
});

test('Capture import notifies Notes only after canonical source-matched readback',async()=>{
 const previous=globalThis.fetch,previousWindow=globalThis.window;
 const target=new EventTarget();globalThis.window=target;let notices=0;
 target.addEventListener('mosaic-notes-changed',()=>notices++);
 const identity='00000000-0000-4000-8000-000000000001',digest='a'.repeat(64);
 const row={id:identity,title:'Synthetic',content:'NumPy 23 watts',tags:[],archived:false,revision:1,updated_at:'2026-01-01',capture:{session_id:identity,raw_sha256:digest}};
 let mismatch=false;
 globalThis.fetch=async(url,options)=>{
  if(url==='/api/productivity/session')return Response.json({enabled:true,unlocked:true,session:'s'.repeat(64),desktop:true});
  const body=JSON.parse(options.body);
  if(body.op==='captureImport'){assert.equal(body.confirmed,true);return Response.json(row);}
  assert.equal(body.op,'note');return Response.json(mismatch?{...row,capture:{session_id:identity,raw_sha256:'b'.repeat(64)}}:row);
 };
 try{
  const client=new PrivateProductivityClient();assert.equal((await client.captureImport(identity,digest,'Synthetic')).id,identity);assert.equal(notices,1);
  mismatch=true;await assert.rejects(client.captureImport(identity,digest,'Synthetic'),/note_readback_failed/);assert.equal(notices,1);
 }finally{globalThis.fetch=previous;globalThis.window=previousWindow;}
});
