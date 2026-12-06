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
function setup(fetcher = async () => Response.json({ stt_ready:true, tts:'macos' })) {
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
    assert.deepEqual(await valid.json(), { stt_ready:true, tts:'macos', language:'en' });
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

test('synthesis is constrained to macOS English and malformed input never reaches backend', async () => {
  const calls = [];
  const done = setup(async (url, options) => { calls.push({ url, options }); return new Response(new Uint8Array([82,73,70,70]), { headers:{ 'Content-Type':'audio/wav' } }); });
  try {
    const bad = await operate(request('POST','synthesize',JSON.stringify({ text:'hello', provider:'other' }),{ 'Content-Type':'application/json' }));
    assert.equal(bad.status, 400);
    const good = await operate(request('POST','synthesize',JSON.stringify({ text:'hello' }),{ 'Content-Type':'application/json' }));
    assert.equal(good.status, 200);
    assert.deepEqual(JSON.parse(calls[0].options.body), { text:'hello', provider:'macos', language:'en', speed:1 });
    assert.equal(calls.length, 1);
  } finally { done(); }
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
