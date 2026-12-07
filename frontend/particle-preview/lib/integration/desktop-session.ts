/** Server-only native authority. Never delivered through a route, URL or JavaScript. */
import { timingSafeEqual } from 'node:crypto';
const shared = globalThis as typeof globalThis & { mosaicDesktopRevoked?: boolean };
export function desktopEnabled(env = process.env): boolean {
  return env.MOSAIC_NATIVE_MODE === 'real' && /^[0-9a-f]{64}$/.test(env.MOSAIC_NATIVE_DESKTOP_SESSION || '');
}
export function desktopAuthorized(request: Request, env = process.env): boolean {
  if (!desktopEnabled(env) || shared.mosaicDesktopRevoked) return false;
  const expires = Number(env.MOSAIC_NATIVE_SESSION_EXPIRES);
  if (!Number.isSafeInteger(expires) || expires <= Date.now() || expires > Date.now() + 8*60*60_000) return false;
  const cookies = (request.headers.get('cookie') || '').split(';').map(v => v.trim()).filter(v => v.startsWith('mosaic_desktop='));
  if (cookies.length !== 1) return false;
  const supplied = cookies[0].slice('mosaic_desktop='.length), expected = env.MOSAIC_NATIVE_DESKTOP_SESSION!;
  return /^[0-9a-f]{64}$/.test(supplied) && timingSafeEqual(Buffer.from(supplied), Buffer.from(expected));
}
export function revokeDesktop(): void { shared.mosaicDesktopRevoked = true; }
