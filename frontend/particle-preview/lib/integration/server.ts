/** Server-only credential boundary. No generic forwarding or mutation routes. */
import type { AdmissionDecision, Failure, Model, Resources, Result, Snapshot } from './types';
export interface Config {
    backend: string;
    frontend: string;
    token: string;
}
const local = (value: string) => {
    const u = new URL(value);
    if (u.protocol !== 'http:' || !['127.0.0.1', '[::1]', 'localhost'].includes(u.hostname) || u.username || u.password || u.search || u.hash || u.pathname !== '/')
        throw Error('Invalid local origin');
    return u.origin;
};
export function configuration(env: NodeJS.ProcessEnv = process.env): Config {
    return { backend: local(env.MOSAIC_BACKEND_ORIGIN || 'http://127.0.0.1:8000'), frontend: local(env.MOSAIC_FRONTEND_ORIGIN || 'http://127.0.0.1:3140'), token: env.MOSAIC_API_TOKEN || '' };
}
export function allowed(request: Request, config: Config): boolean {
    const origin = request.headers.get('origin');
    const site = request.headers.get('sec-fetch-site');
    return request.method === 'GET' && request.headers.get('host') === new URL(config.frontend).host && (!origin || origin === config.frontend) && (!site || site === 'same-origin') && request.headers.get('x-mosaic-client') === 'i01' && !request.headers.has('authorization');
}
const object = (v: unknown): Record<string, unknown> => {
    if (!v || typeof v !== 'object' || Array.isArray(v))
        throw Error('Invalid response');
    return v as Record<string, unknown>;
};
const number = (v: unknown): number | null => typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null;
const boolean = (v: unknown): boolean | null => typeof v === 'boolean' ? v : null;
export const decodeHealth = (v: unknown): {
    status: 'ok';
} => { if (object(v).status !== 'ok')
    throw Error('Invalid health'); return { status: 'ok' }; };
