import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_APPEARANCE, readWorkspaceAppearance } from '../lib/workspace-appearance.ts';

test('workspace appearance round-trips all the owner-controlled visual settings', () => {
  const settings = { ambient: false, blur: 'diffuse', glass: 'clear', accent: 'silver' };
  assert.deepEqual(readWorkspaceAppearance(JSON.stringify(settings)), settings);
});

test('stored appearance uses defaults for corrupt values and retains valid choices', () => {
  assert.deepEqual(readWorkspaceAppearance('{'), DEFAULT_APPEARANCE);
  assert.deepEqual(readWorkspaceAppearance('null'), DEFAULT_APPEARANCE);
  assert.deepEqual(readWorkspaceAppearance('{"ambient":"false","blur":20,"glass":"dense","accent":"blue"}'), {
    ...DEFAULT_APPEARANCE,
    glass: 'dense',
  });
});
