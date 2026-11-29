import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const BASE = process.env.BASE ?? 'http://127.0.0.1:5173'
const ids = [
  ...readFileSync(new URL('../src/chapters/index.ts', import.meta.url), 'utf8').matchAll(
    /id: '([^']+)'/g,
  ),
].map((m) => m[1])
const browser = await chromium.launch()
const context = await browser.newContext()
const page = await context.newPage()
const report = []
const runtimeErrors = []
page.on('pageerror', (e) => runtimeErrors.push(e.message))
async function audit(name) {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze()
  const violations = result.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    nodes: v.nodes.map((n) => ({ target: n.target, summary: n.failureSummary })),
  }))
  report.push({
    name,
    violations,
    needsManualReview: result.incomplete.map((v) => ({ id: v.id, nodes: v.nodes.length })),
  })
  console.log(
    `${violations.length ? 'FAIL' : 'PASS'} ${name}${violations.length ? ' ' + violations.map((v) => v.id).join(',') : ''}`,
  )
}
async function go(id) {
  await page.goto(`${BASE}/#${id}`)
  await page.locator(id === 'home' ? '.home-hero-title' : '.chapter-header h1').waitFor()
}
try {
  if (!process.argv.includes('--states-only'))
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 })
      for (const id of ['home', ...ids, 'glossary', 'glossary/weight']) {
        await go(id)
        await audit(`${width}:${id}`)
      }
    }
  if (!process.argv.includes('--states-only'))
    for (const id of ids) {
      await go(id)
      for (const button of await page.locator('.advanced-toggle').all())
        if ((await button.isVisible()) && (await button.getAttribute('aria-expanded')) === 'false')
          await button.click()
      await page.locator('details.learning-objectives,details.chapter-terms').evaluateAll((nodes) =>
        nodes.forEach((n) => {
          n.open = true
        }),
      )
      await audit(`expanded:${id}`)
    }
  await page.setViewportSize({ width: 390, height: 900 })
  await go('neuron')
  await page.getByRole('button', { name: '챕터 · 용어 검색', exact: true }).click()
  await audit('search:initial')
  await page.getByRole('combobox').fill('softmax')
  await page.keyboard.press('ArrowDown')
  await audit('search:results')
  await page.getByRole('combobox').fill('zzzz-no-match')
  await audit('search:empty')
  await page.getByRole('button', { name: '검색 닫기', exact: true }).click()
  await page.waitForFunction(
    () => document.activeElement.getAttribute('aria-label') === '챕터 · 용어 검색',
  )
  await page.locator('.chapter-terms > summary').click()
  await page.locator('.chapter-terms .term-trigger').first().click()
  await audit('term:dialog')
  await page.keyboard.press('Control+k')
  assert.equal(
    await page.locator('.palette').count(),
    0,
    'Do not stack a search dialog over a term dialog',
  )
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: '사이드바 열기', exact: true }).click()
  await audit('menu:open')
  await page.getByRole('button', { name: '챕터 · 용어 검색 열기', exact: true }).click()
  await audit('menu:search')
  await page.getByRole('button', { name: '검색 닫기', exact: true }).click()
  await page.waitForFunction(
    () => document.activeElement.getAttribute('aria-label') === '챕터 · 용어 검색 열기',
  )
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: '2 · 가중치만 바꾸기' }).click()
  await audit('lab:weights')
  const quiz = page.locator('.quiz-section')
  for (const q of await quiz.locator('fieldset').all())
    await q.locator('input[type=radio]').first().check()
  await quiz.getByRole('button', { name: '정답 확인' }).click()
  await audit('quiz:feedback')
  assert.deepEqual(runtimeErrors, [])
} finally {
  mkdirSync('tmp/design-audit', { recursive: true })
  writeFileSync('tmp/design-audit/accessibility.json', JSON.stringify(report, null, 2))
  await browser.close()
}
const failed = report.filter((r) => r.violations.length)
console.log(
  `${report.length} audited states, ${failed.length} failing states. Incomplete rules require manual review; this does not certify WCAG compliance.`,
)
assert.equal(
  failed.length,
  0,
  JSON.stringify(failed.map((r) => ({ name: r.name, rules: r.violations.map((v) => v.id) }))),
)