export function decodeModels(v: unknown): Model[] {
    const rows = object(v).models;
    if (!Array.isArray(rows) || rows.length > 1024)
        throw Error('Invalid models');
    return rows.map(row => { const r = object(row); const name = typeof r.name === 'string' ? r.name : r.model; if (typeof name !== 'string' || name.length > 256)
        throw Error('Invalid model'); return { name, loaded: boolean(r.loaded), size: number(r.size) }; });
}
export function decodeResources(v: unknown): Resources {
    const r = object(v), h = object(r.host), p = object(r.policy), residency = object(r.residency);
    const diagnostic = object(r.admission_diagnostics);
    if (diagnostic.version !== 1 || !Array.isArray(diagnostic.assessments) || diagnostic.assessments.length > 64) throw Error('Invalid admission contract');
    const decision = (value: unknown): AdmissionDecision => {
        const d = object(value);
        if (typeof d.model !== 'string' || d.model.length > 200 || !/^[a-zA-Z0-9][a-zA-Z0-9._:/-]*$/.test(d.model) || d.model.includes('..') || typeof d.resident !== 'boolean' || typeof d.admitted !== 'boolean') throw Error('Invalid admission decision');
        return { model:d.model, sampled_at:number(d.sampled_at), available_bytes:number(d.available_bytes), model_estimate_bytes:number(d.model_estimate_bytes), additional_model_bytes:number(d.additional_model_bytes), request_allowance_bytes:number(d.request_allowance_bytes), protected_reserve_bytes:number(d.protected_reserve_bytes), other_reservations_bytes:number(d.other_reservations_bytes), resident:d.resident, context_window_tokens:number(d.context_window_tokens), total_required_bytes:number(d.total_required_bytes), shortfall_bytes:number(d.shortfall_bytes), memory_pressure:['normal','warning','critical','unknown'].includes(String(d.memory_pressure)) ? String(d.memory_pressure) : 'unknown', cpu_percent:number(d.cpu_percent), reason:typeof d.reason === 'string' && /^resource_[a-z_]{1,80}$/.test(d.reason) ? d.reason : null, admitted:d.admitted };
    };
    const voiceDecision = (value: unknown): Resources['admission']['last_voice_decision'] => {
        if (value == null) return null;
        const d = object(value);
        if (!['whisper','kokoro'].includes(String(d.component)) || typeof d.stage !== 'string' || !/^[a-z_]{1,40}$/.test(d.stage) || typeof d.worker_ready !== 'boolean' || typeof d.admitted !== 'boolean') throw Error('Invalid voice admission decision');
        const models = d.ollama_resident_models;
        if (models != null && (!Array.isArray(models) || models.length > 64 || models.some(name => typeof name !== 'string' || name.length > 200 || !/^[a-zA-Z0-9][a-zA-Z0-9._:/-]*$/.test(name)))) throw Error('Invalid voice residency');
        return { component:d.component as 'whisper'|'kokoro', stage:d.stage, sampled_at:number(d.sampled_at), available_bytes:number(d.available_bytes), incremental_worker_bytes:number(d.incremental_worker_bytes), protected_reserve_bytes:number(d.protected_reserve_bytes), independent_worker_floor_bytes:number(d.independent_worker_floor_bytes), other_reservations_bytes:number(d.other_reservations_bytes), total_required_bytes:number(d.total_required_bytes), shortfall_bytes:number(d.shortfall_bytes), memory_pressure:['normal','warning','critical','unknown'].includes(String(d.memory_pressure)) ? String(d.memory_pressure) : 'unknown', worker_ready:d.worker_ready, ollama_residency_sampled_at:number(d.ollama_residency_sampled_at), ollama_resident_models:models == null ? null : models, reason:typeof d.reason === 'string' && /^resource_[a-z_]{1,80}$/.test(d.reason) ? d.reason : null, admitted:d.admitted };
    };
    const residentModels = Array.isArray(residency.models) ? residency.models.slice(0,64).flatMap(value=>{
        const row=object(value);
        return typeof row.name==='string' && /^[a-zA-Z0-9][a-zA-Z0-9._:/-]{0,199}$/.test(row.name) ? [{name:row.name,size_bytes:number(row.size_bytes)}] : [];
    }) : [];
    return { resident_models:residentModels, admission:{version:1,last_decision:diagnostic.last_decision == null ? null : decision(diagnostic.last_decision),last_voice_decision:voiceDecision(diagnostic.last_voice_decision),assessments:diagnostic.assessments.map(decision)}, host: { sampled_at: number(h.sampled_at), total_bytes: number(h.total_bytes), available_bytes: number(h.available_bytes), cpu_percent: typeof h.cpu_percent === 'number' && h.cpu_percent <= 100 ? number(h.cpu_percent) : null, disk_free_bytes: number(h.disk_free_bytes), backend_rss_bytes: number(h.backend_rss_bytes), memory_pressure: ['normal', 'warning', 'critical', 'unknown'].includes(String(h.memory_pressure)) ? String(h.memory_pressure) : 'unknown' }, active_model_requests: number(r.active_model_requests), reserved_bytes: number(r.reserved_bytes), reserve_bytes: number(p.reserve_bytes), last_reason: typeof r.last_reason === 'string' && /^resource_[a-z_]{1,80}$/.test(r.last_reason) ? r.last_reason : null, policy_enabled: boolean(p.enabled), residency_available: boolean(residency.available) };
}
export async function collect(config: Config, signal: AbortSignal, fetcher: typeof fetch = fetch): Promise<Snapshot> {
    async function get<T>(path: '/health' | '/health/ollama' | '/models' | '/resources', decode: (v: unknown) => T): Promise<Result<T>> {
        if (path === '/resources' && !config.token)
            return { ok: false, reason: 'missing_credential' };
        try {
            const response = await fetcher(config.backend + path, { cache: 'no-store', redirect: 'error', signal: AbortSignal.any([signal, AbortSignal.timeout(4000)]), headers: path === '/resources' ? { Authorization: `Bearer ${config.token}` } : {} });
            if (!response.ok) {
                let reason: Failure = response.status === 401 ? 'unauthorized' : response.status === 403 ? 'forbidden' : response.status === 429 ? 'resource_deferred' : 'unavailable';
                // Inspect only a bounded error code; never return backend error bodies or messages.
                const raw = await response.text();
                if (raw.length < 4096) {
                    try {
                        const value = JSON.parse(raw);
                        if (/^resource_[a-z_]+$/.test(value.code || value.detail || ''))
                            reason = 'resource_deferred';
                        else if (response.status === 503 && value.detail === 'Requested API capability is disabled')
                            reason = 'capability_disabled';
                    }
                    catch { }
                }
                return { ok: false, reason };
            }
            const raw = await response.text();
            if (raw.length > 512 * 1024)
                return { ok: false, reason: 'protocol' };
            try {
                return { ok: true, data: decode(JSON.parse(raw)) };
            }
            catch {
                return { ok: false, reason: 'protocol' };
            }
        }
        catch (e) {
            return { ok: false, reason: signal.aborted ? 'cancelled' : e instanceof Error && (e.name === 'TimeoutError' || e.name === 'AbortError') ? 'timeout' : 'unavailable' };
        }
    }
    const [health, runtime, models, resources] = await Promise.all([get('/health', decodeHealth), get('/health/ollama', decodeHealth), get('/models', decodeModels), get('/resources', decodeResources)]);
    const authentication = resources.ok ? 'authenticated' : resources.reason === 'missing_credential' ? 'missing' : resources.reason === 'unauthorized' ? 'rejected' : resources.reason === 'forbidden' ? 'forbidden' : resources.reason === 'capability_disabled' ? 'disabled' : 'unknown';
    return { contract: '1.0.3', mode: 'live', sampledAt: new Date().toISOString(), health, runtime, models, resources, authentication, capabilities: { discovery: models.ok, resources: resources.ok } };
}
