import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boundary, enabled, grant, state, unlock } from '../lib/productivity/auth.ts';
import { handle } from '../lib/productivity/transport.ts';

const host='127.0.0.1:3140',front=`http://${host}`,backend='http://127.0.0.1:8000';
const saved={...process.env};
function setup(){
  process.env.MOSAIC_FRONTEND_ORIGIN=front;process.env.MOSAIC_BACKEND_ORIGIN=backend;
  process.env.MOSAIC_API_TOKEN='a'.repeat(32);process.env.MOSAIC_PRODUCTIVITY_UNLOCK='p'.repeat(32);
  process.env.MOSAIC_CHAT_UNLOCK='c'.repeat(32);
  state.grants.clear();state.failures=0;state.reset=0;
}
function req(session,body,origin=front){return new Request(`${front}/api/productivity/operation`,{method:'POST',headers:{host,origin,'content-type':'application/json','x-mosaic-client':'i05','x-mosaic-session':session},body:JSON.stringify(body)});}
const id='00000000-0000-4000-8000-000000000001';
const body=(op,more={})=>({op,requestId:id,...more});
test('I05 grant is distinct, short-lived and cannot be obtained from I02 headers',()=>{
  setup();assert.equal(enabled(),true);
  const session=unlock('p'.repeat(32));assert.ok(session);
  assert.equal(grant(req(session,body('notes')))?.id,session);
  assert.equal(boundary(req(session,body('notes'),'http://evil.invalid'),{frontend:front,backend,token:process.env.MOSAIC_API_TOKEN}),false);
  const wrong=req(session,body('notes'));wrong.headers.set('x-mosaic-client','i02');
  assert.equal(boundary(wrong,{frontend:front,backend,token:process.env.MOSAIC_API_TOKEN}),false);
  state.grants.get(session).expires=Date.now()-1;assert.equal(grant(req(session,body('notes'))),null);
  state.grants.clear();Object.assign(process.env,saved);
});

test('server forwards only enumerated, authorized routes and projects response fields',async()=>{
  setup();const session=unlock('p'.repeat(32));let calls=0;
  const fake=async(url,options)=>{calls++;assert.equal(url,backend+'/library/notes');assert.equal(options.method,'GET');assert.equal(options.headers.Authorization,`Bearer ${process.env.MOSAIC_API_TOKEN}`);
    return Response.json({notes:[{id,title:'Disposable note',content:'Fixture content',category:null,subject_id:null,tags:[],archived:false,revision:1,capture:null,updated_at:'2026-01-01',extra_private_field:'discard'}]});};
  const rejected=await handle(req(session,body('notes'),'http://evil.invalid'),fake);assert.equal(rejected.status,403);assert.equal(calls,0);
  const accepted=await handle(req(session,body('notes')),fake);assert.equal(accepted.status,200);
  const data=await accepted.json();assert.equal(data.notes.length,1);assert.equal('extra_private_field' in data.notes[0],false);assert.equal(calls,1);
  assert.equal(accepted.headers.get('cache-control'),'no-store');
  state.grants.clear();Object.assign(process.env,saved);
});

test('archived-note listing forwards only the reviewed boolean filter',async()=>{
  setup();const session=unlock('p'.repeat(32));
  const response=await handle(req(session,body('notes',{query:'fixture',archived:true})),async(url,options)=>{
    assert.equal(url,backend+'/library/notes?q=fixture&archived=true');
    assert.equal(options.method,'GET');
    return Response.json({notes:[]});
  });
  assert.equal(response.status,200);assert.deepEqual(await response.json(),{notes:[]});
  state.grants.clear();Object.assign(process.env,saved);
});

test('write is manual, idempotency guarded, and no owner data is touched',async()=>{
  setup();const session=unlock('p'.repeat(32));let calls=0;
  const fake=async(url,options)=>{calls++;assert.equal(url,backend+'/productivity/tasks');const data=JSON.parse(options.body);
    assert.equal(data.origin,'manual');assert.equal(data.remind_at,null);return Response.json({id,title:data.title,description:data.description,origin:'manual',state:'open',priority:'normal',revision:1,note_id:null,reminder_state:'inactive'});};
  const payload=body('createTask',{data:{title:'Disposable task',description:'',note_id:null,priority:'normal'}});
  assert.equal((await handle(req(session,payload),fake)).status,200);
  assert.equal((await handle(req(session,payload),fake)).status,409);assert.equal(calls,1);
  assert.equal((await handle(req(session,body('deleteMemory',{id,confirmed:false})),fake)).status,400);
  state.grants.clear();Object.assign(process.env,saved);
});

