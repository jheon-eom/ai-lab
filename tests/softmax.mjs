import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'
const base = process.env.BASE ?? 'http://127.0.0.1:5173'
const vite = await createServer({
  server: { middlewareMode: true, hmr: false },
  cacheDir: 'node_modules/.vite-softmax-test',
  optimizeDeps: { noDiscovery: true },
})
try {
  const { distribution, softmax, sample, assess, targets, softmaxFile } = await vite.ssrLoadModule(
    '/src/journey/softmaxData.ts',
  )
  for (const value of [-2, 0, 1.5, 3, 6]) {
    const d = distribution(value)
    const shifted = distribution(value, true)
    assert.deepEqual(d.probabilities, shifted.probabilities)
    assert.deepEqual(d.losses, shifted.losses)
    assert(d.probabilities.every((p) => p > 0 && p < 1))
    assert(Math.abs(d.probabilities.reduce((a, b) => a + b) - 1) < 1e-12)
    assert.deepEqual(d.winners, value === 1.5 ? [4, 5] : value > 1.5 ? [5] : [4])
    for (const [i, target] of targets.entries()) {
      const expected = Math.log2(d.logits.reduce((s, z) => s + Math.exp(z - d.logits[target]), 0))
      assert(Math.abs(expected - d.losses[i]) < 1e-12)
      for (const data of [d, shifted]) {
        const lines = softmaxFile(data, i).lines
        assert.equal(lines.length, 12)
        assert(lines.every((l) => l.text && l.meaning && l.example))
      }
    }
    for (let n = 0; n < 100; n++)
      assert.equal(sample(d.probabilities, n / 100).filter((r) => r.chosen).length, 1)
  }
  assert.deepEqual(softmax([1000, 1000]).probabilities, [0.5, 0.5])
  assert.equal(sample([0.5, 0.5], 0.5)[1].chosen, true)
  assert(distribution(6).losses[1] > distribution(3).losses[1])
  assert(distribution(6).mean > distribution(3).mean)
  for (const scale of [1, 2, 4])
    for (let i = 0; i < 4; i++) {
      const r = assess(i, scale)
      assert.equal(r.errors, i < 2 ? 1 : 0)
      assert.equal(r.reviews, [0, scale === 1 ? 2 : 1, scale === 4 ? 1 : 2, 5][i])
      assert.equal(r.pass, i === 2)
      assert.deepEqual(
        r.rows.map((row) => row.winner),
        [0, 1, 0, 0, 1],
      )
    }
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
  await go('softmax-code')
  await click('모든 로짓에 1000 더하기')
  await page.locator('.j-source-line').nth(3).press('Enter')
  await fit()
  await page.getByRole('link', { name: '전체 개발 로드맵' }).click()
  await page.getByRole('dialog').waitFor()
  await page.keyboard.press('Escape')
  assert.match(await page.locator('.j-line-note').innerText(), /1001.5/)
  await page.getByRole('link', { name: '자동 전송 첫 시도부터 시작하기' }).click()
  for (const [first, retry, comparison, action, result] of [
    [2, 0, '오전송 1건 증가 · 검토 2건 감소', 0, 'A 오승인'],
    [1, 1, '오전송 유지 · 검토 유지', 1, 'A 차단 · B 승인'],
    [3, 2, '오전송 유지 · 검토 3건 감소', 2, '두 건 검토 대기'],
  ]) {
    await choose('policy', first)
    await choose('forecast', 1)
    await click('첫 전송 결과 확인하기')
    await choose('cause', 0)
    await click('메모장 점수로 실험하기')
    await see('100.00%')
    if (!(await page.getByRole('button', { name: '공통 이동 취소' }).count()))
      await click('모든 로짓에 1000 더하기')
    await fit()
    assert(
      await page
        .locator('.sm-bar code')
        .evaluateAll((nodes) => nodes.every((n) => n.scrollWidth <= n.clientWidth)),
    )
    await go('softmax-sample')
    await click('0.91')
    await see('추첨값 0.91 → 사과를')
    await fit()
    await go('softmax-loss')
    await click('자동 전송에 재도전')
    await choose('policy', retry)
    await choose('forecast', 0)
    await choose('reason', 0)
    await click('같은 다섯 건으로 비교하기')
    await see(comparison)
    await fit()
    await choose('decision', 1)
    await choose('limit', 0)
    await click('배포 승인에 적용하기')
    await choose('action', action)
    await choose('ground', 1)
    await click('승인 결과 확인하기')
    await see(result)
    await page.locator('summary').filter({ hasText: '자동 전송 기록' }).click()
    page.once('dialog', (d) => d.accept())
    await click('Softmax 실습 다시 시작')
    await see('첫 전송 결과 확인하기')
    assert.equal(await page.locator('.mission input:checked').count(), 0)
  }
  console.log('Softmax checks passed: shift, ties, 500 draws, validation loss, policy/scale, transfer, reset')
} finally {
  await browser.close()
}
