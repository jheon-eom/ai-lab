import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'
const vite = await createServer({
  server: { middlewareMode: true, hmr: false },
  cacheDir: 'node_modules/.vite-clean-test',
  optimizeDeps: { noDiscovery: true },
})
try {
  const { docs, clean, cleanFiles, review, firstIds } = await vite.ssrLoadModule('/src/journey/cleanData.ts')
  const expected = ['DEFGH', 'DEGH', 'FGH', 'GH']
  for (let i = 0; i < 4; i++) {
    const r = clean(!!(i & 1), !!(i & 2))
    const ids = firstIds(i)
    assert.equal(r.train.map((d) => d.id).join(''), 'ABC')
    assert.equal(ids.join(''), expected[i])
    assert.equal(review(ids).hits, [4, 3, 2, 1][i])
    for (let j = 0; j < docs.length; j++) {
      const [data, code] = cleanFiles(r, j)
      assert.deepEqual(
        data.lines.map((l) => JSON.parse(l.text)),
        docs,
      )
      assert.equal(code.lines.length, 15)
      assert([...data.lines, ...code.lines].every((l) => l.text && l.meaning && l.example))
      assert(data.lines[j].example.includes(r.trace[j].reason))
      const base = cleanFiles(clean(true, true), j)[1]
      assert.deepEqual(
        code.lines.flatMap((l, k) => (l.text !== base.lines[k].text ? [k + 1] : [])),
        [[8, 10], [10], [8], []][i],
      )
    }
  }
  for (let mask = 1; mask < 32; mask++) {
    const ids = [...'DEFGH'].filter((_, j) => mask & (1 << j))
    const r = review(ids)
    assert.equal(r.pass, mask === 24)
    assert.equal(r.hits, ids.length - Number(ids.includes('H')))
    assert.equal(r.errors, [...'DEFGH'].filter((c) => ids.includes(c) !== 'GH'.includes(c)).length)
    assert.equal(r.tokens, 6 * ids.length)
  }
  console.log('4 pipelines, 32 document traces and 31 evaluation sets passed')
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
    await p.goto(base + '/#lab/clean')
    await click('이 기록만으로')
    await click('허용 출처와 원본')
    await see('적중 1/2건')
    await click('허용된 새 원본만')
    await audit()
    const next = () => p.locator('nav .j-action').click()
    await next()
    await click('원본별 첫 건만')
    await see('제외 대상 1건')
    await click('로그 보관 기간')
    await click('허용 출처만 통과')
    await see('→ 출처 제외')
    await audit()
    await next()
    const line = (n) => p.locator('.j-source-line').nth(n - 1)
    const note = p.locator('.j-line-note')
    await line(4).press('Enter')
    assert.match(await note.innerText(), /A의 사본 제외/)
    await click('clean.py')
    assert.equal(await note.count(), 0)
    await line(10).press('Enter')
    assert.match(await note.innerText(), /pay → True · A/)
    await p.getByRole('button', { name: 'F', exact: true }).click()
    assert.match(await note.innerText(), /출처 검사에서 이미 제외/)
    await click('모든 출처 통과')
    assert.match(await note.innerText(), /logs → False/)
    await audit()
    await click('줄 설명 닫기')
    await next()
    const rows = p.getByRole('checkbox')
    await click('같은 추천기로 비교')
    await see('평가 구성 유지')
    await rows.last().uncheck()
    await rows.nth(3).uncheck()
    assert(await p.getByRole('button', { name: '같은 추천기로 비교' }).isDisabled())
    await rows.nth(3).check()
    await click('같은 추천기로 비교')
    await see('평가 구성 악화')
    await see('적중 1/1건')
    await see('빠진 새 원본 H')
    await click('재구성한 평가표 채택')
    await see('채택할 수 없습니다')
    await click('비교 중단')
    await click('언어가 다르므로')
    await see('학습 자료와 같은 원본')
    await audit()
    await p.locator('summary').filter({ hasText: '문서 평가 기록' }).click()
    await click('데이터 정제만 다시 시작')
    await see('새 문서에서도 80% 이상')
    await ctx.close()
    console.log(width, 'clean OK')
  }
} finally {
  await browser.close()
}