test('malformed upstream and disconnection are explicit, without leaking bodies',async()=>{
  setup();const session=unlock('p'.repeat(32));
  const malformed=await handle(req(session,body('notes')),async()=>new Response('private malformed text'));
  assert.equal(malformed.status,502);assert.deepEqual(await malformed.json(),{error:'protocol'});
  const offline=await handle(req(session,body('tasks')),async()=>{throw Error('private host detail');});
  assert.equal(offline.status,503);assert.deepEqual(await offline.json(),{error:'backend_unavailable'});
  state.grants.clear();Object.assign(process.env,saved);
});

test('project/plugin/automation lists use exact read routes and hide paths and permissions',async()=>{
 setup();const session=unlock('p'.repeat(32));
 for(const kind of ['projects','plugins','automations']){
  let method;const response=await handle(req(session,body(kind)),async(url,options)=>{assert.equal(url,backend+'/'+kind);method=options.method;return Response.json({[kind]:[{id,name:'Disposable',root:'/private-fixture',credential_refs_available:{secret:true},capabilities:['not projected']}]});});
  assert.equal(method,'GET');const data=await response.json();assert.deepEqual(data[kind][0],{id,name:'Disposable'});
 }
 state.grants.clear();Object.assign(process.env,saved);
});

test('N01 recovery requires productivity grant and explicit import review, pins local routes',async()=>{
 setup();const session=unlock('p'.repeat(32));let calls=0;
 const invoke=async(url,options)=>{calls++;assert.equal(url,backend+'/capture/recovery/'+id+'/import');assert.deepEqual(JSON.parse(options.body),{digest:'a'.repeat(64),title:'Synthetic Capture',approved:true});return Response.json({id,title:'Synthetic Capture',revision:1});};
 assert.equal((await handle(req('',body('captureSessions')),invoke)).status,401);
 assert.equal((await handle(req(session,body('captureImport',{id,data:{digest:'a'.repeat(64),title:'Synthetic Capture'}})),invoke)).status,400);
 assert.equal(calls,0);
 const response=await handle(req(session,body('captureImport',{id,confirmed:true,data:{digest:'a'.repeat(64),title:'Synthetic Capture'}})),invoke);
 assert.equal(response.status,200);assert.equal(calls,1);
 const listResponse=await handle(req(session,body('captureSessions')),async()=>Response.json({sessions:[{id,digest:'a'.repeat(64),status:'interrupted',checkpoint_count:1,partial_last_record:true,path:'must not escape'}]}));
 assert.equal('path' in (await listResponse.json()).sessions[0],false);
 const review=await handle(req(session,body('captureReview',{id})),async()=>Response.json({id,digest:'a'.repeat(64),raw:[{epoch:2,segments:[{start:0,end:1}]}],path:'hidden',processing:'deterministic_no_inference'}));
 const data=await review.json();assert.equal(data.raw[0].epoch,2);assert.equal(data.raw[0].segments[0].end,1);assert.equal('path' in data,false);
 state.grants.clear();Object.assign(process.env,saved);
});

test('live Capture uses only reviewed lifecycle commands and explicit start confirmation',async()=>{
 setup();const session=unlock('p'.repeat(32));let calls=0;
 const invoke=async(url,options)=>{calls++;assert.equal(url,backend+'/capture/live/control');assert.deepEqual(JSON.parse(options.body),{id,action:'pause',revision:0});return Response.json({session:{id,state:'pausing',last_event_sequence:2},ownership:{owner:'capture',blocked:true},ready:true});};
 assert.equal((await handle(req(session,body('captureLiveStart')),invoke)).status,400);
 assert.equal((await handle(req(session,body('captureLiveControl',{id,data:{action:'shell'}})),invoke)).status,400);
 const valid=await handle(req(session,body('captureLiveControl',{id,data:{action:'pause',revision:0}})),invoke);
 assert.equal(valid.status,200);assert.equal((await valid.json()).session.state,'pausing');assert.equal(calls,1);
 state.grants.clear();Object.assign(process.env,saved);
});

