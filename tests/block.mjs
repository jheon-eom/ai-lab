import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'
const vite = await createServer({
  server: { middlewareMode: true, hmr: false },
  cacheDir: 'node_modules/.vite-block-test',
  optimizeDeps: { noDiscovery: true },
})
try {
  const { blockRun, blockFile, fmtBlock } = await vite.ssrLoadModule('/src/journey/blockData.ts')
  const base = blockFile(blockRun(2)).lines
  const near = (a, b) => assert(Math.abs(a - b) < 1e-10)
  for (let mode = 0; mode < 5; mode++) {
    const r = blockRun(mode)
    near(r.a[0] + r.a[1], 1)
    if (mode !== 3)
      for (const row of r.z)
        near(
          row.reduce((s, n) => s + n, 0),
          0,
        )
    near(
      r.u.reduce((s, n) => s + n, 0),
      0,
    )
    assert.equal(r.included.map(Number).join(''), ['010', '110', '111', '100', '001'][mode])
    assert.equal(r.hits, [1, 2, 3, 1, 1][mode])
    const lines = blockFile(r).lines
    assert.equal(lines.length, 16)
    assert(lines.every((l) => l.text && l.meaning && l.example))
    assert.equal(lines.at(-1).example, r.y.map(fmtBlock).join(', '))
    assert.deepEqual(
      lines.flatMap((l, i) => (l.text === base[i].text ? [] : [i + 1])),
      [[11], [14], [], [6], [15]][mode],
    )
  }
  console.log('5 block variants, 80 line explanations passed')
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
    await p.goto(base + '/#lab/block')
    await click('버전 C')
    await click('두 잔차와 MLP')
    await audit()
    const next = () => p.locator('nav .j-action').click()
    await next()
    await see('두 근거를 토큰별로')
    assert.equal(await p.locator('.tb-cut').count(), 0)
    await click('D · 첫 정규화')
    await see('정규화를 건너뛰어')
    await click('어텐션과 잔차')
    await see('[1.0000, 0.5483, 0.0000]')
    await click('MLP 변환')
    await click('B · MLP 제거')
    await see('은닉값은 계산')
    await click('출력과 잔차')
    await click('E · 둘째 잔차')
    await see('둘째 잔차 끊김')
    await audit()
    await next()
    for (const [name, num, example, hits] of [
      ['A · 첫 잔차', 11, '원본 경로 제거', 1],
      ['B · MLP', 14, '[0.0000, 0.0000, 0.0000]', 2],
      ['D · 첫 정규화', 6, '[0.0000, 1.0000, 0.0000]', 1],
      ['E · 둘째 잔차', 15, '중간 상태 제거', 1],
    ]) {
      await p
        .locator('.j-source-line')
        .nth(num - 1)
        .press('Enter')
      await click(name)
      assert((await p.locator('.j-line-note').innerText()).includes(example))
      assert.equal(await p.locator('.tb-cut').count(), 1)
      assert.equal(await p.locator('.tb-output [data-kept=true]').count(), hits)
      await click('C · 전체 연결')
      assert.equal(await p.locator('.tb-output [data-kept=true]').count(), 3)
      await click('줄 설명 닫기')
    }
    await audit()
    await next()
    await click('C · 전체 연결')
    await see('항목 보존 유지')
    await click('A · 첫 잔차')
    await see('항목 보존 악화')
    await click('재도전 버전 채택')
    await see('필수 항목이 빠졌습니다')
    await click('자동 요약 보류')
    await click('그대로 공지')
    await see('복구 기준이 빠졌습니다')
    await audit()
    await p.locator('summary').filter({ hasText: '블록 검증 기록' }).click()
    await click('Transformer 블록만 다시 시작')
    await click('버전 B')
    await see('요약에 남은 항목 2/3')
    await ctx.close()
    console.log(width, 'block OK')
  }
} finally {
  await browser.close()
}
