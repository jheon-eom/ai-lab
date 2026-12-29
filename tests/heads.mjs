import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'
const vite = await createServer({
  server: { middlewareMode: true, hmr: false },
  cacheDir: 'node_modules/.vite-heads-test',
  optimizeDeps: { noDiscovery: true },
})
try {
  const { headsRun, headsFile, evidence, pair } = await vite.ssrLoadModule('/src/journey/headsData.ts')
  const peak = Math.exp(3) / (Math.exp(3) + 2)
  for (const low of [false, true])
    for (const mode of [0, 1, 2]) {
      const r = headsRun(low, mode)
      const expected = [-peak, low || mode === 1 ? -peak : peak]
      for (const i of [0, 1]) {
        const h = r.heads[i]
        assert.equal(h.weights[3], 0)
        assert(Math.abs(h.weights.reduce((a, b) => a + b, 0) - 1) < 1e-12)
        assert(Math.abs(h.out - expected[i]) < 1e-12)
        assert(
          Math.abs(r.result[i] - (mode === 2 ? (i ? 0 : -peak) : expected[i] + expected[1 - i] * 0.25)) <
            1e-12,
        )
        const lines = headsFile(r, i).lines
        assert.equal(lines.length, 15)
        assert(lines.every((l) => l.meaning && l.text && l.example))
        assert.equal(lines.at(-1).example, pair(r.result))
        const base = headsFile(headsRun(low, 0), i).lines
        assert.deepEqual(
          lines.flatMap((l, j) => (l.text !== base[j].text ? [j + 1] : [])),
          [[], [5], [13]][mode],
        )
      }
    }
  assert.deepEqual(
    evidence.map((e) => e.hits),
    [1, 2, 1, 0],
  )
  console.log('6 configurations, 12 head traces and 4 requests passed')
} finally {
  await vite.close()
}
const browser = await chromium.launch()
try {
  for (const width of [320, 375, 760, 1360]) {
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
    await p.goto(base + '/#lab/heads')
    await click('응답과 대기열을 각각 인용')
    await click('두 근거와 시점')
    await audit()
    const next = () => p.locator('nav .j-action').click()
    await next()
    await click('두 번째 출력 차단')
    await see('대기열 보류')
    await p.locator('.mh-formula summary').click()
    await see('≈ 0.0000')
    await audit()
    await next()
    await p.locator('.j-source-line').nth(10).click()
    await click('헤드 2 해설')
    const note = p.locator('.j-line-note')
    assert.match(await note.innerText(), /→ 0.9094/)
    await click('첫 헤드 복제')
    assert.match(await note.innerText(), /→ -0.9094/)
    await click('두 헤드 연결')
    await click('비교용 42%')
    assert.equal(await p.locator('.j-shell .j-output').innerText(), '[-1.1368, -1.1368]')
    await audit()
    await click('줄 설명 닫기')
    await next()
    await click('응답과 대기열을 각각 인용')
    await see('근거 인용 유지')
    await click('응답과 사후 보고')
    await see('근거 인용 악화')
    await click('재도전 답변 채택')
    await see('자동 사용을 보류하세요')
    await click('두 지표를 출처 없이')
    await see('유효 인용 0/2')
    await click('자동 판단 중단')
    await click('D만 인용')
    await see('근거가 부족합니다')
    await audit()
    await p.locator('summary').filter({ hasText: '근거 확인 기록' }).click()
    await click('멀티 헤드만 다시 시작')
    await click('응답 시간만 요약')
    await see('한 지표를 빠뜨렸다')
    await ctx.close()
    console.log(width, 'heads OK')
  }
} finally {
  await browser.close()
}
