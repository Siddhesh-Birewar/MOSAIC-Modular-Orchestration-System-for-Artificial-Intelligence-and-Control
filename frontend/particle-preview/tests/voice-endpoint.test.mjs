import test from 'node:test';import assert from 'node:assert/strict';
import {SpeechEndpoint} from '../lib/voice/endpoint.ts';
const block=amp=>new Float32Array(1600).fill(amp);
function feed(d,n,amp){let last;for(let i=0;i<n;i++)last=d.step(block(amp),16000);return last;}
test('sustained speech followed by bounded silence ends once',()=>{const d=new SpeechEndpoint();assert.equal(feed(d,8,0.05),'continue');assert.equal(feed(d,11,0),'speech_end');assert.equal(feed(d,3,0.1),'speech_end');});
test('silence and short accidental bursts never become submitted speech',()=>{assert.equal(feed(new SpeechEndpoint(),80,0),'no_speech');const d=new SpeechEndpoint();feed(d,1,0.1);assert.equal(feed(d,79,0),'no_speech');});
test('maximum duration bounds continuous speech; silence interval is configurable',()=>{const d=new SpeechEndpoint();assert.equal(feed(d,300,0.05),'maximum');const slow=new SpeechEndpoint({silenceMs:2000});feed(slow,10,0.05);assert.equal(feed(slow,11,0),'continue');assert.equal(feed(slow,9,0),'speech_end');});
test('invalid endpoint settings are rejected',()=>{assert.throws(()=>new SpeechEndpoint({maxMs:60000}));assert.throws(()=>new SpeechEndpoint({silenceMs:0}));});
