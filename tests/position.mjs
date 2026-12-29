import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'
const vite = await createServer({
  server: { middlewareMode: true, hmr: false },
  cacheDir: 'node_modules/.vite-position-test',
  optimizeDeps: { noDiscovery: true },
})
try {
  const { positionRun, positionFile, assess } = await vite.ssrLoadModule('/src/journey/positionData.ts')
  const near = (a, b) => assert(Math.abs(a - b) < 1e-12)
  for (const mode of [0, 1, 2, 3])
    for (const shifted of [false, true])
      for (const reverse of [false, true]) {
        const r = positionRun(mode, shifted, reverse)
        near(r.weights[0] + r.weights[1], 1)
        near(r.result, -positionRun(mode, shifted, !reverse).result)
        const delta = [0, shifted ? 0.5 : 0.375, 1, 0][mode]
        near(r.dots[1] - r.dots[0], delta)
        near(r.result, (reverse ? -1 : 1) * Math.tanh(delta / (2 * Math.SQRT2)))
        if (mode === 2) {
          r.vecs.forEach((v) => near(Math.hypot(...v), 1))
          near(r.dots[0], -0.5)
          near(r.dots[1], 0.5)
        }
        const lines = positionFile(r).lines
        assert.equal(lines.length, 16)
        assert(lines.every((l) => l.text && l.meaning && l.example))
        assert.equal(lines.at(-1).example, r.result.toFixed(4))
        const base = positionFile(positionRun(0, shifted, reverse)).lines
        assert.deepEqual(
          lines.flatMap((l, i) => (l.text === base[i].text ? [] : [i + 1])),
          [[], [11, 12], [11, 12], [12]][mode],
        )
      }
  assert.deepEqual(
    [0, 1, 2, 3].map((i) => assess(i).hits),
    [0, 2, 0, 1],
  )
  assert.deepEqual(
    [0, 1, 2, 3].map((i) => assess(i).pass),
    [false, true, false, false],
  )
  console.log('16 position variants, 4 inputs passed')
} finally {
  await vite.close()
}
const browser = await chromium.launch()
try {
  for (const width of [320, 375, 760, 1360]) {
    const ctx = await browser.newContext({ viewport: { width, height: 840 }, reducedMotion: 'reduce' })
    const p = await ctx.newPage()
    p.setDefaultTimeout(6500)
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
    await p.goto(base + '/#lab/position')
    await click('측정 순서 A')
    await click('두 측정 시각')
    await audit()
    const next = () => p.locator('nav .j-action').click()
    await next()
    await click('절대 위치 더하기')
    await click('두 칸 이동')
    await see('[3.0000, 3.5000]')
    await p.locator('.pos-math summary').click()
    await see('≈ 3.5000')
    await click('순서 뒤집기')
    await see('기준 미만')
    await audit()
    await next()
    await p.locator('.j-source-line').nth(11).click()
    const note = p.locator('.j-line-note')
    assert.match(await note.innerText(), /2.0000, 0.0000/)
    await click('RoPE 회전')
    await see('≈ 0.5000')
    assert.match(await note.innerText(), /-0.5000, -0.8660/)
    const output = p.locator('.j-shell .j-output')
    assert.equal(await output.innerText(), '-0.3395')
    await click('위치 0부터')
    assert.equal(await output.innerText(), '-0.3395')
    await click('측정 순서')
    assert.equal(await output.innerText(), '0.3395')
    await audit()
    await click('줄 설명 닫기')
    await next()
    await click('측정 순서 A')
    await see('검증 결과 유지')
    await click('측정 시각 없이')
    await see('검증 결과 악화')
    await click('새 메모 채택')
    await see('자동 사용을 보류하세요')
    await click('최신 행 B만')
    await see('검증 통과 1/2')
    await click('자동 판단 보류')
    await click('마지막 도착 기준')
    await see('늦게 도착한 배포 기록이 더 오래됐습니다')
    await audit()
    await p.locator('summary').filter({ hasText: '순서 검증 기록' }).click()
    await click('위치 정보만 다시 시작')
    await click('최신 행 B만')
    await see('최신 92% · 판단 보류')
    await ctx.close()
    console.log(width, 'position OK')
  }
} finally {
  await browser.close()
}
