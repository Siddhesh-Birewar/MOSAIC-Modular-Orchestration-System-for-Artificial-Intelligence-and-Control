/** Debug-only I03 voice proxy. Exact routes, same-origin private grant, bounded bodies. */
import { configuration, type Config } from '../integration/server.ts';
import { grant, headers as privateHeaders } from '../chat/session.ts';
import { desktopAuthorized } from '../integration/desktop-session.ts';
import { uuid } from '../chat/wire.ts';

const MAX_WAV = 2 * 1024 * 1024;
const MAX_SPEECH = 8 * 1024 * 1024;
const APPROVED = { provider:'kokoro', voice:'af_bella', language:'en', speed:1 } as const;
const active = new Map<string, { id: string; abort: AbortController }>();
const headers = { ...privateHeaders, 'X-Content-Type-Options':'nosniff' };
const fail = (code: string, status = 400) => Response.json({ error:code }, { status, headers });

function enabled(): boolean {
  return process.env.MOSAIC_NATIVE_MODE === 'real' && process.env.MOSAIC_NATIVE_VOICE_ACCEPTANCE === '1';
}
function boundary(request: Request, config: Config): boolean {
  return request.headers.get('host') === new URL(config.frontend).host &&
    (request.method === 'GET' ? !request.headers.get('origin') || request.headers.get('origin') === config.frontend : request.headers.get('origin') === config.frontend) &&
    request.headers.get('x-mosaic-client') === 'i03' &&
    !request.headers.has('authorization') &&
    (!request.headers.get('sec-fetch-site') || request.headers.get('sec-fetch-site') === 'same-origin');
}
async function boundedBytes(body: ReadableStream<Uint8Array> | null, limit: number): Promise<Uint8Array> {
  if (!body) throw Error('invalid_body');
  const reader = body.getReader(), chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > limit) throw Error('body_limit');
      chunks.push(part.value);
    }
  } finally { await reader.cancel().catch(() => {}); reader.releaseLock(); }
  const output = new Uint8Array(size); let offset = 0;
  for (const chunk of chunks) { output.set(chunk, offset); offset += chunk.byteLength; }
  return output;
}
async function backendError(response: Response): Promise<string> {
  try {
    const raw = await boundedBytes(response.body, 4096);
    const value = JSON.parse(new TextDecoder('utf-8', { fatal:true }).decode(raw));
    const detail = value.detail;
    if (typeof detail === 'string' && /^(resource|microphone)_[a-z_]{1,80}$/.test(detail)) return detail;
    if (value.diagnostic?.category === 'memory_limit') return 'resource_voice_memory';
    if (value.diagnostic?.category === 'unavailable' && value.diagnostic.stage === 'assets') return 'kokoro_assets_missing';
    if (value.diagnostic?.category === 'unavailable' && value.diagnostic.stage === 'interpreter') return 'kokoro_runtime_missing';
    if (value.diagnostic && ['unavailable','worker_exit','restart_limit','timeout','synthesis_failure','invalid_ipc'].includes(value.diagnostic.category)) return 'kokoro_synthesis_unavailable';
  } catch { /* Return a sanitized category. */ }
  return response.status === 409 ? 'cancelled' : response.status === 401 ? 'unauthorized' : 'voice_backend_error';
}
function context(request: Request): { config: Config; id: string } | Response {
  if (!enabled()) return fail('voice_disabled', 403);
  let config: Config;
  try { config = configuration(); } catch { return fail('configuration', 503); }
  if (!boundary(request, config)) return fail('forbidden', 403);
  const session = grant(request);
  if (!session) return fail('chat_locked', 401);
  return { config, id:session.id };
}
export async function status(request: Request): Promise<Response> {
  const c = context(request); if (c instanceof Response) return c;
  try {
    const response = await fetch(c.config.backend + '/voice/status', { cache:'no-store', redirect:'error', signal:AbortSignal.timeout(5000), headers:{ Authorization:`Bearer ${c.config.token}` } });
    if (!response.ok) return fail(await backendError(response), response.status);
    const raw = await boundedBytes(response.body, 4096);
    const value = JSON.parse(new TextDecoder().decode(raw));
    if (typeof value.stt_ready !== 'boolean' || value.tts !== APPROVED.provider) return fail('voice_provider_mismatch', 503);
    const neuralIssue = ['kokoro_runtime_missing','kokoro_assets_missing'].includes(value.neural_issue) ? value.neural_issue : null;
    const memoryReady = value.worker?.memory_admitted !== false;
    const reason = !value.stt_ready ? 'stt_unavailable' : neuralIssue || (!memoryReady ? 'resource_voice_memory' : null);
    const last = value.last_synthesis;
    const active = last?.completed === true && last.provider === 'kokoro' && last.voice === 'af_bella' && last.language === 'en'
      ? {...APPROVED,speed:typeof last.speed==='number'?last.speed:1} : null;
    return Response.json({ stt_ready:value.stt_ready, configured:APPROVED, active, available:reason === null, reason }, { headers });
  } catch { return fail('voice_backend_unavailable', 503); }
}
export async function operate(request: Request): Promise<Response> {
  const c = context(request); if (c instanceof Response) return c;
  const op = request.headers.get('x-mosaic-voice-operation');
  const id = request.headers.get('x-mosaic-voice-session');
  if (!uuid(id) || !['transcribe','synthesize','cancel','microphoneAcquire','microphoneRelease','releaseIdle'].includes(op || '')) return fail('invalid_request');
  if(op==='releaseIdle'){
    if(!desktopAuthorized(request)||request.body)return fail('forbidden',403);
    if(active.has(c.id))return Response.json({result:'busy'},{headers});
    try{
      const result=await fetch(c.config.backend+'/voice/release-idle',{method:'POST',cache:'no-store',redirect:'error',
        signal:AbortSignal.timeout(5000),headers:{Authorization:`Bearer ${c.config.token}`}});
      if(!result.ok)return fail(await backendError(result),result.status);
      const value=JSON.parse(new TextDecoder().decode(await boundedBytes(result.body,512)));
      if(value.worker!=='kokoro'||!['busy','already_stopped','released'].includes(value.result))return fail('voice_backend_error',502);
      return Response.json({result:value.result},{headers});
    }catch{return fail('voice_backend_unavailable',503);}
  }
  if(op==='microphoneAcquire'||op==='microphoneRelease'){
    try{
      const raw=await boundedBytes(request.body,1024);const body=JSON.parse(new TextDecoder().decode(raw));
      if(body.session!==id)return fail('invalid_request');
      const result=await fetch(c.config.backend+'/voice/microphone'+(op==='microphoneRelease'?'/release':''),{method:'POST',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(5000),headers:{Authorization:`Bearer ${c.config.token}`,'Content-Type':'application/json'},body:JSON.stringify(body)});
      if(!result.ok)return fail(await backendError(result),result.status);
      return Response.json(JSON.parse(new TextDecoder().decode(await boundedBytes(result.body,1024))),{headers});
    }catch{return fail('microphone_cleanup_unverified',503);}
  }
  if (op === 'cancel') {
    const owned = active.get(c.id);
    if (!owned || owned.id !== id) return fail('voice_session_inactive', 409);
    owned.abort.abort();
    try {
      await fetch(c.config.backend + `/voice/cancel/${id}`, { method:'POST', cache:'no-store', redirect:'error', signal:AbortSignal.timeout(5000), headers:{ Authorization:`Bearer ${c.config.token}` } });
    } catch { /* Local abort still takes effect. */ }
    return Response.json({ cancellation_requested:true }, { headers });
  }
  if (active.has(c.id)) return fail('voice_active', 409);
  const controller = new AbortController(); active.set(c.id, { id, abort:controller });
  const signal = AbortSignal.any([request.signal, controller.signal, AbortSignal.timeout(120000)]);
  try {
    let body: Uint8Array | string, path: string, contentType: string; let speechSpeed=1;
    if (op === 'transcribe') {
      if (request.headers.get('content-type')?.split(';')[0] !== 'audio/wav') return fail('invalid_audio', 415);
      body = await boundedBytes(request.body, MAX_WAV);
      if (!body.byteLength) return fail('invalid_audio');
      const language = request.headers.get('x-mosaic-input-language') ?? 'en';
      if (language !== 'en' && language !== 'hi' && language !== 'auto') return fail('invalid_language');
      path = '/voice/transcribe?language=' + language; contentType = 'audio/wav';
    } else {
      if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return fail('invalid_body');
      const raw = await boundedBytes(request.body, 2048);
      const value = JSON.parse(new TextDecoder('utf-8', { fatal:true }).decode(raw));
      if (!value || Object.keys(value).some(k=>!['text','speed'].includes(k)) || (value.speed !== undefined && (typeof value.speed!=="number" || ![0.75,1,1.25].includes(value.speed))) || typeof value.text !== 'string' || !value.text.trim() || value.text.length > 1000) return fail('invalid_speech');
      speechSpeed=value.speed ?? 1;
      body = JSON.stringify({ text:value.text, ...APPROVED, speed:value.speed ?? 1 });
      path = '/voice/synthesize'; contentType = 'application/json';
    }
    const response = await fetch(c.config.backend + path, { method:'POST', cache:'no-store', redirect:'error', signal,
      headers:{ Authorization:`Bearer ${c.config.token}`, 'Content-Type':contentType, 'X-Voice-Session':id }, body:body as BodyInit });
    if (!response.ok) return fail(await backendError(response), response.status);
    if (op === 'transcribe') {
      const raw = await boundedBytes(response.body, 64 * 1024);
      const value = JSON.parse(new TextDecoder('utf-8', { fatal:true }).decode(raw));
      if (typeof value.text !== 'string' || value.text.length > 20000 || value.validation?.accepted !== true) return fail('transcription_invalid', 502);
      return Response.json({ text:value.text, language:'en' }, { headers });
    }
    if (!response.headers.get('content-type')?.startsWith('audio/wav')) return fail('speech_protocol', 502);
    if (response.headers.get('x-tts-provider') !== APPROVED.provider ||
        response.headers.get('x-tts-voice') !== APPROVED.voice ||
        response.headers.get('x-tts-language') !== APPROVED.language ||
        response.headers.get('x-tts-fallback') !== 'false') return fail('voice_provider_mismatch', 502);
    const audio = await boundedBytes(response.body, MAX_SPEECH);
    if (!audio.byteLength) return fail('speech_protocol', 502);
    const metric = (name:string) => { const value=response.headers.get(name); return value && /^\d+(?:\.\d+)?$/.test(value) ? value : null; };
    return new Response(audio, { headers:{ ...headers, 'Content-Type':'audio/wav',
      'X-TTS-Provider':APPROVED.provider, 'X-TTS-Voice':APPROVED.voice, 'X-TTS-Language':APPROVED.language,
      'X-TTS-Speed':String(speechSpeed),
      ...(metric('x-synthesis-seconds') ? {'X-Synthesis-Seconds':metric('x-synthesis-seconds')!} : {}),
      ...(metric('x-sampled-min-available-bytes') ? {'X-Sampled-Min-Available-Bytes':metric('x-sampled-min-available-bytes')!} : {}),
      ...(metric('x-mlx-peak-bytes') ? {'X-MLX-Peak-Bytes':metric('x-mlx-peak-bytes')!} : {}),
    } });
  } catch (error) {
    return fail(signal.aborted ? 'cancelled' : error instanceof Error && error.message === 'body_limit' ? 'body_limit' : 'voice_backend_unavailable', signal.aborted ? 409 : error instanceof Error && error.message === 'body_limit' ? 413 : 503);
  } finally {
    if (active.get(c.id)?.abort === controller) active.delete(c.id);
  }
}

