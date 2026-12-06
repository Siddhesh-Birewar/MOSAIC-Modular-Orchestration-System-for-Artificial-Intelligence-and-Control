import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createVoiceFixture } from '../lib/voice/fixture.ts';
import { VoiceSession } from '../lib/voice/session.ts';

const flush = () => new Promise(resolve=>setImmediate(resolve));

test('fixture advances only on explicit actions; speaking follows playback-start event', async () => {
  const fixture=createVoiceFixture('success');const phases=[];const seen={};
  const session=new VoiceSession(fixture.ports,state=>phases.push(state.phase),
    {onTranscript:text=>{seen.transcript=text;},onAnswer:text=>{seen.answer=text;}});
  const pending=session.run();await flush();
  assert.equal(session.state.phase,'listening');
  session.stopListening();await flush();assert.equal(session.state.phase,'transcribing');
  fixture.finishTranscription();await flush();assert.equal(session.state.phase,'thinking');
  assert.match(seen.transcript,/Synthetic transcript/);
  fixture.finishThinking();await flush();assert.equal(session.state.phase,'synthesizing');
  assert.match(seen.answer,/Synthetic response/);
  fixture.finishSynthesis();await flush();assert.equal(session.state.phase,'playback_ready');
  assert.equal(phases.includes('speaking'),false);
  fixture.startPlayback();assert.equal(session.state.phase,'speaking');
  fixture.finishPlayback();assert.deepEqual(await pending,{phase:'idle',reason:null});
  assert.deepEqual(phases,['permission','listening','transcribing','thinking','synthesizing','playback_ready','speaking','idle']);
});

test('late fixture playback start cannot switch a cancelled avatar to speaking', async () => {
  const fixture=createVoiceFixture('success');const phases=[];
  const session=new VoiceSession(fixture.ports,state=>phases.push(state.phase));
  const pending=session.run();await flush();session.stopListening();await flush();
  fixture.finishTranscription();await flush();fixture.finishThinking();await flush();
  fixture.finishSynthesis();await flush();assert.equal(session.state.phase,'playback_ready');
  session.cancel();assert.equal((await pending).phase,'cancelled');
  fixture.startPlayback();fixture.finishPlayback();await flush();
  assert.equal(phases.includes('speaking'),false);
});

test('fixture errors and recovery require a new explicit run', async () => {
  const blocked=createVoiceFixture('resource_deferred');
  const first=new VoiceSession(blocked.ports,()=>{});const p=first.run();await flush();first.stopListening();await flush();
  blocked.finishTranscription();await flush();blocked.finishThinking();
  assert.deepEqual(await p,{phase:'deferred',reason:'resource_deferred'});
  const offline=createVoiceFixture('disconnected');
  const second=new VoiceSession(offline.ports,()=>{});const q=second.run();await flush();second.stopListening();await flush();
  offline.finishTranscription();await flush();offline.finishThinking();
  assert.deepEqual(await q,{phase:'disconnected',reason:'disconnected'});
  const recovered=createVoiceFixture('success');
  const third=new VoiceSession(recovered.ports,()=>{});const r=third.run();await flush();
  assert.equal(third.state.phase,'listening');third.cancel();assert.equal((await r).phase,'cancelled');
});
