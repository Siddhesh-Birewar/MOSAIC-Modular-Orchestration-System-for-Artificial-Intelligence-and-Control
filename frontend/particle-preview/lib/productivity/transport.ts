/** Narrow, same-origin I05 transport. The backend bearer token never reaches the browser. */
import { configuration } from '../integration/server.ts';
import { boundary, enabled, grant, privateHeaders } from './auth.ts';
import { jsonBody } from '../chat/session.ts';
import { plan,isUuid } from './operations.ts';

const fail=(error:string,status:number)=>Response.json({error},{status,headers:privateHeaders});
async function boundedText(response:Response,max=2*1024*1024):Promise<string> {
  if(!response.body)throw Error('protocol');
  const reader=response.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});
  let size=0,text='';
  try { for(;;) {const item=await reader.read();if(item.done)break;
    size+=item.value.byteLength;if(size>max)throw Error('response_limit');
    text+=decoder.decode(item.value,{stream:true});}text+=decoder.decode();return text;
  } finally {await reader.cancel().catch(()=>{});reader.releaseLock();}
}
const object=(v:unknown):Record<string,unknown>=>{if(!v||typeof v!=='object'||Array.isArray(v))throw Error('protocol');return v as Record<string,unknown>;};
const pick=(v:unknown,fields:string[])=>{const row=object(v),out:Record<string,unknown>={};for(const field of fields)if(field in row)out[field]=row[field];return out;};
const NOTES=['id','note_id','title','content','category','subject_id','subject','tags','archived','revision','capture','created_at','updated_at','semantic_state','duplicate'];
const TASKS=['id','title','description','note_id','note_revision','origin','state','priority','due_at','remind_at','approved_at','revision','reminder_enabled','reminder_next_run','reminder_state','created_at','updated_at'];
const MEMORIES=['id','text','category','source','enabled','importance','created_at','updated_at'];
function project(op:string,v:unknown):Record<string,unknown> {
  const calendarFields=['id','title','starts_at','ends_at','created_at','updated_at','revision'];
  if(op==='calendarEvents'){
    const rows=object(v).events;
    if(!Array.isArray(rows)||rows.length>100)throw Error('protocol');
    return {events:rows.map(row=>pick(row,calendarFields))};
  }
  if(op==='createCalendarEvent'||op==='updateCalendarEvent')return pick(v,calendarFields);
  if(op==='deleteCalendarEvent')return {deleted:object(v).deleted===true};
  if(op==='notifications'||op==='subjects'||op==='topics'||op==='subjectNotes'){
    const key=op==='subjectNotes'?'notes':op;
    const rows=object(v)[key];if(!Array.isArray(rows)||rows.length>100)throw Error('protocol');
    const fields=key==='notes'?NOTES:key==='notifications'?['id','title','message','read','created']:['id','name','description','subject_id','progress','status','revision_date'];
    return {[key]:rows.map(r=>pick(r,fields))};
  }
  if(['createSubject','createTopic','topicProgress'].includes(op))return pick(v,['id','name','progress','revision_date']);
  if(op.endsWith('Reminder'))return pick(v,TASKS);
  if(op==='applications' ||op==='allowApplication'){
    const rows=object(v).applications;if(!Array.isArray(rows)||rows.length>64)throw Error('protocol');
    return {applications:rows.map(r=>pick(r,['name','installed','allowed','saved','mode']))};
  }
  if(op==='powerStatus' ||op==='powerStop')return pick(v,['active','expires_at','scope','supported','physical_effect_verified']);
  if(op==='textSources'){const rows=object(v).sources;if(!Array.isArray(rows)||rows.length>100)throw Error('protocol');return {sources:rows.map(row=>pick(row,['id','digest','created_at']))};}
  if(op==='createTextSource'||op==='textSource')return pick(v,['id','digest','source_kind','raw','cleaned','notes','timing_evidence','provider_verified']);
  if(op==='shortcutHistory'){const rows=object(v).runs;if(!Array.isArray(rows)||rows.length>25)throw Error('protocol');return {runs:rows.map(row=>pick(row,['id','shortcut_id','name','source','tool_id','status','result','created_at']))};}
  if(op==='shortcuts'){const rows=object(v).shortcuts;if(!Array.isArray(rows)||rows.length>64)throw Error('protocol');return {shortcuts:rows.map(row=>pick(row,['id','name','description','tool_id','arguments','binding','revision','enabled','triggers']))};}
  if(op==='createShortcut'||op==='updateShortcut')return pick(v,['id','name','description','tool_id','arguments','binding','revision','enabled','triggers']);
  if(op==='deleteShortcut')return {deleted:object(v).deleted===true};
  if(['captureLiveStatus','captureLiveStart','captureLiveControl'].includes(op))return pick(v,['session','ownership','ready']);
  const captureSummary=['id','digest','status','partial_last_record','checkpoint_count','created_at_unix','duration_seconds','title','saved_note','audio_retained','audio_coverage_complete'];
  if(op==='captureAudio')return pick(v,['audio']);
  if(op==='captureRemove')return {removed:object(v).removed===true};
  if(op==='captureSessions'){const rows=object(v).sessions;if(!Array.isArray(rows)||rows.length>100)throw Error('protocol');return {sessions:rows.map(row=>pick(row,captureSummary))};}
  if(op==='captureReview')return pick(v,[...captureSummary,'raw','cleaned','notes','linguistic_completeness','processing','provider_metadata']);
  if(op==='pluginToggle')return pick(v,['id','enabled']);
  if(op==='pluginAccess'){
    const rows=object(v).capabilities;
    if(!Array.isArray(rows)||rows.length>100)throw Error('protocol');
    return {...pick(v,['id','enabled','configured','network']),capabilities:rows.map(row=>pick(row,['id','risk','approval_required']))};
  }
  if(op==='runHistory'||op==='pluginAudit'){
    const key=op==='runHistory'?'runs':'events',rows=object(v)[key];
    if(!Array.isArray(rows)||rows.length>100)throw Error('protocol');
    const fields=key==='runs'?['state','trigger_at','started_at','ended_at','duration']:['timestamp','tool_id','decision','outcome','category'];
    return {[key]:rows.map(row=>pick(row,fields))};
  }
  if(op==='projectSummary'){
    const data=object(v);
    return {...pick(v,['stale','checked_at','keyword_available','semantic_available']),
      git:pick(data.git,['revision','indexed_files_dirty']),tasks:pick(data.task_counts_by_owner_status,['open','pending','in_progress','done','completed','blocked'])};
  }
  if(['projects','plugins','automations'].includes(op)) {
    const rows=object(v)[op];if(!Array.isArray(rows)||rows.length>1000)throw Error('protocol');
    const fields=op==='projects'?['id','name','description','archived']:op==='plugins'?['id','name','enabled','configured','health','provider']:['id','name','enabled','revision','authorized','next_run_at','last_run_at'];
    return {[op]:rows.map(row=>pick(row,fields))};
  }
  if(op==='notes'||op==='noteRevisions'||op==='tasks'||op==='memories'||op==='searchMemories'||op==='knowledgeCollections'||op==='knowledgeDocuments') {
    const key=op==='noteRevisions'?'revisions':op==='tasks'?'tasks':op==='memories'||op==='searchMemories'?'memories':op==='knowledgeCollections'?'collections':op==='knowledgeDocuments'?'documents':'notes';
    const rows=object(v)[key];if(!Array.isArray(rows)||rows.length>1000)throw Error('protocol');
    const fields=key==='notes'||key==='revisions'?NOTES:key==='tasks'?TASKS:key==='memories'?MEMORIES:key==='collections'?['id','name','created_at']:['id','title','filename','collection_id','status','created_at','updated_at'];
    return {[key]:rows.map(row=>pick(row,fields))};
  }
  if(op==='createCollection')return pick(v,['id','name']);
  if(op==='keywordKnowledge'||op==='searchLibrary') {
    const data=object(v),rows=data.results;if(!Array.isArray(rows)||rows.length>20)throw Error('protocol');
    return {mode:op==='keywordKnowledge'?'keyword':data.mode,results:rows.map(row=>pick(row,['document_id','title','filename','text','score','page','section','collection_id']))};
  }
  return pick(v,op.toLowerCase().includes('task')?TASKS:op.toLowerCase().includes('memory')?MEMORIES:NOTES);
}
export async function handle(request:Request,fetcher:typeof fetch=fetch):Promise<Response> {
  let config:ReturnType<typeof configuration>;
  try {config=configuration();}catch{return fail('configuration',503);}
  if(request.method!=='POST'||!boundary(request,config))return fail('forbidden',403);
  const session=grant(request);
  if(!enabled()||!session)return fail('productivity_locked',401);
  let body:Record<string,unknown>,operation:ReturnType<typeof plan>;
  try {body=await jsonBody(request);operation=plan(body);}catch{return fail('invalid_request',400);}
  const requestId=body.requestId as string;
  if(operation.mutation) {
    if((session.value.used.has(requestId)&&!['createNote','createTextSource','createCalendarEvent'].includes(String(body.op)))||(!session.value.used.has(requestId)&&session.value.used.size>=200))return fail('duplicate_or_session_limit',409);
    session.value.used.add(requestId);
  }
  let fetched=false;
  try {
    const signal=AbortSignal.any([request.signal,AbortSignal.timeout(Math.max(1,Math.min(body.op==='searchLibrary'?95000:12000,session.value.expires-Date.now())))]);
    const response=await fetcher(config.backend+operation.path,{method:operation.method,signal,cache:'no-store',redirect:'error',
      headers:{Authorization:`Bearer ${config.token}`,...(operation.payload?{'Content-Type':'application/json'}:{}),...(body.op==='createNote'?{'X-Mosaic-Note-Request':requestId}:{})},
      ...(operation.payload?{body:JSON.stringify(operation.payload)}:{})});
    fetched=true;
    if(!response.ok) {
      let code='backend_error';
      try {const error=object(JSON.parse(await boundedText(response,4096)));const value=error.detail??error.code;
        if(typeof value==='string'&&/^(resource|embedding|personal|note|task|memory|knowledge|subject|reminder|capture|microphone|shortcut|power|application|automation|calendar)_[a-z_]{1,70}$/.test(value))code=value;
      }catch{/* Do not echo arbitrary backend text. */}
      return fail(response.status===401?'unauthorized':response.status===403?'forbidden':code,response.status);
    }
    if(response.status===204&&body.op==='readNotice')return Response.json({read:true},{headers:privateHeaders});
    if(response.status===204&&body.op==='deleteMemory')return Response.json({deleted:true},{headers:privateHeaders});
    const raw=await boundedText(response,operation.markdown?128*1024:2*1024*1024);
    if(operation.markdown) {
      if(!response.headers.get('content-type')?.startsWith('text/markdown'))return fail('protocol',502);
      return Response.json({markdown:raw},{headers:privateHeaders});
    }
    return Response.json(project(body.op as string,JSON.parse(raw)),{headers:privateHeaders});
  }catch{return fail(request.signal.aborted?'cancelled':fetched?'protocol':'backend_unavailable',request.signal.aborted?499:fetched?502:503);}
}

