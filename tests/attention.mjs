import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'
const vite = await createServer({
  server: { middlewareMode: true, hmr: false },
  cacheDir: 'node_modules/.vite-attention-test',
  optimizeDeps: { noDiscovery: true },
})
try {
  const { attention, attentionFile, report } = await vite.ssrLoadModule('/src/journey/attentionData.ts')
  for (const noise of [false, true])
    for (const negative of [false, true])
      for (const mode of [0, 1, 2]) {
        const r = attention(noise, negative, mode)
        const e = Math.exp(mode === 1 ? 1 : Math.SQRT1_2)
        const expected =
          mode === 2
            ? (negative ? -1 : 1) * Math.SQRT1_2
            : ((negative ? -1 : 1) * e + (noise ? 3 : 1)) / (e + (noise ? 5 : 3))
        assert(Math.abs(r.out - expected) < 1e-12)
        assert(Math.abs(r.total - (mode === 2 ? Math.SQRT1_2 : 1)) < 1e-12)
        const lines = attentionFile(r).lines
        assert.equal(lines.length, 11)
        assert.equal(lines.at(-1).example, expected.toFixed(4))
        assert(lines.every((l) => l.text && l.meaning && l.example))
        assert.deepEqual(
          lines.flatMap((l, i) =>
            l.text !== attentionFile(attention(noise, negative, 0)).lines[i].text ? [i + 1] : [],
          ),
          [[], [7], [9]][mode],
        )
      }
  for (let mask = 1; mask < 64; mask++) {
    const ids = [0, 1, 2, 3, 4, 5].filter((i) => mask & (1 << i))
    const r = report(ids)
    assert.equal(r.hits, ids.length <= 3 ? ids.filter((i) => i === 0 || i === 5).length : 0)
    assert.equal(r.pass, mask === 33)
  }
  console.log('12 projections and 63 log excerpts passed')
} finally {
  await vite.close()
}
const browser = await chromium.launch()
try {
  for (const width of [375, 760, 1360]) {
    const ctx = await browser.newContext({ viewport: { width, height: 860 }, reducedMotion: 'reduce' })
    const p = await ctx.newPage()
    p.setDefaultTimeout(5000)
    const base = process.env.BASE ?? 'http://127.0.0.1:5183'
    await p.route('https://**', (route) => route.abort())
    await p.goto(base + '/#lab/attention')
    const click = (name) => p.getByRole('button', { name }).first().click()
    const see = (text) => p.getByText(text, { exact: false }).first().waitFor()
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
    const next = () => p.locator('nav .j-action').click()
    await click('위 발췌 사용')
    await click('필요한 두 행')
    await audit()
    await next()
    await click('알림과 백업 추가')
    await see('원문 불일치')
    await audit()
    await next()
    await p.locator('.j-source-line').nth(6).click()
    await click('스케일링 생략')
    assert.match(await p.locator('.j-line-note').innerText(), /나눗셈 생략/)
    await click('증빙 있음')
    await see('원문 일치')
    await audit()
    await click('줄 설명 닫기')
    await next()
    await click('발췌 전후 비교하기')
    await see('근거 인용 유지')
    const boxes = p.getByRole('checkbox')
    await boxes.first().uncheck()
    await boxes.last().uncheck()
    assert(await p.getByRole('button', { name: '발췌 전후 비교하기' }).isDisabled())
    await boxes.last().check()
    await click('발췌 전후 비교하기')
    await see('근거 인용 악화')
    await click('자동 보고 중단')
    await click('A만 인용')
    await see('예외를 지우면 오답')
    await audit()
    await p.locator('summary').filter({ hasText: '가중합 실습 기록' }).click()
    await click('Self-Attention만 다시 시작')
    await click('마지막 세 행')
    await see('입력 누락')
    await ctx.close()
    console.log(width, 'Self-Attention OK')
  }
} finally {
  await browser.close()
}
