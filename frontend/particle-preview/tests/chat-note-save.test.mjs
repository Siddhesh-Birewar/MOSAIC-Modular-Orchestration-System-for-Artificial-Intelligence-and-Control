import assert from 'node:assert/strict';
import { test } from 'node:test';
import { saveAssistantAnswer } from '../lib/chat/save-note.ts';

test('a completed chat summary is saved only with a separate productivity grant',async()=>{
  let writes=0;
  const locked={status:async()=>({unlocked:false,storage:'persistent'}),createNote:async()=>{writes++;}};
  await assert.rejects(saveAssistantAnswer(locked,'Summary','Synthetic answer'),/productivity_locked/);
  assert.equal(writes,0);
  const saved=[];
  const allowed={status:async()=>({unlocked:true,storage:'persistent'}),createNote:async input=>{saved.push(input);}};
  assert.equal(await saveAssistantAnswer(allowed,'  Voice summary  ','  Synthetic answer.  '),'persistent');
  assert.deepEqual(saved,[{title:'Voice summary',content:'Synthetic answer.',category:'Summary',subject_id:null,tags:['summary'],archived:false}]);
  assert.equal(writes,0);
});

test('an empty or oversized answer never becomes a note',async()=>{
  let calls=0;
  const client={status:async()=>{calls++;return {unlocked:true,storage:'persistent'};},createNote:async()=>{calls++;}};
  for(const [title,content] of [['','Synthetic'],['Summary',''],['x'.repeat(201),'Synthetic'],['Summary','x'.repeat(50001)]])
    await assert.rejects(saveAssistantAnswer(client,title,content),/invalid_note/);
  assert.equal(calls,0);
});
