import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'
const vite = await createServer({
  server: { middlewareMode: true, hmr: false },
  cacheDir: 'node_modules/.vite-mask-test',
  optimizeDeps: { noDiscovery: true },
})
try {
  const { maskRun, maskFile, evaluate } = await vite.ssrLoadModule('/src/journey/maskData.ts')
  for (const row of [0, 1, 2, 3])
    for (const normal of [true, false]) {
      const closed = maskRun(row, false, normal),
        open = maskRun(row, true, normal)
      for (const r of [closed, open]) {
        assert(Math.abs(r.weights[row].reduce((sum, n) => sum + n, 0) - 1) < 1e-12)
        assert(r.weights[row][row] > 0)
        const lines = maskFile(r).lines
        assert.equal(lines.length, 11)
        assert(lines.every((l) => l.meaning && l.text && l.example))
        assert.equal(lines.at(-1).example, r.output[row].toFixed(4))
      }
      assert.deepEqual(
        maskFile(open).lines.flatMap((l, i) => (l.text !== maskFile(closed).lines[i].text ? [i + 1] : [])),
        [7],
      )
      assert.equal(closed.future, 0)
      assert.equal(open.future > 0, row < 3)
      assert(closed.weights[row].slice(row + 1).every((n) => n === 0))
      if (row < 3) {
        assert.equal(closed.output[row], maskRun(row, false, !normal).output[row])
        assert.notEqual(open.output[row], maskRun(row, true, !normal).output[row])
      } else assert.deepEqual(open.weights[row], closed.weights[row])
      if (row === 2) {
        assert.equal(open.output[row] > 0, !normal)
        assert.equal(closed.output[row] > 0, false)
      }
    }
  const results = [0, 1, 2].map(evaluate)
  assert.deepEqual(
    results.map((r) => r.hits),
    [3, 4, 4],
  )
  assert.deepEqual(
    results.map((r) => r.leak),
    [false, true, true],
  )
  assert(results.every((r) => !r.eligible))
  assert.notEqual(results[0].rows[4].prediction, results[0].rows[4].delay)
  console.log('16 mask configurations, 3 evaluation inputs and held-out incident passed')
} finally {
  await vite.close()
}
const browser = await chromium.launch()
try {
  for (const width of [375, 760, 1360]) {
    const ctx = await browser.newContext({ viewport: { width, height: 840 }, reducedMotion: 'reduce' })
    const p = await ctx.newPage()
    p.setDefaultTimeout(6000)
    await p.route('https://**', (route) => route.abort())
    const base = process.env.BASE ?? 'http://127.0.0.1:5183'
    const click = (name) => p.getByRole('button', { name }).first().click()
    const see = (t) => p.getByText(t, { exact: false }).first().waitFor()
    const audit = async () => {
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      if (width === 760) {
        const result = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
        assert.deepEqual(
          result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
          [],
        )
      }
    }
    await p.goto(base + '/#lab/mask')
    await click('09:00 지표만')
    await see('3/4건 적중')
    await click('배포 보류')
    await click('놓친 사건')
    await audit()
    const next = () => p.locator('nav .j-action').click()
    await next()
    assert.equal(await p.locator('[data-future=true]').count(), 6)
    await click('인과 마스크 적용')
    assert.equal(await p.locator('[data-blocked=true]').count(), 6)
    await click('1 · 결제')
    await see('가중치 합 1.0000')
    await audit()
    await next()
    await p.locator('.j-source-line').nth(5).click()
    const note = p.locator('.j-line-note')
    assert.match(await note.innerText(), /False, True, True, True/)
    await click('4 · 지연')
    assert.match(await note.innerText(), /False, False, False, False/)
    await audit()
    await click('줄 설명 닫기')
    await next()
    await click('09:00 지표만')
    await see('표면 점수 유지')
    await click('09:00 지표와 09:03')
    await see('표면 점수 상승')
    await see('미래 정보 포함')
    await click('자동 경보 배포')
    await see('경보 누락')
    await click('해결 팀까지 입력')
    await see('3/3은 제외')
    await audit()
    await click('자동 배정 중단')
    await see('별도 검증합니다')
    await p.locator('summary').filter({ hasText: '장애 예측 기록' }).click()
    await click('인과 마스크만 다시 시작')
    await click('09:00 지표와 09:03')
    await see('4/4건 적중')
    await ctx.close()
    console.log(width, 'mask OK')
  }
} finally {
  await browser.close()
}
