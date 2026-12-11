import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {verifyCompatibility} from '../lib/chat/compatibility.ts';
import {mayRouteDesktopAction} from '../lib/chat/desktop-action.ts';
import {events,frame} from '../lib/chat/wire.ts';

test('schema is checked once per verified service; restart and policy changes invalidate',async()=>{
  let instance=randomUUID(),schemas=0,enabled=true;
  const upstream=async path=>path==='/integration/session'?Response.json({instance_id:instance,revision:1,text_only:true,policy:{enabled,exclusive_ollama:false}}):
    (++schemas,Response.json({components:{schemas:{ChatRequest:{properties:{text_only:{type:'boolean'}}}}}}));
  await verifyCompatibility('http://127.0.0.1:8000','fixture-session',upstream);
  await verifyCompatibility('http://127.0.0.1:8000','fixture-session',upstream);assert.equal(schemas,1);
  instance=randomUUID();await verifyCompatibility('http://127.0.0.1:8000','fixture-session',upstream);assert.equal(schemas,2);
  enabled=false;await assert.rejects(verifyCompatibility('http://127.0.0.1:8000','fixture-session',upstream),/i02_resource_policy_required/);
  enabled=true;await verifyCompatibility('http://127.0.0.1:8000','fixture-session',upstream);assert.equal(schemas,3);
});

test('ordinary conversation avoids desktop action probe; supported commands keep routing',()=>{
  for(const text of ['Explain arrays','Make a note about this','Reply with exactly I02 OK.'])assert.equal(mayRouteDesktopAction(text),false);
  for(const text of ['Available memory.','Open Calculator','Play music','What is playing?','Search a song in Apple Music','Am I charging?'])assert.equal(mayRouteDesktopAction(text),true);
});

test('authoritative completion is accepted only when it matches the visible stream',async()=>{
  const conversation_id=randomUUID(),turn_id=randomUUID(),model='qwen3:1.7b';
  async function parse(content){const text=frame({type:'start',conversation_id,turn_id,model})+frame({type:'token',text:'Visible.'})+frame({type:'done',conversation_id,model,completed_response:{role:'assistant',content}});const found=[];for await(const e of events(new Response(text).body))found.push(e);return found;}
  assert.equal((await parse('Visible.')).at(-1).completed_response.content,'Visible.');
  await assert.rejects(parse('Different.'),/protocol/);
});

test('a stale sidebar read cannot replace a newer result or cross conversation epochs',async()=>{
  const {LatestRead}=await import('../lib/chat/latest-read.ts');
  const guard=new LatestRead(),values=[];let finish;
  const old=guard.run(()=>new Promise(resolve=>finish=resolve),v=>values.push(v));
  await guard.run(async()=>['new'],v=>values.push(v));finish(['old']);await old;
  assert.deepEqual(values,[['new']]);
  let current=true,complete;const pending=guard.run(()=>new Promise(resolve=>complete=resolve),v=>values.push(v),()=>current);
  current=false;complete(['other conversation']);await pending;assert.deepEqual(values,[['new']]);
});
