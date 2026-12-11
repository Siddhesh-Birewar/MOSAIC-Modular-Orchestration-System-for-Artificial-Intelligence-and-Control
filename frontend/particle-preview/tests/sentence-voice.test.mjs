import {test} from 'node:test';
import assert from 'node:assert/strict';
import {VoiceSession,VoiceDeferredError} from '../lib/voice/session.ts';
import {joinAudio,summarizeAudio} from '../lib/voice/audio-diagnostics.ts';
import {encodeWav} from '../lib/voice/live-audio.ts';

const wait=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
const sentence=(sequence,text)=>({sequence,segment_id:`fixture:${sequence}`,text});
function ports(response,synthesis,playback){return {
  permission:{request:async()=>{throw Error('no microphone');}},
  capture:{record:async()=>{throw Error('no capture');},stop(){},cancel(){}},
  transcription:{transcribe:async()=>{throw Error('no STT');}},
  response:{generate:response},synthesis:{synthesize:synthesis},playback:{play:playback,stop(){}},
};}

test('first sentence plays before generation ends, ordered once, with playback-driven Speaking',async()=>{
  const first=wait(),order=[],phases=[];let generated=false;
  const session=new VoiceSession(ports(async(_,signal,emit)=>{
    await emit(sentence(1,'First sentence.'));await first.promise;
    await emit(sentence(2,'Second sentence.'));generated=true;return 'First sentence. Second sentence.';
  },async text=>{order.push('synth:'+text);return new Uint8Array([1]);},async(_,signal,started)=>{
    assert.equal(session.state.phase,'playback_ready');started();
    order.push('play');if(order.filter(v=>v==='play').length===1){assert.equal(generated,false);first.resolve();}
  }),s=>phases.push(s.phase));
  assert.equal((await session.respondText('Synthetic')).phase,'idle');
  assert.deepEqual(order,['synth:First sentence.','play','synth:Second sentence.','play']);
  assert.equal(phases.filter(v=>v==='speaking').length,2);
});

test('resource denial falls back after generation; no action or successful speech is repeated',async()=>{
  const attempted=wait(),calls=[];let generated=false,requests=0;
  const session=new VoiceSession(ports(async(_,signal,emit)=>{
    requests++;await emit(sentence(1,'First.'));await attempted.promise;await new Promise(setImmediate);
    await emit(sentence(2,'Second.'));generated=true;return 'First. Second.';
  },async text=>{calls.push([text,generated]);if(!generated){attempted.resolve();throw new VoiceDeferredError();}return new Uint8Array([1]);},async(_,signal,start)=>start()),()=>{});
  assert.equal((await session.respondText('Synthetic')).phase,'idle');assert.equal(requests,1);
  assert.deepEqual(calls,[['First.',false],['First. Second.',true]]);
});

test('cancellation discards queued sentences and suppresses late playback',async()=>{
  const started=wait(),late=wait(),spoken=[];let synths=0;
  const session=new VoiceSession(ports(async(_,signal,emit)=>{
    await emit(sentence(1,'One.'));await emit(sentence(2,'Two.'));return 'One. Two.';
  },async()=>{synths++;return new Uint8Array([1]);},async(_,signal,onStarted)=>{onStarted();started.resolve();await late.promise;}),s=>{if(s.phase==='speaking')spoken.push(s.phase);});
  const running=session.respondText('Synthetic');await started.promise;session.cancel();
  assert.equal((await running).phase,'cancelled');late.resolve();await new Promise(setImmediate);
  assert.equal(synths,1);assert.equal(spoken.length,1);
});

test('duplicate or out-of-order sentences fail without replay',async()=>{
  let plays=0;
  const session=new VoiceSession(ports(async(_,signal,emit)=>{await emit(sentence(2,'Out of order.'));return 'Out of order.';},async()=>new Uint8Array([1]),async(_,signal,start)=>{plays++;start();}),()=>{});
  assert.equal((await session.respondText('Synthetic')).phase,'error');assert.equal(plays,0);
});

test('replay audio combines PCM once in sentence order with bounded format validation',()=>{
  const a=encodeWav([new Float32Array(1600).fill(.1)],16000);
  const b=encodeWav([new Float32Array(3200).fill(.2)],16000);
  const merged=joinAudio([a,b]);assert.equal(summarizeAudio(merged).durationSeconds,.3);
  assert.equal(merged.byteLength,a.byteLength+b.byteLength-44);
  assert.deepEqual(merged.subarray(44,44+3200),a.subarray(44));
});

test('timing instrumentation carries only correlated IDs, stages and numbers',async()=>{
  const timings=[];
  const session=new VoiceSession(ports(async(_,signal,emit,onTiming)=>{
    onTiming('preflight',12);return 'Synthetic.';
  },async()=>new Uint8Array([1]),async(_,signal,start)=>start()),()=>{},
  {requestId:'synthetic-request',onTiming:event=>timings.push(event)});
  assert.equal((await session.respondText('Not present in diagnostics')).phase,'idle');
  assert.deepEqual(timings.map(v=>v.stage),['preflight','first_audio','first_playback','response_complete']);
  assert(timings.every(v=>v.requestId==='synthetic-request'&&Number.isFinite(v.durationMs)&&v.durationMs>=0));
  assert(!JSON.stringify(timings).includes('Not present in diagnostics'));
});
