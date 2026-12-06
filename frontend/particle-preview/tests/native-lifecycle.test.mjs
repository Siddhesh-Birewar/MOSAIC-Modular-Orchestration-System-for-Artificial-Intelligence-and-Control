import assert from 'node:assert/strict'
import { test } from 'node:test'
import { decorativeRenderingPaused, observeDecorativeVisibility } from '../lib/native-lifecycle.ts'

test('native minimize and browser visibility independently suspend decorative work', () => {
  const previous = globalThis.document
  const document = new EventTarget()
  document.hidden = false
  document.documentElement = { dataset: { mosaicNativeMinimized: 'false' } }
  globalThis.document = document
  try {
    assert.equal(decorativeRenderingPaused(), false)
    document.documentElement.dataset.mosaicNativeMinimized = 'true'
    assert.equal(decorativeRenderingPaused(), true)
    document.documentElement.dataset.mosaicNativeMinimized = 'false'
    document.hidden = true
    assert.equal(decorativeRenderingPaused(), true)
  } finally {
    globalThis.document = previous
  }
})

test('one native or browser event notifies listeners and disposal removes both', () => {
  const previousDocument = globalThis.document
  const previousWindow = globalThis.window
  globalThis.document = new EventTarget()
  globalThis.window = new EventTarget()
  try {
    let calls = 0
    const dispose = observeDecorativeVisibility(() => { calls++ })
    document.dispatchEvent(new Event('visibilitychange'))
    window.dispatchEvent(new Event('mosaic-native-visibility'))
    assert.equal(calls, 2)
    dispose()
    document.dispatchEvent(new Event('visibilitychange'))
    window.dispatchEvent(new Event('mosaic-native-visibility'))
    assert.equal(calls, 2)
  } finally {
    globalThis.document = previousDocument
    globalThis.window = previousWindow
  }
})
