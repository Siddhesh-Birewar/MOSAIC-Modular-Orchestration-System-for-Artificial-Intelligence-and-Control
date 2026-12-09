import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ProductivityFixture } from '../lib/productivity/fixture.ts';
import { plan } from '../lib/productivity/operations.ts';
import { dueAtUtc, dueDateInput } from '../lib/productivity/task-date.ts';

const uid='00000000-0000-4000-8000-000000000001';
const request=(op,more={})=>({op,requestId:uid,...more});
const input={title:'Synthetic plan',content:'A disposable note about review.',category:null,subject_id:null,tags:['local'],archived:false};

test('route planner enumerates only supported non-inference productivity operations',()=>{
  assert.deepEqual(plan(request('notes',{query:'review'})),{path:'/library/notes?q=review',method:'GET',mutation:false,markdown:false});
  assert.equal(plan(request('notes',{archived:true})).path,'/library/notes?archived=true');
  assert.equal(plan(request('notes',{query:'review',archived:true})).path,'/library/notes?q=review&archived=true');
  assert.throws(()=>plan(request('notes',{archived:'true'})),/invalid_data/);
  assert.throws(()=>plan(request('tasks',{archived:true})),/invalid_data/);
  assert.deepEqual(plan(request('createTask',{data:{title:'Synthetic task',description:'',note_id:null,priority:'normal'}})).payload,
    {title:'Synthetic task',description:'',note_id:null,origin:'manual',priority:'normal',due_at:null,remind_at:null});
  assert.equal(plan(request('createTask',{data:{title:'Synthetic task',description:'',note_id:null,priority:'normal',due_at:'2030-01-01T09:30:00.000Z'}})).payload.due_at,'2030-01-01T09:30:00.000Z');
  assert.throws(()=>plan(request('createTask',{data:{title:'Synthetic task',description:'',note_id:null,priority:'normal',due_at:'2030-01-01T09:30:00'}})),/invalid_data/);
  assert.throws(()=>plan(request('createTask',{data:{title:'Synthetic task',description:'',note_id:null,priority:'normal',remind_at:'2030-01-01T09:30:00Z'}})),/invalid_data/);
  const keyword=plan(request('keywordKnowledge',{query:'review'}));
  assert.equal(keyword.payload.mode,'keyword');assert.equal(keyword.mutation,false);
  assert.throws(()=>plan(request('semanticKnowledge',{query:'review'})),/unsupported_operation/);
  assert.throws(()=>plan(request('deleteMemory',{id:uid})),/confirmation_required/);
  assert.throws(()=>plan(request('createTask',{data:{title:'x',description:'',note_id:null,priority:'normal',origin:'ai_proposal'}})),/invalid_data/);
  assert.throws(()=>plan(request('notes',{path:'/secrets'})),/invalid_data/);
});

test('manual due dates round-trip in local time and never create a reminder',async()=>{
  const local='2030-01-15T09:30';
  const due=dueAtUtc(local);
  assert.equal(dueDateInput(due),local);
  assert.equal(dueAtUtc(''),null);
  assert.throws(()=>dueAtUtc('2030-02-30T09:30'),/invalid_due_date/);
  const fixture=new ProductivityFixture();
  const created=await fixture.createTask({title:'Synthetic due task',description:'',note_id:null,priority:'normal',due_at:due});
  assert.equal(created.due_at,due);assert.equal(created.reminder_state,'inactive');
  const edited=await fixture.updateTask(created.id,{title:'Synthetic due task',description:'',note_id:null,priority:'normal',due_at:null},created.revision);
  assert.equal(edited.due_at,null);assert.equal(edited.reminder_state,'inactive');
});

test('disposable notes support manual create, keyword search, revision conflicts, archive and export',async()=>{
  const fixture=new ProductivityFixture();assert.deepEqual(await fixture.notes(),[]);
  const created=await fixture.createNote(input);assert.equal(created.revision,1);
  assert.equal((await fixture.notes('disposable')).length,1);
  const updated=await fixture.updateNote(created.id,{...input,content:'Second synthetic revision.'},1);
  assert.equal(updated.revision,2);assert.equal((await fixture.revisions(created.id)).length,2);
  await assert.rejects(fixture.updateNote(created.id,input,1),/note_revision_changed/);
  assert.match(await fixture.exportNote(created.id),/Second synthetic revision/);
  const archived=await fixture.archiveNote(created.id,2,true);assert.deepEqual(await fixture.notes(),[]);
  assert.deepEqual((await fixture.notes('synthetic',true)).map(row=>row.id),[created.id]);
  await fixture.archiveNote(created.id,archived.revision,false);
  assert.deepEqual(await fixture.notes('',true),[]);
  assert.deepEqual((await fixture.notes()).map(row=>row.id),[created.id]);
});

test('manual tasks and memories have separate approval and deletion boundaries',async()=>{
  const fixture=new ProductivityFixture();
  const task=await fixture.createTask({title:'Synthetic task',description:'Fixture only',note_id:null,priority:'normal'});
  assert.equal(task.origin,'manual');assert.equal(task.reminder_state,'inactive');
  const edited=await fixture.updateTask(task.id,{title:'Edited task',description:'Fixture only',note_id:null,priority:'high'},1);
  assert.equal((await fixture.completeTask(task.id,edited.revision)).state,'completed');
  const memory=await fixture.createMemory({text:'Synthetic memory',category:null,source:'manual',enabled:true,importance:null});
  assert.equal((await fixture.searchMemories('synthetic')).length,1);
  await assert.rejects(fixture.deleteMemory(memory.id,false),/confirmation_required/);
  assert.equal((await fixture.memories()).length,1);
  await fixture.deleteMemory(memory.id,true);assert.deepEqual(await fixture.memories(),[]);
  assert.deepEqual(await fixture.knowledgeDocuments(),[]);
});
