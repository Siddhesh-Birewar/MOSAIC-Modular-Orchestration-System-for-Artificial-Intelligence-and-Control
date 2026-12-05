import { test } from 'node:test'
import assert from 'node:assert/strict'
import { formatGiB, resourceDeferralCopy } from '../lib/chat/resource-deferred.ts'

test('memory budget deferrals receive readable, nontechnical copy', () => {
  const copy = resourceDeferralCopy('resource_memory_budget · Input retained.')
  assert.equal(copy.title, 'Not enough available memory')
  assert.match(copy.explanation, /safety headroom/)
})

test('other resource reasons are readable and unknown codes do not leak into copy', () => {
  assert.equal(resourceDeferralCopy('resource_memory_pressure').title, 'macOS is under memory pressure')
  assert.equal(resourceDeferralCopy('resource_future_internal_code').title, 'MOSAIC paused this request')
  assert.equal(resourceDeferralCopy('backend_error'), null)
})

test('memory formatting uses GiB and preserves unavailable telemetry', () => {
  assert.equal(formatGiB(8031518720), '7.48 GiB')
  assert.equal(formatGiB(null), 'Unavailable')
})
