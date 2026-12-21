import test from 'node:test'
import assert from 'node:assert/strict'
import { discover, lookup, validateInput } from '../monid.js'
import { generate, compileApp, emptyLookup } from '../generator.js'
import { getQuickJS } from 'quickjs-emscripten'
import { evaluate, sanitize } from '../src/engine.js'
import { examples } from '../src/examples.js'
import { presetFor } from '../recipes.js'
import checks from '../src/coverage.json' with { type: 'json' }
import { classify, localApp, compile, comparison, splitBill, prompts } from '../src/catalog.js'
const en = (x) => x,
  cn = (_, y) => y
test('Both languages build approved programs', () => {
  for (const t of [en, cn])
    prompts(t).forEach((s, i) => {
      assert.equal(classify(s), i, s)
      const app = localApp(i, s, t)
      assert.match(compile(app.blocks), /^root = MiniApp/)
    })
  assert.throws(() => compile([{ kind: 'Unknown' }]))
  assert.equal(localApp(1, '15 minute focus timer', en).blocks[0].minutes, 15)
  assert.equal(localApp(2, '3人平摊 84 元', cn).blocks[0].amount, 84)
  assert.deepEqual(splitBill(10, 0, 3), { each: 3.33, extra: 1, total: 10 })
})
test('Compare choices and ordered criteria from the prompt', () => {
  const a = comparison('比较 A、B 和 C，重点看价格和清洗难度', cn).blocks[0]
  assert.deepEqual(a.items, ['A', 'B', 'C'])
  assert.deepEqual(a.criteria, ['价格', '清洗难度'])
  const coffee = comparison('比较三款咖啡机的价格和清洗难度', cn).blocks[0]
  assert.deepEqual(coffee.criteria, ['价格', '清洗难度'])
  assert.equal(coffee.items.length, 3)
  const b = comparison('Compare tea vs coffee by taste and price', en).blocks[0]
  assert.deepEqual(b.items, ['tea', 'coffee'])
  assert.deepEqual(b.criteria, ['taste', 'price'])
})
const schema = {
  body: { type: 'object', properties: { city: { type: 'string' } }, required: ['city'] },
}
const testTool = {
  provider: 'dynamic',
  endpoint: '/forecast',
  method: 'POST',
  description: 'Weather forecast',
  input: schema,
  price: { type: 'PER_CALL', amount: { currency: 'USD', value: 0.003 } },
}
const raw =
  'function App({state,set,data}){return <div><input type="range" value={state.v??4} onChange={e=>set({v:+e.target.value})}/><svg><circle r={state.v??4}/></svg></div>}'
test('New JSX logic is interactive and has no host access', async () => {
  const vm = await getQuickJS()
  const code = await compileApp(raw, null)
  const a = evaluate(vm, code, null)
  const b = evaluate(vm, code, null, {}, { id: a.view.children[0].props.onChange, value: '27' })
  assert.equal(b.view.children[1].children[0].props.r, 27)
  assert.throws(() => evaluate(vm, 'function App(){return fetch("x")}', null))
  assert.throws(() => evaluate(vm, 'function App(){while(true){}}', null))
  assert.throws(() => sanitize({ tag: 'iframe', children: [] }))
  assert.deepEqual(
    sanitize({
      tag: 'div',
      props: { dangerouslySetInnerHTML: {}, style: { background: 'url(x)', position: 'fixed' } },
      children: [],
    }).view.props,
    { style: {} },
  )
})
test('All category examples have verified routes in both languages', async () => {
  assert.equal(Object.keys(examples).length, 13)
  for (const [id, values] of Object.entries(examples)) {
    for (const s of values.slice(2)) {
      const p = presetFor(s)
      if (id === 'ai') {
        assert.equal(p, null)
        continue
      }
      assert.equal(p.tool, checks[id].tool)
      const [provider, ...path] = p.tool.split('/')
      const hit = {
        provider,
        endpoint: '/' + path.join('/'),
        price: { type: 'PER_CALL', amount: { currency: 'USD', value: p.price } },
      }
      const found = await discover(s, async (method) =>
        method === 'discover' ? { results: [hit] } : hit,
      )
      assert.equal(found.preset.tool, p.tool)
      assert.equal(presetFor(s + ' new'), null)
    }
  }
})
test('Discovery inspects schema, rejects writes, enforces price on execution and generates new UI', async () => {
  const calls = [],
    stages = []
  const call = async (path, args) => {
    calls.push(path)
    if (path === 'discover')
      return { results: [testTool, { ...testTool, endpoint: '/send-messages' }] }
    const designer = args.provider === 'litescrape'
    const tool = designer
      ? {
          provider: 'litescrape',
          endpoint: '/google/gemini',
          price: { type: 'PER_CALL', amount: { value: 0.00015, currency: 'USD' } },
        }
      : testTool
    if (path === 'inspect') return tool
    assert.equal(args.maxCost, tool.price.amount.value)
    const output = designer
      ? {
          text: args.input.queryParams.prompt.startsWith('Choose')
            ? JSON.stringify({ title: 'Seattle', index: 0, input: { body: { city: 'Seattle' } } })
            : raw,
        }
      : { rows: [{ rain: 7 }] }
    return {
      ...tool,
      runId: 'id',
      status: 'COMPLETED',
      providerResponse: { httpStatus: 200 },
      output,
      cost: tool.price.amount,
    }
  }
  const app = await generate('Seattle forecast', true, call, (x) => stages.push(x.step), 'gemini')
  assert.equal(app.trace.selected, 'dynamic/forecast')
  assert.equal(app.charges.length, 3)
  assert.equal(app.blocks[0].data.rows[0].rain, 7)
  assert.equal(app.blocks[0].kind, 'Studio')
  assert.deepEqual(stages, ['discover', 'plan', 'lookup', 'design'])
  assert.equal(calls.filter((x) => x === 'run').length, 3)
  assert.throws(() => validateInput(testTool, { body: {} }))
  assert.throws(() => validateInput(testTool, { body: { city: 'Seattle', foo: 1 } }))
  await assert.rejects(
    lookup(async () => ({ ...testTool, price: {} }), testTool, { body: { city: 'Seattle' } }),
    /Quote/,
  )
})
test('Empty results and service errors do not become fake data', () => {
  assert.equal(emptyLookup({ local_results: [], pagination: { next: true } }), true)
  assert.equal(emptyLookup({ total_flights_found: 0 }), true)
  assert.equal(emptyLookup({ best_flights: [], other_flights: [1] }), false)
  assert.equal(emptyLookup({ success: false }), true)
})

