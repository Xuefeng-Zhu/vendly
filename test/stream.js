import { makeServer } from '../server.js'
import assert from 'node:assert/strict'
let runs = 0
const server = makeServer(async (prompt, web, _, update) => {
  runs++
  update({ step: 'design' })
  return { title: prompt }
}, true)
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
try {
  const base = 'http://127.0.0.1:' + server.address().port
  const host = '127.0.0.1:4199'
  const http = await import('node:http')
  const send = (path, body, extra = {}) =>
    new Promise((resolve, reject) => {
      const req = http.request(
        base + path,
        {
          method: body ? 'POST' : 'GET',
          headers: { host, origin: 'http://' + host, 'content-type': 'application/json', ...extra },
        },
        (res) => {
          let text = ''
          res.on('data', (buf) => (text += buf))
          res.on('end', () => resolve({ status: res.statusCode, text }))
        },
      )
      req.on('error', reject)
      req.end(body && JSON.stringify(body))
    })
  const { token, budget } = JSON.parse((await send('/api/status')).text)
  for (const prompt of ['alpha', 'alpha', 'beta']) {
    const response = await send(
      '/api/vend',
      { prompt, web: true, estimate: budget },
      { 'x-vend': token, accept: 'application/x-ndjson' },
    )
    assert.equal(response.status, 200)
    const lines = response.text
      .trim()
      .split('\n')
      .map((x) => JSON.parse(x))
    assert.equal(lines[0].progress.step, 'design')
    assert.equal(lines.at(-1).app.title, prompt)
    assert.equal((await send('/api/status')).status, 200)
  }
  assert.equal(runs, 2)
  console.log('Three streams and status checks passed, duplicate generated only once')
} finally {
  server.close()
}
