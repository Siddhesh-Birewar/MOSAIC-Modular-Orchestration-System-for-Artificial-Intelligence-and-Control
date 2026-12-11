import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {unlock} from '../lib/chat/session.ts';
import {handleTiming} from '../lib/voice/timing-transport.ts';

process.env.MOSAIC_FRONTEND_ORIGIN='http://127.0.0.1:3140';
process.env.MOSAIC_BACKEND_ORIGIN='http://127.0.0.1:18083';
process.env.MOSAIC_API_TOKEN='fixture-backend-secret-only-'.repeat(2);
process.env.MOSAIC_CHAT_UNLOCK='fixture-distinct-unlock-code-'.repeat(2);
function request(method,session,body){return new Request('http://127.0.0.1:3140/api/voice/timing',{
 method,headers:{host:'127.0.0.1:3140',origin:'http://127.0.0.1:3140','X-Mosaic-Client':'i02',...(session?{'X-Mosaic-Session':session}:{}),'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});}

test('timings require owner grant, exclude content, and isolate sessions',async()=>{
 const cap=unlock(process.env.MOSAIC_CHAT_UNLOCK),other=unlock(process.env.MOSAIC_CHAT_UNLOCK);
 const event={requestId:randomUUID(),stage:'first_playback',durationMs:123,offsetMs:125};
 assert.equal((await handleTiming(request('GET',null))).status,401);
 assert.equal((await handleTiming(request('POST',cap,{mode:'stable',event:{...event,text:'forbidden-content'}}))).status,400);
 assert.equal((await handleTiming(request('POST',cap,{mode:'stable',event}))).status,200);
 const rows=(await (await handleTiming(request('GET',cap))).json()).reports;
 assert.deepEqual(rows[0].events,[event]);
 assert.deepEqual((await (await handleTiming(request('GET',other))).json()).reports,[]);
 assert(!JSON.stringify(rows).includes(process.env.MOSAIC_API_TOKEN));
});

test('reports and individual event buffers are bounded',async()=>{
 const cap=unlock(process.env.MOSAIC_CHAT_UNLOCK);
 for(let i=0;i<10;i++)await handleTiming(request('POST',cap,{mode:'stable',event:{requestId:randomUUID(),stage:'routing',durationMs:1,offsetMs:1}}));
 const rows=(await (await handleTiming(request('GET',cap))).json()).reports;
 assert.equal(rows.length,8);
 const id=rows.at(-1).requestId;
 for(let i=0;i<70;i++)await handleTiming(request('POST',cap,{mode:'stable',event:{requestId:id,stage:'routing',durationMs:1,offsetMs:i+2}}));
 assert.equal((await (await handleTiming(request('GET',cap))).json()).reports.at(-1).events.length,64);
});
