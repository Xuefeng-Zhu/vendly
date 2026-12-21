import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { once } from 'node:events'
process.env.PORT = '4218'
const { makeServer } = await import('../server.js')
let next
let count = 0
const server = makeServer(async (prompt, web, _, notify) => {
  count++
  const trace = { selected: null, candidates: [], count: 0 }
  for (const step of ['discover', 'plan', 'lookup', 'design', 'repair']) {
    if (step === 'lookup') trace.selected = 'test/weather-forecast'
    notify({ step, trace })
    await new Promise((resolve) => {
      next = resolve
    })
  }
  if (prompt.includes('error')) return { partial: true, stage: 'repair', trace }
  return { title: 'Forecast', mode: 'live', blocks: [{ kind: 'Notes' }] }
}, true)
server.listen(4218, '127.0.0.1')
await once(server, 'listening')
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 390, height: 844 } })
  page.setDefaultTimeout(4000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('http://127.0.0.1:4218/', { waitUntil: 'networkidle' })
  const wait = (step) => page.locator('.progress .mechanism.' + step).waitFor()
  const begin = async (prompt) => {
    await page.locator('.prompt textarea').fill(prompt)
    await page.locator('.submit').click()
    await page.locator('.primary.full').click()
    await wait('discover')
  }
  const play = () => page.locator('.rush-start').click()
  const keys = page.locator('.rush-key')
  const target = async () => {
    const name = (await page.locator('.rush [role=status]').innerText())
      .split('Next ')[1]
      .split(',')[0]
    return page.getByRole('button', { name: new RegExp('^' + name + ' ') })
  }
  const playTicket = async () => {
    await (await target()).tap()
    assert.equal(await page.locator('.filled').count(), 1)
    await page.keyboard.press(await (await target()).getAttribute('aria-keyshortcuts'))
    assert.equal(await page.locator('.filled').count(), 2)
    await (await target()).click()
  }
  await begin('Forecast for Seattle with a slider')
  await page.screenshot({ path: '/private/tmp/rush-start.png' })
  await play()
  assert.equal(await keys.count(), 9)
  await playTicket()
  assert.equal(await page.locator('.rush-score').innerText(), '010')
  await page
    .locator('.rush-prize')
    .evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)))
  await page.screenshot({ path: '/private/tmp/rush-mobile.png' })
  await page.locator('.rush-controls button').click()
  await wait('discover')
  await page.locator('.order-foot button').click()
  await page.locator('.art .mechanism.discover').waitFor()
  next()
  await page.locator('.art .mechanism.plan').waitFor()
  await page.locator('.restore').click()
  await wait('plan')
  await play()
  assert.equal(await page.locator('.rush-score').innerText(), '010')
  await playTicket()
  assert.equal(await page.locator('.rush-score').innerText(), '030')
  await page.setViewportSize({ width: 1240, height: 840 })
  next()
  await page.locator('.stage.current small').waitFor()
  await page
    .locator('.rush-prize')
    .evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)))
  await page.screenshot({ path: '/private/tmp/rush-desktop.png' })
  await page.locator('.rush-controls button').click()
  await page.setViewportSize({ width: 390, height: 844 })
  await wait('lookup')
  next()
  await wait('design')
  await page.waitForTimeout(550)
  await page.screenshot({ path: '/private/tmp/vendly-motion-mobile.png' })
  assert.equal(
    await page.locator('dialog').evaluate((el) => el.scrollWidth > el.clientWidth),
    false,
  )
  assert.equal(await page.locator('.dispensed').count(), 0)
  assert.ok(await page.locator('.scanner').evaluate((el) => el.getAnimations().length))
  next()
  await wait('repair')
  await play()
  assert.equal(await page.locator('.dispensed').count(), 0)
  next()
  await wait('deliver')
  assert.equal(await page.locator('.rush').count(), 0)
  await page.locator('dialog .meta').waitFor()
  await page.locator('.x').click()
  assert.equal(count, 1)
  await begin('Forecast error')
  for (const step of ['plan', 'lookup', 'design', 'repair']) {
    next()
    await wait(step)
  }
  await play()
  next()
  await page.locator('[role=alert]').waitFor()
  assert.equal(await page.locator('.dispensed,.progress').count(), 0)
  await page.locator('.x').click()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await begin('Forecast with reduced motion')
  for (const step of ['plan', 'lookup', 'design', 'repair']) {
    next()
    await wait(step)
  }
  assert.equal(
    await page.locator('.mechanism').evaluate((el) => el.getAnimations({ subtree: true }).length),
    0,
  )
  await play()
  await playTicket()
  next()
  await page.locator('dialog .meta').waitFor({ timeout: 900 })
  await page.locator('.x').click()
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.locator('.item').nth(3).click()
  await page.locator('.art .chosen-slot').waitFor()
  await page.locator('dialog .meta').waitFor()
  assert.equal(count, 3)
  await page.goto('http://127.0.0.1:4218/?demo=arcade', { waitUntil: 'networkidle' })
  await page.setViewportSize({ width: 320, height: 568 })
  await page.screenshot({ path: '/private/tmp/rush-small.png' })
  const firstKey = Number(await (await target()).getAttribute('aria-keyshortcuts'))
  await page.keyboard.press(String(firstKey))
  assert.equal(await page.locator('.filled').count(), 1)
  await page.keyboard.press(String(firstKey))
  await page.locator('.rush-tip.wrong').waitFor()
  await playTicket()
  assert.equal(count, 3)
  assert.deepEqual(errors, [])
  console.log(
    'Vend Rush, touch, keyboard, scoring, vending, mobile, minimize, repair, failure, local and reduced motion passed',
  )
} finally {
  await browser.close()
  server.close()
}
