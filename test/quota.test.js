import test from 'node:test'
import assert from 'node:assert/strict'
import { reserve } from '../quota.js'
import vend from '../api/vend.js'

function memory() {
  let current = null
  return {
    async load() {
      return structuredClone(current)
    },
    async save(data, etag) {
      if (current?.etag !== etag) return false
      current = { data, etag: String(data.slots.length) }
      return true
    },
  }
}
test('shared counter keeps only salted daily identifiers, with three reservations per IP per UTC day', async () => {
  const store = memory()
  const ip = '192.0.2.1'
  const day = new Date('2026-12-20T23:59:00Z')
  const results = await Promise.all(Array.from({ length: 10 }, () => reserve(ip, store, day)))
  assert.equal(results.filter((r) => r === 'ok').length, 3)
  assert.equal(results.filter((r) => r === 'daily').length, 7)
  assert.equal(await reserve(ip, store, new Date('2026-12-21T00:00:00Z')), 'ok')
  assert.equal(JSON.stringify(await store.load()).includes(ip), false)
})
test('twenty is a lifetime cap including competing workers for the last slot', async () => {
  const store = memory()
  for (let i = 0; i < 19; i++) assert.equal(await reserve('192.0.2.' + (i + 1), store), 'ok')
  const results = await Promise.all(
    Array.from({ length: 15 }, (_, i) => reserve('198.51.100.' + (i + 1), store)),
  )
  assert.equal(results.filter((r) => r === 'ok').length, 1)
  assert.equal(results.filter((r) => r === 'total').length, 14)
  assert.equal(await reserve('::1', store, new Date('2030-01-01')), 'total')
})
test('storage failure, corrupted ledger and missing IP block reservations', async () => {
  await assert.rejects(
    reserve('::1', {
      load: async () => {
        throw Error('store offline')
      },
    }),
  )
  await assert.rejects(reserve('::1', { load: async () => ({ data: { slots: [] } }) }))
  await assert.rejects(reserve('', memory()))
})
test('deployment handler rejects invalid inputs without a paid call', async () => {
  const res = {
    setHeader() {},
    status(n) {
      this.code = n
      return this
    },
    json() {
      return this.code
    },
  }
  const req = {
    method: 'POST',
    headers: {
      host: 'example.com',
      origin: 'https://example.com',
      'content-type': 'application/json',
    },
    body: { engine: 'other', web: true, prompt: 'Seattle', estimate: 0.1 },
  }
  assert.equal(await vend(req, res), 400)
  req.headers.origin = 'https://example.org'
  assert.equal(await vend(req, res), 403)
})
