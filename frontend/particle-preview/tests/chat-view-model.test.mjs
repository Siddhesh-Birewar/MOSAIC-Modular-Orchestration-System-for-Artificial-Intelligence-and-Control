import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chatStatusCopy, visibleMessages } from '../lib/chat/view-model.ts'

test('empty assistant turns are hidden without dropping user or nonempty messages', () => {
  assert.deepEqual(visibleMessages([
    { role: 'user', content: 'question' },
    { role: 'assistant', content: '' },
    { role: 'assistant', content: '   ' },
    { role: 'assistant', content: 'answer' },
  ]), [
    { role: 'user', content: 'question' },
    { role: 'assistant', content: 'answer' },
  ])
})

test('resource deferrals have clear copy and preserve their technical code only', () => {
  const status = chatStatusCopy('resource_memory_budget · Input retained. Refresh history.', 'deferred')
  assert.equal(status.title, 'Not enough memory available')
  assert.match(status.message, /paused this request/)
  assert.equal(status.code, 'resource_memory_budget')
  assert.doesNotMatch(status.message, /\d/)
})

test('disconnect and cancellation are described as distinct incomplete states', () => {
  assert.equal(chatStatusCopy('backend_unavailable', 'disconnected').title, 'Backend disconnected')
  assert.equal(chatStatusCopy('cancelled', 'cancelled').title, 'Generation stopped')
})
