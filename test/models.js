import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  page.setDefaultTimeout(5000)
  let calls = 0
  await page.route('**/api/status', (r) =>
    r.fulfill({
      json: {
        enabled: true,
        monid: true,
        engines: ['claude-haiku-5-5', 'gemini'],
        budget: 0.1,
        token: 'mock',
      },
    }),
  )
  await page.route('**/api/vend', (r) => {
    calls++
    const p = r.request().postDataJSON()
    assert.equal(p.engine, 'gemini')
    return r.fulfill({
      json: {
        partial: true,
        stage: 'design',
        trace: { selected: 'test', candidates: [], count: 1 },
        charges: [],
        data: { sample: 'apple', other: 'pear' },
      },
    })
  })
  await page.goto('http://127.0.0.1:4199/', { waitUntil: 'networkidle' })
  await page.locator('.prompt textarea').fill('Fruit data')
  await page.locator('.submit').click()
  const select = page.locator('.model-choice select')
  assert.equal(await select.inputValue(), 'claude-haiku-5-5')
  assert.equal(await select.locator('option').count(), 2)
  await page.locator('.web input').uncheck()
  assert.match(await page.locator('.primary.full').innerText(), /0\.045$/)
  await select.selectOption('gemini')
  assert.match(await page.locator('.primary.full').innerText(), /0\.00045$/)
  await page.locator('.primary.full').click()
  await page.locator('.explore-data').click()
  await page.locator('.studio input').fill('pear')
  assert.doesNotMatch(await page.locator('.studio').innerText(), /apple/)
  assert.match(await page.locator('.studio').innerText(), /pear/)
  assert.equal(calls, 1)
  console.log('Simulated model switch and local fallback passed')
} finally {
  await browser.close()
}
