import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {events,frame,conversation} from '../lib/chat/wire.ts'
import {authorizationFailureMessage} from '../lib/chat/auth-copy.ts'
import {state,unlock,grant} from '../lib/chat/session.ts'
import {handle} from '../lib/chat/transport.ts'
import {DemoChatProvider} from '../lib/chat/provider.ts'
const origin='http://127.0.0.1:3140', id=randomUUID(), turn=randomUUID(), model='qwen3:8b'
process.env.MOSAIC_FRONTEND_ORIGIN=origin;process.env.MOSAIC_BACKEND_ORIGIN='http://127.0.0.1:18083';process.env.MOSAIC_API_TOKEN='test-backend-owner-token-never-for-browser-123456';process.env.MOSAIC_CHAT_UNLOCK='test-separate-local-unlock-capability-1234567890'
const row={id,model,created_at:new Date().toISOString(),messages:[]}
const encoder=new TextEncoder()
const stream=(text,step=1)=>{const bytes=encoder.encode(text);let i=0;return new ReadableStream({pull(c){if(i>=bytes.length)c.close();else{c.enqueue(bytes.slice(i,i+step));i+=step}}})}
const sequence=(text='hello 🌸')=>frame({type:'start',conversation_id:id,turn_id:turn,model})+frame({type:'token',text})+frame({type:'done',conversation_id:id,model})
async function read(body){const out=[];for await(const e of events(body))out.push(e);return out}
function req(body,session,extra={}){return new Request(origin+'/api/chat/operation',{method:'POST',headers:{host:'127.0.0.1:3140',origin,'x-mosaic-client':'i02','Content-Type':'application/json',...(session?{'x-mosaic-session':session}:{}),...extra},body:JSON.stringify({requestId:randomUUID(),...body})})}
test('SSE parser preserves split UTF8, CRLF ordering and projects away reasoning',async()=>{
 const text=sequence().replaceAll('\n','\r\n').replace('"text":"hello 🌸"','"text":"hello 🌸","thinking":"hidden"')
 const out=await read(stream(text));assert.deepEqual(out.map(e=>e.type),['start','token','done']);assert.equal(out[1].text,'hello 🌸');assert(!JSON.stringify(out).includes('hidden'))
})
test('malformed, duplicate terminal, missing terminal and out-of-order frames fail',async()=>{
 for(const text of [frame({type:'token',text:'early'}),sequence()+frame({type:'done',conversation_id:id,model}),sequence().split('event: done')[0], 'event: token\ndata: {bad}\n\n','event: thinking\ndata: {}\n\n'])await assert.rejects(read(stream(text,50)))
 const out=await read(stream('event: error\ndata: {"detail":"resource_cpu_busy"}\n\n'));assert.equal(out[0].detail,'resource_cpu_busy')
})
test('terminal event without visible assistant content is an error',async()=>{
 const empty=frame({type:'start',conversation_id:id,turn_id:turn,model})+frame({type:'done',conversation_id:id,model})
 await assert.rejects(read(stream(empty)),/model_empty_response/)
 const whitespace=frame({type:'start',conversation_id:id,turn_id:turn,model})+frame({type:'token',text:'  '})+frame({type:'done',conversation_id:id,model})
 await assert.rejects(read(stream(whitespace)),/model_empty_response/)
})
test('session grant requires separate unlock, expires, and cannot be spoofed with I01 headers',async()=>{
 assert.equal(unlock('wrong'),null);const cap=unlock(process.env.MOSAIC_CHAT_UNLOCK);assert(cap)
 assert.equal((await handle(req({op:'list'}))).status,401)
 assert.equal((await handle(req({op:'list'},cap,{origin:'http://untrusted.invalid'}))).status,403)
 assert.equal((await handle(req({op:'list'},'0'.repeat(64)))).status,401)
 state.grants.get(cap).expires=Date.now()-1;assert.equal(grant(req({op:'list'},cap)),null)
 assert.equal((await handle(req({op:'list'},cap))).status,401)
})
test('authentication errors give an explicit private-chat unlock instruction',()=>{
 assert.match(authorizationFailureMessage('unlock_rejected'),/unlock private chat again/i)
 assert.match(authorizationFailureMessage('chat_locked'),/unlock private chat again/i)
 assert.match(authorizationFailureMessage('unauthorized'),/matching frontend and backend/i)
 assert.match(authorizationFailureMessage('forbidden'),/exact localhost address/i)
 assert.equal(authorizationFailureMessage('incomplete_stream'),null)
})
test('authenticated CRUD is enumerated, projected and never exposes backend credentials',async()=>{
 const original=globalThis.fetch, cap=unlock(process.env.MOSAIC_CHAT_UNLOCK), calls=[]
 globalThis.fetch=async(url,init)=>{calls.push([url,init]);return new Response(JSON.stringify(url.endsWith('/conversations')&&init.method==='GET'?{conversations:[row]}:row),{status:200})}
 try{
  for(const op of ['list','get','create','model','reset']){const response=await handle(req({op,id,model},cap));assert.equal(response.status,200);assert(!JSON.stringify(await response.json()).includes(process.env.MOSAIC_API_TOKEN))}
  assert.equal((await handle(req({op:'tools/invoke'},cap))).status,400)
  assert.equal((await handle(req({op:'send',id,message:'x',reasoning:'default',voice_mode:true},cap))).status,400)
  assert.equal((await handle(req({op:'send',id,message:process.env.MOSAIC_CHAT_UNLOCK,reasoning:'default'},cap))).status,400)
  assert.equal((await handle(req({op:'send',id,message:'x'.repeat(20001),reasoning:'default'},cap))).status,400)
  assert(calls.every(([url,init])=>url.startsWith(process.env.MOSAIC_BACKEND_ORIGIN+'/conversations')&&init.headers.Authorization==='Bearer '+process.env.MOSAIC_API_TOKEN))
 }finally{globalThis.fetch=original}
})
test('duplicate write IDs cannot replay and private grants are revoked independently',async()=>{
 const original=globalThis.fetch,cap=unlock(process.env.MOSAIC_CHAT_UNLOCK),requestId=randomUUID();let count=0
 globalThis.fetch=async()=>{count++;return Response.json(row)}
 try{assert.equal((await handle(req({op:'create',model,requestId},cap))).status,200);assert.equal((await handle(req({op:'create',model,requestId},cap))).status,409);assert.equal(count,1);state.grants.delete(cap);assert.equal((await handle(req({op:'get',id},cap))).status,401)}finally{globalThis.fetch=original}
})
test('send preflight rejects legacy backend and disabled resource policy before dispatch',async()=>{
 const original=globalThis.fetch,cap=unlock(process.env.MOSAIC_CHAT_UNLOCK);let sent=0
 try{for(const supported of [false,true]){globalThis.fetch=async(url)=>{if(url.endsWith('/integration/session'))return new Response(null,{status:404});if(url.endsWith('/chat/stream'))sent++;return Response.json(url.endsWith('/openapi.json')?{components:{schemas:{ChatRequest:{properties:supported?{text_only:{type:'boolean'}}:{}}}}}:{policy:{enabled:false,exclusive_ollama:false}})};assert.equal((await handle(req({op:'send',id,message:'hello',reasoning:'default'},cap))).status,503)}assert.equal(sent,0)}finally{globalThis.fetch=original}
})
test('stream sends only text-only fields, projects tokens and propagates cancel upstream',async()=>{
 const original=globalThis.fetch,cap=unlock(process.env.MOSAIC_CHAT_UNLOCK);let aborted=false
 globalThis.fetch=async(url,init)=>{
  if(url.endsWith('/integration/session'))return new Response(null,{status:404});
  if(url.endsWith('/openapi.json'))return Response.json({components:{schemas:{ChatRequest:{properties:{text_only:{type:'boolean'}}}}}})
  if(url.endsWith('/resources'))return Response.json({policy:{enabled:true,exclusive_ollama:false}})
  const body=JSON.parse(init.body);assert.equal(body.text_only,true);assert.equal(body.voice_mode,false);assert.equal(body.rag,false)
  init.signal.addEventListener('abort',()=>{aborted=true})
  return new Response(stream(sequence(),100),{headers:{'Content-Type':'text/event-stream'}})
 }
 try{const r=await handle(req({op:'send',id,message:'hello',reasoning:'default'},cap));const out=await read(r.body);assert.equal(out.at(-1).type,'done');assert(aborted)}finally{globalThis.fetch=original}
})
test('explicit stop aborts only its own session and interrupted stream is not success',async()=>{
 const cap=unlock(process.env.MOSAIC_CHAT_UNLOCK),other=unlock(process.env.MOSAIC_CHAT_UNLOCK),requestId=randomUUID(),abort=new AbortController()
 state.active.set(cap,{id:requestId,abort})
 assert.equal((await handle(req({op:'stop',requestId},other))).status,200);assert(!abort.signal.aborted)
 await handle(req({op:'stop',requestId},cap));assert(abort.signal.aborted);state.active.delete(cap)
 await assert.rejects(read(stream(frame({type:'start',conversation_id:id,turn_id:turn,model}))))
})
test('demo store and real history remain separate; incomplete data cannot become a conversation',async()=>{
 const demo=new DemoChatProvider();assert.deepEqual(await demo.list(),[]);await assert.rejects(demo.get(id));const d=await demo.create('demo-local');await read(stream(sequence()));assert.equal((await demo.get(d.id)).messages.length,0)
 assert.throws(()=>conversation({...row,messages:[{role:'system',content:'hidden'}]}))
})

