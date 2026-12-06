import assert from 'node:assert/strict'
import { test } from 'node:test'
import { silhouetteIntervalMs } from '../lib/orb/mask-cadence.ts'

const idle = { pointerActive: false, pointerDown: false, burst: 0,
  speaking: false, spinning: false, morph: 0, morphTarget: 0 }

test('stable face reduces idle silhouette transfers without changing mask shape', () => {
  assert.equal(silhouetteIntervalMs(idle), 180)
})

test('interaction and morph retain the original rapid silhouette cadence', () => {
  for (const change of [
    { pointerActive: true }, { pointerDown: true }, { burst: 1 },
    { speaking: true }, { spinning: true }, { morph: 0.4, morphTarget: 1 },
    { morph: 1, morphTarget: 1 },
  ]) assert.equal(silhouetteIntervalMs({ ...idle, ...change }), 66)
})
