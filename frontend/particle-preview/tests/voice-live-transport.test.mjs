import assert from 'node:assert/strict';
import { test } from 'node:test';
import { state } from '../lib/chat/session.ts';
import { operate, status } from '../lib/voice/transport.ts';
import { encodeWav } from '../lib/voice/live-audio.ts';

const origin = 'http://127.0.0.1:3162';
const grant = 'a'.repeat(64);
const id = '11111111-1111-4111-8111-111111111111';
const previous = { ...process.env };
const oldFetch = globalThis.fetch;
function setup(fetcher = async () => Response.json({ stt_ready:true, tts:'kokoro', neural_issue:null,
  worker:{memory_admitted:true}, last_synthesis:{completed:false} })) {
  process.env.MOSAIC_NATIVE_MODE = 'real';
  process.env.MOSAIC_NATIVE_VOICE_ACCEPTANCE = '1';
  process.env.MOSAIC_FRONTEND_ORIGIN = origin;
  process.env.MOSAIC_BACKEND_ORIGIN = 'http://127.0.0.1:18082';
  process.env.MOSAIC_API_TOKEN = 'synthetic-' + 'z'.repeat(40);
  state.grants.set(grant, { expires:Date.now() + 60000, used:new Set() });
  globalThis.fetch = fetcher;
  return () => { for (const key of Object.keys(process.env)) if (!(key in previous)) delete process.env[key]; Object.assign(process.env, previous); state.grants.delete(grant); globalThis.fetch = oldFetch; };
}
function request(method, operation, body, extra = {}) {
  return new Request(origin + '/api/voice/operation', { method, headers:{ host:'127.0.0.1:3162',
    ...(method === 'POST' ? { origin } : {}), 'X-Mosaic-Client':'i03', 'X-Mosaic-Session':grant,
    ...(operation ? { 'X-Mosaic-Voice-Operation':operation, 'X-Mosaic-Voice-Session':id } : {}), ...extra }, body });
}

test('live voice requires explicit real opt-in and a valid private grant', async () => {
  const done = setup();
  try {
    delete process.env.MOSAIC_NATIVE_VOICE_ACCEPTANCE;
    assert.equal((await status(request('GET'))).status, 403);
    process.env.MOSAIC_NATIVE_VOICE_ACCEPTANCE = '1';
    assert.equal((await status(new Request(origin, { headers:{ host:'127.0.0.1:3162', 'X-Mosaic-Client':'i03' } }))).status, 401);
    const valid = await status(request('GET'));
    assert.deepEqual(await valid.json(), { stt_ready:true,
      configured:{provider:'kokoro',voice:'af_bella',language:'en',speed:1},
      active:null, available:true, reason:null });
  } finally { done(); }
});

test('transcription uses a bounded English WAV request and never exposes the service token', async () => {
  const calls = [];
  const done = setup(async (url, options) => {
    calls.push({ url, options });
    return Response.json({ text:'synthetic', validation:{ accepted:true } });
  });
  try {
    const wav = encodeWav([new Float32Array([0,0.5,-0.5,0])], 16000);
    assert.equal(wav.byteLength, 52);
    assert.equal(new DataView(wav.buffer).getUint32(24,true), 16000);
    const result = await operate(request('POST','transcribe',wav,{ 'Content-Type':'audio/wav' }));
    assert.deepEqual(await result.json(), { text:'synthetic', language:'en' });
    assert.equal(calls[0].url,'http://127.0.0.1:18082/voice/transcribe?language=en');
    assert.equal(calls[0].options.headers['X-Voice-Session'], id);
    assert.equal(calls[0].options.headers.Authorization, 'Bearer ' + process.env.MOSAIC_API_TOKEN);
    assert.equal(result.headers.get('cache-control'),'no-store');
    assert.equal((await operate(request('POST','transcribe',new Uint8Array(2*1024*1024+1),{ 'Content-Type':'audio/wav' }))).status, 413);
    assert.equal(calls.length, 1);
  } finally { done(); }
});

test('synthesis is pinned to offline Kokoro Bella and malformed input never reaches backend', async () => {
  const calls = [];
  const done = setup(async (url, options) => { calls.push({ url, options }); return new Response(new Uint8Array([82,73,70,70]), { headers:{ 'Content-Type':'audio/wav', 'X-TTS-Provider':'kokoro', 'X-TTS-Voice':'af_bella', 'X-TTS-Language':'en', 'X-TTS-Fallback':'false', 'X-Synthesis-Seconds':'0.25' } }); });
  try {
    const bad = await operate(request('POST','synthesize',JSON.stringify({ text:'hello', provider:'other' }),{ 'Content-Type':'application/json' }));
    assert.equal(bad.status, 400);
    const good = await operate(request('POST','synthesize',JSON.stringify({ text:'hello' }),{ 'Content-Type':'application/json' }));
    assert.equal(good.status, 200);
    assert.deepEqual(JSON.parse(calls[0].options.body), { text:'hello', provider:'kokoro', voice:'af_bella', language:'en', speed:1 });
    assert.equal(good.headers.get('x-tts-voice'), 'af_bella');
    assert.equal(good.headers.get('x-synthesis-seconds'), '0.25');
    assert.equal(calls.length, 1);
  } finally { done(); }
});

