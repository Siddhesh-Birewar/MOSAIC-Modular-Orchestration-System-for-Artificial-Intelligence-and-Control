import { createHmac } from 'node:crypto'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** Disposable native supervisor proof. Disabled without its per-launch secret. */
export async function GET(request: Request) {
  const secret = process.env.MOSAIC_NATIVE_READY_SECRET
  const nonce = new URL(request.url).searchParams.get('nonce')
  const frontend = process.env.MOSAIC_FRONTEND_ORIGIN
  let expectedHost: string | null = null
  try {
    if (frontend) {
      const origin = new URL(frontend)
      if (origin.protocol === 'http:' && origin.hostname === '127.0.0.1' &&
          !origin.username && !origin.password && origin.pathname === '/' &&
          !origin.search && !origin.hash) expectedHost = origin.host
    }
  } catch { /* Invalid configuration keeps this endpoint closed. */ }
  if (!secret || secret.length < 64 || !nonce || !/^[a-f0-9]{32}$/.test(nonce) ||
      !expectedHost || request.headers.get('host') !== expectedHost) {
    return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } })
  }
  const proof = createHmac('sha256', secret).update(`frontend:${nonce}`).digest('hex')
  return Response.json({ proof }, { headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } })
}
