import assert from 'node:assert/strict';
import { test } from 'node:test';
import { handle } from '../app/api/desktop/action/route.ts';
import { state, unlock } from '../lib/chat/session.ts';

const host = '127.0.0.1:3140', front = `http://${host}`, backend = 'http://127.0.0.1:8000';
const saved = { ...process.env };
const id = '00000000-0000-4000-8000-000000000001';
function setup() {
  process.env.MOSAIC_FRONTEND_ORIGIN = front;
  process.env.MOSAIC_BACKEND_ORIGIN = backend;
  process.env.MOSAIC_API_TOKEN = 't'.repeat(32);
  process.env.MOSAIC_CHAT_UNLOCK = 'u'.repeat(32);
  delete process.env.MOSAIC_NATIVE_TRUSTED_DESKTOP;
  state.grants.clear(); state.active.clear(); state.failures = 0; state.reset = 0;
  return unlock('u'.repeat(32));
}
function request(session, data, origin = front) {
  return new Request(front + '/api/desktop/action', { method: 'POST', headers: { host, origin, 'content-type': 'application/json', 'x-mosaic-client': 'i02', 'x-mosaic-session': session }, body: JSON.stringify(data) });
}
const submit = { op: 'submit', requestId: id, text: 'Available memory', model: 'qwen3:1.7b' };
test('desktop actions require the private chat grant and exact local origin', async () => {
  const session = setup(); let count = 0;
  const fake = async () => { count++; return Response.json({ handled: false, status: 'not_handled' }); };
  assert.equal((await handle(request(session, submit, 'http://evil.invalid'), fake)).status, 403);
  assert.equal((await handle(request('bad', submit), fake)).status, 401);
  assert.equal(count, 0); Object.assign(process.env, saved);
});
test('desktop route forwards only narrow requests, projects receipts, and blocks replay', async () => {
  const session = setup(); let calls = 0;
  const fake = async (url, options) => {
    calls++; assert.equal(url, backend + '/desktop/actions');
    assert.equal(options.headers.Authorization, `Bearer ${process.env.MOSAIC_API_TOKEN}`);
    assert.match(options.headers['X-Mosaic-Action-Scope'], /^[a-f0-9]{64}$/);
    assert.deepEqual(JSON.parse(options.body), { text: 'Available memory', conversation_id: null, model: 'qwen3:1.7b' });
    return Response.json({ handled: true, status: 'completed', conversation_id: '00000000-0000-4000-8000-000000000002', reply: 'Available memory is 8 GiB.', private_debug: 'withheld' });
  };
  const result = await handle(request(session, submit), fake);
  assert.equal(result.status, 200);
  assert.deepEqual(await result.json(), { handled: true, status: 'completed', conversation_id: '00000000-0000-4000-8000-000000000002', reply: 'Available memory is 8 GiB.' });
  assert.equal((await handle(request(session, submit), fake)).status, 409); assert.equal(calls, 1);
  Object.assign(process.env, saved);
});
test('approval decisions are fixed, and malformed responses do not become success', async () => {
  const session = setup();
  const ticket = 'a'.repeat(24);
  const decision = { op: 'decision', requestId: id, ticket, approved: false };
  const result = await handle(request(session, decision), async (url, options) => {
    assert.equal(url, backend + '/desktop/actions/decision');
    assert.deepEqual(JSON.parse(options.body), { ticket, approved: false });
    return Response.json({ handled: true, status: 'completed', conversation_id: '00000000-0000-4000-8000-000000000002', reply: 'I did not perform that action.' });
  });
  assert.equal(result.status, 200);
  const malformed = await handle(request(session, { ...submit, requestId: '00000000-0000-4000-8000-000000000003' }), async () => new Response('private bad upstream body'));
  assert.equal(malformed.status, 502);
  assert.deepEqual(await malformed.json(), { error: 'protocol' });
  Object.assign(process.env, saved);
});

test('keyboard shortcut matching uses physical code even when macOS Option changes the character',async()=>{
  const {keyboardBinding,shortcutMatches}=await import('../lib/shortcut-binding.ts');
  const chord={code:'KeyC',key:'ç',ctrlKey:true,altKey:true,metaKey:false,shiftKey:false};
  assert.equal(keyboardBinding(chord),'Control+Alt+KeyC');
  assert.equal(shortcutMatches(chord,'Control+Alt+KeyC'),true);
  for(const change of [{shiftKey:true},{metaKey:true},{isComposing:true},{repeat:true},{defaultPrevented:true},{code:'Digit3'}])
    assert.equal(shortcutMatches({...chord,...change},'Control+Alt+KeyC'),false);
});

test('native action transport preserves keyboard source and the terminal execution outcome',async()=>{
  const session=setup();
  const response=await handle(request(session,{...submit,shortcutId:id,shortcutRevision:2,source:'keyboard'}),async(_url,options)=>{
    assert.equal(JSON.parse(options.body).source,'keyboard');
    return Response.json({handled:true,status:'completed',conversation_id:id,reply:'Launch permission required.',shortcut_outcome:'permission_denied'});
  });
  assert.equal((await response.json()).shortcut_outcome,'permission_denied');
  Object.assign(process.env,saved);
});

test('wake source transports a bounded execution trace without a fallback tool call', async()=>{
  const session=setup();
  const res=await handle(request(session,{...submit,text:'What is the RAM status?',source:'wake'}),async(_url,options)=>{
    assert.equal(JSON.parse(options.body).source,'wake');
    return Response.json({handled:true,status:'completed',conversation_id:id,reply:'Available memory is 8 GiB.',
      wake_trace:{normalized:'available memory',action:'system_memory',authorization:'allowed',outcome:'verified',
        duration_ms:4,llm_used:false,unreviewed:'omit this'}});
  });
  const body=await res.json();
  assert.equal(body.wake_trace.action,'system_memory');
  assert.equal(body.wake_trace.llm_used,false);
  assert.equal(body.wake_trace.unreviewed,undefined);
  Object.assign(process.env,saved);
});
