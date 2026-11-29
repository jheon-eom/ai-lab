import {readFileSync} from 'node:fs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const BASE = process.env.BASE ?? 'http://127.0.0.1:5173'
const ids = [...readFileSync(new URL('../src/chapters/index.ts', import.meta.url), 'utf8').matchAll(/id: '([^']+)'/g)].map(m => m[1])
const browser = await chromium.launch()
const page = await browser.newPage()
const errors = []
const overflows = []
page.on('pageerror', (e) => errors.push(e.message))
try {
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    for (const id of ['home', ...ids, 'glossary']) {
      await page.goto(`${BASE}/#${id}`)
      await page.locator(id === 'home' ? '.home-hero-title' : '.chapter-header h1').waitFor()
      const overflow = await page
        .locator('.content')
        .evaluate((el) => el.scrollWidth > el.clientWidth + 2)
      if (overflow) overflows.push(`${width}px #${id}`)
      if (ids.includes(id) && id !== 'intro') {
        assert.equal(await page.locator('.learning-objectives').getAttribute('open'), null)
        assert.equal(
          await page.locator('.lab-shortcut').isVisible(),
          true,
          `${id}: missing exploration shortcut`,
        )
      }
    }
    console.log(`Checked ${width}px: ${ids.length} lessons, home, glossary`)
  }
  assert.deepEqual(overflows, [], 'Page overflow')
  console.log(`PASS ${(ids.length + 2) * 4} responsive page checks: no horizontal overflow`)
  await page.goto(`${BASE}/#home`)
  const before = await page.locator('.example-result.winner').innerText()
  await page.getByRole('button', { name: '선수가', exact: true }).click()
  assert.notEqual(await page.locator('.example-result.winner').innerText(), before)
  const sum = await page
    .locator('.example-result strong')
    .evaluateAll((ns) => ns.reduce((s, n) => s + parseFloat(n.textContent), 0))
  assert.ok(Math.abs(sum - 100) < 0.2)
  await page.getByRole('button', { name: '실제 계산 실습으로 이어가기 →', exact: true }).click()
  await page.locator('.weight-lab-live-result').waitFor()
  const first = await page.locator('.weight-lab-live-result').innerText()
  await page.getByRole('radio', { name: '"선수가"', exact: true }).click()
  assert.notEqual(await page.locator('.weight-lab-live-result').innerText(), first)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: '2 · 가중치만 바꾸기' }).click()
  const slider = page.getByRole('slider', { name: 'W1 1행 1열', exact: true })
  await slider.scrollIntoViewIfNeeded()
  const sticky = await page.locator('.weight-lab-live-result').boundingBox()
  assert.ok(
    sticky.y >= 56 && sticky.y + sticky.height < 844,
    'Live outcome must remain visible while adjusting weights',
  )
  await slider.focus()
  const old = await slider.inputValue()
  await page.keyboard.press('ArrowRight')
  assert.notEqual(await slider.inputValue(), old)
  assert.ok(page.url().includes('#neuron'), 'Arrow keys on sliders must not navigate lessons')
  await page.goto(`${BASE}/#attention`)
  await page.locator('.attention-heatmap-scroll').focus()
  await page.keyboard.press('ArrowRight')
  assert.ok(
    page.url().endsWith('#attention'),
    'Heatmap arrow keys must scroll rather than navigate',
  )
  assert.deepEqual(errors, [])
  console.log(
    'PASS shared preview calculation, lab navigation, live outcome, keyboard slider, no runtime errors',
  )
} finally {
  await browser.close()
}
