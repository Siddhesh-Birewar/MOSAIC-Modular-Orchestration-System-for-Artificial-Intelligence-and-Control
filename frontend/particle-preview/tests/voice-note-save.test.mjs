import assert from 'node:assert/strict';
import {test} from 'node:test';
import {requestsVoiceNote,saveSpokenNote,finishSpokenNote} from '../lib/voice/note-save.ts';
import {ProductivityFixture} from '../lib/productivity/fixture.ts';

test('only an explicit spoken note request is eligible for automatic saving',()=>{
  for(const text of ['Make short notes about local models','MOSAIC, make short notes about local models','Please create a note about our plan','Can you make some short notes about the plan?','Could you please write me a summary of the meeting','I need short notes about the plan','Summarize this and save it to my notes'])
    assert.equal(requestsVoiceNote(text),true,text);
  for(const text of ['How do I make notes?','Tell me about notes','Available memory','Open Notes','Save this in Notes'])
    assert.equal(requestsVoiceNote(text),false,text);
});

test('the spoken success line appears only after a verified write',async()=>{
  const signal=new AbortController().signal;
  const success={status:async()=>({unlocked:true,storage:'persistent'}),createNote:async()=>({id:'synthetic-note-id'})};
  const saved=await finishSpokenNote(success,'Make short notes about local models','Synthetic draft.',signal);
  assert.equal(saved.status,'saved');assert.match(saved.reply,/Saved to Notes on this Mac/);
  const failure={status:async()=>({unlocked:false,storage:'persistent'}),createNote:async()=>{throw Error('must not write');}};
  const failed=await finishSpokenNote(failure,'Make short notes about local models','Synthetic draft.',signal);
  assert.equal(failed.status,'failed');assert.match(failed.reply,/could not save it to Notes/);
  assert.doesNotMatch(failed.reply,/Saved to Notes on this Mac/);
  const ordinary=await finishSpokenNote(success,'Available memory','Synthetic answer.',signal);
  assert.deepEqual(ordinary,{status:'not_requested',reply:'Synthetic answer.'});
});

test('a spoken note appears in the Notes collection after the save receipt',async()=>{
  const fixture=new ProductivityFixture();
  const client={status:async()=>({unlocked:true,storage:'disposable'}),createNote:input=>fixture.createNote(input)};
  const result=await finishSpokenNote(client,'Make a note about our plan','Synthetic note text.',new AbortController().signal);
  assert.equal(result.status,'saved');
  const rows=await fixture.notes();
  assert.equal(rows.length,1);
  assert.equal(rows[0].content,'Synthetic note text.');
  assert.equal(rows[0].title,'Voice note');
});

test('an interrupted write has an uncertain outcome and is never retried automatically',async()=>{
  const controller=new AbortController();let writes=0;
  const client={status:async()=>({unlocked:true,storage:'persistent'}),createNote:async()=>{writes++;controller.abort();throw Error('connection_closed');}};
  const result=await finishSpokenNote(client,'Create a note about this','Synthetic draft.',controller.signal);
  assert.equal(result.status,'uncertain');assert.match(result.reply,/Check Notes before trying again/);assert.equal(writes,1);
});

test('spoken note gets a verified private write receipt before success',async()=>{
  const writes=[];
  const client={status:async()=>({unlocked:true,storage:'persistent'}),createNote:async input=>{writes.push(input);return {id:'synthetic-note-id'};}};
  assert.deepEqual(await saveSpokenNote(client,'Make short notes about the plan','  Synthetic response.  '),{id:'synthetic-note-id',storage:'persistent',title:'Voice note'});
  assert.deepEqual(writes,[{title:'Voice note',content:'Synthetic response.',category:'Voice',subject_id:null,tags:['voice'],archived:false}]);
});

test('locked collection, unsupported intent and missing receipt cannot claim saved',async()=>{
  let writes=0;
  const locked={status:async()=>({unlocked:false,storage:'persistent'}),createNote:async()=>{writes++;}};
  await assert.rejects(saveSpokenNote(locked,'Make a note about this','Synthetic answer'),/productivity_locked/);
  await assert.rejects(saveSpokenNote(locked,'What is a note?','Synthetic answer'),/note_intent_required/);
  assert.equal(writes,0);
  const noReceipt={status:async()=>({unlocked:true,storage:'persistent'}),createNote:async()=>({})};
  await assert.rejects(saveSpokenNote(noReceipt,'Create a note about this','Synthetic answer'),/note_receipt_missing/);
  const uncertain=await finishSpokenNote(noReceipt,'Create a note about this','Synthetic answer',new AbortController().signal);
  assert.equal(uncertain.status,'uncertain');
});

test('Stop during Notes authorization cannot start a subsequent write',async()=>{
  const controller=new AbortController();let writes=0;
  const client={status:async()=>{controller.abort();return {unlocked:true,storage:'persistent'};},createNote:async()=>{writes++;return {id:'should-not-write'};}};
  const result=await finishSpokenNote(client,'Make a note about this','Synthetic draft.',controller.signal,'synthetic-request');
  assert.equal(result.status,'uncertain');assert.equal(writes,0);
});
