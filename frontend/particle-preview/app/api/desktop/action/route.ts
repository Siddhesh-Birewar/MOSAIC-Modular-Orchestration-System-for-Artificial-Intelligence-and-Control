import { createHash } from 'node:crypto';
import { configuration } from '../../../../lib/integration/server.ts';
import { boundary, enabled, grant, headers, jsonBody, state } from '../../../../lib/chat/session.ts';
import type {WakeActionTrace} from '../../../../lib/chat/desktop-action.ts';
import { uuid } from '../../../../lib/chat/wire.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const fail = (error: string, status = 400) => Response.json({ error }, { status, headers });
type ActionReply = { handled: boolean; status: 'not_handled' | 'approval_required' | 'completed'; conversation_id?: string; reply?: string; ticket?: string; prompt?: string; shortcut_outcome?: string; wake_trace?:WakeActionTrace };

function decode(value: unknown): ActionReply {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('protocol');
  const data = value as Record<string, unknown>;
  const trace = data.wake_trace as Partial<WakeActionTrace>|undefined;
  const diagnostic = trace && typeof trace.normalized==='string' && trace.normalized.length<=400 &&
    (trace.action===null||(typeof trace.action==='string'&&/^[a-z_]{1,80}$/.test(trace.action))) &&
    typeof trace.authorization==='string'&&/^[a-z_]{1,40}$/.test(trace.authorization) &&
    typeof trace.outcome==='string'&&/^[a-z_]{1,40}$/.test(trace.outcome) &&
    typeof trace.duration_ms==='number'&&Number.isFinite(trace.duration_ms)&&trace.duration_ms>=0&&trace.llm_used===false
    ? {wake_trace:{normalized:trace.normalized,action:trace.action,authorization:trace.authorization,
      outcome:trace.outcome,duration_ms:trace.duration_ms,llm_used:false} as WakeActionTrace} : {};
  if (data.handled === false && data.status === 'not_handled') return { handled: false, status: 'not_handled', ...diagnostic };
  if (data.handled !== true || !uuid(data.conversation_id)) throw Error('protocol');
  if (data.status === 'completed' && typeof data.reply === 'string' && data.reply.length <= 1000 && data.reply.trim())
    return { handled: true, status: 'completed', conversation_id: data.conversation_id, reply: data.reply, ...diagnostic,
      ...(['verified','submitted','failed','permission_denied','declined'].includes(String(data.shortcut_outcome)) ? {shortcut_outcome:String(data.shortcut_outcome)} : {}) };
  if (data.status === 'approval_required' && typeof data.ticket === 'string' && /^[A-Za-z0-9_-]{20,40}$/.test(data.ticket) && typeof data.prompt === 'string' && data.prompt.length <= 240)
    return { handled: true, status: 'approval_required', conversation_id: data.conversation_id, ticket: data.ticket, prompt: data.prompt, ...diagnostic };
  throw Error('protocol');
}

export async function handle(request: Request, fetcher: typeof fetch = fetch): Promise<Response> {
  let config: ReturnType<typeof configuration>;
  try { config = configuration(); } catch { return fail('configuration', 503); }
  if (!boundary(request, config)) return fail('forbidden', 403);
  const session = grant(request);
  if (!enabled() || !session) return fail('chat_locked', 401);
  let body: Record<string, unknown>;
  try { body = await jsonBody(request, 2048); } catch { return fail('invalid_body'); }
  const op = body.op;
  if (op !== 'submit' && op !== 'decision') return fail('invalid_request');
  if (!uuid(body.requestId) || Object.keys(body).some(key => !['op', 'requestId', 'text', 'conversationId', 'model', 'ticket', 'approved','shortcutId','shortcutRevision','source'].includes(key))) return fail('invalid_request');
  if (body.source !== undefined && (op !== 'submit' || !['run','keyboard','chat','voice','wake'].includes(String(body.source)))) return fail('invalid_request');
  if (op === 'submit' && ('ticket' in body || 'approved' in body)) return fail('invalid_request');
  if(op==='submit'&&body.shortcutId!==undefined&&(!uuid(body.shortcutId)||!Number.isSafeInteger(body.shortcutRevision)||Number(body.shortcutRevision)<1))return fail('invalid_request');
  if (op === 'decision' && ('shortcutId' in body||'shortcutRevision' in body||'text' in body || 'conversationId' in body || 'model' in body)) return fail('invalid_request');
  if (op === 'submit' && (typeof body.text !== 'string' || !body.text.trim() || body.text.length > 400 || (body.conversationId != null && !uuid(body.conversationId)) || (body.model != null && (typeof body.model !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9._:/-]{0,199}$/.test(body.model))))) return fail('invalid_request');
  if (op === 'decision' && (typeof body.ticket !== 'string' || !/^[A-Za-z0-9_-]{20,40}$/.test(body.ticket) || typeof body.approved !== 'boolean')) return fail('invalid_request');
  if (op === 'submit' && [config.token, process.env.MOSAIC_CHAT_UNLOCK, session.id].some(secret => secret && (body.text as string).includes(secret))) return fail('secret_in_chat');
  if (state.active.has(session.id)) return fail('generation_active', 409);
  if (session.value.used.has(body.requestId) || session.value.used.size >= 200) return fail('duplicate_or_session_limit', 409);
  session.value.used.add(body.requestId);
  const controller = new AbortController();
  state.active.set(session.id, { id: body.requestId, abort: controller });
  const signal = AbortSignal.any([request.signal, controller.signal, AbortSignal.timeout(Math.max(1, Math.min(15000, session.value.expires - Date.now())))]);
  const payload = op === 'submit' ? { text: body.text, conversation_id: body.conversationId || null, model: body.model || null,...(body.source?{source:body.source}:{}),...(body.shortcutId?{shortcut_id:body.shortcutId,shortcut_revision:body.shortcutRevision}:{}) } : { ticket: body.ticket, approved: body.approved };
  try {
    const upstream = await fetcher(config.backend + (op === 'submit' ? '/desktop/actions' : '/desktop/actions/decision'), {
      method: 'POST', cache: 'no-store', redirect: 'error', signal,
      headers: { Authorization: `Bearer ${config.token}`, 'Content-Type': 'application/json', 'X-Mosaic-Action-Scope': createHash('sha256').update(session.id).digest('hex') },
      body: JSON.stringify(payload),
    });
    if(!upstream.ok&&upstream.status===409){try{const raw=await upstream.text();if(raw.length<=4096&&JSON.parse(raw).detail==='shortcut_changed')return fail('shortcut_changed',409);}catch{}return fail('action_expired',409);}
    if (!upstream.ok) return fail(upstream.status === 404 ? 'shortcut_not_found' : upstream.status === 409 ? 'action_expired' : 'desktop_action_failed', upstream.status);
    if (!upstream.body) return fail('protocol', 502);
    const reader = upstream.body.getReader(), decoder = new TextDecoder('utf-8', { fatal: true });
    let bytes = 0, raw = '';
    try {
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        bytes += chunk.value.byteLength;
        if (bytes > 4096) return fail('protocol', 502);
        raw += decoder.decode(chunk.value, { stream: true });
      }
      raw += decoder.decode();
    } finally { await reader.cancel().catch(() => {}); reader.releaseLock(); }
    try { return Response.json(decode(JSON.parse(raw)), { headers }); }
    catch { return fail('protocol', 502); }
  } catch { return fail(signal.aborted ? 'cancelled_or_timeout' : 'backend_unavailable', 503); }
  finally { if (state.active.get(session.id)?.id === body.requestId) state.active.delete(session.id); }
}

export async function POST(request: Request): Promise<Response> { return handle(request); }
