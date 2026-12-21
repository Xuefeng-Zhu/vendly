import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(3500)
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e)
    console.log(e)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text())
  })
  let posts = 0
  await page.route('**/api/vend', (route) => {
    posts++
    return route.fulfill({
      json: {
        mode: 'live',
        title: 'Test comparison',
        blocks: [
          {
            kind: 'Compare',
            heading: 'Rank these',
            items: ['One', 'Two'],
            criteria: ['Price', 'Ease'],
            scores: [
              [5, 2],
              [1, 5],
            ],
          },
        ],
      },
    })
  })
  await page.goto('http://127.0.0.1:4199/', { waitUntil: 'networkidle' })
  const shot = (name) =>
    page.screenshot({ path: '/private/tmp/vendly-' + name + '.png', fullPage: true })
  const click = (s) => page.locator(s).first().click()
  const close = () => click('.x')
  await shot('home')
  await click('.browse')
  assert.equal(await page.locator('.shelves button').count(), 13)
  await shot('gallery')
  await click('.edit-prompt')
  await click('.shelves button')
  assert.match(await page.locator('.prompt textarea').inputValue(), /AAPL/)
  await page.locator('.prompt textarea').fill('')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(300)
  await shot('mobile')
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await page.waitForTimeout(250)
  await page.screenshot({ path: '/private/tmp/vendly-bottom.png' })
  await page.evaluate(() => window.scrollTo(0, 0))
  await click('.examples button')
  await page.waitForSelector('.task')
  await click('.task input')
  await click('.meta button')
  await shot('tokyo')
  await close()
  await page.reload({ waitUntil: 'networkidle' })
  await click('.library')
  await click('.saved button')
  assert(await page.locator('.task input').first().isChecked())
  await close()
  await close()
  await page.setViewportSize({ width: 1280, height: 800 })
  for (let i = 0; i < 9; i++) {
    await page.locator('.item').nth(i).click()
    await page.waitForSelector('.block')
    if (i === 1) {
      await click('.controls .primary')
      await page.waitForTimeout(1300)
      assert.equal(await page.locator('.timer').innerText(), '24:59')
      await click('.controls .primary')
    }
    if (i === 2) {
      await page.locator('.controls input').nth(1).fill('3')
      assert.equal(await page.locator('.result strong').innerText(), '$40.00')
      await shot('split')
    }
    if (i === 3) {
      await click('.counter .primary')
      assert.match(await page.locator('.counter strong').innerText(), /1 \/ 8/)
    }
    if (i === 4) {
      await click('.tap')
      await page.waitForTimeout(300)
      await click('.tap')
      assert.match(await page.locator('.tap').innerText(), /\d+ BPM/)
    }
    if (i === 5) {
      await page.locator('.controls input').first().fill('30')
      assert.equal(await page.locator('.result strong').innerText(), '480 g')
    }
    if (i === 6) {
      await click('.choice')
      await page.getByText('Try again').waitFor()
    }
    if (i === 7) {
      await page.locator('.add input').fill('Read')
      await click('.add button')
      await page.getByText('Read', { exact: true }).waitFor()
    }
    await close()
  }
  await click('.lang')
  await page.locator('.prompt textarea').fill('3 人平摊 84 元')
  await click('.submit')
  await click('.full')
  assert.equal(await page.locator('.result strong').innerText(), '¥28.00')
  await close()
  await shot('zh')
  assert.equal(posts, 0)
  await page.locator('.prompt textarea').fill('比较咖啡机')
  await click('.submit')
  await click('.outline.full')
  await page.locator('.matrix select').nth(2).selectOption('5')
  await page.locator('.matrix input').nth(3).fill('Aero')
  assert.match(await page.locator('.task').first().innerText(), /Aero/)
  await shot('compare')
  await close()
  await click('.submit')
  if (await page.locator('.web').count()) {
    await click('.web input')
    await click('.primary.full')
    await page.waitForSelector('.weight')
    assert.equal(posts, 1)
    await page.locator('.weight input').first().press('Home')
    assert.match(await page.locator('.task').first().innerText(), /Two/)
  }
  const beforeReplay = posts
  await page.goto('http://127.0.0.1:4199/?demo=coffee', { waitUntil: 'networkidle' })
  assert.equal(await page.locator('.ranking').count(), 3)
  assert.match(await page.locator('.ranking').first().innerText(), /SF1/)
  await page.locator('.weight input').nth(1).press('End')
  assert.match(await page.locator('.ranking').first().innerText(), /Philips/)
  await shot('coffee')
  await click('.task input[type=checkbox]')
  await click('summary')
  assert.equal(await page.locator('details a').count(), 5)
  assert.match(await page.locator('pre').innerText(), /Compare\(0\)/)
  assert.equal(posts, beforeReplay)
  assert.deepEqual(errors, [])
  console.log(
    'All nine apps, saved state, language and prompt checked. Simulated Monid requests:',
    posts,
  )
} finally {
  await browser.close()
}
