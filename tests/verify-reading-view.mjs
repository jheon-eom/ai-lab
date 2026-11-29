import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'

const BASE = process.env.BASE ?? 'http://127.0.0.1:5173'
const ids = [...readFileSync(new URL('../src/chapters/index.ts', import.meta.url), 'utf8').matchAll(/id: '([^']+)'/g)].map(m => m[1])
const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
const page = await context.newPage()
const errors = []
page.on('pageerror', error => errors.push(error.message))
try {
  await page.goto(`${BASE}/#training`)
  const paragraph = page.locator('.section > p').first()
  await paragraph.waitFor()
  const normal = await paragraph.evaluate(el => parseFloat(getComputedStyle(el).fontSize))
  const toggle = page.getByRole('button', { name: '본문 크게', exact: true })
  await toggle.focus()
  await page.keyboard.press('Enter')
  assert.equal(await toggle.getAttribute('aria-pressed'), 'true')
  assert.ok(await paragraph.evaluate(el => parseFloat(getComputedStyle(el).fontSize)) > normal)
  await page.reload()
  await paragraph.waitFor()
  assert.equal(await toggle.getAttribute('aria-pressed'), 'true', 'Reading preference survives reload')
  await page.setViewportSize({ width: 320, height: 844 })
  for (const id of ids) {
    await page.goto(`${BASE}/#${id}`)
    await page.locator('.chapter-header h1').waitFor()
    assert.equal(await page.locator('.content').evaluate(el => el.scrollWidth > el.clientWidth + 2), false, `Large text overflow: ${id}`)
  }
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  assert.deepEqual(audit.violations.map(v => v.id), [])
  await toggle.click()
  assert.equal(await toggle.getAttribute('aria-pressed'), 'false')
  await page.getByRole('button', { name: '학습 홈', exact: true }).click()
  await page.locator('.home-hero-title').waitFor()

  const blocked = await browser.newPage()
  await blocked.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Blocked', 'SecurityError') } })
  })
  await blocked.goto(`${BASE}/#training`)
  const blockedToggle = blocked.getByRole('button', { name: '본문 크게', exact: true })
  await blockedToggle.click()
  assert.equal(await blockedToggle.getAttribute('aria-pressed'), 'true', 'Works without storage access')
  await blocked.close()
  assert.deepEqual(errors, [])
  console.log(`PASS reading size: keyboard, persistence, storage blocked, home navigation, ${ids.length} chapters at 320px with large text, accessibility`)
} finally {
  await browser.close()
}
