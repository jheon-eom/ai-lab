import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'
const vite = await createServer({
  server: { middlewareMode: true, hmr: false },
  cacheDir: 'node_modules/.vite-decoder-test',
  optimizeDeps: { noDiscovery: true },
})
try {
  const { decode, decoderFile, memoRun } = await vite.ssrLoadModule('/src/journey/decoderData.ts')
  const { blockRun } = await vite.ssrLoadModule('/src/journey/blockData.ts')
  const base = decoderFile(decode(0), 0).lines
  for (const mode of [0, 1, 2]) {
    const r = decode(mode)
    assert.deepEqual(
      r.generated,
      [
        [2, 3, 4, 5],
        [1, 1, 1, 1, 1, 1],
        [2, 2, 2, 2, 2, 2],
      ][mode],
    )
    assert.deepEqual(r.frames[0].block.y, blockRun(2).y)
    for (const [i, frame] of r.frames.entries()) {
      assert.equal(frame.before.length, mode === 2 ? 2 : i + 2)
      assert.equal(frame.logits.length, 6)
      assert(Math.abs(frame.probs.reduce((s, n) => s + n, 0) - 1) < 1e-12)
      assert.equal(frame.next, frame.probs.indexOf(Math.max(...frame.probs)))
      assert.deepEqual(
        frame.after,
        mode === 2 || frame.next === 5 ? frame.before : [...frame.before, frame.next],
      )
      if (i > 0) assert.deepEqual(frame.before, r.frames[i - 1].after)
      const file = decoderFile(r, i)
      assert.equal(file.lines.length, 23)
      assert(file.lines.every((l) => l.text && l.meaning && l.example))
      assert.deepEqual(
        file.lines.flatMap((l, j) => (l.text === base[j].text ? [] : [j + 1])),
        [[], [4], [23]][mode],
      )
    }
  }
  assert.deepEqual(
    [0, 1, 2, 3].map((i) => memoRun(i).hits),
    [1, 2, 3, 3],
  )
  assert.deepEqual(
    [0, 1, 2, 3].map((i) => memoRun(i).pass),
    [false, false, false, true],
  )
  console.log('16 decoding steps, 368 explanations and four limits passed')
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
    await p.goto(base + '/#lab/decoder')
    await click('자유 생성')
    await click('모델이 종료 신호')
    await audit()
    const next = () => p.locator('nav .j-action').click()
    await next()
    await p.locator('.dc-detail summary').click()
    await see('≈ 2.9852')
    await click('무작위 초기 투영')
    for (let j = 0; j < 6; j++) await click('한 토큰 붙이기')
    await see('종료 신호가 없습니다')
    await see('입력 길이 7 → 8')
    assert.equal(await p.locator('.dc-strip > span').count(), 8)
    await audit()
    await click('한 단계 뒤로')
    assert.equal(await p.locator('.dc-strip > span').count(), 7)
    await next()
    await p.locator('.j-source-line').nth(3).click()
    const note = p.locator('.j-line-note')
    assert.match(await note.innerText(), /무작위 초기 투영/)
    await click('입력 갱신 제거')
    assert.match(await note.innerText(), /선택 열 2/)
    for (let j = 0; j < 6; j++) await click('출력만 하고 계속')
    await see('입력 길이 2 → 2')
    assert.equal(await p.locator('.dc-strip > span').count(), 2)
    await audit()
    await click('줄 설명 닫기')
    await click('생성 다시 보기')
    await see('아직 출력한 문구가 없습니다')
    await next()
    await click('3토큰 제한')
    await see('본문 보존 유지')
    await see('종료 확인 → 미확인')
    await click('재도전 설정 채택')
    await see('자동 인계를 보류하세요')
    await click('1토큰 제한')
    await see('본문 보존 악화')
    await click('자동 인계 보류')
    await click('첫 조건만 발송')
    await see('수수료 조건이 누락됐습니다')
    await audit()
    await p.locator('summary').filter({ hasText: '생성 기록' }).click()
    await click('디코더만 다시 시작')
    await click('1토큰 제한')
    await see('필수 항목 1/3')
    await ctx.close()
    console.log(width, 'decoder OK')
  }
} finally {
  await browser.close()
}
