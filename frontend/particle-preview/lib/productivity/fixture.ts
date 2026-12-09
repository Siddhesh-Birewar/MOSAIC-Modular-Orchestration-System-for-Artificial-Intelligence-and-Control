/** Disposable I05 store. All records are synthetic and exist only in this instance. */
import type { KnowledgeDocument, Memory, MemoryInput, Note, NoteInput, ProductivityPort, Task, TaskInput } from './client';

const STAMP='2026-01-01T00:00:00+00:00';
const id=(n:number)=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const copy=<T>(value:T):T=>structuredClone(value);
export class ProductivityFixture implements ProductivityPort {
  private serial=0;
  private noteRows=new Map<string,Note>();
  private history=new Map<string,Note[]>();
  private taskRows=new Map<string,Task>();
  private memoryRows=new Map<string,Memory>();
  private next(){return id(++this.serial);}
  async notes(query='',archived=false){const q=query.toLocaleLowerCase();return copy([...this.noteRows.values()].filter(n=>n.archived===archived&&(!q||`${n.title} ${n.content}`.toLocaleLowerCase().includes(q))));}
  async createNote(input:NoteInput){const row:Note={...copy(input),id:this.next(),revision:1,capture:null,updated_at:STAMP};this.noteRows.set(row.id,row);this.history.set(row.id,[copy(row)]);return copy(row);}
  async updateNote(identity:string,input:NoteInput,revision:number){const old=this.noteRows.get(identity);if(!old)throw Error('note_not_found');if(old.revision!==revision)throw Error('note_revision_changed');const row:Note={...copy(input),id:identity,revision:revision+1,capture:old.capture,updated_at:STAMP};this.noteRows.set(identity,row);this.history.get(identity)?.push(copy(row));return copy(row);}
  async revisions(identity:string){if(!this.noteRows.has(identity))throw Error('note_not_found');return copy(this.history.get(identity)||[]);}
  async archiveNote(identity:string,revision:number,archived:boolean){const old=this.noteRows.get(identity);if(!old)throw Error('note_not_found');return this.updateNote(identity,{title:old.title,content:old.content,category:old.category,subject_id:old.subject_id,tags:old.tags,archived},revision);}
  async exportNote(identity:string){const row=this.noteRows.get(identity);if(!row)throw Error('note_not_found');return `# ${row.title}\n\n${row.content}\n\nRevision ${row.revision}\n`;}
  async tasks(){return copy([...this.taskRows.values()]);}
  async createTask(input:TaskInput){const row:Task={...copy(input),due_at:input.due_at??null,id:this.next(),revision:1,state:'open',origin:'manual',reminder_state:'inactive'};this.taskRows.set(row.id,row);return copy(row);}
  async updateTask(identity:string,input:TaskInput,revision:number){const old=this.taskRows.get(identity);if(!old)throw Error('task_not_found');if(old.revision!==revision)throw Error('task_revision_changed');if(old.origin!=='manual')throw Error('task_origin_immutable');const row:Task={...copy(input),due_at:input.due_at??null,id:identity,revision:revision+1,state:'open',origin:'manual',reminder_state:'inactive'};this.taskRows.set(identity,row);return copy(row);}
  private transition(identity:string,revision:number,state:'completed'|'cancelled'){const old=this.taskRows.get(identity);if(!old)throw Error('task_not_found');if(old.revision!==revision)throw Error('task_revision_changed');const row={...old,revision:revision+1,state};this.taskRows.set(identity,row);return copy(row);}
  async completeTask(identity:string,revision:number){return this.transition(identity,revision,'completed');}
  async cancelTask(identity:string,revision:number){return this.transition(identity,revision,'cancelled');}
  async memories(){return copy([...this.memoryRows.values()]);}
  async searchMemories(query:string){const q=query.toLocaleLowerCase();return copy([...this.memoryRows.values()].filter(m=>m.enabled&&m.text.toLocaleLowerCase().includes(q)));}
  async createMemory(input:MemoryInput){const row:Memory={...copy(input),id:this.next()};this.memoryRows.set(row.id,row);return copy(row);}
  async updateMemory(identity:string,input:MemoryInput){if(!this.memoryRows.has(identity))throw Error('memory_not_found');const row:Memory={...copy(input),id:identity};this.memoryRows.set(identity,row);return copy(row);}
  async deleteMemory(identity:string,confirmed:boolean){if(!confirmed)throw Error('confirmation_required');if(!this.memoryRows.delete(identity))throw Error('memory_not_found');}
  async knowledgeDocuments():Promise<KnowledgeDocument[]>{return [];}
  async keywordKnowledge(_query:string):Promise<unknown[]>{return [];}
}