test('oversized history is cancelled before unbounded buffering',async()=>{
 const original=globalThis.fetch,cap=unlock(process.env.MOSAIC_CHAT_UNLOCK);let cancelled=false
 globalThis.fetch=async()=>new Response(new ReadableStream({start(c){c.enqueue(new Uint8Array(2*1024*1024+1))},cancel(){cancelled=true}}))
 try{const r=await handle(req({op:'list'},cap));assert.equal(r.status,502);assert.equal((await r.json()).error,'response_limit');assert(cancelled)}finally{globalThis.fetch=original}
})

test('native sentence transport keeps English text-only isolation and only projects ordered safe speech',async()=>{
 const original=globalThis.fetch,cap=unlock(process.env.MOSAIC_CHAT_UNLOCK),instance=randomUUID();
 globalThis.fetch=async(url,init)=>{
  if(url.endsWith('/integration/session'))return Response.json({instance_id:instance,revision:2,text_only:true,speech_segments:true,policy:{enabled:true,exclusive_ollama:false}});
  if(url.endsWith('/openapi.json'))return Response.json({components:{schemas:{ChatRequest:{properties:{text_only:{type:'boolean'},speech_segments:{type:'boolean'}}}}}});
  const body=JSON.parse(init.body);
  assert.equal(body.text_only,true);assert.equal(body.voice_mode,false);assert.equal(body.voice_tools,false);
  assert.equal(body.speech_segments,true);assert.equal(body.voice_language,'en');assert.equal(body.voice_playback,'balanced');
  const data=frame({type:'start',conversation_id:id,turn_id:turn,model})+frame({type:'token',text:'Safe sentence.'})+
    frame({type:'speech_segment',sequence:1,segment_id:`${turn}:1`,text:'Safe sentence.',language:'en',safety:'tool_free'})+
    frame({type:'done',conversation_id:id,model,completed_response:{role:'assistant',content:'Safe sentence.'}});
  return new Response(data,{headers:{'content-type':'text/event-stream'}});
 };
 try{const response=await handle(req({op:'send',id,message:'Explain local storage.',reasoning:'default',speech:'balanced'},cap));
  assert.equal(response.status,200);const projected=[];for await(const event of events(response.body,{speech:true}))projected.push(event);
  assert.equal(projected.filter(v=>v.type==='speech_segment').length,1);
  assert.equal(projected.at(-1).completed_response.content,'Safe sentence.');
 }finally{globalThis.fetch=original;}
});
