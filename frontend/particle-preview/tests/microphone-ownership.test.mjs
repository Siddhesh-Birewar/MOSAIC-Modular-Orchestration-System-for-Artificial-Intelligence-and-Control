import {test} from 'node:test';
import assert from 'node:assert/strict';
import {allowManualMicrophone,blockOwnedMicrophones,configureMicrophoneTransport,ownedMicrophone,ownedMicrophonesReleased,stopOwnedMicrophone,watchMicrophoneInterruption} from '../lib/voice/microphone.ts';

test('lease precedes device activation, and only ended tracks permit release',async()=>{
 const previous=Object.getOwnPropertyDescriptor(globalThis,'navigator');const calls=[];
 const track={readyState:'live',stop(){this.readyState='ended';calls.push('stop');}};
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{mediaDevices:{getUserMedia:async()=>{calls.push('device');return {getTracks:()=>[track]};}}}});
 configureMicrophoneTransport(async(op,body)=>{calls.push(op);return op==='microphoneAcquire'?{id:crypto.randomUUID(),secret:'a'.repeat(64),session:body.session}:{released:true};});
 try{const stream=await ownedMicrophone('conversation',{});assert.deepEqual(calls,['microphoneAcquire','device']);stopOwnedMicrophone(stream);await Promise.resolve();assert.deepEqual(calls,['microphoneAcquire','device','stop','microphoneRelease']);}
 finally{Object.defineProperty(globalThis,'navigator',previous);configureMicrophoneTransport(null);}
});
test('contention prevents device activation and cancelled acquisition never opens input',async()=>{
 const previous=Object.getOwnPropertyDescriptor(globalThis,'navigator');let devices=0;
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{mediaDevices:{getUserMedia:async()=>{devices++;throw Error('unexpected');}}}});
 try{
  configureMicrophoneTransport(async()=>{throw Error('microphone_busy');});await assert.rejects(ownedMicrophone('dictation',{}),/microphone_busy/);assert.equal(devices,0);
  const controller=new AbortController();const calls=[];
  configureMicrophoneTransport(async(op,body)=>{calls.push(op);controller.abort();return {id:crypto.randomUUID(),secret:'a'.repeat(64),session:body.session};});
  await assert.rejects(ownedMicrophone('conversation',{},controller.signal),/cancelled/);assert.equal(devices,0);assert.deepEqual(calls,['microphoneAcquire','microphoneRelease']);
 }finally{Object.defineProperty(globalThis,'navigator',previous);configureMicrophoneTransport(null);}
});
test('unknown track cleanup never releases another recorder and missing authority fails closed',async()=>{
 const previous=Object.getOwnPropertyDescriptor(globalThis,'navigator');let releases=0;
 const track={readyState:'live',stop(){}};
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{mediaDevices:{getUserMedia:async()=>({getTracks:()=>[track]})}}});
 try{
  configureMicrophoneTransport(async(op,body)=>{if(op==='microphoneRelease')releases++;return {id:crypto.randomUUID(),secret:'a'.repeat(64),session:body.session};});
  const stream=await ownedMicrophone('conversation',{});stopOwnedMicrophone(stream);assert.equal(releases,0);
  configureMicrophoneTransport(null);await assert.rejects(ownedMicrophone('wake',{}),/microphone_authorization_unavailable/);
  track.readyState='ended';stopOwnedMicrophone(stream);await Promise.resolve();
 }finally{Object.defineProperty(globalThis,'navigator',previous);configureMicrophoneTransport(null);}
});

test('ended-track release acknowledgment can be retried without a new acquisition',async()=>{
 const {retryVerifiedMicrophoneCleanup}=await import('../lib/voice/microphone.ts');
 const previous=Object.getOwnPropertyDescriptor(globalThis,'navigator');let acquires=0,releases=0,fail=true;
 const track={readyState:'live',stop(){this.readyState='ended';}};
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{mediaDevices:{getUserMedia:async()=>({getTracks:()=>[track]})}}});
 configureMicrophoneTransport(async(op,body)=>{if(op==='microphoneAcquire'){acquires++;return {id:crypto.randomUUID(),secret:'a'.repeat(64),session:body.session};}releases++;if(fail)throw Error('lost acknowledgment');return {released:true};});
 try{const stream=await ownedMicrophone('conversation',{});stopOwnedMicrophone(stream);await new Promise(resolve=>setTimeout(resolve,0));configureMicrophoneTransport(async(op)=>{assert.equal(op,'microphoneRelease');releases++;return {released:true};});assert.equal(await retryVerifiedMicrophoneCleanup(),true);assert.equal(acquires,1);assert.equal(releases,2);}
 finally{Object.defineProperty(globalThis,'navigator',previous);configureMicrophoneTransport(null);}
});

test('master shutdown blocks rearm and ends a late browser stream before releasing its lease', async () => {
 const previous=Object.getOwnPropertyDescriptor(globalThis,'navigator');
 const calls=[];
 const track={readyState:'live',stop(){this.readyState='ended';calls.push('track ended');}};
 let finishOpening;
 let deviceRequested;
 const requested=new Promise(resolve=>{deviceRequested=resolve;});
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{mediaDevices:{
  getUserMedia(){return new Promise(resolve=>{finishOpening=resolve;deviceRequested();});},
 }}});
 configureMicrophoneTransport(async(op,body)=>{
  calls.push(op);
  return op==='microphoneAcquire'?{id:crypto.randomUUID(),secret:'a'.repeat(64),session:body.session}:{released:true};
 });
 try{
  const recording=ownedMicrophone('conversation',{});
  await requested;
  blockOwnedMicrophones();
  assert.equal(ownedMicrophonesReleased(),false);
  await assert.rejects(ownedMicrophone('wake',{}),/cancelled/);
  finishOpening({getTracks:()=>[track]});
  await assert.rejects(recording,/cancelled/);
  assert.deepEqual(calls,['microphoneAcquire','track ended','microphoneRelease']);
  assert.equal(ownedMicrophonesReleased(),true);
 }finally{
  allowManualMicrophone();
  Object.defineProperty(globalThis,'navigator',previous);
  configureMicrophoneTransport(null);
 }
});

test('track loss and WebKit audio interruptions notify once and cleanup removes stale callbacks', () => {
 const track=new EventTarget();
 track.readyState='live';
 const stream={getTracks:()=>[track]};
 const context=new EventTarget();
 context.state='running';
 let interruptions=0;
 const stop=watchMicrophoneInterruption(stream,context,()=>interruptions++);
 context.state='interrupted';
 context.dispatchEvent(new Event('statechange'));
 track.dispatchEvent(new Event('ended'));
 assert.equal(interruptions,1);
 stop();
 context.state='running';
 const detach=watchMicrophoneInterruption(stream,context,()=>interruptions++);
 detach();
 track.dispatchEvent(new Event('ended'));
 assert.equal(interruptions,1);
});
