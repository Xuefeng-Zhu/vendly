import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { budget } from './monid.js'
import { models, defaultEngine } from './src/models.js'
import { generate } from './generator.js'
const port = Number(process.env.PORT || 4199),
  host = '127.0.0.1:' + port
const dev = process.argv.includes('--dev')
const vite =
  dev &&
  (await (await import('vite')).createServer({ server: { middlewareMode: true, hmr: false } }))
const enabled = !!process.env.MONID_API_KEY?.trim(),
  token = randomUUID(),
  jobs = new Map()
const types = {
  html: 'text/html',
  png: 'image/png',
  wasm: 'application/wasm',
  svg: 'image/svg+xml',
  css: 'text/css',
  js: 'text/javascript',
  woff2: 'font/woff2',
}
export function makeServer(build = generate, connected = enabled) {
  const engines = connected ? Object.keys(models) : []
  return createServer(async (req, res) => {
    function send(status, data) {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      res.end(JSON.stringify(data))
    }
    const path = req.url.split('?')[0]
    if (req.headers.host !== host) return send(403, { error: host })
    if (path === '/api/status')
      return send(200, { enabled: engines.length > 0, monid: connected, engines, budget, token })
    if (path === '/api/vend') {
      if (
        !engines.length ||
        req.method !== 'POST' ||
        req.headers.origin !== 'http://' + host ||
        req.headers['content-type'] !== 'application/json' ||
        req.headers['x-vend'] !== token
      )
        return send(403, { error: 'Unavailable' })
      try {
        let body = ''
        req.setEncoding('utf8')
        for await (const chunk of req) {
          body += chunk
          if (body.length > 6000) return send(400, {})
        }
        const { prompt, web, estimate, engine = defaultEngine } = JSON.parse(body)
        if (
          !engines.includes(engine) ||
          typeof prompt !== 'string' ||
          !prompt.trim() ||
          prompt.length > 1000 ||
          typeof web !== 'boolean' ||
          estimate !== budget
        )
          return send(400, {})
        const key = JSON.stringify([prompt.trim(), web, engine])
        if (!jobs.has(key)) {
          if (jobs.size >= 100) return send(429, {})
          const job = { listeners: new Set(), last: null }
          jobs.set(key, job)
          job.result = build(
            prompt.trim(),
            web,
            undefined,
            (progress) => {
              job.last = progress
              for (const listener of job.listeners) listener(progress)
            },
            engine,
          )
        }
        const job = jobs.get(key)
        if (req.headers.accept !== 'application/x-ndjson') return send(200, await job.result)
        res.writeHead(200, { 'Content-Type': 'application/x-ndjson', 'Cache-Control': 'no-store' })
        const stream = (progress) => res.write(JSON.stringify({ progress }) + '\n')
        job.listeners.add(stream)
        res.on('close', () => job.listeners.delete(stream))
        if (job.last) stream(job.last)
        const app = await job.result
        return res.end(JSON.stringify({ app }) + '\n')
      } catch {
        if (res.headersSent) return res.end()
        return send(502, {})
      }
    }
    if (dev) return vite.middlewares(req, res)
    const file = path === '/' ? '/index.html' : path
    if (/^\/(assets\/)?[\w.-]+\.(html|png|svg|js|wasm|woff2|css)$/.test(file)) {
      try {
        const data = await readFile('dist' + file)
        res.writeHead(200, { 'Content-Type': types[file.split('.').pop()] })
        return res.end(data)
      } catch {}
    }
    res.writeHead(404).end()
  })
}
if (import.meta.main)
  makeServer().listen(port, '127.0.0.1', () =>
    console.log('Vendly http://' + host, enabled ? 'Monid configured' : 'Local only'),
  )
