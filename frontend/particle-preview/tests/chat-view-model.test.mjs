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

test('owner unlock and empty response errors retain their specific recovery guidance', () => {
  const locked = chatStatusCopy('This private chat session expired or was revoked. Unlock private chat again to continue.', 'error')
  assert.equal(locked.title, 'Unlock private chat again')
  assert.match(locked.message, /Unlock private chat again/)
  const empty = chatStatusCopy('The model returned no visible answer. Your input is retained.', 'error')
  assert.equal(empty.title, 'No visible answer')
  assert.match(empty.message, /input is retained/)
  const unavailable = chatStatusCopy('Private chat is disabled for this owner test. Start the matching owner test with private chat configured.', 'error')
  assert.equal(unavailable.title, 'Private chat unavailable')
  assert.match(unavailable.message, /matching owner test/)
})
