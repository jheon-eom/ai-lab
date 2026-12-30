import assert from 'node:assert/strict'
import AxeBuilder from '@axe-core/playwright'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const base = process.env.BASE ?? 'http://127.0.0.1:5183'
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  cacheDir: 'node_modules/.warmup-test',
  optimizeDeps: { noDiscovery: true },
})
const { chapterAt, lessons, routes } = await server.ssrLoadModule('/src/journey/routes.ts')
await server.close()

const browser = await chromium.launch()
try {
  const context = await browser.newContext({ viewport: { width: 320, height: 760 }, reducedMotion: 'reduce' })
  const page = await context.newPage()
  page.setDefaultTimeout(5000)
  await page.route('https://**', (route) => route.abort())
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const topics = new Set()
  const warmup = page.locator('.study-warmup:visible')
  const objective = page.locator('.wr-objective')
  const selected = () => page.locator('main [aria-pressed=true], main :checked').allTextContents()
  const pick = (name, n) =>
    page.getByRole('group', { name, exact: true }).getByRole('button').nth(n).press('Enter')
  for (const [scene, route] of routes.entries()) {
    const { start, end } = chapterAt(scene)
    const step = scene - start
    await page.goto(base + '/#lab/' + route)
    await page.waitForFunction(
      (route) =>
        location.hash === '#lab/' + route &&
        document.querySelector('main h1') &&
        !document.body.innerText.includes('불러오는 중'),
      route,
    )
    const developer = step === 1 || step === 2
    assert.equal(await warmup.count(), Number(developer), route)
    if (developer) {
      const before = await selected()
      const toggles = warmup.locator('summary')
      assert.equal(await warmup.getAttribute('open'), null, route)
      topics.add(await toggles.first().innerText())
      await toggles.first().press('Enter')
      const paragraphs = warmup.locator('p')
      assert.equal(await paragraphs.nth(0).isVisible(), true, route)
      assert.equal(await paragraphs.nth(1).isVisible(), false, route)
      await toggles.nth(1).press('Space')
      assert.equal(await paragraphs.nth(1).isVisible(), true, route)
      assert.equal(await paragraphs.nth(2).isVisible(), false, route)
      await toggles.nth(2).press('Enter')
      assert.equal(await paragraphs.nth(3).isVisible(), true, route)
      assert(await warmup.evaluate((el) => el.scrollWidth <= el.clientWidth), route)
      if (step === 1) {
        const report = await new AxeBuilder({ page })
          .include('.study-warmup')
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
          .analyze()
        assert.deepEqual(
          report.violations.map((violation) => violation.id),
          [],
          route,
        )
      }
      await toggles.first().press('Enter')
      assert(await toggles.first().evaluate((el) => document.activeElement === el), route)
      assert.deepEqual(await selected(), before, route)
    }
    if (start < routes.indexOf('sequence')) continue
    if (step === 0) {
      await page.locator('.tr-record').first().waitFor()
      assert.equal(await objective.count(), 0, route)
      await pick('결과 예상', 0)
      await objective.waitFor()
      await pick('첫 방식', 0)
      await pick('원인 예상', 0)
    } else if (step === 2) {
      const coach = page.locator('.tr-coach')
      assert.match(await coach.innerText(), /기준으로 저장/)
      await page.getByRole('button', { name: '비교 기준 저장' }).press('Enter')
      assert.match(await coach.innerText(), /코드만/)
      await pick('추적 코드', 1)
      assert.match(await coach.innerText(), /현재 실행을 비교/)
      await pick('추적 입력', 1)
      assert.match(await coach.innerText(), /복원/)
      await page.getByRole('button', { name: '저장한 조건 복원' }).press('Enter')
      assert.match(await coach.innerText(), /코드만/)
    } else if (scene === end - 1) {
      assert.equal(await objective.count(), 0, route)
    }
  }
  assert.equal(topics.size, lessons.length)
  assert.deepEqual(errors, [])
  console.log(routes.length, 'screens,', topics.size, 'worked examples, keyboard and comparison hints OK')
} finally {
  await browser.close()
}
