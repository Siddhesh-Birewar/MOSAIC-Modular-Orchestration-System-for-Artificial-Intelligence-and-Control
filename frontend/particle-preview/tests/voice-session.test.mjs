import assert from 'node:assert/strict';
import { test } from 'node:test';
import { VoiceDeferredError, VoiceDisconnectedError, VoiceSession, voicePresence } from '../lib/voice/session.ts';

function fixture(overrides = {}) {
  const phases = [];
  const calls = { release:0, captureCancel:0, playbackStop:0, played:0, generated:0 };
  const ports = {
    permission:{ request:async () => 'granted' },
    capture:{ record:async () => ({wav:new Uint8Array([82,73,70,70]),release:()=>{calls.release++;}}), stop:()=>{},cancel:()=>{calls.captureCancel++;} },
    transcription:{ transcribe:async () => 'synthetic transcript' },
    response:{ generate:async () => {calls.generated++;return 'synthetic response';} },
    synthesis:{ synthesize:async () => new Uint8Array([82,73,70,70]) },
    playback:{ play:async (_wav,_signal,onStarted) => {onStarted();calls.played++;},stop:()=>{calls.playbackStop++;} },
    ...overrides,
  };
  return { session:new VoiceSession(ports, state=>phases.push(state.phase)),phases,calls,ports };
}

test('synthetic lifecycle maps to existing avatar and orb modes and releases capture', async () => {
  const {session,phases,calls} = fixture();
  assert.deepEqual(await session.run(),{phase:'idle',reason:null});
  assert.deepEqual(phases,['permission','listening','transcribing','thinking','synthesizing','playback_ready','speaking','idle']);
  assert.equal(calls.release,1);assert.equal(calls.played,1);
  assert.deepEqual(voicePresence({phase:'transcribing',reason:null}),
    {assistant:'thinking',avatar:'thinking',orb:'transcribing'});
  assert.deepEqual(voicePresence({phase:'speaking',reason:null}),
    {assistant:'speaking',avatar:'speaking',orb:'speaking'});
  assert.deepEqual(voicePresence({phase:'deferred',reason:'resource_deferred'}),
    {assistant:'idle',avatar:'idle',orb:'idle'});
});

test('denied permission never starts capture or model work', async () => {
  const {session,phases,calls} = fixture({permission:{request:async()=> 'denied'}});
  assert.deepEqual(await session.run(),{phase:'error',reason:'permission_denied'});
  assert.deepEqual(phases,['permission','error']);assert.equal(calls.generated,0);
});

test('resource deferral is terminal and does not retry synthesis', async () => {
  const {session,phases,calls} = fixture({response:{generate:async()=>{calls.generated++;throw new VoiceDeferredError();}}});
  assert.deepEqual(await session.run(),{phase:'deferred',reason:'resource_deferred'});
  assert.deepEqual(phases,['permission','listening','transcribing','thinking','deferred']);
  assert.equal(calls.generated,1);assert.equal(calls.played,0);assert.equal(calls.release,1);
});

test('synthesis deferral preserves an already completed answer and next turn can start', async () => {
  const answers=[];
  const f=fixture({synthesis:{synthesize:async()=>{throw new VoiceDeferredError();}}});
  const session=new VoiceSession(f.ports, state=>f.phases.push(state.phase), {onAnswer:value=>answers.push(value)});
  assert.deepEqual(await session.run(),{phase:'deferred',reason:'resource_deferred'});
  assert.deepEqual(answers,['synthetic response']);
  assert.equal(f.calls.played,0);
  assert.deepEqual(voicePresence(session.state),{assistant:'idle',avatar:'idle',orb:'idle'});
  assert.deepEqual(await session.respondText('synthetic command',false),{phase:'idle',reason:null});
  assert.equal(f.calls.generated,2);
});

test('failed tool response retains transcript and returns visual presence to standby', async () => {
  const transcripts=[];
  const f=fixture({response:{generate:async()=>{throw Error('tool_failed');}}});
  const session=new VoiceSession(f.ports, state=>f.phases.push(state.phase), {onTranscript:value=>transcripts.push(value)});
  assert.deepEqual(await session.run(),{phase:'error',reason:'adapter_error'});
  assert.deepEqual(transcripts,['synthetic transcript']);
  assert.deepEqual(voicePresence(session.state),{assistant:'idle',avatar:'idle',orb:'idle'});
  assert.equal(f.calls.played,0);
});

test('cancel during listening aborts ports and releases a late capture result', async () => {
  let finish;
  const {session,phases,calls} = fixture({capture:{record:()=>new Promise(resolve=>{finish=resolve;}),stop:()=>{},cancel:()=>{calls.captureCancel++;}}});
  const pending=session.run();
  await new Promise(resolve=>setImmediate(resolve));
  session.cancel();
  assert.deepEqual(await pending,{phase:'cancelled',reason:null});
  finish({wav:new Uint8Array([1]),release:()=>{calls.release++;}});
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(phases,['permission','listening','cancelled']);
  assert.equal(calls.captureCancel,1);assert.equal(calls.playbackStop,1);
  assert.equal(calls.release,1);assert.equal(calls.generated,0);
});

test('oversized audio and empty transcript are rejected before model work', async () => {
  const tooLarge=fixture({capture:{record:async()=>({wav:new Uint8Array(2*1024*1024+1),release:()=>{}}),stop:()=>{},cancel:()=>{}}});
  assert.deepEqual(await tooLarge.session.run(),{phase:'error',reason:'invalid_audio'});
  assert.equal(tooLarge.calls.generated,0);
  const empty=fixture({transcription:{transcribe:async()=> '  '}});
  assert.deepEqual(await empty.session.run(),{phase:'error',reason:'empty_transcript'});
  assert.equal(empty.calls.generated,0);assert.equal(empty.calls.release,1);
});

