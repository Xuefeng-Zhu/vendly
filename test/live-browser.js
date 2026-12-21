import { chromium } from 'playwright-core'
import { examples } from '../src/examples.js'
import assert from 'node:assert/strict'
// Only explicitly named gallery prompts. Each can spend Monid credit.
const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const category of process.argv.slice(2)) {
    const index = Object.keys(examples).indexOf(category)
    assert.ok(index >= 0)
    const page = await browser.newPage({ viewport: { width: 1280, height: 930 } })
    page.on('pageerror', (e) => console.log(e.message))
    await page.goto('http://127.0.0.1:4199/', { waitUntil: 'networkidle' })
    await page.locator('.browse').click()
    await page.locator('.edit-prompt').click()
    await page.locator('.shelves button').nth(index).click()
    await page.locator('.submit').click()
    await page.locator('.primary.full').click()
    await page.locator('.studio,[role=alert]').first().waitFor({ timeout: 320000 })
    await page.waitForTimeout(350)
    await page.screenshot({ path: '/private/tmp/studio-' + category + '.png' })
    console.log(category, (await page.locator('dialog').innerText()).slice(-500))
    const controls = page.locator('.studio input,.studio select,.studio button')
    console.log('Controls', await controls.count())
    if (await controls.count()) {
      const first = controls.first()
      const before = await page.locator('.studio').innerText()
      const action = await first.evaluate((el) => el.type)
      if (action === 'range' || action === 'number' || action === 'select-one')
        await first.press('ArrowUp')
      else if (action === 'text' || action === 'search') await first.fill('test')
      else await first.click()
      console.log('UI text changed:', before !== (await page.locator('.studio').innerText()))
    }
    await page.close()
  }
} finally {
  await browser.close()
}
