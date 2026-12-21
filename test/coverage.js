// Explicit public integration tests. Separate from the model's automatic selection.
import { request, run } from '../monid.js'
import { writeFile, readFile } from 'node:fs/promises'
import { probes } from '../recipes.js'
const file = '/private/tmp/vendly-category-checks.json'
const report = await readFile(file, 'utf8').then(JSON.parse, () => ({}))
async function probe([key, category, query, tool, price, input]) {
  const row = { category, tool, at: new Date().toISOString(), status: 'discover' }
  report[key] = row
  try {
    const { results } = await request('discover', { query, limit: 20 })
    const found = results.find((x) => x.provider + x.endpoint === tool)
    if (!found) throw Error('Not in results')
    const { provider, endpoint } = found
    row.status = 'inspect'
    const info = await request('inspect', { provider, endpoint })
    if (
      info.provider !== provider ||
      info.endpoint !== endpoint ||
      info.price?.type !== 'PER_CALL' ||
      info.price.amount?.value !== price ||
      info.price.amount?.currency !== 'USD'
    )
      throw Error('Price changed')
    row.status = 'run'
    const { output, cost } = await run(request, info, input, price)
    row.cost = cost
    row.status = 'completed'
    row.structure = Array.isArray(output)
      ? { rows: output.length }
      : Object.fromEntries(
          Object.entries(output ?? {})
            .slice(0, 18)
            .filter(([k]) => /^[a-z_]+$/i.test(k))
            .map(([k, v]) => [k, Array.isArray(v) ? v.length : typeof v]),
        )
    if (key !== 'lead')
      await writeFile('/private/tmp/vendly-category-' + key + '.json', JSON.stringify(output))
    if (key === 'lead') row.companyMatch = JSON.stringify(output).toLowerCase().includes('openai')
  } catch (e) {
    row.error = e.message
  }
  console.log(key, row.status, row.cost, row.error || '')
}
const selected = probes.filter(([k]) => process.argv.slice(2).includes(k))
for (let i = 0; i < selected.length; i += 3) {
  await Promise.all(selected.slice(i, i + 3).map(probe))
  await writeFile(file, JSON.stringify(report, null, 2))
}
