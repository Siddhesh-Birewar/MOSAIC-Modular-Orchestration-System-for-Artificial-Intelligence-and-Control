import {test} from 'node:test';
import assert from 'node:assert/strict';
import {plan} from '../lib/productivity/operations.ts';
import {shortcutMatches} from '../lib/shortcut-binding.ts';
import {PrivateProductivityClient} from '../lib/productivity/client.ts';
const id='11111111-1111-4111-8111-111111111111';
test('desktop text stages exact inserted text and import requires explicit review',()=>{
 const raw='  NumPy\n23 watts  ';
 const staged=plan({op:'createTextSource',requestId:id,data:{text:raw}});
 assert.equal(staged.path,'/capture/text');assert.deepEqual(staged.payload,{text:raw,request_id:id});
 assert.throws(()=>plan({op:'importTextSource',requestId:id,id,data:{title:'Note',digest:'a'.repeat(64)}}));
 const approved=plan({op:'importTextSource',requestId:id,id,confirmed:true,data:{title:'Note',digest:'a'.repeat(64)}});
 assert.equal(approved.payload.approved,true);assert.equal(approved.path,`/capture/text/${id}/import`);
});
test('custom keyboard combinations ignore text editing, repeats and already-handled keys',()=>{
 const event={ctrlKey:true,altKey:true,metaKey:false,shiftKey:false,repeat:false,isComposing:false,defaultPrevented:false,code:'KeyM',target:null};
 assert.equal(shortcutMatches(event,'Control+Alt+KeyM'),true);
 for(const key of ['repeat','isComposing','defaultPrevented','metaKey','shiftKey'])assert.equal(shortcutMatches({...event,[key]:true},'Control+Alt+KeyM'),false);
 const before=globalThis.HTMLElement;class Element {isContentEditable=false;closest(){return this;}}
 globalThis.HTMLElement=Element;try{assert.equal(shortcutMatches({...event,target:new Element()},'Control+Alt+KeyM'),false);}finally{globalThis.HTMLElement=before;}
});
test('text Note save notification follows source-matched authoritative readback',async()=>{
 const previous=globalThis.fetch,oldWindow=globalThis.window;globalThis.window=new EventTarget();let notices=0;
 window.addEventListener('mosaic-notes-changed',()=>notices++);
 const saved={id,title:'Text Note',content:'NumPy',tags:[],archived:false,revision:1,updated_at:'2026-01-01',capture:{session_id:id,raw_sha256:'a'.repeat(64)}};let mismatch=true;
 globalThis.fetch=async(url,options)=>{if(url.endsWith('/session'))return Response.json({enabled:true,unlocked:true,session:'fixture-grant'});const body=JSON.parse(options.body);return Response.json(body.op==='note'&&mismatch?{...saved,capture:{...saved.capture,session_id:'other'}}:saved);};
 try{const client=new PrivateProductivityClient();await assert.rejects(client.importTextSource(id,'a'.repeat(64),'Text Note'),/note_readback_failed/);assert.equal(notices,0);mismatch=false;await client.importTextSource(id,'a'.repeat(64),'Text Note');assert.equal(notices,1);}
 finally{globalThis.fetch=previous;globalThis.window=oldWindow;}
});
