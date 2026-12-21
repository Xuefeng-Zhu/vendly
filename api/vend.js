import { enabled, reserve } from '../quota.js'
import { budget, request } from '../monid.js'
import { generate } from '../generator.js'
import { models } from '../src/models.js'

export default async function vend(req, res) {
  res.setHeader('Cache-Control', 'private, no-store')
  const headers = req.headers
  if (
    req.method !== 'POST' ||
    !headers.host ||
    headers.origin !== 'https://' + headers.host ||
    headers['content-type'] !== 'application/json'
  )
    return res.status(403).json({ error: 'origin' })
  const { prompt, web, engine, estimate } = req.body || {}
  if (
    typeof prompt !== 'string' ||
    !prompt.trim() ||
    prompt.length > 1000 ||
    typeof web !== 'boolean' ||
    typeof engine !== 'string' ||
    !Object.hasOwn(models, engine) ||
    estimate !== budget ||
    budget !== 0.1
  )
    return res.status(400).json({ error: 'input' })
  if (!enabled()) return res.status(503).json({ error: 'disabled' })
  try {
    const result = await reserve(headers['x-real-ip'])
    if (result !== 'ok') return res.status(429).json({ error: result })
  } catch (err) {
    console.warn('Quota unavailable', err.name)
    return res.status(503).json({ error: 'quota' })
  }
  res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8')
  const send = (obj) => res.write(JSON.stringify(obj) + '\n')
  try {
    const app = await generate(
      prompt.trim(),
      web,
      request,
      (progress) => send({ progress }),
      engine,
    )
    send({ app })
  } catch {
    send({ error: 'generation' })
  }
  res.end()
}
