import {desktopAuthorized} from '../integration/desktop-session.ts';
import { configuration } from '../integration/server.ts';
import { boundary, enabled, grant, headers, jsonBody, state } from './session.ts';
import { conversation, events, frame, modelName, safeError, summary, uuid } from './wire.ts';
import {verifyCompatibility} from './compatibility.ts';
const fail = (error: string, status = 400) => Response.json({ error }, { status, headers });
const operations = ['list', 'get', 'create', 'model', 'reset', 'delete', 'send', 'stop'];
async function readJson(response: Response, limit = 2 * 1024 * 1024): Promise<Record<string, unknown>> {
    if (!response.body) throw Error('protocol');
    const reader = response.body.getReader(), decoder = new TextDecoder('utf-8', { fatal: true });
    let bytes = 0, text = '';
    try {
        while (true) {
            const part = await reader.read(); if (part.done) break;
            bytes += part.value.byteLength; if (bytes > limit) throw Error('response_limit');
            text += decoder.decode(part.value, { stream: true });
        }
        text += decoder.decode();
    } finally { await reader.cancel().catch(() => {}); reader.releaseLock(); }
    const value = JSON.parse(text);
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('protocol');
    return value;
}
export async function handle(request: Request): Promise<Response> {
    let config: ReturnType<typeof configuration>;
    try {
        config = configuration();
    }
    catch {
        return fail('configuration', 503);
    }
    if (!boundary(request, config))
        return fail('forbidden', 403);
    const session = grant(request);
    if (!enabled() || !session)
        return fail('chat_locked', 401);
    let body: Record<string, unknown>;
    try {
        body = await jsonBody(request);
    }
    catch {
        return fail('invalid_body');
    }
    if (Object.keys(body).some(k => !['op', 'id', 'model', 'message', 'requestId', 'reasoning', 'speech'].includes(k)) || typeof body.op !== 'string' || !operations.includes(body.op) || !uuid(body.requestId))
        return fail('invalid_request');
    const op = body.op;
    if(body.speech!==undefined&&(op!=='send'||!['stable','balanced'].includes(String(body.speech))))return fail('invalid_request');
    if (['get', 'model', 'reset', 'delete', 'send'].includes(op) && !uuid(body.id))
        return fail('invalid_conversation');
    if (['create', 'model'].includes(op) && !modelName(body.model))
        return fail('invalid_model');
    if (op === 'send' && (typeof body.message !== 'string' || !body.message.trim() || body.message.length > 20000 || body.reasoning !== 'default'))
        return fail('invalid_message_or_preference');
    if (op === 'send' && [config.token, process.env.MOSAIC_CHAT_UNLOCK, session.id].some(secret => secret && (body.message as string).includes(secret)))
        return fail('secret_in_chat');
    if (op === 'stop') {
        const active = state.active.get(session.id);
        if (active?.id === body.requestId)
            active.abort.abort();
        return Response.json({ cancellation_requested: !!active && active.id === body.requestId }, { headers });
    }
    const mutation = ['create', 'model', 'reset', 'delete', 'send'].includes(op);
    if (state.active.has(session.id) && mutation)
        return fail('generation_active', 409);
    if (mutation) {
        if (session.value.used.has(body.requestId) || session.value.used.size >= 200)
            return fail('duplicate_or_session_limit', 409);
        session.value.used.add(body.requestId);
    }
    const controller = new AbortController();
    if (mutation)
        state.active.set(session.id, { id: body.requestId, abort: controller });
    const signal = AbortSignal.any([request.signal, controller.signal, AbortSignal.timeout(Math.max(1, Math.min(180000, session.value.expires - Date.now())))]);
    async function upstream(path: string, method = 'GET', data?: object): Promise<Response> {
        return fetch(config.backend + path, { method, signal, cache: 'no-store', redirect: 'error', headers: { Authorization: `Bearer ${config.token}`, ...(op==='send'?{'X-Mosaic-Request-ID':body.requestId as string,...(desktopAuthorized(request)?{'X-Mosaic-Private-Knowledge':'1'}:{})}:{}), ...(data ? { 'Content-Type': 'application/json' } : {}) }, ...(data ? { body: JSON.stringify(data) } : {}) });
    }
    let streaming = false,preflightMs=0;
    try {
        if (op === 'send') {
            const started=performance.now();
            try{await verifyCompatibility(config.backend,config.token,upstream,!!body.speech);}
            catch(error){const code=error instanceof Error?error.message:'';return fail(['unauthorized','text_only_backend_required','i02_resource_policy_required'].includes(code)?code:'preflight_unavailable',503);}
            preflightMs=performance.now()-started;
        }
        const path = ['list', 'create'].includes(op) ? '/conversations' : op === 'send' ? '/chat/stream' : `/conversations/${body.id}${op === 'reset' ? '/reset' : ''}`;
        const method = op === 'create' || op === 'reset' || op === 'send' ? 'POST' : op === 'model' ? 'PATCH' : op === 'delete' ? 'DELETE' : 'GET';
        const payload = op === 'send' ? { conversation_id: body.id, message: body.message, reasoning: 'default', text_only: true, voice_mode: false, voice_tools: false, ...(body.speech?{speech_segments:true,voice_playback:body.speech,voice_language:'en'}:{}), rag: false, project_context: false } : op === 'create' || op === 'model' ? { model: body.model } : op === 'reset' ? {} : undefined;
        const response = await upstream(path, method, payload);
        if (!response.ok) {
            let detail: unknown;
            try {
                detail = (await readJson(response, 4096)).detail;
            }
            catch { }
            return fail(response.status === 401 ? 'unauthorized' : response.status === 403 ? 'forbidden' : response.status === 404 ? 'conversation_not_found' : safeError(detail), response.status);
        }
        if (op === 'send') {
            if (!response.headers.get('content-type')?.startsWith('text/event-stream') || !response.body)
                return fail('protocol', 502);
            const iterator = events(response.body,{speech:!!body.speech}), encoder = new TextEncoder();
            streaming = true;
            const cleanup = () => { controller.abort(); if (state.active.get(session.id)?.id === body.requestId)
                state.active.delete(session.id); };
            return new Response(new ReadableStream<Uint8Array>({
                async pull(target) {
                    try {
                        const next = await iterator.next();
                        if (next.done) {
                            target.close();
                            cleanup();
                        }
                        else
                            target.enqueue(encoder.encode(frame(next.value)));
                    }
                    catch {
                        try {
                            target.enqueue(encoder.encode(frame({ type: 'error', detail: controller.signal.aborted ? 'cancelled' : 'stream_interrupted' })));
                            target.close();
                        }
                        catch { }
                        cleanup();
                    }
                },
                async cancel() { cleanup(); await iterator.return(undefined).catch(() => { }); }
            }), { headers: { ...headers, 'Content-Type': 'text/event-stream; charset=utf-8', 'X-Accel-Buffering': 'no','Server-Timing':`mosaic_preflight;dur=${preflightMs.toFixed(3)}` } });
        }
        if (op === 'delete')
            return Response.json({ deleted: true }, { headers });
        const value = await readJson(response);
        const data = op === 'list' ? { conversations: Array.isArray(value.conversations) && value.conversations.length <= 100 ? value.conversations.map(summary) : (() => { throw Error('protocol'); })() } : conversation(value);
        return Response.json(data, { headers });
    }
    catch (error) {
        if (error instanceof Error && error.message === 'response_limit') return fail('response_limit', 502);
        return fail(signal.aborted ? 'cancelled_or_timeout' : 'backend_unavailable', 503);
    }
    finally {
        if (!streaming && mutation && state.active.get(session.id)?.id === body.requestId)
            state.active.delete(session.id);
    }
}
