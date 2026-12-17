/** Browser-side I05 client: fixture data or an explicit, expiring private grant. */
import type { Operation } from './operations';

export interface Note { id:string;title:string;content:string;category:string|null;tags:string[];subject_id:string|null;archived:boolean;revision:number;capture:unknown;created_at?:string;updated_at:string }
export interface Task { id:string;title:string;description:string;state:'open'|'proposed'|'completed'|'cancelled'|'rejected';origin:'manual'|'ai_proposal';priority:'low'|'normal'|'high';revision:number;note_id:string|null;due_at:string|null;remind_at?:string|null;reminder_state:string }
export interface Memory { id:string;text:string;category:string|null;source:string|null;enabled:boolean;importance:number|null }
export interface KnowledgeDocument { id:string;title:string;status:string;collection_id:string }
export interface NoteInput { title:string;content:string;category:string|null;subject_id:string|null;tags:string[];archived:boolean }
export interface TaskInput { title:string;description:string;note_id:string|null;priority:'low'|'normal'|'high';due_at?:string|null }
export interface MemoryInput { text:string;category:string|null;source:string|null;enabled:boolean;importance:number|null }
const object=(v:unknown):Record<string,unknown>=>{if(!v||typeof v!=='object'||Array.isArray(v))throw Error('protocol');return v as Record<string,unknown>;};
const string=(v:unknown)=>{if(typeof v!=='string')throw Error('protocol');return v;};
const integer=(v:unknown)=>{if(!Number.isSafeInteger(v)||Number(v)<0)throw Error('protocol');return Number(v);};
const list=(v:unknown,key:string)=>{const rows=object(v)[key];if(!Array.isArray(rows)||rows.length>1000)throw Error('protocol');return rows;};
export function note(v:unknown):Note {const r=object(v);if(!Array.isArray(r.tags)||r.tags.some(t=>typeof t!=='string')||typeof r.archived!=='boolean')throw Error('protocol');return {id:string(r.id),title:string(r.title),content:string(r.content),category:r.category==null?null:string(r.category),tags:r.tags,subject_id:r.subject_id==null?null:string(r.subject_id),archived:r.archived,revision:integer(r.revision),capture:r.capture??null,created_at:typeof r.created_at==='string'?r.created_at:undefined,updated_at:string(r.updated_at)};}
export function task(v:unknown):Task {const r=object(v);if(!['open','proposed','completed','cancelled','rejected'].includes(String(r.state))||!['manual','ai_proposal'].includes(String(r.origin))||!['low','normal','high'].includes(String(r.priority)))throw Error('protocol');return {id:string(r.id),title:string(r.title),description:string(r.description),state:r.state as Task['state'],origin:r.origin as Task['origin'],priority:r.priority as Task['priority'],revision:integer(r.revision),note_id:r.note_id==null?null:string(r.note_id),due_at:r.due_at==null?null:string(r.due_at),remind_at:r.remind_at==null?null:string(r.remind_at),reminder_state:string(r.reminder_state)};}
export function memory(v:unknown):Memory {const r=object(v);if(typeof r.enabled!=='boolean')throw Error('protocol');return {id:string(r.id),text:string(r.text),category:r.category==null?null:string(r.category),source:r.source==null?null:string(r.source),enabled:r.enabled,importance:r.importance==null?null:integer(r.importance)};}
export function document(v:unknown):KnowledgeDocument {const r=object(v);return {id:string(r.id),title:string(r.title),status:string(r.status),collection_id:string(r.collection_id)};}

