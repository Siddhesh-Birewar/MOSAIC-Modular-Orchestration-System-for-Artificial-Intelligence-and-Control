/** Enumerated I05 backend operations. No caller-supplied path, method, or model. */
export type Operation = 'calendarEvents'|'createCalendarEvent'|'updateCalendarEvent'|'deleteCalendarEvent'|'subjects'|'topics'|'subjectNotes'|'createSubject'|'createTopic'|'topicProgress'|'notifications'|'readNotice'|'approveReminder'|'createReminder'|'editReminder'|'applications'|'allowApplication'|'powerStatus'|'powerStop'| 'textSources'|'textSource'|'createTextSource'|'importTextSource'|'shortcuts'|'shortcutHistory'|'createShortcut'|'updateShortcut'|'deleteShortcut'| 'captureLiveStatus'|'captureLiveStart'|'captureLiveControl'| 'captureSessions'|'captureReview'|'captureImport'|'captureRemove'|'captureAudio'| 'projects'|'plugins'|'automations'|'projectSummary'|'pluginAccess'|'pluginToggle'|'pluginAudit'|'runHistory'| 'notes'|'note'|'createNote'|'updateNote'|'noteRevisions'|'archiveNote'|'exportNote'|
  'tasks'|'createTask'|'updateTask'|'completeTask'|'cancelTask'|
  'memories'|'searchMemories'|'createMemory'|'updateMemory'|'deleteMemory'|
  'createCollection'|'searchLibrary'|'knowledgeCollections'|'knowledgeDocuments'|'keywordKnowledge';
