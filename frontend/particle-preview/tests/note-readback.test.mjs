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
