import { test } from 'node:test';
import assert from 'node:assert/strict';
import { capabilityFor } from '../lib/integration/capabilities.ts';

test('alpha capability labels keep live, fixture, locked and deferred modes distinct', () => {
  assert.equal(capabilityFor('chat').kind,'acceptance-open');
  assert.equal(capabilityFor('chat',{demo:true}).kind,'demonstration');
  assert.equal(capabilityFor('chat',{deferred:true}).kind,'resource-deferred');
  assert.equal(capabilityFor('notes').kind,'demonstration');
  assert.equal(capabilityFor('notes',{demo:false}).kind,'disabled');
  assert.equal(capabilityFor('notes',{demo:false,privateUnlocked:true}).kind,'acceptance-open');
  assert.equal(capabilityFor('voice').kind,'demonstration');
  assert.equal(capabilityFor('capture').kind,'demonstration');
  assert.equal(capabilityFor('resources',{connected:true}).kind,'verified-live');
  assert.equal(capabilityFor('resources',{demo:true,connected:true}).kind,'demonstration');
  assert.equal(capabilityFor('automations',{connected:true}).kind,'disabled');
});
