import {configureMicrophoneTransport} from '../lib/voice/microphone.ts';
configureMicrophoneTransport(async(op,body)=>op==='microphoneAcquire'?{id:crypto.randomUUID(),secret:'f'.repeat(64),session:body.session}:{released:true});
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { WakeSession, wakeCommand } from '../lib/voice/wake.ts';
import { BrowserWakeCapture } from '../lib/voice/wake-audio.ts';

class CaptureFixture {
  constructor(chunks) { this.chunks=chunks; this.opened=0; this.closed=0; this.calls=0; }
  async open() { this.opened++; }
  async listen() { this.calls++; return this.chunks.shift()??null; }
  close() { this.closed++; }
}

test('only an exact leading Hey MOSAIC phrase dispatches a bounded command',()=>{
  assert.equal(wakeCommand('Hey MOSAIC, what is my battery?'),'what is my battery?');
  assert.equal(wakeCommand('hey, mosaic. Open Music'),'Open Music');
  assert.equal(wakeCommand('Hey Mosaic'),'');
  for(const text of ['Open Music','MOSAIC open Music','Hey Siri open Music','I heard hey mosaic today','Hey mosaics open Music'])
    assert.equal(wakeCommand(text),null);
  assert.equal(wakeCommand('Hey MOSAIC '+ 'x'.repeat(1001)),null);
});

test('non-wake speech never executes; one detected command closes capture and clears audio',async()=>{
  const first=new Uint8Array([1,2]),second=new Uint8Array([3,4]);
  const capture=new CaptureFixture([first,second]);
  const commands=[],states=[];
  const session=new WakeSession(capture,async wav=>wav===first?'ordinary speech':'Hey MOSAIC, available memory',
    value=>commands.push(value),status=>states.push(status));
  await session.arm();
  assert.deepEqual(commands,['available memory']);
  assert.equal(capture.opened,1);assert.equal(capture.calls,2);assert.ok(capture.closed>=1);
  assert.deepEqual([...first,...second],[0,0,0,0]);
  assert.ok(states.includes('checking')&&states.includes('detected'));
});

test('wake-only phrase uses the same microphone stream for a following command',async()=>{
  const first=new Uint8Array([1]),follow=new Uint8Array([2]);
  const capture=new CaptureFixture([first,follow]);const commands=[];
  await new WakeSession(capture,async wav=>wav===first?'Hey MOSAIC':'Create a note later',
    value=>commands.push(value),()=>{}).arm();
  assert.deepEqual(commands,['Create a note later']);
  assert.equal(capture.opened,1);assert.equal(capture.calls,2);
  assert.equal(first[0],0);assert.equal(follow[0],0);
});

test('resource deferral and cancellation close the microphone without submitting a command',async()=>{
  const deferredCapture=new CaptureFixture([new Uint8Array([8])]);const commands=[],states=[];
  await new WakeSession(deferredCapture,async()=>{throw Error('resource_deferred');},
    value=>commands.push(value),(status,reason)=>states.push([status,reason])).arm();
  assert.deepEqual(commands,[]);assert.ok(deferredCapture.closed>=1);
  assert.deepEqual(states.at(-1),['error','resource_deferred']);

  const wav=new Uint8Array([5]);const lateCapture=new CaptureFixture([wav]);
  let finish;const pending=new Promise(resolve=>{finish=resolve;});
  const session=new WakeSession(lateCapture,()=>pending,value=>commands.push(value),()=>{});
  const running=session.arm();
  await Promise.resolve();await Promise.resolve();
  session.stop();finish('Hey MOSAIC, open Music');
  await running;
  assert.deepEqual(commands,[]);assert.equal(wav[0],0);assert.ok(lateCapture.closed>=1);
});

test('browser wake capture keeps one stream, drops silence, and stops its track',async()=>{
  const oldNavigator=Object.getOwnPropertyDescriptor(globalThis,'navigator');
  const oldContext=globalThis.AudioContext;
  let stops=0,processor;const activity=[];
  const node=()=>({connect(){},disconnect(){}});
  class FakeContext {
    sampleRate=16000;
    state='running';
    destination=node();
    resume(){return Promise.resolve();}
    createMediaStreamSource(){return node();}
    createScriptProcessor(){processor={...node(),onaudioprocess:null};return processor;}
    createGain(){return {...node(),gain:{value:1}};}
    close(){return Promise.resolve();}
  }
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{mediaDevices:{getUserMedia:async()=>({getTracks:()=>[{stop(){stops++;}}]})}}});
  globalThis.AudioContext=FakeContext;
  const capture=new BrowserWakeCapture(stage=>activity.push(stage));const signal=new AbortController().signal;
  const feed=(value,count)=>{for(let n=0;n<count;n++)processor.onaudioprocess?.({inputBuffer:{getChannelData:()=>new Float32Array(2048).fill(value)}});};
  try {
    await capture.open(signal);
    const voiced=capture.listen(signal);
    feed(0,80); // More than ten seconds idle: keep listening on the same stream.
    feed(.04,4);feed(0,7);
    const wav=await voiced;assert.ok(wav&&wav.byteLength>44);
    assert.deepEqual(activity,['sampling','speech']);
    capture.close();assert.equal(stops,1);
  } finally {
    capture.close();
    if(oldNavigator)Object.defineProperty(globalThis,'navigator',oldNavigator);else delete globalThis.navigator;
    globalThis.AudioContext=oldContext;
  }
});