test('Company snapshots extract only public fields and skip empty matches', async () => {
  const { summarize } = await import('../generator.js')
  const fields = summarize(
    {
      matches: [
        {
          company: {
            name: { cleaned: 'OpenAI' },
            domain: 'openai.com',
            founded: 2015,
            locations: [{}],
            linkedin_id: 'ignore',
          },
        },
        { company: {} },
      ],
    },
    'lead',
  )
  assert.deepEqual(fields, [{ name: 'OpenAI', domain: 'openai.com', founded: 2015 }])
  assert.deepEqual(summarize({ matches: [{}] }, 'lead'), [])
})

test('Haiku is the default for planning, generation and repair and verifies the returned model', async () => {
  const id = 'claude-haiku-5-5'
  const info = {
    provider: 'serpapi',
    endpoint: '/duckduckgo/ai-chat',
    price: { type: 'PER_CALL', amount: { value: 0.015, currency: 'USD' } },
    input: { queryParams: { properties: { model: { anyOf: [{ enum: [id] }] } } } },
  }
  let calls = 0
  const call = async (path, args) => {
    assert.equal(args.endpoint, info.endpoint)
    if (path === 'inspect') return info
    assert.equal(args.maxCost, 0.015)
    assert.equal(args.input.queryParams.model, id)
    const answers = [JSON.stringify({ title: 'Demo', index: -1 }), 'invalid JSX', raw]
    const markdown = '```' + (calls ? 'jsx' : 'json') + '\n' + answers[calls++] + '\n```'
    return {
      ...info,
      runId: 'id',
      status: 'COMPLETED',
      providerResponse: { httpStatus: 200 },
      cost: info.price.amount,
      output: { markdown, search_parameters: { model: calls > 3 ? 'unexpected' : id } },
    }
  }
  const app = await generate('Demo', false, call)
  assert.equal(app.engine, id)
  assert.equal(app.blocks[0].kind, 'Studio')
  assert.equal(app.charges.length, 3)
  const bad = await generate('Demo', false, call)
  assert.equal(bad.partial, true)
  assert.equal(bad.stage, 'plan')
  assert.equal(calls, 4)
})
test('Discovery reserves the selected model budget', async () => {
  const costly = {
    ...testTool,
    price: { type: 'PER_CALL', amount: { currency: 'USD', value: 0.056 } },
  }
  const call = async (path) => (path === 'discover' ? { results: [costly] } : costly)
  assert.equal((await discover('weather', call)).tools.length, 0)
  assert.equal((await discover('weather', call, 'gemini')).tools.length, 1)
})
test('Shop data preserves currency and missing prices', async () => {
  const { summarize } = await import('../generator.js')
  const rows = summarize(
    { organic_results: [{ asin: 'a' }, { asin: 'b', price: 'ZAR 200' }] },
    'shop',
  )
  assert.equal(rows[0].price, 'ZAR 200')
  assert.equal(rows[1].price, null)
})
