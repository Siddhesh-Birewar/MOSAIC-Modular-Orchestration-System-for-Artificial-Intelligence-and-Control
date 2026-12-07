import { desktopAuthorized, desktopEnabled } from '../integration/desktop-session.ts';
/** Separate, process-local I05 grant. No browser cookie or persistent credential. */
import { randomBytes, timingSafeEqual } from 'node:crypto';
import type { Config } from '../integration/server';

type Grant = { expires: number; used: Set<string> };
type State = { grants: Map<string, Grant>; failures: number; reset: number };
const shared = globalThis as typeof globalThis & { mosaicI05?: State };
export const state: State = shared.mosaicI05 ||= { grants:new Map(), failures:0, reset:0 };

export function enabled(env: NodeJS.ProcessEnv = process.env): boolean {
  const unlock = env.MOSAIC_PRODUCTIVITY_UNLOCK || '';
  return unlock.length >= 32 && !!env.MOSAIC_API_TOKEN && unlock !== env.MOSAIC_API_TOKEN &&
    unlock !== env.MOSAIC_CHAT_UNLOCK;
}
export function boundary(request: Request, config: Config): boolean {
  const origin=request.headers.get('origin');
  return request.headers.get('host') === new URL(config.frontend).host &&
    request.headers.get('x-mosaic-client') === 'i05' && !request.headers.has('authorization') &&
    (!request.headers.get('sec-fetch-site') || request.headers.get('sec-fetch-site') === 'same-origin') &&
    (request.method === 'GET' ? !origin || origin === config.frontend : origin === config.frontend);
}
export function grant(request: Request): { id:string; value:Grant } | null {
  if (desktopEnabled() && !desktopAuthorized(request)) return null;
  const id=request.headers.get('x-mosaic-session') || '';
  if (!/^[0-9a-f]{64}$/.test(id)) return null;
  const value=state.grants.get(id);
  if (!value || value.expires < Date.now()) { state.grants.delete(id);return null; }
  return { id,value };
}
export function unlock(code: unknown, env: NodeJS.ProcessEnv = process.env): string | null {
  if (!enabled(env) || typeof code !== 'string' || code.length > 256) return null;
  const now=Date.now();
  if (state.reset < now) { state.failures=0;state.reset=now+60_000; }
  for (const [id,value] of state.grants) if (value.expires<now) state.grants.delete(id);
  if (state.failures>=5 || state.grants.size>=64) return null;
  const expected=Buffer.from(env.MOSAIC_PRODUCTIVITY_UNLOCK || '');
  const supplied=Buffer.from(code);
  if (expected.length !== supplied.length || !timingSafeEqual(expected,supplied)) {
    state.failures++;return null;
  }
  const id=randomBytes(32).toString('hex');
  state.grants.set(id,{expires:now+15*60_000,used:new Set()});
  return id;
}
export const privateHeaders = { 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff' };

export function nativeGrant(request: Request): string | null {
  if (!desktopAuthorized(request)) return null;
  for (const [id,value] of state.grants) if (value.expires > Date.now()+10*60_000) return id;
  return unlock(process.env.MOSAIC_PRODUCTIVITY_UNLOCK);
}
