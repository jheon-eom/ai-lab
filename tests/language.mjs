import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { chromium } from 'playwright'
const vite = await createServer({
  server: { middlewareMode: true, hmr: false },
  cacheDir: 'node_modules/.vite-language-test',
  optimizeDeps: { noDiscovery: true },
})
try {
  const { evaluate, serve, sets, generatorFile } = await vite.ssrLoadModule('/src/journey/languageData.ts')
  const { score, train } = await vite.ssrLoadModule('/src/journey/evaluationData.ts')
  const { trials } = await vite.ssrLoadModule('/src/journey/optimizerData.ts')
  assert.equal(evaluate(2, 0).mean, trials[1].last)
  assert.equal(new Set([...train, ...sets.flat()]).size, train.length + 8)
  for (const period of [0, 1]) {
    const ref = score(sets[period], 1)
    assert.equal(evaluate(0, period).mean, ref.mean)
    assert.deepEqual(
      [0, 1, 2].map((m) => evaluate(m, period).hits),
      period ? [3, 3, 1] : [1, 1, 3],
    )
    for (const model of [0, 1, 2]) {
      const r = evaluate(model, period)
      assert(Math.abs(r.p.reduce((a, b) => a + b, 0) - 1) < 1e-12)
      for (const policy of [0, 1, 2]) {
        const result = serve({ model, policy }, period)
        assert.equal(result.manual + result.errors + result.hits, 4)
        assert.equal(result.manual, policy === 2 || (policy === 1 && model === 2) ? 4 : 0)
        assert(!(result.pass && serve({ model, policy }, 1 - period).pass))
      }
      if (model === 0) continue
      const normal = generatorFile(model, period, false).lines
      const broken = generatorFile(model, period, true).lines
      assert.equal(normal.length, 14)
      assert.deepEqual(
        normal.flatMap((l, i) => (l.text === broken[i].text ? [] : [i + 1])),
        [10],
      )
      assert([...normal, ...broken].every((l) => l.meaning && l.text && l.example))
      assert(normal[13].example.startsWith(r.top))
      assert(broken[13].example.startsWith(evaluate(1, period).top))
    }
  }
  console.log('Language: both periods, 18 decisions and 8 file examples passed')
} finally {
  await vite.close()
}
const browser = await chromium.launch()
try {
  const p = await browser.newPage({ viewport: { width: 375, height: 820 } })
  p.setDefaultTimeout(5000)
  const select = (name, i) =>
    p
      .locator('input[name="' + name + '"]')
      .nth(i)
      .check()
  const submit = () => p.locator('form .mission-next').click()
  const see = (text) => p.getByText(text, { exact: false }).first().waitFor()
  p.on('dialog', (d) => d.accept())
  const base = process.env.BASE ?? 'http://127.0.0.1:5183'
  await p.goto(base + '/#lab/language')
  for (const [model, policy, retry, nextPolicy, change] of [
    [2, 0, 0, 0, '감소'],
    [0, 2, 2, 1, '유지'],
    [0, 0, 2, 0, '증가'],
  ]) {
    await select('model', model)
    await select('policy', policy)
    await submit()
    await select('cause', 2)
    await submit()
    await see('같은 입력에서 가중치')
    await p.goto(base + '/#lab/language-check')
    await p.getByRole('button', { name: '추천기 선택에 재도전' }).click()
    assert(await p.locator('input[name=policy]').nth(policy).isChecked())
    await select('model', retry)
    await select('policy', nextPolicy)
    await select('reason', 1)
    await submit()
    await see('검증 메모 · 정답 ' + change)
    await select('decision', 0)
    await submit()
    await select('action', 1)
    await select('evidence', 0)
    await submit()
    await see('두 요청에 같은 단어')
    await p.locator('summary').filter({ hasText: '추천기 교체 기록' }).click()
    await p.getByRole('button', { name: '신경망 언어 모델 실습 다시 시작' }).click()
    await see('첫 추천기 검사하기')
    assert.equal(await p.locator('input:checked').count(), 0)
  }
  console.log(
    'Language: first choice, policy restoration, all three changes, failed transfer and reset passed',
  )
} finally {
  await browser.close()
}