test('a suspended Web Audio context fails visibly before requesting microphone access',async()=>{
  const oldNavigator=Object.getOwnPropertyDescriptor(globalThis,'navigator');
  const oldContext=globalThis.AudioContext;
  let requests=0,closed=0;
  class SuspendedContext {
    state='suspended';
    resume(){return Promise.resolve();}
    close(){closed++;return Promise.resolve();}
  }
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{mediaDevices:{getUserMedia:async()=>{requests++;throw Error('unexpected');}}}});
  globalThis.AudioContext=SuspendedContext;
  try {
    await assert.rejects(new BrowserWakeCapture().open(new AbortController().signal),/wake_audio_inactive/);
    assert.equal(requests,0);assert.equal(closed,1);
  } finally {
    if(oldNavigator)Object.defineProperty(globalThis,'navigator',oldNavigator);else delete globalThis.navigator;
    globalThis.AudioContext=oldContext;
  }
});

test('a granted microphone with no Web Audio samples fails and releases its track',async()=>{
  const oldNavigator=Object.getOwnPropertyDescriptor(globalThis,'navigator');
  const oldContext=globalThis.AudioContext;
  let stops=0;
  const node=()=>({connect(){},disconnect(){}});
  class SilentContext {
    state='running';sampleRate=16000;destination=node();
    createMediaStreamSource(){return node();}
    createScriptProcessor(){return {...node(),onaudioprocess:null};}
    createGain(){return {...node(),gain:{value:1}};}
    close(){return Promise.resolve();}
  }
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{mediaDevices:{getUserMedia:async()=>({getTracks:()=>[{stop(){stops++;}}]})}}});
  globalThis.AudioContext=SilentContext;
  const capture=new BrowserWakeCapture();
  try {
    await capture.open(new AbortController().signal);
    await assert.rejects(capture.listen(new AbortController().signal),/wake_audio_inactive/);
    capture.close();assert.equal(stops,1);
  } finally {
    capture.close();
    if(oldNavigator)Object.defineProperty(globalThis,'navigator',oldNavigator);else delete globalThis.navigator;
    globalThis.AudioContext=oldContext;
  }
});

test('session acoustic filter accepts the enrolled prefix and rejects unrelated tones before transcription', async()=>{
  const {PhraseMatcher}=await import('../lib/voice/phrase-match.ts');
  const {encodeWav}=await import('../lib/voice/live-audio.ts');
  const wav=(frequencies)=>encodeWav([Float32Array.from({length:frequencies.length*4800},(_,i)=>
    .4*Math.sin(2*Math.PI*i*frequencies[Math.floor(i/4800)]/16000))],16000);
  const phrase=[500,1020,2250],filter=new PhraseMatcher();
  assert.equal(filter.accepts(wav(phrase)),false);
  filter.enroll(wav(phrase));filter.enroll(wav(phrase));
  const rejected=wav([5300,4500,3800]),candidate=wav([...phrase,260]);
  assert.equal(filter.accepts(rejected),false);
  assert.equal(filter.accepts(candidate),true);
  const calls=[];
  await new WakeSession(new CaptureFixture([rejected,candidate]),async audio=>{
    calls.push(audio===candidate);return 'Hey Mosaic, available memory';
  },()=>{},()=>{},audio=>filter.accepts(audio)).arm();
  assert.deepEqual(calls,[true]);filter.forget();assert.equal(filter.count,0);
});

test('Stop during follow-up transcription suppresses a late command',async()=>{
  const capture=new CaptureFixture([new Uint8Array([1]),new Uint8Array([2])]);
  const commands=[];
  const session=new WakeSession(capture,async wav=>{
    if(wav[0]===1)return 'Hey MOSAIC';
    session.stop();
    return 'Open Music';
  },command=>commands.push(command),()=>{});
  await session.arm();
  assert.deepEqual(commands,[]);
});
