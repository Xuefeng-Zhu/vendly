import { writeFile } from 'node:fs/promises'
const origin = 'http://127.0.0.1:4199'
const prompt = process.argv[2]
if (!prompt) throw Error('Supply the public request to test. This script spends Monid credit.')
const { enabled, token, budget } = await (await fetch(origin + '/api/status')).json()
if (!enabled) throw Error('Monid unavailable')
const res = await fetch(origin + '/api/vend', {
  method: 'POST',
  headers: { origin, 'content-type': 'application/json', 'x-vend': token },
  body: JSON.stringify({ prompt, web: true, estimate: budget }),
})
if (!res.ok) throw Error('Vend failed: ' + res.status)
const data = await res.json()
console.log(data.title, data.blocks, data.charges, data.trace)
await writeFile('/private/tmp/vendly-live.json', JSON.stringify(data, null, 2))
