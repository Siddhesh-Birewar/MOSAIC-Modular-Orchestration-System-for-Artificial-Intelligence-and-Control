import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const dashboard=readFileSync(new URL('../components/mosaic-dashboard.tsx',import.meta.url),'utf8');
const focus=readFileSync(new URL('../components/chat/focus-conversation.tsx',import.meta.url),'utf8');
const segment=(start,end)=>dashboard.slice(dashboard.indexOf(start),dashboard.indexOf(end));

test('text and microphone execution leave Focus presentation and prior workspace untouched',()=>{
  const submit=segment('function submitMessage(', 'function handleComposerKeyDown(');
  const microphone=segment('async function toggleMicrophone(', 'function showNotice(');
  for (const operation of [submit,microphone]) {
    assert.ok(operation.length>100);
    assert.doesNotMatch(operation,/setMode\(|setActiveSection\(/);
  }
  assert.match(submit,/mode === 'overview' && !native\.floating\) selectSection\('chat'\)/);
  assert.match(submit,/voiceLive\.sendText\(text\)/);
  assert.match(submit,/chat\.send\(text\)/);
  assert.match(microphone,/voiceLive\.start\(\)/);
  assert.match(dashboard,/function returnFromFocus\(\)[\s\S]*?setMode\(activeSection === 'overview'/);
});

test('Focus shows shared responses, resource errors, approvals and cancellation controls',()=>{
  assert.match(dashboard,/mode === 'focus' && <FocusScreen/);
  assert.match(dashboard,/<FocusConversation voice=\{voice\}/);
  assert.match(focus,/useChat\(\)/);
  assert.match(focus,/visibleMessages\(chat\.messages\)/);
  assert.match(focus,/chat\.decideAction\(true\)/);
  assert.match(focus,/chat\.decideAction\(false\)/);
  assert.match(focus,/chat\.stop/);
  assert.match(focus,/voice\?\.cancel\(\)/);
  assert.match(focus,/playbackReady && <button[^>]+voice\?\.speakResponse/);
  assert.match(focus,/matchingDecision\.shortfall_bytes/);
  assert.match(focus,/onRestoreDraft\(chat\.draft!/);
});

test('orb drag grip is separate from Listen and waits for movement',()=>{
  const floating=readFileSync(new URL('../components/floating-assistant.tsx',import.meta.url),'utf8');
  assert.match(floating,/<FloatingDragGrip\s*\/>/);
  const grip=floating.slice(floating.indexOf('function FloatingDragGrip('));
  assert.match(grip,/Math\.hypot\(event\.screenX-active\.x,event\.screenY-active\.y\)<7/);
  assert.match(grip,/nativeDragControl\('start'/);
  assert.match(grip,/nativeDragControl\('move'/);
  assert.match(grip,/nativeDragControl\('end'/);
  assert.doesNotMatch(grip,/voice(?:Live)?\.start\(|nativeControl\('listen'/);
});