/** Explicit single-file uploads only. Never accept a filesystem path or arbitrary URL. */
export async function upload(request:Request,fetcher:typeof fetch=fetch):Promise<Response>{
  let config:ReturnType<typeof configuration>;
  try{config=configuration();}catch{return fail('configuration',503);}
  if(request.method!=='POST'||!boundary(request,config))return fail('forbidden',403);
  const session=grant(request);
  if(!enabled()||!session)return fail('productivity_locked',401);
  const h=request.headers,collection=h.get('x-mosaic-collection'),key=h.get('x-mosaic-request'),ocr=h.get('x-mosaic-ocr');
  const size=Number(h.get('content-length'));
  if(!isUuid(collection)||!isUuid(key)||!request.body||!Number.isInteger(size)||size<1||size>10000000||
      !['yes','no'].includes(ocr??'')||h.get('content-type')!=='application/octet-stream'||h.has('content-encoding'))return fail('invalid_document',400);
  let filename:string;
  try{filename=decodeURIComponent(h.get('x-mosaic-filename')||'');}catch{return fail('invalid_filename',400);}
  if(filename.length>180||/[\\/\x00-\x1f]/.test(filename)||!/^.+\.(pdf|txt|md|docx)$/i.test(filename)||
     [config.token,session.id,process.env.MOSAIC_PRODUCTIVITY_UNLOCK].some(v=>v&&filename.includes(v)))return fail('invalid_filename',400);
  if(session.value.used.has(key)||session.value.used.size>=200)return fail('duplicate_or_session_limit',409);
  session.value.used.add(key);
  const params=new URLSearchParams({filename,collection_id:collection,ocr:String(ocr==='yes')});
  const signal=AbortSignal.any([request.signal,AbortSignal.timeout(Math.max(1,Math.min(245000,session.value.expires-Date.now())))]);
  try{
    const upstream=await fetcher(config.backend+'/knowledge/documents?'+params,{
      method:'POST',cache:'no-store',redirect:'error',signal,duplex:'half',body:request.body,
      headers:{Authorization:'Bearer '+config.token,'Content-Type':'application/octet-stream','Content-Length':String(size)}
    } as RequestInit);
    const data=object(JSON.parse(await boundedText(upstream,65536)));
    if(!upstream.ok){
      const code=String(data.detail);
      return fail(/^(?:resource_[a-z_]+|needs_ocr|ocr_[a-z_]+|embedding_[a-z_]+|invalid_docx|invalid_pdf|secret_document|file_limit|sensitive_file)$/.test(code)?code:'indexing_failed',upstream.status);
    }
    if(!isUuid(data.id)||data.collection_id!==collection||data.status!=='ready')return fail('indexing_unconfirmed',502);
    return Response.json(pick(data,['id','status','duplicate','page_count']),{headers:privateHeaders});
  }catch{return fail('indexing_unconfirmed',503);}
}
