import {configureMicrophoneTransport} from '../lib/voice/microphone.ts';
configureMicrophoneTransport(async(op,body)=>op==='microphoneAcquire'?{id:crypto.randomUUID(),secret:'f'.repeat(64),session:body.session}:{released:true});
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LongDictation } from '../lib/voice/dictation.ts';

function browserFixture(sampleRate=16000){
  const navigatorBefore=Object.getOwnPropertyDescriptor(globalThis,'navigator');
  const contextBefore=globalThis.AudioContext;
  let processor,stops=0;
  const node=()=>({connect(){},disconnect(){}});
  class Context extends EventTarget {
    sampleRate;state='running';destination=node();
    constructor(){super();this.sampleRate=sampleRate;}
    createMediaStreamSource(){return node();}
    createScriptProcessor(){processor={...node(),onaudioprocess:null};return processor;}
    createGain(){return {...node(),gain:{value:1}};}
    close(){return Promise.resolve();}
  }
  const track=new EventTarget();
  track.readyState='live';
  track.stop=()=>{stops++;track.readyState='ended';};
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{mediaDevices:{getUserMedia:async()=>({getTracks:()=>[track]})}}});
  globalThis.AudioContext=Context;
  return {feed(value=0.04){processor.onaudioprocess?.({inputBuffer:{getChannelData:()=>new Float32Array(2048).fill(value)}});},
    interrupt:()=>track.dispatchEvent(new Event('ended')),stops:()=>stops,restore(){if(navigatorBefore)Object.defineProperty(globalThis,'navigator',navigatorBefore);else delete globalThis.navigator;globalThis.AudioContext=contextBefore;}};
}

test('five-minute dictation sends bounded local WAV chunks and opens a reviewable transcript',async()=>{
  const browser=browserFixture();const sizes=[],reviews=[];
  const dictation=new LongDictation(async wav=>{sizes.push(wav.byteLength);return 'synthetic segment';},()=>{},text=>reviews.push(text));
  try{
    await dictation.start();
    for(let part=0;part<15;part++){
      for(let frame=0;frame<157;frame++)browser.feed();
      await new Promise(resolve=>setImmediate(resolve));
      if(dictation.state.phase==='completed')break;
    }
    if(dictation.state.phase==='recording')await dictation.finish();
    assert.equal(dictation.state.phase,'completed');
    assert.ok(sizes.length>=14&&sizes.length<=16);
    assert.ok(sizes.every(size=>size>44&&size<2*1024*1024));
    assert.equal(reviews.length,1);
    assert.equal(browser.stops(),1);
  }finally{dictation.cancel();browser.restore();}
});

test('high sample rate audio is chunked below the existing 2 MB voice limit',async()=>{
  const browser=browserFixture(96000),sizes=[];
  const dictation=new LongDictation(async wav=>{sizes.push(wav.byteLength);return 'synthetic';},()=>{},()=>{});
  try{
    await dictation.start();
    for(let frame=0;frame<450;frame++)browser.feed();
    await dictation.finish();
    assert.equal(dictation.state.phase,'completed');
    assert.ok(sizes.length>=1);
    assert.ok(sizes.every(size=>size<2_000_000));
  }finally{dictation.cancel();browser.restore();}
});

test('cancel stops capture and ignores late transcription while preserving completed text',async()=>{
  const browser=browserFixture();let release,reviewed=false;
  const delayed=new Promise(resolve=>{release=resolve;});
  const dictation=new LongDictation(()=>delayed,()=>{},()=>{reviewed=true;});
  try{
    await dictation.start();
    for(let frame=0;frame<157;frame++)browser.feed();
    dictation.cancel();release('late private text');
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(dictation.state.phase,'cancelled');assert.equal(dictation.state.transcript,'');
    assert.equal(reviewed,false);assert.equal(browser.stops(),1);
  }finally{dictation.cancel();browser.restore();}
});

test('pause stops adding audio and resource deferral preserves completed transcript',async()=>{
  const browser=browserFixture();let calls=0;
  const dictation=new LongDictation(async()=>{calls++;if(calls===2)throw Error('resource_deferred');return 'first synthetic segment';},()=>{},()=>{});
  try{
    await dictation.start();
    for(let frame=0;frame<157;frame++)browser.feed();
    await new Promise(resolve=>setImmediate(resolve));
    dictation.pause();const seconds=dictation.state.seconds;
    for(let frame=0;frame<20;frame++)browser.feed();
    assert.equal(dictation.state.seconds,seconds);
    dictation.resume();
    for(let frame=0;frame<157;frame++)browser.feed();
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(dictation.state.phase,'error');
    assert.equal(dictation.state.reason,'resource_deferred');
    assert.equal(dictation.state.transcript,'first synthetic segment');
    assert.equal(browser.stops(),1);
  }finally{dictation.cancel();browser.restore();}
});

test('a lost device releases dictation and preserves completed text without reopening',async()=>{
  const browser=browserFixture();
  const dictation=new LongDictation(async()=> 'completed segment',()=>{},()=>{});
  try{
    await dictation.start();
    for(let frame=0;frame<157;frame++)browser.feed();
    await new Promise(resolve=>setImmediate(resolve));
    browser.interrupt();
    assert.equal(dictation.state.reason,'microphone_interrupted');
    assert.equal(dictation.state.transcript,'completed segment');
    assert.equal(browser.stops(),1);
    browser.interrupt();
    assert.equal(browser.stops(),1);
  }finally{dictation.cancel();browser.restore();}
});