test('explicit private upload is scoped to the selected collection and never forwards a path',async()=>{
 const {upload}=await import('../lib/productivity/transport.ts');
 setup();const session=unlock('p'.repeat(32));
 const file=name=>new Request(front+'/api/productivity/document',{method:'POST',body:'abc',headers:{
  host,origin:front,'x-mosaic-session':session,'x-mosaic-client':'i05','x-mosaic-collection':id,
  'x-mosaic-request':id,'x-mosaic-filename':encodeURIComponent(name),'x-mosaic-ocr':'no',
  'content-length':'3','content-type':'application/octet-stream'}});
 let calls=0;
 const send=async(url,options)=>{
   calls++;assert.equal(url,backend+'/knowledge/documents?filename=study.md&collection_id='+id+'&ocr=false');
   assert.equal(await new Response(options.body).text(),'abc');
   return Response.json({id,status:'ready',collection_id:id,hidden:'private'});
 };
 assert.equal((await upload(file('../study.md'),send)).status,400);
 assert.deepEqual(await (await upload(file('study.md'),send)).json(),{id,status:'ready'});
 assert.equal((await upload(file('study.md'),send)).status,409);assert.equal(calls,1);
 state.grants.clear();Object.assign(process.env,saved);
});

test('built-in plugin controls require explicit confirmation and do not expose executable configuration', async()=>{
  setup();const session=unlock('p'.repeat(32));
  const toggle=extra=>req(session,body('pluginToggle',{id:'music',data:{enabled:true},...extra}));
  const send=async(url,options)=>{
    assert.equal(url,backend+'/plugins/music/enable');assert.equal(options.method,'PUT');
    return Response.json({id:'music',enabled:true,config:'hidden'});
  };
  assert.equal((await handle(toggle({}),send)).status,400);
  assert.equal((await handle(toggle({confirmed:true,id:'custom_mcp'}),send)).status,400);
  assert.deepEqual(await (await handle(toggle({confirmed:true}),send)).json(),{id:'music',enabled:true});
  state.grants.clear();Object.assign(process.env,saved);
});

test('local calendar reads are private and writes use fixed endpoints and explicit deletion', async()=>{
  setup();const session=unlock('p'.repeat(32));let calls=0;
  const start='2030-01-01T00:00:00Z',end='2030-01-08T00:00:00Z';
  const read=body('calendarEvents',{data:{start,end}});
  const invoke=async(url)=>{
    calls++;
    assert.equal(url,backend+'/productivity/calendar/events?start=2030-01-01T00%3A00%3A00Z&end=2030-01-08T00%3A00%3A00Z&offset=0');
    return Response.json({events:[{id,title:'Fixture',starts_at:start,ends_at:end,revision:1,unexpected:'discard'}]});
  };
  assert.equal((await handle(req('',read),invoke)).status,401);
  assert.equal((await handle(req(session,body('calendarEvents',{data:{start,end,path:'/notes'}})),invoke)).status,400);
  assert.equal((await handle(req(session,body('deleteCalendarEvent',{id,data:{revision:1}})),invoke)).status,400);
  assert.equal(calls,0);
  const list=await handle(req(session,read),invoke);
  assert.deepEqual(await list.json(),{events:[{id,title:'Fixture',starts_at:start,ends_at:end,revision:1}]});
  const create=body('createCalendarEvent',{data:{title:'Fixture',starts_at:start,ends_at:end}});
  for(let retry=0;retry<2;retry++){
    const created=await handle(req(session,create),async(url,options)=>{
      assert.equal(url,backend+'/productivity/calendar/events');
      assert.deepEqual(JSON.parse(options.body),{...create.data,request_id:id});
      return Response.json({id,title:'Fixture',starts_at:start,ends_at:end,revision:1});
    });
    assert.equal(created.status,200);
  }
  state.grants.clear();Object.assign(process.env,saved);
});