test('second run is refused while a session is active', async () => {
  let finish;
  const {session}=fixture({permission:{request:()=>new Promise(resolve=>{finish=resolve;})}});
  const pending=session.run();
  await assert.rejects(session.run(),/already active/);
  session.cancel();finish('denied');
  assert.equal((await pending).phase,'cancelled');
});

test('cancel during speaking stops playback and leaves a recoverable terminal state', async () => {
  let finish;
  const {session,phases,calls}=fixture({playback:{play:(_wav,_signal,onStarted)=>new Promise(resolve=>{onStarted();finish=resolve;}),stop:()=>{calls.playbackStop++;}}});
  const pending=session.run();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(session.state.phase,'speaking');
  session.cancel();
  assert.deepEqual(await pending,{phase:'cancelled',reason:null});
  finish();
  assert.equal(calls.playbackStop,1);assert.equal(calls.release,1);
  assert.deepEqual(phases.slice(-2),['speaking','cancelled']);
});

test('empty generated response never reaches synthesis or playback', async () => {
  const {session,phases,calls}=fixture({response:{generate:async()=> '  '}});
  assert.deepEqual(await session.run(),{phase:'error',reason:'empty_response'});
  assert.deepEqual(phases.slice(-2),['thinking','error']);
  assert.equal(calls.played,0);
});

test('speech text respects the existing backend 1000-character request bound', async () => {
  const {session,calls}=fixture({response:{generate:async()=> 'x'.repeat(1001)}});
  assert.deepEqual(await session.run(),{phase:'error',reason:'speech_text_too_long'});
  assert.equal(calls.played,0);
});

test('microphone text-only turn keeps canonical generation and omits synthesis/playback',async()=>{
 let synthesis=0;const f=fixture({synthesis:{synthesize:async()=>{synthesis++;return new Uint8Array([1]);}}});
 await f.session.run(false);assert.equal(f.calls.generated,1);assert.equal(synthesis,0);assert.equal(f.calls.played,0);assert.equal(f.session.state.phase,'idle');
});
test('read aloud uses one synthesis and no capture or inference; Speaking follows playback',async()=>{
 let synthesis=0;const f=fixture({synthesis:{synthesize:async()=>{synthesis++;return new Uint8Array([1]);}}});
 await f.session.speakText('Existing canonical answer.');assert.equal(f.calls.generated,0);assert.equal(synthesis,1);assert.equal(f.calls.played,1);
 assert.deepEqual(f.phases,['synthesizing','playback_ready','speaking','idle']);
});
test('cancelling read aloud suppresses late audio and does not replay inference',async()=>{
 let finish;const f=fixture({synthesis:{synthesize:()=>new Promise(resolve=>{finish=resolve;})}});
 const running=f.session.speakText('Existing answer.');f.session.cancel();await running;finish(new Uint8Array([1]));
 await new Promise(r=>setImmediate(r));assert.equal(f.calls.played,0);assert.equal(f.session.state.phase,'cancelled');
});

test('typed speech turn shares generation and playback while skip-speech avoids TTS',async()=>{
 const spoken=fixture();await spoken.session.respondText('Synthetic typed question');assert.equal(spoken.calls.generated,1);assert.equal(spoken.calls.played,1);assert.equal(spoken.calls.release,0);
 const silent=fixture();await silent.session.respondText('Synthetic typed question',false);assert.equal(silent.calls.generated,1);assert.equal(silent.calls.played,0);assert.equal(silent.session.state.phase,'idle');
});
test('typed turn cancellation during generation never reaches synthesis',async()=>{
 let finish,synth=0;const f=fixture({response:{generate:()=>new Promise(resolve=>{finish=resolve;})},synthesis:{synthesize:async()=>{synth++;return new Uint8Array([1]);}}});
 const work=f.session.respondText('Synthetic question');f.session.cancel();await work;finish('Late answer');await new Promise(r=>setImmediate(r));assert.equal(synth,0);assert.equal(f.session.state.phase,'cancelled');
});

test('a spoken stop request cancels the live turn before response generation', async () => {
  const {session,calls} = fixture({transcription:{transcribe:async()=> 'Stop listening.'}});
  assert.equal((await session.run()).phase,'cancelled');
  assert.equal(calls.release,1);
  assert.equal(calls.generated,0);
  assert.equal(calls.played,0);
});

test('master microphone commands release capture and bypass generation and playback', async () => {
  for (const command of [
    'Stop listening completely.', 'Turn off your microphone!',
    'Disable Hey MOSAIC', 'Stop wake detection.', 'Turn off voice detection?',
  ]) {
    const f=fixture({transcription:{transcribe:async()=>command}});
    let shutdowns=0;
    const session=new VoiceSession(f.ports,()=>{},{
      onMicrophoneOff:()=>{
        assert.equal(f.calls.release,1);
        shutdowns++;
      },
    });
    assert.equal((await session.run()).phase,'cancelled');
    assert.equal(shutdowns,1);
    assert.equal(f.calls.generated,0);
    assert.equal(f.calls.played,0);
  }
});

test('spoken English and Hindi privacy variants are matched only as whole commands', async () => {
  const {isVoiceStopCommand,isMicrophoneOffCommand}=await import('../lib/voice/session.ts');
  assert.equal(isVoiceStopCommand('Stop talking!'),true);
  assert.equal(isVoiceStopCommand('बोलना बंद करो।'),true);
  assert.equal(isMicrophoneOffCommand('Turn off the microphone.'),true);
  assert.equal(isMicrophoneOffCommand('माइक्रोफ़ोन बंद करो।'),true);
  assert.equal(isMicrophoneOffCommand('Explain when to turn off the microphone.'),false);
});