test('native transport rejects an implicit macOS substitution', async () => {
  const done = setup(async () => new Response(new Uint8Array([82,73,70,70]), {headers:{'Content-Type':'audio/wav','X-TTS-Provider':'macos','X-TTS-Fallback':'true'}}));
  try { assert.equal((await operate(request('POST','synthesize',JSON.stringify({text:'hello'}),{'Content-Type':'application/json'}))).status, 502); }
  finally { done(); }
});

test('missing Kokoro assets are reported without loading a model', async () => {
  const done = setup(async () => Response.json({stt_ready:true,tts:'kokoro',neural_issue:'kokoro_assets_missing',worker:{memory_admitted:true}}));
  try { const value=await (await status(request('GET'))).json(); assert.equal(value.available,false); assert.equal(value.reason,'kokoro_assets_missing'); }
  finally { done(); }
});

test('old macOS native profile is rejected at readiness rather than silently used', async () => {
  const done = setup(async () => Response.json({stt_ready:true,tts:'macos'}));
  try { assert.equal((await status(request('GET'))).status,503); }
  finally { done(); }
});

test('Kokoro worker diagnostic remains a sanitized actionable synthesis error', async () => {
  const done = setup(async () => Response.json({detail:'Offline voice assets or interpreter are unavailable',
    diagnostic:{category:'unavailable',stage:'assets'}},{status:503}));
  try { const response=await operate(request('POST','synthesize',JSON.stringify({text:'hello'}),{'Content-Type':'application/json'}));
    assert.equal(response.status,503); assert.deepEqual(await response.json(),{error:'kokoro_assets_missing'}); }
  finally { done(); }
});

test('cancellation cannot target a voice session outside the active private grant', async () => {
  let calls = 0;
  const done = setup(async () => { calls++; return Response.json({ cancelled_requests:0 }); });
  try {
    const response = await operate(request('POST','cancel'));
    assert.equal(response.status, 409);
    assert.equal(calls, 0);
  } finally { done(); }
});

test('readiness is cheap: it never dispatches synthesis or substitutes Bella',async()=>{
 const calls=[];const done=setup(async(url,options)=>{calls.push({url,options});return Response.json({stt_ready:true,tts:'kokoro',worker:{memory_admitted:true}});});
 try{await status(request('GET'));assert.equal(calls.length,1);assert.ok(calls[0].url.endsWith('/voice/status'));assert.equal(calls[0].options.method,undefined);}
 finally{done();}
});
test('explicit bounded speaking speed preserves the approved provider/voice and rejects arbitrary options',async()=>{
 const calls=[];const done=setup(async(url,options)=>{calls.push(JSON.parse(options.body));return new Response(new Uint8Array([82,73,70,70]),{headers:{'Content-Type':'audio/wav','X-TTS-Provider':'kokoro','X-TTS-Voice':'af_bella','X-TTS-Language':'en','X-TTS-Fallback':'false'}});});
 try{
  const response=await operate(request('POST','synthesize',JSON.stringify({text:'hello',speed:1.25}),{'Content-Type':'application/json'}));
  assert.equal(response.status,200);assert.deepEqual(calls[0],{text:'hello',provider:'kokoro',voice:'af_bella',language:'en',speed:1.25});assert.equal(response.headers.get('x-tts-speed'),'1.25');
  assert.equal((await operate(request('POST','synthesize',JSON.stringify({text:'hello',speed:10}),{'Content-Type':'application/json'}))).status,400);assert.equal(calls.length,1);
 }finally{done();}
});

test('microphone lease proxy is exact, authorized, session-bound and reports contention safely',async()=>{
 let calls=0;
 const done=setup(async(url,options)=>{
  calls++;assert.equal(url,'http://127.0.0.1:18082/voice/microphone');assert.equal(options.method,'POST');
  assert.equal(JSON.parse(options.body).session,id);
  return Response.json({detail:'microphone_busy'},{status:409});
 });
 try{
  const response=await operate(request('POST','microphoneAcquire',JSON.stringify({session:id,owner:'conversation'}),{'Content-Type':'application/json'}));
  assert.equal(response.status,409);assert.deepEqual(await response.json(),{error:'microphone_busy'});assert.equal(calls,1);
  const invalid=await operate(request('POST','microphoneAcquire',JSON.stringify({session:'other',owner:'conversation'}),{'Content-Type':'application/json'}));
  assert.equal(invalid.status,400);assert.equal(calls,1);
 }finally{done();}
});