export interface ProductivityPort {
  notes(query?:string,archived?:boolean):Promise<Note[]>; createNote(input:NoteInput,requestId?:string,signal?:AbortSignal):Promise<Note>; updateNote(id:string,input:NoteInput,revision:number):Promise<Note>;
  revisions(id:string):Promise<Note[]>; archiveNote(id:string,revision:number,archived:boolean):Promise<Note>; exportNote(id:string):Promise<string>;
  tasks():Promise<Task[]>; createTask(input:TaskInput):Promise<Task>; updateTask(id:string,input:TaskInput,revision:number):Promise<Task>;
  completeTask(id:string,revision:number):Promise<Task>; cancelTask(id:string,revision:number):Promise<Task>;
  memories():Promise<Memory[]>; searchMemories(query:string):Promise<Memory[]>;createMemory(input:MemoryInput):Promise<Memory>;
  updateMemory(id:string,input:MemoryInput):Promise<Memory>;deleteMemory(id:string,confirmed:boolean):Promise<void>;
  knowledgeDocuments():Promise<KnowledgeDocument[]>;keywordKnowledge(query:string):Promise<unknown[]>;
}
export class PrivateProductivityClient implements ProductivityPort {
  private capability='';
  private assessedAt=0;
  private sharedDesktop=false;
  // A view detaching must not revoke the grant still used by other native views.
  async dispose(){if(this.sharedDesktop){this.capability='';return;}await this.lock();}
  async status():Promise<{enabled:boolean;unlocked:boolean;desktop:boolean;storage:'persistent'|'disposable'|null}> {const response=await fetch('/api/productivity/session',{cache:'no-store',credentials:'same-origin',headers:{'X-Mosaic-Client':'i05','X-Mosaic-Session':this.capability}});if(!response.ok)throw Error('status_unavailable');const data=object(await response.json());if(typeof data.enabled!=='boolean'||typeof data.unlocked!=='boolean'||(data.storage!==undefined&&!['persistent','disposable'].includes(String(data.storage))))throw Error('protocol');if(typeof data.session==='string'){this.capability=data.session;this.sharedDesktop=data.desktop===true;}else if(!data.unlocked)this.capability='';this.assessedAt=Date.now();return {enabled:data.enabled,unlocked:data.unlocked,desktop:data.desktop===true,storage:data.storage==='persistent'||data.storage==='disposable'?data.storage:null};}
  async unlock(code:string):Promise<void> {const response=await fetch('/api/productivity/session',{method:'POST',cache:'no-store',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Mosaic-Client':'i05'},body:JSON.stringify({code})});const data=object(await response.json());if(!response.ok||typeof data.session!=='string')throw Error(String(data.error||'unlock_rejected'));this.capability=data.session;}
  async lock():Promise<void> {const old=this.capability;this.capability='';if(old)await fetch('/api/productivity/session',{method:'POST',cache:'no-store',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Mosaic-Client':'i05','X-Mosaic-Session':old},body:JSON.stringify({lock:true})}).catch(()=>{});}
  private async call(op:Operation,values:Record<string,unknown>={},requestId=crypto.randomUUID(),signal?:AbortSignal):Promise<Record<string,unknown>> {
    if(!this.capability || Date.now()-this.assessedAt>5*60_000)await this.status();if(!this.capability)throw Error('productivity_locked');
    let response:Response;
    try {response=await fetch('/api/productivity/operation',{method:'POST',cache:'no-store',credentials:'same-origin',signal:AbortSignal.any([...(signal?[signal]:[]),AbortSignal.timeout(op==='searchLibrary'?100000:15000)]),headers:{'Content-Type':'application/json','X-Mosaic-Client':'i05','X-Mosaic-Session':this.capability},body:JSON.stringify({op,requestId,...values})});}
    catch {throw Error('backend_unavailable');}
    const data=object(await response.json());if(!response.ok){if(response.status===401)this.capability='';throw Error(String(data.error||'backend_unavailable'));}return data;
  }
  async applications(change?:{name:string;mode:ApplicationMode}){
    return list(await this.call(change?'allowApplication':'applications',change?{data:change,confirmed:true}:{}),'applications') as ApplicationChoice[];
  }
  async powerStatus(){return await this.call('powerStatus') as unknown as {active:boolean;expires_at?:number;supported:boolean};}
  async powerStop(){return await this.call('powerStop') as unknown as {active:boolean;expires_at?:number;supported:boolean};}
  async textSources(){return list(await this.call('textSources'),'sources') as {id:string;digest:string;created_at:string}[];}
  async textSource(id:string){return await this.call('textSource',{id}) as unknown as TextReview;}
  async createTextSource(text:string,requestId:string){return await this.call('createTextSource',{data:{text}},requestId) as unknown as TextReview;}
  async importTextSource(id:string,digest:string,title:string){const receipt=note(await this.call('importTextSource',{id,data:{digest,title},confirmed:true}));const saved=note(await this.call('note',{id:receipt.id}));if(saved.id!==receipt.id||saved.revision!==receipt.revision||object(saved.capture).session_id!==id||object(saved.capture).raw_sha256!==digest)throw Error('note_readback_failed');window.dispatchEvent(new Event('mosaic-notes-changed'));return saved;}
  async shortcutHistory(){return list(await this.call("shortcutHistory"),"runs") as ShortcutRun[];}
  async shortcuts(){return list(await this.call('shortcuts'),'shortcuts') as Shortcut[];}
  async saveShortcut(data:Omit<Shortcut,'id'|'revision'>,row?:Shortcut){return await this.call(row?'updateShortcut':'createShortcut',{id:row?.id,data:{...data,...(row?{revision:row.revision}:{})}}) as unknown as Shortcut;}
  async deleteShortcut(row:Shortcut){await this.call('deleteShortcut',{id:row.id,data:{revision:row.revision},confirmed:true});}
  async captureLiveStatus(){return await this.call('captureLiveStatus') as unknown as LiveCaptureStatus;}
  async captureLiveStart(minutes=30,retainSource=false){return await this.call('captureLiveStart',{confirmed:true,data:{minutes,retain_source_audio:retainSource}}) as unknown as LiveCaptureStatus;}
  async captureLiveControl(id:string,action:'pause'|'resume'|'stop'|'cancel',revision:number){return await this.call('captureLiveControl',{id,data:{action,revision}}) as unknown as LiveCaptureStatus;}
  async captureSessions(){return list(await this.call('captureSessions'),'sessions') as CaptureSummary[];}
  async captureReview(id:string){return await this.call('captureReview',{id}) as unknown as CaptureReview;}
  async captureAudio(id:string,chunk:number){
    const audio=string((await this.call('captureAudio',{id,data:{chunk}})).audio);
    return new Blob([Uint8Array.from(atob(audio),c=>c.charCodeAt(0))],{type:'audio/wav'});
  }
  async captureRemove(id:string,digest:string,removeSource=false){
    if((await this.call('captureRemove',{id,data:{digest,delete:removeSource},confirmed:true})).removed!==true)throw Error('capture_remove_unverified');
  }
  async captureImport(id:string,digest:string,title:string,representation:'raw'|'cleaned'|'structured'='structured',edited?:string){const saved=note(await this.call('captureImport',{id,data:{digest,title,representation,...(edited!==undefined?{edited}:{})},confirmed:true}));const verified=note(await this.call('note',{id:saved.id}));if(verified.revision!==saved.revision||verified.id!==saved.id||object(verified.capture).session_id!==id||object(verified.capture).raw_sha256!==digest)throw Error('note_readback_failed');window.dispatchEvent(new Event('mosaic-notes-changed'));return verified;}
  async details(section:'projects'|'plugins'|'automations',id:string){
    return this.call(section==='plugins'?'pluginAccess':section==='projects'?'projectSummary':'runHistory',{id});
  }
  async pluginAudit(){return list(await this.call('pluginAudit'),'events').map(object);}
  async togglePlugin(id:string,enabled:boolean){
    const result=await this.call('pluginToggle',{id,confirmed:true,data:{enabled}});
    if(result.id!==id||result.enabled!==enabled)throw Error('change_unconfirmed');
  }
  async collection(kind:'projects'|'plugins'|'automations'){return list(await this.call(kind),kind).map(object);}
  async readNote(id:string){return note(await this.call('note',{id}));}
  async notes(query='',archived=false){return list(await this.call('notes',{query,archived}),'notes').map(note);}
  async createNote(input:NoteInput,requestId?:string,signal?:AbortSignal){
    const saved=note(await this.call('createNote',{data:input},requestId,signal));
    let readback:Note;
    try{readback=note(await this.call('note',{id:saved.id},undefined,signal));}
    catch{throw Error('note_readback_failed');}
    if(readback.id!==saved.id||readback.title!==input.title||readback.content!==input.content)throw Error('note_readback_failed');
    if(typeof window!=='undefined')window.dispatchEvent(new Event('mosaic-notes-changed'));
    return readback;
  }
  async updateNote(id:string,input:NoteInput,revision:number){
    const receipt=note(await this.call('updateNote',{id,data:{...input,revision}}));
    const row=note(await this.call('note',{id}));
    if(row.id!==id||row.revision!==receipt.revision||row.title!==input.title||row.content!==input.content)throw Error('note_readback_failed');
    if(typeof window!=='undefined')window.dispatchEvent(new Event('mosaic-notes-changed'));
    return row;
  }
  async revisions(id:string){return list(await this.call('noteRevisions',{id}),'revisions').map(row=>({ ...note({...row,id:object(row).note_id,updated_at:object(row).created_at}),updated_at:string(object(row).created_at) }));}
  async archiveNote(id:string,revision:number,archived:boolean){return note(await this.call('archiveNote',{id,data:{revision,archived}}));}
  async exportNote(id:string){return string((await this.call('exportNote',{id})).markdown);}
  async calendarEvents(start:string,end:string,offset=0){
    return list(await this.call('calendarEvents',{data:{start,end,offset}}),'events').map(calendarEvent);
  }
  async saveCalendarEvent(input:CalendarEventInput,row:CalendarEvent|null,requestId:string){
    return calendarEvent(await this.call(row?'updateCalendarEvent':'createCalendarEvent',
      {id:row?.id,data:{...input,...(row?{revision:row.revision}:{})}},requestId));
  }
  async deleteCalendarEvent(row:CalendarEvent){
    if((await this.call('deleteCalendarEvent',{id:row.id,data:{revision:row.revision},confirmed:true})).deleted!==true)throw Error('calendar_delete_unconfirmed');
  }
  async subjects(){return list(await this.call('subjects'),'subjects') as Subject[];}
  async topics(id:string){return list(await this.call('topics',{id}),'topics') as Topic[];}
  async subjectNotes(id:string){return list(await this.call('subjectNotes',{id}),'notes').map(note);}
  async createSubject(name:string){return string((await this.call('createSubject',{data:{name}})).id);}
  async createTopic(id:string,name:string){await this.call('createTopic',{id,data:{name}});}
  async topicProgress(id:string,progress:number,date:string){await this.call('topicProgress',{id,data:{progress,revision_date:date||null}});}
  async notifications(){return list(await this.call('notifications'),'notifications') as InboxEntry[];}
  async readNotice(id:string){await this.call('readNotice',{id});}
  async reminder(input:TaskInput,row:Task|null){return task(await this.call(row?'editReminder':'createReminder',{id:row?.id,data:{...input,...(row?{revision:row.revision}:{})}}));}
  async approveReminder(row:Task){
    const saved=task(await this.call('approveReminder',{id:row.id,data:{revision:row.revision},confirmed:true}));
    if(saved.id!==row.id||saved.reminder_state!=='scheduled')throw Error('reminder_not_confirmed');
    return saved;
  }
  async tasks(){return list(await this.call('tasks'),'tasks').map(task);}
  async createTask(input:TaskInput){return task(await this.call('createTask',{data:input}));}
  async updateTask(id:string,input:TaskInput,revision:number){return task(await this.call('updateTask',{id,data:{...input,revision}}));}
  async completeTask(id:string,revision:number){return task(await this.call('completeTask',{id,data:{revision}}));}
  async cancelTask(id:string,revision:number){return task(await this.call('cancelTask',{id,data:{revision}}));}
  async memories(){return list(await this.call('memories'),'memories').map(memory);}
  async searchMemories(query:string){return list(await this.call('searchMemories',{query}),'memories').map(memory);}
  async createMemory(input:MemoryInput){return memory(await this.call('createMemory',{data:input}));}
  async updateMemory(id:string,input:MemoryInput){return memory(await this.call('updateMemory',{id,data:input}));}
  async deleteMemory(id:string,confirmed:boolean){await this.call('deleteMemory',{id,confirmed});}
  async collections(){return list(await this.call('knowledgeCollections'),'collections') as Subject[];}
  async createCollection(name:string){return string((await this.call('createCollection',{data:{name}})).id);}
  async searchLibrary(query:string,mode:string){return list(await this.call('searchLibrary',{query,data:{mode}}),'results');}
  async importFile(file:File,collection:string,ocr:boolean,signal:AbortSignal){
    if(!this.capability||Date.now()-this.assessedAt>300000)await this.status();
    if(!this.capability)throw Error('productivity_locked');
    const response=await fetch('/api/productivity/document',{method:'POST',body:file,credentials:'same-origin',signal,headers:{
      'Content-Type':'application/octet-stream','X-Mosaic-Client':'i05','X-Mosaic-Session':this.capability,
      'X-Mosaic-Collection':collection,'X-Mosaic-Request':crypto.randomUUID(),'X-Mosaic-Ocr':ocr?'yes':'no',
      'X-Mosaic-Filename':encodeURIComponent(file.name)}});
    const data=object(await response.json());
    if(!response.ok||data.status!=='ready')throw Error(String(data.error||'indexing_unconfirmed'));
    return data.duplicate===true;
  }
  async knowledgeDocuments(){return list(await this.call('knowledgeDocuments'),'documents').map(document);}
  async keywordKnowledge(query:string){return list(await this.call('keywordKnowledge',{query}),'results');}
}

export type CaptureSummary={id:string;digest:string;status:string;partial_last_record:boolean;checkpoint_count:number;
 created_at_unix:number;duration_seconds:number;title:string|null;saved_note:{id:string;title:string}|null;
 audio_retained:boolean;audio_coverage_complete:boolean};
export type CaptureReview=CaptureSummary & {raw:Record<string,unknown>[];cleaned:Record<string,unknown>;notes:Record<string,unknown>;linguistic_completeness:'unverified';processing:string;provider_metadata:Record<string,unknown>[]};

export type LiveCaptureStatus={ready:boolean;ownership:{owner:string|null;blocked:boolean};session:null|{id:string;state:string;category:string|null;last_event_sequence:number;control_revision:number;elapsed_seconds:number;review_ready:boolean;worker_reaped:boolean;captured_frames:number;transcribed_through_frame:number;levels?:number[];checkpoints:Record<string,unknown>[]}};

export type TextReview={id:string;digest:string;source_kind:'desktop_text';raw:string;cleaned:Record<string,unknown>;notes:Record<string,unknown>;timing_evidence:null;provider_verified:false};
export type Subject={id:string;name:string};
export type Topic=Subject&{progress:number|null;revision_date:string|null;description?:string};
export type CalendarEventInput={title:string;starts_at:string;ends_at:string};
export type CalendarEvent=CalendarEventInput&{id:string;revision:number;created_at:string;updated_at:string};
function calendarEvent(value:unknown):CalendarEvent {
  const row=object(value);
  return {id:string(row.id),title:string(row.title),starts_at:string(row.starts_at),ends_at:string(row.ends_at),
    created_at:string(row.created_at),updated_at:string(row.updated_at),revision:integer(row.revision)};
}
export type InboxEntry={id:string;title:string;message:string;read:boolean;created:string};
export type ApplicationMode="always"|"ask"|"never";
export type ApplicationChoice={name:string;installed:boolean;allowed:boolean;saved:boolean;mode?:ApplicationMode};
export type ShortcutRun={id:number;shortcut_id:string;name:string;source:'keyboard'|'run'|'chat'|'voice'|'wake';tool_id:string;status:string;result:string;created_at:number};
export type Shortcut={description?:string;triggers?:string[];id:string;name:string;tool_id:string;arguments:Record<string,unknown>;binding:string|null;revision:number;enabled:boolean};