export type Input = { op:Operation; requestId:string; id?:string; query?:string; archived?:boolean; data?:unknown; confirmed?:boolean };
export type Plan = { path:string; method:'GET'|'PATCH'|'POST'|'PUT'|'DELETE'; payload?:Record<string,unknown>; mutation:boolean; markdown?:boolean };
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const isUuid=(v:unknown):v is string=>typeof v==='string' && UUID.test(v);
const record=(v:unknown):Record<string,unknown>=>{ if(!v||typeof v!=='object'||Array.isArray(v))throw Error('invalid_data');return v as Record<string,unknown>; };
const keys=(v:Record<string,unknown>,allowed:string[])=>{ if(Object.keys(v).some(k=>!allowed.includes(k)))throw Error('invalid_data'); };
const str=(v:unknown,max:number,empty=false)=>{ if(typeof v!=='string'||v.length>max||(!empty&&!v.trim()))throw Error('invalid_data');return v; };
const nullable=(v:unknown,max:number)=>v==null?null:str(v,max);
const revision=(v:unknown)=>{ if(!Number.isSafeInteger(v)||Number(v)<1)throw Error('invalid_data');return Number(v); };
function note(v:unknown,withRevision=false):Record<string,unknown> {
  const d=record(v);keys(d,['title','content','category','subject_id','tags','archived',...(withRevision?['revision']:[])]);
  if(!Array.isArray(d.tags)||d.tags.length>20||d.tags.some(t=>typeof t!=='string'||!t.trim()||t.length>40))throw Error('invalid_data');
  if(d.subject_id!=null&&!isUuid(d.subject_id))throw Error('invalid_data');
  if(typeof d.archived!=='boolean')throw Error('invalid_data');
  return {title:str(d.title,200),content:str(d.content,50000),category:nullable(d.category,80),subject_id:d.subject_id??null,
    tags:d.tags.map(t=>str(t,40)),archived:d.archived,...(withRevision?{revision:revision(d.revision)}:{})};
}
const queryName=(data:unknown,length:number)=>str(record(data).name,length).trim();
function utcTimestamp(value:unknown):string {
  const text=str(value,35);
  if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?Z$/.test(text)||!Number.isFinite(Date.parse(text)))throw Error('invalid_data');
  return text;
}
function task(v:unknown,withRevision=false):Record<string,unknown> {
  const d=record(v);keys(d,['title','description','note_id','priority','due_at',...(withRevision?['revision']:[])]);
  if(d.note_id!=null&&!isUuid(d.note_id))throw Error('invalid_data');
  if(!['low','normal','high'].includes(String(d.priority)))throw Error('invalid_data');
  const due=d.due_at==null?null:str(d.due_at,35);
  if(due!==null&&(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(due)||!Number.isFinite(Date.parse(due))))throw Error('invalid_data');
  return {title:str(d.title,200),description:str(d.description??'',4000,true),note_id:d.note_id??null,
    origin:'manual',priority:d.priority,due_at:due,remind_at:null,...(withRevision?{revision:revision(d.revision)}:{})};
}
function memory(v:unknown):Record<string,unknown> {
  const d=record(v);keys(d,['text','category','source','enabled','importance']);
  if(typeof d.enabled!=='boolean'||(d.importance!=null&&(!Number.isInteger(d.importance)||Number(d.importance)<1||Number(d.importance)>5)))throw Error('invalid_data');
  return {text:str(d.text,4000),category:nullable(d.category,80),source:nullable(d.source,200),enabled:d.enabled,importance:d.importance??null};
}
export function plan(v:unknown):Plan {
  const d=record(v);keys(d,['op','requestId','id','query','archived','data','confirmed']);
  if(typeof d.op!=='string'||!isUuid(d.requestId))throw Error('invalid_request');
  if(d.archived!==undefined&&(d.op!=='notes'||typeof d.archived!=='boolean'))throw Error('invalid_data');
  const id=()=>{if(!isUuid(d.id))throw Error('invalid_id');return d.id;};
  const query=(max:number)=>encodeURIComponent(str(d.query,max));
  const get=(path:string,markdown=false):Plan=>({path,method:'GET',mutation:false,markdown});
  const write=(path:string,method:'POST'|'PATCH'|'PUT'|'DELETE',payload?:Record<string,unknown>):Plan=>({path,method,payload,mutation:true});
  switch(d.op as Operation) {
    case 'calendarEvents': {
      const data=record(d.data);keys(data,['start','end','offset']);
      const offset=data.offset??0;
      if(typeof offset!=='number'||!Number.isSafeInteger(offset)||offset<0)throw Error('invalid_data');
      const params=new URLSearchParams({start:utcTimestamp(data.start),end:utcTimestamp(data.end),offset:String(offset)});
      return get('/productivity/calendar/events?'+params);
    }
    case 'createCalendarEvent':case 'updateCalendarEvent': {
      const data=record(d.data);
      const editing=d.op==='updateCalendarEvent';
      keys(data,['title','starts_at','ends_at',...(editing?['revision']:[])]);
      return write('/productivity/calendar/events'+(editing?'/'+id():''),editing?'PUT':'POST',{
        title:str(data.title,200).trim(),starts_at:utcTimestamp(data.starts_at),ends_at:utcTimestamp(data.ends_at),
        ...(editing?{revision:revision(data.revision)}:{request_id:d.requestId}),
      });
    }
    case 'deleteCalendarEvent': {
      if(d.confirmed!==true)throw Error('confirmation_required');
      const data=record(d.data);keys(data,['revision']);
      return write('/productivity/calendar/events/'+id()+'/delete','POST',{revision:revision(data.revision),confirmed:true});
    }
    case 'applications':return get('/desktop/actions/applications');
    case 'allowApplication':{
      const data=record(d.data);keys(data,['name','allowed','mode']);
      const mode=data.mode;
      if(d.confirmed!==true || (mode!==undefined ? !['always','ask','never'].includes(String(mode)) || data.allowed!==undefined : typeof data.allowed!=='boolean'))throw Error('confirmation_required');
      return write('/desktop/actions/applications','PUT',{name:str(data.name,100),...(mode!==undefined?{mode}:{allowed:data.allowed}),confirmed:true});
    }
    case 'powerStatus':return get('/desktop/power');
    case 'powerStop':return write('/desktop/power/stop','POST',{});
    case 'textSources':return get('/capture/text');
    case 'textSource':return get(`/capture/text/${id()}`);
    case 'createTextSource':{const data=record(d.data);keys(data,['text']);return write('/capture/text','POST',{text:str(data.text,20000),request_id:d.requestId});}
    case 'importTextSource':{const data=record(d.data);keys(data,['title','digest']);if(d.confirmed!==true||typeof data.digest!=='string'||!/^[a-f0-9]{64}$/.test(data.digest))throw Error('confirmation_required');return write(`/capture/text/${id()}/import`,'POST',{title:str(data.title,200),digest:data.digest,approved:true});}
    case 'shortcutHistory':return get('/desktop/shortcuts/history');
    case 'shortcuts':return get('/desktop/shortcuts');
    case 'createShortcut':case 'updateShortcut':{const data=record(d.data);keys(data,['name','description','tool_id','arguments','binding','enabled','revision','triggers']);return write('/desktop/shortcuts'+(d.op==='updateShortcut'?`/${id()}`:''),d.op==='updateShortcut'?'PUT':'POST',data);}
    case 'deleteShortcut':if(d.confirmed!==true)throw Error('confirmation_required');return write(`/desktop/shortcuts/${id()}/delete`,'POST',{revision:revision(record(d.data).revision),confirmed:true});
    case 'captureLiveStatus':return get('/capture/live');
    case 'captureLiveStart':{
      if(d.confirmed!==true)throw Error('confirmation_required');
      const data=record(d.data??{});keys(data,['minutes','retain_source_audio']);
      if(data.retain_source_audio!==undefined&&typeof data.retain_source_audio!=='boolean')throw Error('invalid_data');
      if(data.minutes!=null&&(!Number.isInteger(data.minutes)||Number(data.minutes)<1||Number(data.minutes)>30))throw Error('invalid_data');
      return write('/capture/live','POST',data);
    }
    case 'captureLiveControl':{const data=record(d.data);keys(data,['action','revision']);if(!Number.isSafeInteger(data.revision)||Number(data.revision)<0)throw Error('invalid_data');if(!['pause','resume','stop','cancel'].includes(String(data.action)))throw Error('invalid_data');return write('/capture/live/control','POST',{id:id(),action:data.action,revision:data.revision});}
    case 'captureSessions':return get('/capture/recovery');
    case 'captureReview':return get(`/capture/recovery/${id()}`);
    case 'captureAudio':{const chunk=record(d.data).chunk;if(typeof chunk!=='number'||!Number.isSafeInteger(chunk)||chunk<1||chunk>400)throw Error('invalid_data');return get(`/capture/recovery/${id()}/audio/${chunk}`);}
    case 'captureRemove':{const data=record(d.data);keys(data,['digest','delete']);if(d.confirmed!==true||data.delete!==undefined&&typeof data.delete!=='boolean'||typeof data.digest!=='string'||!/^[a-f0-9]{64}$/.test(data.digest))throw Error('confirmation_required');return write(`/capture/recovery/${id()}/remove`,'POST',{digest:data.digest,confirmed:true,delete:data.delete===true});}
    case 'captureImport':{const data=record(d.data);keys(data,['digest','title','representation','edited']);if(d.confirmed!==true||typeof data.digest!=='string'||!/^[a-f0-9]{64}$/.test(data.digest)||data.representation!==undefined&&!['raw','cleaned','structured'].includes(String(data.representation)))throw Error('confirmation_required');return write(`/capture/recovery/${id()}/import`,'POST',{digest:data.digest,title:str(data.title,200),approved:true,...(data.representation?{representation:data.representation}:{}),...(data.edited!==undefined?{edited:str(data.edited,50000)}:{})});}
    case 'projectSummary':return get('/projects/'+id()+'/summary');
    case 'runHistory':return get('/automations/'+id()+'/runs');
    case 'pluginAudit':return get('/plugins/audit');
    case 'pluginAccess':
    case 'pluginToggle':{
      if(typeof d.id!=='string'||!['system','applications','music','projects','filesystem'].includes(d.id))throw Error('invalid_plugin');
      if(d.op==='pluginAccess')return get('/plugins/'+d.id+'/permissions');
      const change=record(d.data);keys(change,['enabled']);
      if(d.confirmed!==true||typeof change.enabled!=='boolean')throw Error('confirmation_required');
      return write('/plugins/'+d.id+(change.enabled?'/enable':'/disable'),'PUT');
    }
    case 'projects':return get('/projects');
    case 'plugins':return get('/plugins');
    case 'automations':return get('/automations');
    case 'notes':return get('/library/notes'+(d.query?`?q=${query(2000)}${d.archived===true?'&archived=true':''}`:d.archived===true?'?archived=true':''));
    case 'note':return get(`/library/notes/${id()}`);
    case 'createNote':return write('/library/notes','POST',note(d.data));
    case 'updateNote':return write(`/library/notes/${id()}`,'PUT',note(d.data,true));
    case 'noteRevisions':return get(`/library/notes/${id()}/revisions`);
    case 'archiveNote':{const data=record(d.data);keys(data,['revision','archived']);if(typeof data.archived!=='boolean')throw Error('invalid_data');return write(`/library/notes/${id()}/archive`,'PUT',{revision:revision(data.revision),archived:data.archived});}
    case 'exportNote':return get(`/library/notes/${id()}/export`,true);
    case 'subjects':return get('/learning/subjects?limit=100');
    case 'topics':return get('/learning/topics?limit=100&subject_id='+id());
    case 'subjectNotes':return get('/library/notes?limit=100&subject_id='+id());
    case 'createSubject':return write('/learning/subjects','POST',{name:queryName(d.data,160)});
    case 'createTopic':return write('/learning/subjects/'+id()+'/topics','POST',{name:queryName(d.data,200)});
    case 'topicProgress':{
      const {progress,revision_date}=record(d.data);
      if(typeof progress!=='number'||!Number.isInteger(progress)||progress<0||progress>100)throw Error('invalid_data');
      return write('/learning/topics/'+id(),'PATCH',{progress,status:progress===100?'completed':progress?'in_progress':'not_started',revision_date:nullable(revision_date,10)});
    }
    case 'notifications':return get('/notifications');
    case 'readNotice':return write('/notifications/'+id()+'/read','PUT',{});
    case 'createReminder':case 'editReminder':{
      const update=d.op==='editReminder';
      const payload=task(d.data,update);
      if(!payload.due_at)throw Error('invalid_due_date');
      return write('/productivity/tasks'+(update?'/'+id():''),update?'PUT':'POST',{...payload,remind_at:payload.due_at});
    }
    case 'approveReminder':if(d.confirmed!==true)throw Error('confirmation_required');return write('/productivity/tasks/'+id()+'/approve','POST',{approved:true,revision:revision(record(d.data).revision)});
    case 'tasks':return get('/productivity/tasks');
    case 'createTask':return write('/productivity/tasks','POST',task(d.data));
    case 'updateTask':return write(`/productivity/tasks/${id()}`,'PUT',task(d.data,true));
    case 'completeTask':return write(`/productivity/tasks/${id()}/complete`,'POST',{revision:revision(record(d.data).revision)});
    case 'cancelTask':return write(`/productivity/tasks/${id()}/cancel`,'POST',{revision:revision(record(d.data).revision)});
    case 'memories':return get('/memories');
    case 'searchMemories':return get(`/memories/search?q=${query(200)}`);
    case 'createMemory':return write('/memories','POST',memory(d.data));
    case 'updateMemory':return write(`/memories/${id()}`,'PUT',memory(d.data));
    case 'deleteMemory':if(d.confirmed!==true)throw Error('confirmation_required');return write(`/memories/${id()}`,'DELETE');
    case 'createCollection':return write('/knowledge/collections','POST',{name:queryName(d.data,100)});
    case 'searchLibrary':{
      const mode=record(d.data).mode;
      if(!['keyword','semantic','hybrid'].includes(String(mode))||typeof mode!=='string')throw Error('invalid_data');
      return {path:'/knowledge/search',method:'POST',mutation:false,payload:{query:str(d.query,2000),mode,collection_ids:[],document_ids:[],top_k:5,neighbors:false}};
    }
    case 'knowledgeCollections':return get('/knowledge/collections');
    case 'knowledgeDocuments':return get('/knowledge/documents');
    case 'keywordKnowledge':return {path:'/knowledge/search',method:'POST',mutation:false,
      payload:{query:str(d.query,2000),mode:'keyword',collection_ids:[],document_ids:[],top_k:5,neighbors:false}};
    default:throw Error('unsupported_operation');
  }
}
