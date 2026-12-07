import { desktopEnabled, revokeDesktop } from '@/lib/integration/desktop-session';
import { configuration } from '@/lib/integration/server';
import { boundary, enabled, grant, headers, jsonBody, state, nativeGrant, unlock } from '@/lib/chat/session';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
    try {
        if (!boundary(request, configuration()))
            throw Error('forbidden');
    }
    catch {
        return Response.json({ error: 'forbidden' }, { status: 403, headers });
    }
    const session = nativeGrant(request);
    return Response.json({ enabled: enabled(), unlocked: !!grant(request) || !!session, ...(desktopEnabled()?{desktop:true}:{}), ...(session ? {session} : {}) }, { headers });
}
export async function POST(request: Request) {
    try {
        if (!boundary(request, configuration()))
            return Response.json({ error: 'forbidden' }, { status: 403, headers });
        const body = await jsonBody(request, 2048);
        if (Object.keys(body).some(k => !['code', 'lock'].includes(k)))
            throw Error('invalid_body');
        if (body.lock === true) {
            const g = grant(request);
            if (desktopEnabled() && g) {
                revokeDesktop();
                for (const active of state.active.values()) active.abort.abort();
                state.grants.clear();
            }
            if (g) {
                state.active.get(g.id)?.abort.abort();
                state.grants.delete(g.id);
            }
            return Response.json({ unlocked: false }, { headers });
        }
        const id = unlock(body.code);
        if (!id)
            return Response.json({ error: enabled() ? 'unlock_rejected' : 'chat_disabled' }, { status: 401, headers });
        return Response.json({ unlocked: true, session: id }, { headers });
    }
    catch {
        return Response.json({ error: 'invalid_request' }, { status: 400, headers });
    }
}
