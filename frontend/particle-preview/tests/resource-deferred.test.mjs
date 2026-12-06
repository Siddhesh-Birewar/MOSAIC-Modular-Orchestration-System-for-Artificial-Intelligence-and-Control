import { test } from 'node:test'
import assert from 'node:assert/strict'
import { admissionBreakdown, formatGiB, resourceDeferralCopy } from '../lib/chat/resource-deferred.ts'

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

test('warm admission excludes the already resident model budget from the total', () => {
  const gib = 1024 ** 3
  const warm = admissionBreakdown({ resident:true, model_estimate_bytes:3*gib,
    additional_model_bytes:0, request_allowance_bytes:.5*gib,
    protected_reserve_bytes:4*gib, other_reservations_bytes:0,
    total_required_bytes:4.5*gib })
  assert.match(warm.modelState, /Cold-load model budget 3.00 GiB is informational/)
  assert.match(warm.threshold, /4.50 GiB \(0.00 GiB additional model load \+ 0.50 GiB request allowance \+ 4.00 GiB protected headroom\)/)
})

test('cold admission includes the model budget as additional load', () => {
  const gib = 1024 ** 3
  const cold = admissionBreakdown({ resident:false, model_estimate_bytes:3*gib,
    additional_model_bytes:3*gib, request_allowance_bytes:.5*gib,
    protected_reserve_bytes:4*gib, other_reservations_bytes:0,
    total_required_bytes:7.5*gib })
  assert.match(cold.modelState, /Model not resident/)
  assert.match(cold.threshold, /7.50 GiB \(3.00 GiB additional model load/)
})
