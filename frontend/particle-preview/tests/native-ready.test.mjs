import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { test } from 'node:test'
import { GET } from '../app/api/native/ready/route.ts'

test('native readiness is disabled unless a per-launch secret is configured', async () => {
  const prior = process.env.MOSAIC_NATIVE_READY_SECRET
  delete process.env.MOSAIC_NATIVE_READY_SECRET
  try {
    const response = await GET(new Request('http://127.0.0.1:3162/api/native/ready?nonce=' + 'a'.repeat(32), { headers: { host: '127.0.0.1:3162' } }))
    assert.equal(response.status, 404)
  } finally {
    if (prior === undefined) delete process.env.MOSAIC_NATIVE_READY_SECRET
    else process.env.MOSAIC_NATIVE_READY_SECRET = prior
  }
})

test('native readiness proves possession without returning the secret', async () => {
  const priorSecret = process.env.MOSAIC_NATIVE_READY_SECRET
  const priorOrigin = process.env.MOSAIC_FRONTEND_ORIGIN
  const secret = 'b'.repeat(80)
  const nonce = 'a'.repeat(32)
  process.env.MOSAIC_NATIVE_READY_SECRET = secret
  process.env.MOSAIC_FRONTEND_ORIGIN = 'http://127.0.0.1:3162'
  try {
    const response = await GET(new Request(`http://127.0.0.1:3162/api/native/ready?nonce=${nonce}`, { headers: { host: '127.0.0.1:3162' } }))
    assert.equal(response.status, 200)
    const body = await response.json()
    assert.equal(body.proof, createHmac('sha256', secret).update(`frontend:${nonce}`).digest('hex'))
    assert.ok(!JSON.stringify(body).includes(secret))
    const wrongHost = await GET(new Request(`http://127.0.0.1:3162/api/native/ready?nonce=${nonce}`, { headers: { host: '127.0.0.1:9999' } }))
    assert.equal(wrongHost.status, 404)
  } finally {
    if (priorSecret === undefined) delete process.env.MOSAIC_NATIVE_READY_SECRET
    else process.env.MOSAIC_NATIVE_READY_SECRET = priorSecret
    if (priorOrigin === undefined) delete process.env.MOSAIC_FRONTEND_ORIGIN
    else process.env.MOSAIC_FRONTEND_ORIGIN = priorOrigin
  }
})
