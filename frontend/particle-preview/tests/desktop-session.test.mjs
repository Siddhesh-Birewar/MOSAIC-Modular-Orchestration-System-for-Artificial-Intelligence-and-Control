import test from 'node:test';
import assert from 'node:assert/strict';
import { desktopAuthorized, revokeDesktop } from '../lib/integration/desktop-session.ts';
import { nativeGrant as chatGrant, grant as chat, state as chats } from '../lib/chat/session.ts';
import { nativeGrant as dataGrant, grant as data, state as records } from '../lib/productivity/auth.ts';
const cookie='b'.repeat(64);
const env={MOSAIC_NATIVE_MODE:'real',MOSAIC_NATIVE_DESKTOP_SESSION:cookie,MOSAIC_NATIVE_SESSION_EXPIRES:String(Date.now()+60_000),MOSAIC_API_TOKEN:'a'.repeat(80),MOSAIC_CHAT_UNLOCK:'c'.repeat(64),MOSAIC_PRODUCTIVITY_UNLOCK:'p'.repeat(64)};
Object.assign(process.env,env);
const request=(headers={})=>new Request('http://127.0.0.1:3162/api/chat/session',{headers:{cookie:`mosaic_desktop=${cookie}`,...headers}});
test('native authority requires an exact per-launch cookie and bounded expiry',()=>{
 assert.equal(desktopAuthorized(request()),true);
 assert.equal(desktopAuthorized(request({cookie:''})),false);
 assert.equal(desktopAuthorized(request({cookie:`mosaic_desktop=${'f'.repeat(64)}`})),false);
 assert.equal(desktopAuthorized(request({cookie:`mosaic_desktop=${cookie}; mosaic_desktop=${cookie}`})),false);
 assert.equal(desktopAuthorized(request(),{...env,MOSAIC_NATIVE_SESSION_EXPIRES:'0'}),false);
 assert.equal(desktopAuthorized(request(),{...env,MOSAIC_NATIVE_MODE:'fixture'}),false);
});
test('refresh reuses distinct scoped grants; stolen scope header alone and cross-scope use fail',()=>{
 const c=chatGrant(request()),d=dataGrant(request());
 assert.ok(c&&d);assert.notEqual(c,d);assert.equal(chatGrant(request()),c);
 assert.ok(chat(request({'x-mosaic-session':c})));assert.ok(data(request({'x-mosaic-session':d})));
 assert.equal(chat(request({'x-mosaic-session':d})),null);
 assert.equal(data(request({'x-mosaic-session':c})),null);
 assert.equal(chat(request({'cookie':'','x-mosaic-session':c})),null);
 chats.grants.get(c).expires=0;assert.equal(chat(request({'x-mosaic-session':c})),null);
 assert.notEqual(chatGrant(request()),c);
 assert.equal(records.grants.size,1);
});
test('app revocation blocks both scopes and cannot silently re-unlock on refresh',()=>{
 revokeDesktop();assert.equal(chatGrant(request()),null);assert.equal(dataGrant(request()),null);
});
