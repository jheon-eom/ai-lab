import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'
const vite = await createServer({
  server: { middlewareMode: true, hmr: false },
  cacheDir: 'node_modules/.vite-rnn-test',
  optimizeDeps: { noDiscovery: true },
})
try {
  const { memo, rnnFile, inspectLog, initialRows, logs } = await vite.ssrLoadModule('/src/journey/rnnData.ts')
  for (const negative of [false, true])
    for (const near of [false, true]) {
      const normal = memo(negative, near, false)
      const broken = memo(negative, near, true)
      assert.equal(normal.output, near ? (negative ? '거절' : '승인') : '보류')
      assert.equal(broken.last, 0)
      assert.equal(broken.output, '보류')
      assert.deepEqual(normal.tokens.slice(-2), ['처리', '결과는'])
      assert.equal(normal.last.toFixed(4), (negative ? '-' : '') + (near ? '0.3288' : '0.0535'))
      for (let index = 0; index < 8; index++) {
        const a = rnnFile(normal, index).lines,
          b = rnnFile(broken, index).lines
        assert.equal(a.length, 14)
        assert.deepEqual(
          a.flatMap((l, i) => (l.text === b[i].text ? [] : [i + 1])),
          [7],
        )
        assert([...a, ...b].every((l) => l.text && l.meaning && l.example))
        assert(a[6].example.includes(normal.rows[index].h.toFixed(4)))
        assert.equal(a[13].example, normal.output)
      }
    }
  assert.deepEqual(
    initialRows.map((ids) => inspectLog(ids).tokens),
    [15, 14, 29, 10],
  )
  for (let mask = 1; mask < 64; mask++) {
    const ids = logs.flatMap((_, i) => (mask & (1 << i) ? [i] : []))
    const r = inspectLog(ids)
    assert.equal(r.cause, ids.includes(0) && ids.length <= 4)
    assert.equal(r.symptom, ids.includes(5))
    assert.equal(r.pass, mask === 33)
    assert.equal(
      r.tokens,
      ids
        .map((i) => logs[i])
        .join(' ')
        .split(' ').length,
    )
  }
  console.log('RNN: 8 runs, 64 token explanations and 63 log excerpts passed')
} finally {
  await vite.close()
}
const browser = await chromium.launch()
try {
  for (const width of [375, 760, 1360]) {
    const ctx = await browser.newContext({ viewport: { width, height: 850 } })
    const p = await ctx.newPage()
    p.setDefaultTimeout(6000)
    const select = (name, i) =>
      p
        .locator('input[name="' + name + '"]')
        .nth(i)
        .check()
    const submit = () => p.locator('form .mission-next').click()
    const see = (text) => p.getByText(text, { exact: false }).first().waitFor()
    p.on('dialog', (d) => d.accept())
    const base = process.env.BASE ?? 'http://127.0.0.1:5183'
    await p.goto(base + '/#lab/rnn')
    for (const [range, change] of [
      [3, '유지'],
      [0, '개선'],
      [1, '악화'],
    ]) {
      await select('range', range)
      await select('forecast', 0)
      if (width === 760 && range === 3) {
        const audit = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
        assert.deepEqual(
          audit.violations.map((v) => v.id),
          [],
        )
      }
      await submit()
      if (range === 3) await see('두 근거와 예산 충족')
      await select('cause', range === 3 ? 3 : 0)
      await submit()
      await see('마지막 두 단어가 같아도')
      await p.goto(base + '/#lab/rnn-check')
      await p.getByRole('button', { name: '장애 로그에 재도전' }).click()
      const rows = p.getByRole('checkbox')
      if (range === 0) {
        await rows.nth(1).uncheck()
        await rows.nth(2).uncheck()
        await p.getByRole('button', { name: '빠진 근거만 추가하기' }).click()
      }
      if (range === 1) await rows.nth(5).uncheck()
      await select('reason', range === 3 ? 3 : 1)
      await submit()
      await see('근거 회수 ' + change)
      await select('decision', 2)
      await submit()
      await select('excerpt', 0)
      await select('action', 2)
      await submit()
      await see('4조를 다시 요청하세요')
      await p.locator('summary').filter({ hasText: '장애 로그 기록' }).click()
      await p.getByRole('button', { name: 'RNN 실습 다시 시작' }).click()
      await see('첫 로그 분석하기')
      assert.equal(await p.locator('input:checked').count(), 0)
    }
    await ctx.close()
    console.log(width, 'RNN: first success, recovery, worsening, handoff and reset passed')
  }
} finally {
  await browser.close()
}