export async function nativeWake(request: Request): Promise<Response> {
  const c = context(request); if (c instanceof Response) return c;
  if (process.env.MOSAIC_NATIVE_TRUSTED_DESKTOP !== '1') return fail('wake_unavailable',403);
  try {
    const input=await boundedBytes(request.body,2048);
    const value=JSON.parse(new TextDecoder().decode(input));
    if (!value || !['restore','visibility','preferences','train','test','delete','retrain','arm','disarm',
      'disable_session','hold','release','take','take_shutdown','done','master_off','reactivate','cleanup_status'].includes(value.action)) return fail('invalid_request');
    const result=await fetch(c.config.backend+'/voice/wake',{
      method:'POST',body:input,cache:'no-store',redirect:'error',
      signal:AbortSignal.timeout(value.action==='master_off'?25000:10000),headers:{Authorization:'Bearer '+c.config.token,'Content-Type':'application/json'},
    });
    const payload=JSON.parse(new TextDecoder().decode(await boundedBytes(result.body,4096)));
    if(!result.ok)return fail(typeof payload.detail==='string'&&/^(wake|microphone|resource)_[a-z_]+$/.test(payload.detail)?payload.detail:'wake_unavailable',result.status);
    return Response.json(payload,{headers});
  } catch {return fail('wake_unavailable',503);}
}
