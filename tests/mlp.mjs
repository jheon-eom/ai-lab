import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const base = process.env.BASE ?? 'http://127.0.0.1:5173'
const vite = await createServer({
  server: { middlewareMode: true, hmr: false },
  cacheDir: 'node_modules/.vite-mlp-test',
  optimizeDeps: { noDiscovery: true },
})
try {
  const { pairs, forward, mlpFile, routeTickets } = await vite.ssrLoadModule('/src/journey/mlpData.ts')
  for (let a = -2; a <= 2; a += 0.5)
    for (let b = -2; b <= 2; b += 0.5)
      for (let c = -2; c <= 2; c += 0.5) assert(!pairs.every((_, i) => forward(i, 0, [a, b, c]).pass))
  for (const [i, [a, b]] of pairs.entries()) {
    assert.equal(forward(i, 1).score, -0.5)
    assert.equal(forward(i, 2).score, Math.abs(a - b) - 0.5)
    assert(forward(i, 2).pass)
    const old = mlpFile(i, false).lines
    const next = mlpFile(i, true).lines
    assert.deepEqual(
      old.flatMap((row, k) => (row.text === next[k].text ? [] : [k + 1])),
      [5],
    )
    assert(next.every((r) => r.example && r.meaning))
  }
  for (const [policy, errors] of [
    [0, [1, 2, 0]],
    [1, [0, 2, 0]],
    [2, [0, 0, 0]],
    [3, [0, 0, 0]],
  ]) {
    for (const [v, n] of errors.entries()) {
      const result = routeTickets(policy, v)
      assert.equal(result.errors, n)
      assert.equal(result.reviews, [0, 1, 0, 4][policy])
      assert.equal(result.pass, !n && policy !== 3)
    }
  }
} finally {
  await vite.close()
}
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 800 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(4000)
  const go = (route) => page.goto(base + '/#lab/' + route)
  const click = (name) => page.getByRole('button', { name }).first().click()
  const choose = (name, i) =>
    page
      .locator('input[name=' + name + ']')
      .nth(i)
      .check()
  const see = (t) => page.getByText(t).filter({ visible: true }).first().waitFor()
  const fit = async () =>
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), page.url())
  await go('mlp-code')
  await click('ReLU 적용')
  await page.locator('.j-source-line').nth(4).press('Enter')
  await fit()
  await page.getByRole('link', { name: '전체 개발 로드맵' }).click()
  await page.getByRole('dialog').waitFor()
  await page.keyboard.press('Escape')
  assert.match(await page.locator('.j-line-note').innerText(), /ReLU/)
  await page.getByRole('link', { name: '문의 배정 첫 시도부터 시작하기' }).click()
  for (const [first, retry, comparison, action, verdict] of [
    [2, 0, '오배정 1건 증가 · 검토 유지', 0, 'A가 전담팀으로 잘못'],
    [0, 0, '오배정 유지 · 검토 유지', 1, 'A는 종합팀'],
    [3, 2, '오배정 유지 · 검토 4건 감소', 2, '검토 한도를 한 건 초과'],
  ]) {
    await choose('policy', first)
    await choose('forecast', 0)
    await click('첫 배정 확인하기')
    await choose('cause', 0)
    await click('메모장 추천으로 실험하기')
    await see('3 / 4 통과')
    await fit()
    await go('mlp-check')
    await click('문의 배정에 재도전')
    await choose('policy', retry)
    await choose('forecast', 1)
    await choose('reason', 0)
    await click('같은 네 문의 비교하기')
    await see(comparison)
    await fit()
    await choose('decision', 1)
    await choose('limit', 0)
    await click('새 언어의 문의 검증하기')
    await choose('action', action)
    await choose('ground', 1)
    await click('두 문의 판정하기')
    await see(verdict)
    await page.locator('summary').filter({ hasText: '문의 배정 기록' }).click()
    page.once('dialog', (d) => d.accept())
    await click('MLP 실습 다시 시작')
    await see('첫 배정 확인하기')
    assert.equal(await page.locator('.mission input:checked').count(), 0)
  }
  console.log(
    'MLP: 729 linear settings, 4 inputs, both code versions, 12 routing combinations, recovery and reset passed',
  )
} finally {
  await browser.close()
}
