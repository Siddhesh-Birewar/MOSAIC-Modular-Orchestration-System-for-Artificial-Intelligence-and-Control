import { test } from 'node:test'
import assert from 'node:assert/strict'
import { configuration, allowed, collect, decodeResources } from '../lib/integration/server.ts'
import { BackendProvider, DemoProvider, ConnectionError } from '../lib/integration/providers.ts'
const token = 'disposable-test-credential-not-owner-token-12345'
const config = { backend: 'http://127.0.0.1:18081', frontend: 'http://127.0.0.1:3140', token }
const assessment = { model:'qwen3:1.7b',sampled_at:1700000001,available_bytes:7*1024**3,model_estimate_bytes:3*1024**3,additional_model_bytes:3*1024**3,request_allowance_bytes:512*1024**2,protected_reserve_bytes:4*1024**3,other_reservations_bytes:0,resident:false,context_window_tokens:4096,total_required_bytes:7.5*1024**3,shortfall_bytes:512*1024**2,memory_pressure:'normal',cpu_percent:20,reason:'resource_memory_budget',admitted:false }
const resource = { host: { sampled_at: 1700000000, total_bytes: 123456, available_bytes: null, cpu_percent: 12.5, disk_free_bytes: 987, backend_rss_bytes: null, memory_pressure: 'unknown' }, policy: { enabled: false, reserve_bytes: 4096 }, residency: { available: false }, active_model_requests: 0, reserved_bytes: 0, last_reason: 'resource_cpu_busy', admission_diagnostics:{version:1,last_decision:assessment,assessments:[assessment]} }
const reply = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { 'Content-Type': 'application/json' } })
const fetcher = (resourceStatus = 200) => async (url, init) => {
  assert.equal(init.redirect, 'error'); assert.equal(init.cache, 'no-store')
  assert.equal(new URL(url).origin, config.backend)
  if (url.endsWith('/resources')) { assert.equal(init.headers.Authorization, `Bearer ${token}`); return reply(resourceStatus === 200 ? resource : { detail: resourceStatus === 503 ? 'Requested API capability is disabled' : token }, resourceStatus) }
  assert.deepEqual(init.headers, {})
  return url.endsWith('/models') ? reply({ models: [{ name: 'fixture:1', loaded: true, size: 321 }] }) : reply({ status: 'ok' })
}
test('constrained loopback origins and same-origin client boundary', () => {
  for (const backend of ['https://example.com','http://127.0.0.1.evil','http://user:pass@127.0.0.1','http://127.0.0.1/path','http://127.0.0.1/?redirect=evil']) assert.throws(() => configuration({ MOSAIC_BACKEND_ORIGIN: backend }))
  const req = (headers = {}, method = 'GET') => new Request(config.frontend + '/api/connection', { method, headers: { host: '127.0.0.1:3140', 'x-mosaic-client': 'i01', ...headers } })
  assert.equal(allowed(req(), config), true)
  for (const headers of [{ host: 'evil.com' }, { origin: 'http://evil.com' }, { 'sec-fetch-site': 'cross-site' }, { authorization: 'Bearer arbitrary' }, { 'x-mosaic-client': '' }]) assert.equal(allowed(req(headers), config), false)
  assert.equal(allowed(req({}, 'POST'), config), false)
})
test('authenticated snapshot uses only I01 endpoints and preserves unavailable metrics', async () => {
  const value = await collect(config, new AbortController().signal, fetcher())
  assert.equal(value.authentication, 'authenticated'); assert.deepEqual(value.models.data, [{ name: 'fixture:1', loaded: true, size: 321 }])
  assert.equal(value.resources.data.host.available_bytes, null); assert.equal(value.resources.data.host.total_bytes, 123456)
  assert.equal(value.resources.data.host.sampled_at, 1700000000); assert.equal(value.resources.data.reserve_bytes, 4096)
  assert.equal(value.resources.data.admission.last_decision.total_required_bytes, 7.5*1024**3)
  assert.equal(value.resources.data.admission.last_decision.shortfall_bytes, 512*1024**2)
  assert.equal(value.resources.data.last_reason, 'resource_cpu_busy'); assert.equal(JSON.stringify(value).includes(token), false)
})
test('missing, invalid, denied and disabled credentials never become demo', async () => {
  const noToken = await collect({ ...config, token: '' }, new AbortController().signal, fetcher())
  assert.equal(noToken.authentication, 'missing'); assert.equal(noToken.resources.reason, 'missing_credential')
  for (const [status, state] of [[401,'rejected'],[403,'forbidden'],[503,'disabled']]) {
    const value = await collect(config, new AbortController().signal, fetcher(status)); assert.equal(value.authentication, state); assert.equal(value.mode, 'live'); assert.equal(JSON.stringify(value).includes(token), false)
  }
})
test('outage, recovery, timeout, cancellation and malformed responses are explicit', async () => {
  const signal = new AbortController().signal
  assert.equal((await collect(config, signal, async () => { throw Error(token) })).health.reason, 'unavailable')
  assert.equal((await collect(config, signal, fetcher())).health.ok, true)
  assert.equal((await collect(config, signal, async () => { throw new DOMException('timeout','TimeoutError') })).health.reason, 'timeout')
  const c = new AbortController(); c.abort(); assert.equal((await collect(config, c.signal, async () => { throw c.signal.reason })).health.reason, 'cancelled')
  assert.equal((await collect(config, signal, async () => reply({unexpected:true}))).health.reason, 'protocol')
  assert.equal((await collect(config, signal, async () => reply({code:'resource_cpu_busy'},503))).resources.reason, 'resource_deferred')
})
test('unknown telemetry is not fabricated; negative or nonfinite values remain unavailable', () => {
  const result = decodeResources({ ...resource, host: { ...resource.host, sampled_at: Infinity, cpu_percent: 999, disk_free_bytes: -1, backend_rss_bytes: Infinity }, policy: { enabled: false, reserve_bytes: -1 } })
  assert.equal(result.host.sampled_at, null); assert.equal(result.host.cpu_percent, null); assert.equal(result.host.disk_free_bytes, null); assert.equal(result.host.backend_rss_bytes, null); assert.equal(result.reserve_bytes, null)
})
test('resource admission diagnostics require the reviewed version and discard extra fields',()=>{
  assert.throws(()=>decodeResources({...resource,admission_diagnostics:{version:2,last_decision:assessment,assessments:[]}}))
  const decoded=decodeResources({...resource,admission_diagnostics:{version:1,last_decision:{...assessment,private_text:'untrusted-private-field'},assessments:[assessment]}})
  assert.equal(JSON.stringify(decoded).includes('untrusted-private-field'),false)
  const voice={component:'whisper',stage:'transcription',sampled_at:1700000002,available_bytes:5*1024**3,incremental_worker_bytes:1.5*1024**3,protected_reserve_bytes:4*1024**3,independent_worker_floor_bytes:0,other_reservations_bytes:0,total_required_bytes:5.5*1024**3,shortfall_bytes:.5*1024**3,memory_pressure:'normal',worker_ready:false,ollama_residency_sampled_at:null,ollama_resident_models:[],reason:'resource_memory_budget',admitted:false,private_transcript:'must never pass'}
  const stage=decodeResources({...resource,admission_diagnostics:{...resource.admission_diagnostics,last_voice_decision:voice}}).admission.last_voice_decision
  assert.equal(stage.component,'whisper');assert.equal(stage.shortfall_bytes,.5*1024**3)
  assert.equal(JSON.stringify(stage).includes('must never pass'),false)
  assert.throws(()=>decodeResources({...resource,admission_diagnostics:{...resource.admission_diagnostics,last_voice_decision:{...voice,stage:'transcription; print private'}}}))
})
test('demo is explicit; real client does not fall back', async () => {
  assert.equal((await new DemoProvider().snapshot()).mode, 'demo')
  const original = globalThis.fetch
  globalThis.fetch = async () => { throw Error('offline') }
  try { await assert.rejects(new BackendProvider().snapshot(new AbortController().signal), e => e instanceof ConnectionError && e.category === 'unavailable') } finally { globalThis.fetch = original }
})
