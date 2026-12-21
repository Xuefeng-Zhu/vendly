import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1400, height: 950 } })
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e)
    console.log(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text())
  })
  page.setDefaultTimeout(5000)
  for (const name of process.argv.slice(2)) {
    await page.goto('http://127.0.0.1:4199/?demo=' + name, { waitUntil: 'networkidle' })
    const shot = (x) => page.screenshot({ path: '/private/tmp/studio-' + name + x + '.png' })
    await shot('')
    const slider = page.locator('.studio input[type="range"]').first()
    await slider.waitFor()
    const before = await page.locator('.studio').innerText()
    await slider.press('Home')
    assert.notEqual(await page.locator('.studio').innerText(), before)
    if (name === 'forecast') assert.equal(await page.locator('.studio polyline').count(), 2)
    await page.locator('.meta button').click()
    await page.setViewportSize({ width: 390, height: 844 })
    await page.waitForTimeout(250)
    await shot('mobile')
    await page.locator('.x').click()
    await page.locator('.library').click()
    await page.locator('.saved button').first().click()
    await slider.waitFor()
    assert.equal(await slider.inputValue(), '0')
    await page.setViewportSize({ width: 1400, height: 950 })
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
