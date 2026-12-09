import { desktopEnabled, revokeDesktop } from '@/lib/integration/desktop-session';
import { configuration } from '@/lib/integration/server';
import { boundary, enabled, grant, privateHeaders, state, nativeGrant, unlock } from '@/lib/productivity/auth';
import { jsonBody } from '@/lib/chat/session';
export const runtime='nodejs';
export const dynamic='force-dynamic';

export async function GET(request: Request) {
  try {
    if (!boundary(request,configuration())) throw Error('forbidden');
    const session=nativeGrant(request);
    return Response.json({enabled:enabled(),unlocked:!!grant(request)||!!session,...(desktopEnabled()?{desktop:true,storage:process.env.MOSAIC_NATIVE_PERSONAL_DATA==='1'?'persistent':'disposable'}:{}),...(session?{session}:{})},{headers:privateHeaders});
  } catch { return Response.json({error:'forbidden'},{status:403,headers:privateHeaders}); }
}
export async function POST(request: Request) {
  try {
    if (!boundary(request,configuration())) return Response.json({error:'forbidden'},{status:403,headers:privateHeaders});
    const body=await jsonBody(request,2048);
    if (Object.keys(body).some(key=>!['code','lock'].includes(key))) throw Error('invalid_request');
    if (body.lock===true) {
      const found=grant(request);
      if (found) state.grants.delete(found.id);
      return Response.json({unlocked:false},{headers:privateHeaders});
    }
    const id=unlock(body.code);
    if (!id) return Response.json({error:enabled()?'unlock_rejected':'productivity_disabled'},{status:401,headers:privateHeaders});
    return Response.json({unlocked:true,session:id},{headers:privateHeaders});
  } catch { return Response.json({error:'invalid_request'},{status:400,headers:privateHeaders}); }
}
