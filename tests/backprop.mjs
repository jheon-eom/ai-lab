import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const base = process.env.BASE ?? 'http://127.0.0.1:5173'
const vite = await createServer({
  server: { middlewareMode: true, hmr: false },
  cacheDir: 'node_modules/.vite-backprop-test',
  optimizeDeps: { noDiscovery: true },
})
try {
  const { forward, step, trainingFile, rates, batches } = await vite.ssrLoadModule(
    '/src/journey/backpropData.ts',
  )
  const { distribution } = await vite.ssrLoadModule('/src/journey/softmaxData.ts')
  const { recent } = await vite.ssrLoadModule('/src/journey/evaluationData.ts')
  for (const batch of batches.keys()) {
    assert(batches[batch].every((text) => !recent.includes(text)))
    const baseline = forward(0.5, batch)
    assert.deepEqual(baseline.probabilities, distribution().probabilities)
    assert.equal(baseline.valid, distribution().mean)
    const eps = 1e-5
    const numerical = (forward(0.5 + eps, batch).loss - forward(0.5 - eps, batch).loss) / (2 * eps)
    for (const rate of rates) {
      const run = step(batch, rate)
      const blocked = step(batch, rate, true)
      assert(Math.abs(run.dw - numerical) < 1e-8)
      assert(Math.abs(run.after.weight - (0.5 - rate * numerical)) < 1e-8)
      assert.equal(blocked.dz, run.dz)
      assert.equal(blocked.dw, 0)
      assert.deepEqual(blocked.before, blocked.after)
      assert.deepEqual(run.before.logits.slice(0, 5), run.after.logits.slice(0, 5))
      const normal = trainingFile(run).lines
      const broken = trainingFile(blocked).lines
      assert.equal(normal.length, 18)
      assert.deepEqual(
        normal.flatMap((r, i) => (r.text === broken[i].text ? [] : [i + 1])),
        [14],
      )
      assert([...normal, ...broken].every((r) => r.example && r.text && r.meaning))
    }
  }
  assert(step(0).dw < 0 && step(1).dw > 0)
  assert(Math.abs(step(2).dw - (step(0).dw + step(1).dw) / 2) < 1e-10)
  assert(step(0, 0.2).after.valid < step(0).before.valid)
  assert(step(0, 1).after.loss < step(0).before.loss)
  assert(step(0, 1).after.valid > step(0).before.valid)
  assert.equal(step(0, 0.2).after.hits, 3)
  assert.equal(step(0, 1).after.hits, 3)
} finally {
  await vite.close()
}

const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 800 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(5000)
  const go = (r) => page.goto(base + '/#lab/' + r)
  const click = (name) => page.getByRole('button', { name }).first().click()
  const choose = (name, i) =>
    page
      .locator('input[name=' + name + ']')
      .nth(i)
      .check()
  const see = (text) => page.getByText(text).filter({ visible: true }).first().waitFor()
  const fit = async () =>
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), page.url())
  await go('backprop-code')
  await click('두 건 함께')
  await page.locator('.j-source-line').nth(12).press('Enter')
  await fit()
  const original = await page.locator('.j-line-note').innerText()
  await page.getByRole('link', { name: '전체 개발 로드맵' }).click()
  await page.getByRole('dialog').waitFor()
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('.j-line-note').innerText(), original)
  await click('바나나 한 건')
  assert.notEqual(await page.locator('.j-line-note').innerText(), original)
  await page.getByRole('link', { name: '학습 사례 선택부터 시작하기' }).click()
  for (const [first, retry, comparison, action, result] of [
    [1, 0, '정답 1건 감소', 0, '배포 조건 미달'],
    [0, 0, '정답 수 유지', 1, '신규 정답 1/2'],
    [2, 1, '자동 판정 비교 보류', 2, '사람 검토 대기'],
  ]) {
    await choose('source', first)
    await choose('plan', first)
    await choose('forecast', 1)
    await click('첫 버전 검사하기')
    await choose('cause', 2)
    await click('메모장 가중치 추적하기')
    await see('예측은 바나나를')
    await fit()
    await go('backprop-gradient')
    await click('기울기 전달 끊기')
    await page.locator('.bp-path button').nth(2).click()
    await see('여기서 0으로')
    await fit()
    await go('backprop-check')
    await see('가중치 유지')
    await click('정상 전달')
    await click('사과 한 건')
    await see('검증 손실 감소')
    await fit()
    await click('버전 선택에 재도전')
    await choose('plan', retry)
    await choose('forecast', 0)
    await choose('reason', 1)
    await click('같은 다섯 건으로 비교하기')
    await see(comparison)
    await fit()
    await choose('decision', 1)
    await choose('check', 1)
    await click('새 고객 메모에 적용하기')
    await choose('action', action)
    await choose('ground', 1)
    await click('신규 메모 판정하기')
    await see(result)
    await see('추가 실행 전에 전달 경로')
    await page.locator('summary').filter({ hasText: '학습 판단 기록' }).click()
    page.once('dialog', (d) => d.accept())
    await click('순전파와 역전파 실습 다시 시작')
    await see('첫 버전 검사하기')
    assert.equal(await page.locator('.mission input:checked').count(), 0)
  }
  console.log(
    'Backprop: 18 configurations, finite differences, blocked gradients, new data, selection and reset passed',
  )
} finally {
  await browser.close()
}
