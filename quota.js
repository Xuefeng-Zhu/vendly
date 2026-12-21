import { get, put, BlobPreconditionFailedError } from '@vercel/blob'
import { randomBytes, createHmac } from 'node:crypto'
import { isIP } from 'node:net'

const key = 'vendly/generations.json'
export const limits = { total: 20, daily: 3 }
export const enabled = () =>
  Boolean(
    process.env.VERCEL_ENV === 'production' &&
    process.env.MONID_API_KEY?.trim() &&
    (process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID),
  )
const storage = {
  async load() {
    const current = await get(key, { access: 'private', useCache: false })
    if (!current) return null
    if (current.statusCode !== 200 || !current.blob.etag) throw Error('Invalid quota version')
    return { etag: current.blob.etag, data: await new Response(current.stream).json() }
  },
  async save(data, etag) {
    try {
      await put(key, JSON.stringify(data), {
        access: 'private',
        contentType: 'application/json',
        addRandomSuffix: false,
        ...(etag ? { allowOverwrite: true, ifMatch: etag } : { allowOverwrite: false }),
      })
      return true
    } catch (e) {
      if (e instanceof BlobPreconditionFailedError) return false
      throw e
    }
  },
}

export async function reserve(ip, store = storage, now = new Date()) {
  if (!isIP(ip)) throw Error('Missing client address')
  const day = now.toISOString().slice(0, 10)
  for (let i = 0; i < 4; i++) {
    const state = await store.load()
    const data = state === null ? { salt: randomBytes(32).toString('hex'), slots: [] } : state.data
    if (
      !/^[a-f0-9]{64}$/.test(data.salt) ||
      !Array.isArray(data.slots) ||
      !data.slots.every((v) => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v))
    )
      throw Error('Invalid ledger')
    if (data.slots.length >= limits.total) return 'total'
    const id = createHmac('sha256', data.salt)
      .update(day + '/' + ip)
      .digest('hex')
    if (data.slots.filter((v) => v === id).length >= limits.daily) return 'daily'
    const next = { ...data, slots: [...data.slots, id] }
    if (await store.save(next, state?.etag)) return 'ok'
  }
  throw Error('Ledger busy')
}
