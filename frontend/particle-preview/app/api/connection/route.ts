import { allowed, collect, configuration } from '@/lib/integration/server';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
    const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
    let config;
    try {
        config = configuration();
    }
    catch {
        return Response.json({ error: 'configuration' }, { status: 503, headers });
    }
    if (!allowed(request, config))
        return Response.json({ error: 'forbidden' }, { status: 403, headers });
    const snapshot = await collect(config, request.signal);
    return Response.json(snapshot, { headers });
}
