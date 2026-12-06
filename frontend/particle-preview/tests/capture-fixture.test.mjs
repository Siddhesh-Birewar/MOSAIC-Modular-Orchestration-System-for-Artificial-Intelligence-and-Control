import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CaptureFixture } from '../lib/capture/fixture.ts';
import { CAPTURE_HTTP_ROUTES, EMPTY_CAPTURE, decodeCaptureSnapshot,
  projectCaptureEvent, projectCaptureSnapshot } from '../lib/capture/integration.ts';

test('fixture control responses are pending until worker acknowledgment', async () => {
  const fixture=new CaptureFixture();
  let view=projectCaptureSnapshot(EMPTY_CAPTURE,decodeCaptureSnapshot(await fixture.start()));
  assert.equal(view.state,'starting');
  fixture.acknowledge();
  for (const event of (await fixture.eventsAfter(view.lastSequence)).events) view=projectCaptureEvent(view,event);
  assert.equal(view.state,'recording');
  fixture.advance(3);assert.equal((await fixture.snapshot()).captured_frames,48000);
  view=projectCaptureSnapshot(view,decodeCaptureSnapshot(await fixture.pause()));
  assert.equal(view.state,'pausing');
  fixture.acknowledge();assert.equal((await fixture.snapshot()).state,'paused');
  fixture.advance(2);assert.equal((await fixture.snapshot()).captured_frames,48000);
  await fixture.resume();fixture.acknowledge();fixture.advance(1);
  assert.equal((await fixture.snapshot()).captured_frames,64000);
  await fixture.stop();assert.equal((await fixture.snapshot()).state,'stopping');
  fixture.acknowledge();assert.equal((await fixture.snapshot()).state,'draining');
  fixture.acknowledge();assert.equal((await fixture.snapshot()).state,'completed');
  assert.equal((await fixture.snapshot()).audio_coverage_complete,true);
  assert.equal((await fixture.snapshot()).linguistic_completeness,'unverified');
  await assert.rejects(fixture.resume(),/capture_invalid_transition/);
});

test('raw transcript stays in an explicit checkpoint read, not in state events', async () => {
  const fixture=new CaptureFixture();await fixture.start();fixture.acknowledge();fixture.advance(2);
  const row=fixture.addSyntheticCheckpoint();
  assert.equal(row.source_id,'C0001');
  const events=(await fixture.eventsAfter(0)).events;
  assert.equal(JSON.stringify(events).includes(row.text),false);
  assert.equal((await fixture.readRawCheckpoint('C0001')).review_required,true);
  assert.equal(events.find(event=>event.kind==='transcript_checkpoint').data.chunk,1);
  await assert.rejects(fixture.readRawCheckpoint('C9999'),/capture_checkpoint_missing/);
});

test('cancel is terminal, old events and duplicate sequences cannot revive a session', async () => {
  const fixture=new CaptureFixture();const started=await fixture.start();fixture.acknowledge();
  let view=projectCaptureSnapshot(EMPTY_CAPTURE,started);
  for (const event of (await fixture.eventsAfter(view.lastSequence)).events) view=projectCaptureEvent(view,event);
  await fixture.cancel();fixture.acknowledge();
  for (const event of (await fixture.eventsAfter(view.lastSequence)).events) view=projectCaptureEvent(view,event);
  assert.equal(view.state,'cancelled');
  const latest=view.lastSequence;
  const old={version:1,session_id:view.sessionId,sequence:latest,kind:'state',elapsed_seconds:0,data:{state:'recording'}};
  assert.equal(projectCaptureEvent(view,old),view);
  assert.equal(projectCaptureEvent(view,{...old,session_id:'other',sequence:latest+1}),view);
  assert.equal(projectCaptureEvent(view,{...old,sequence:latest+1}),view);
  assert.equal(projectCaptureSnapshot(view,{...started,last_event_sequence:1}),view);
  assert.equal(projectCaptureSnapshot(view,{...started,state:'recording',last_event_sequence:latest+1}),view);
  await assert.rejects(fixture.stop(),/capture_invalid_transition/);
  const unstarted=new CaptureFixture();
  assert.equal((await unstarted.cancel()).state,'cancelled');
});

test('adapter keeps only reviewed Capture HTTP routes, never session controls', () => {
  assert.equal(CAPTURE_HTTP_ROUTES.format,'/capture/format');
  assert.equal(CAPTURE_HTTP_ROUTES.importNote,'/library/capture-imports');
  assert.equal(CAPTURE_HTTP_ROUTES.noteRevisions('abc'),'/library/notes/abc/revisions');
  assert.equal(CAPTURE_HTTP_ROUTES.noteExport('abc'),'/library/notes/abc/export');
  assert.equal(Object.hasOwn(CAPTURE_HTTP_ROUTES,'start'),false);
  assert.equal(Object.hasOwn(CAPTURE_HTTP_ROUTES,'pause'),false);
});

test('invalid or future snapshots do not become trusted UI state', () => {
  assert.throws(()=>decodeCaptureSnapshot({version:2,session_id:'x'}));
  assert.throws(()=>decodeCaptureSnapshot({version:1,session_id:'x',state:'recording',
    captured_frames:-1,transcribed_through_frame:0,chunks:0,pending_chunks:0,
    last_event_sequence:1,audio_coverage_complete:false,worker_reaped:false,
    linguistic_completeness:'unverified',category:null}));
});
