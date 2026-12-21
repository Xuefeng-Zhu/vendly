import { chromium } from 'playwright-core'
import { examples } from '../src/examples.js'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 960 } })
  const errors = []
  page.setDefaultTimeout(4000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (r.url().includes('/api/vend')) errors.push('unexpected paid request')
  })
  await page.goto('http://127.0.0.1:4199/?demo=gallery', { waitUntil: 'networkidle' })
  await page.screenshot({ path: '/private/tmp/vendly-categories.png' })
  const entries = Object.keys(examples)
  for (const k of entries) {
    try {
      await page.locator('.shelves button').nth(entries.indexOf(k)).click()
      const s = page.locator('.studio')
      await s.waitFor()
      const before = await s.innerText()
      await page.screenshot({ path: '/private/tmp/replay-' + k + '.png' })
      const input = s.locator('input').first(),
        button = s.locator('button')
      switch (k) {
        case 'finance':
          await input.fill('3')
          break
        case 'travel':
          await button.nth(1).click()
          break
        case 'news':
          await input.fill('Starship')
          break
        case 'shop':
          await button.first().click()
          break
        case 'social':
          await button.first().click()
          break
        case 'compute':
          await button.nth(1).click()
          break
        case 'phone':
          await button.nth(1).click()
          break
        case 'lead':
          await s.locator('textarea').fill('ABC')
          break
        case 'web':
          await s.locator('textarea').fill('one two three')
          break
        case 'crypto':
          await input.fill('2')
          break
        case 'data':
          await input.fill('50')
          break
        case 'search':
          await s.locator('input[type=checkbox]').first().check()
          break
        case 'ai':
          await s.locator('input[type=range]').first().press('Home')
          break
      }
      const after = await s.innerText()
      console.log(
        k,
        before.slice(0, 56).replaceAll('\n', ' '),
        '→',
        after.slice(0, 85).replaceAll('\n', ' '),
      )
      assert.notEqual(before, after)
      assert.equal(await page.locator('[role=alert]').count(), 0)
      await page.setViewportSize({ width: 390, height: 844 })
      await page.waitForTimeout(80)
      const overflow = await s.evaluate((el) => el.scrollWidth - el.clientWidth)
      if (overflow > 2) console.log(k, 'horizontal scroll', overflow)
      await page.screenshot({ path: '/private/tmp/replay-' + k + '-mobile.png' })
      await page.setViewportSize({ width: 1280, height: 960 })
      await page.locator('.x').click()
      await page.locator('.gallery').waitFor()
    } catch (e) {
      errors.push([k, e.message.slice(0, 125)])
      await page.reload({ waitUntil: 'networkidle' })
    }
  }
  assert.deepEqual(errors, [])
  console.log('All 13 interactive snapshots passed without a paid request.')
} finally {
  await browser.close()
}
