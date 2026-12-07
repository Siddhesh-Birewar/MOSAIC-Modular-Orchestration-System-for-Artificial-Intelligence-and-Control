import { desktopAuthorized, desktopEnabled } from '../integration/desktop-session.ts';
/** Process-local, expiring owner grants. No private operation is enabled by I01's header alone. */
import { randomBytes, timingSafeEqual } from 'node:crypto';
import type { Config } from '../integration/server';
type Grant = {
    expires: number;
    used: Set<string>;
};
type State = {
    grants: Map<string, Grant>;
    failures: number;
    reset: number;
    active: Map<string, {
        id: string;
        abort: AbortController;
    }>;
};
const globalState = globalThis as typeof globalThis & {
    mosaicI02?: State;
};
export const state: State = globalState.mosaicI02 ||= { grants: new Map(), failures: 0, reset: 0, active: new Map() };
export function enabled(): boolean { return (process.env.MOSAIC_CHAT_UNLOCK || '').length >= 32 && process.env.MOSAIC_CHAT_UNLOCK !== process.env.MOSAIC_API_TOKEN && !!process.env.MOSAIC_API_TOKEN; }
export function boundary(request: Request, config: Config): boolean {
    return request.headers.get('host') === new URL(config.frontend).host && request.headers.get('x-mosaic-client') === 'i02' && !request.headers.has('authorization') && (!request.headers.get('sec-fetch-site') || request.headers.get('sec-fetch-site') === 'same-origin') && (request.method === 'GET' ? !request.headers.get('origin') || request.headers.get('origin') === config.frontend : request.headers.get('origin') === config.frontend);
}
export function grant(request: Request): {
    id: string;
    value: Grant;
} | null {
    if (desktopEnabled() && !desktopAuthorized(request)) return null;
    const id = request.headers.get('x-mosaic-session') || '';
    if (!/^[0-9a-f]{64}$/.test(id))
        return null;
    const value = state.grants.get(id);
    if (!value || value.expires < Date.now()) {
        state.grants.delete(id);
        state.active.get(id)?.abort.abort();
        return null;
    }
    return { id, value };
}
export function unlock(code: unknown): string | null {
    if (!enabled() || typeof code !== 'string' || code.length > 256)
        return null;
    const now = Date.now();
    if (state.reset < now) {
        state.failures = 0;
        state.reset = now + 60000;
    }
    if (state.failures >= 5)
        return null;
    const expected = Buffer.from(process.env.MOSAIC_CHAT_UNLOCK || ''), supplied = Buffer.from(code);
    if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) {
        state.failures++;
        return null;
    }
    for (const [id, g] of state.grants)
        if (g.expires < now)
            state.grants.delete(id);
    if (state.grants.size >= 64)
        return null;
    const id = randomBytes(32).toString('hex');
    state.grants.set(id, { expires: now + 15 * 60000, used: new Set() });
    return id;
}
export async function jsonBody(request: Request, max = 96 * 1024): Promise<Record<string, unknown>> {
    if (request.headers.get('content-type')?.split(';')[0] !== 'application/json' || !request.body)
        throw Error('invalid_body');
    const reader = request.body.getReader(), decoder = new TextDecoder('utf-8', { fatal: true });
    let size = 0, body = '';
    try {
        while (true) {
            const part = await reader.read();
            if (part.done)
                break;
            size += part.value.byteLength;
            if (size > max)
                throw Error('body_limit');
            body += decoder.decode(part.value, { stream: true });
        }
        body += decoder.decode();
    }
    finally {
        await reader.cancel().catch(() => { });
        reader.releaseLock();
    }
    const value = JSON.parse(body);
    if (!value || typeof value !== 'object' || Array.isArray(value))
        throw Error('invalid_body');
    return value;
}
export const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };

export function nativeGrant(request: Request): string | null {
  if (!desktopAuthorized(request)) return null;
  for (const [id,value] of state.grants) if (value.expires > Date.now()+10*60_000) return id;
  return unlock(process.env.MOSAIC_CHAT_UNLOCK);
}
