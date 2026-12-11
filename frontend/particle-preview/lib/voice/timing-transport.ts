/** Owner-only, bounded, process-local numeric acceptance diagnostics. */
import {configuration} from '../integration/server.ts';
import {boundary,grant,headers,jsonBody} from '../chat/session.ts';
import {desktopAuthorized} from '../integration/desktop-session.ts';
import {uuid} from '../chat/wire.ts';
import type {TimingEvent} from './timing.ts';

type Report={requestId:string;mode:'stable'|'balanced';events:TimingEvent[]};
const state=globalThis as typeof globalThis & {mosaicVoiceTimings?:Map<string,Report[]>};
const reports:Map<string,Report[]>=state.mosaicVoiceTimings??=new Map<string,Report[]>();
const stages=new Set(['endpoint_delay','transcription','routing','preflight','inference_queue','first_token','generation','notes_save','first_audio','first_playback','response_complete']);
const fail=(error:string,status:number)=>Response.json({error},{status,headers});
const record=(value:unknown):Record<string,unknown>=>{if(!value||typeof value!=='object'||Array.isArray(value))throw Error();return value as Record<string,unknown>;};
export async function handleTiming(request:Request):Promise<Response>{
  let config;try{config=configuration();}catch{return fail('configuration',503);}
  if(!['GET','POST'].includes(request.method)||!boundary(request,config))return fail('forbidden',403);
  const session=grant(request);if(!session)return fail('chat_locked',401);
  const scope=desktopAuthorized(request)?'native':session.id;
  if(request.method==='GET')return Response.json({version:1,reports:reports.get(scope)??[]},{headers});
  try{
    const body=await jsonBody(request,4096);
    if(Object.keys(body).some(k=>!['mode','event'].includes(k))||!['stable','balanced'].includes(String(body.mode)))throw Error();
    const event=record(body.event);
    if(Object.keys(event).some(k=>!['requestId','stage','durationMs','offsetMs','context'].includes(k))||!uuid(event.requestId)||!stages.has(String(event.stage)))throw Error();
    for(const key of ['durationMs','offsetMs'])if(typeof event[key]!=='number'||!Number.isFinite(event[key])||Number(event[key])<0||Number(event[key])>3600000)throw Error();
    if(event.context!==undefined){const context=record(event.context);if(Object.keys(context).some(k=>!['cold','contextTokens'].includes(k))||(context.cold!==undefined&&typeof context.cold!=='boolean')||(context.contextTokens!==undefined&&(!Number.isSafeInteger(context.contextTokens)||Number(context.contextTokens)<512||Number(context.contextTokens)>1000000)))throw Error();}
    if(!reports.has(scope)&&reports.size>=64)reports.delete(reports.keys().next().value!);
    const rows=reports.get(scope)??[];
    let report=rows.find(r=>r.requestId===event.requestId);
    if(!report){report={requestId:event.requestId,mode:body.mode as Report['mode'],events:[]};rows.push(report);if(rows.length>8)rows.shift();}
    if(report.mode!==body.mode)throw Error();
    const projected=event as unknown as TimingEvent;
    if(report.events.length<64&&!report.events.some(v=>v.stage===projected.stage&&v.offsetMs===projected.offsetMs))report.events.push(projected);
    reports.set(scope,rows);
    return Response.json({recorded:true},{headers});
  }catch{return fail('invalid_timing',400);}
}
