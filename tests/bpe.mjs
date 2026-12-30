import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'
const vite = await createServer({
  server: { middlewareMode: true, hmr: false },
  cacheDir: 'node_modules/.vite-bpe-test',
  optimizeDeps: { noDiscovery: true },
})
try {
  const { model, encode, learn, merge, restore, corpus, samples, bpeFile, assessBatch, log } =
    await vite.ssrLoadModule('/src/journey/bpeData.ts')
  assert.equal(corpus.length, 3)
  assert.equal(model.rules.length, 20)
  assert.equal(model.vocab.length, 276)
  assert.deepEqual(learn(['a', 'b', 'a', 'b'], 2).rules, [])
  assert.deepEqual(merge([1, 1, 1], { left: 1, right: 1, id: 256 }), [256, 1])
  assert.equal(restore([262]), '파일')
  assert.equal(restore([269]), '.ts')
  assert.equal(restore([275]), '.ts 메모')
  assert.equal(encode(log).length, 22)
  for (let n = 1; n <= 20; n++) {
    assert.equal(model.rules[n - 1].id, n + 255)
    assert.equal(model.rules[n - 1], model.candidates[n - 1][0])
    for (const [i, s] of samples.entries()) {
      const baseline = bpeFile(n, i, false).lines
      for (const reverse of [false, true]) {
        const ids = encode(s, n, reverse)
        assert.equal(restore(ids), s)
        const file = bpeFile(n, i, reverse)
        assert.equal(file.lines.length, 20)
        assert(file.lines.every((l) => l.text && l.meaning && l.example))
        assert.deepEqual(JSON.parse(file.lines.at(-1).example), ids)
        assert.deepEqual(
          file.lines.flatMap((l, j) => (l.text !== baseline[j].text ? [j + 1] : [])),
          reverse ? [18] : [],
        )
      }
    }
  }
  const all = [0, 1, 2, 3, 4]
  assert.deepEqual(
    all.map((i) => assessBatch(i).delivered),
    [0, 3, 1, 3, 0],
  )
  assert.deepEqual(
    all.map((i) => assessBatch(i, 0).delivered),
    [0, 1, 1, 3, 0],
  )
  assert.deepEqual(
    all.map((i) => assessBatch(i).total),
    [83, 90, 90, 97, 52],
  )
  assert.deepEqual(
    all.map((i) => assessBatch(i).pass),
    [false, true, false, true, false],
  )
  console.log('280 BPE configurations, 10 batching plans and round trips passed')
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
    const see = (t) => p.locator('main').getByText(t, { exact: false }).filter({ visible: true }).first().waitFor()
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
    await p.goto(base + '/#lab/bpe')
    await click('두 건')
    await click('앞 두 건')
    await see('전달 경로 3/3')
    await click('모든 경로가')
    await audit()
    const next = () => p.locator('nav .j-action').click()
    await next()
    await p.locator('.bpe-info summary').first().click()
    await see('선택 · ID 236 + 157')
    await click('20회 · 전체')
    await click('다국어 로그')
    await see('12자 · 24바이트 → 22토큰')
    await p.locator('.bpe-info summary').last().click()
    await see('원문과 일치합니다')
    await audit()
    await next()
    await p.locator('.j-source-line').nth(19).press('Enter')
    const note = p.locator('.j-line-note code')
    assert.equal(JSON.parse(await note.innerText()).length, 22)
    await click('역순 적용')
    assert.equal(JSON.parse(await note.innerText()).length, 23)
    await click('학습 A')
    assert.equal(JSON.parse(await note.innerText()).length, 39)
    await click('배운 순서')
    assert.equal(JSON.parse(await note.innerText()).length, 24)
    await click('이전 병합')
    assert.equal(JSON.parse(await note.innerText()).length, 25)
    await audit()
    await click('줄 설명 닫기')
    await next()
    await click('한 건씩 세 번')
    await see('경로 전달 유지')
    await click('첫 한 건')
    await see('경로 전달 악화')
    await see('53 + 8 = 61')
    await click('경로를 빼고')
    await click('새 묶음 채택')
    await see('전송을 보류하세요')
    await click('자동 전송 보류')
    await click('위험 표시를 삭제')
    await see('위험 표시가 빠집니다')
    await audit()
    await p.locator('summary').filter({ hasText: '요청 묶음 기록' }).click()
    await click('BPE만 다시 시작')
    await see('글자 수만 보고 한 번에')
    await ctx.close()
    console.log(width, 'BPE OK')
  }
} finally {
  await browser.close()
}
