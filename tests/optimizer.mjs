import assert from 'node:assert/strict'
import { createServer } from 'vite'

const vite = await createServer({
  server: { middlewareMode: true, hmr: false },
  cacheDir: 'node_modules/.vite-optimizer-test',
  optimizeDeps: { noDiscovery: true },
})
try {
  const { trials, optimizerFile } = await vite.ssrLoadModule('/src/journey/optimizerData.ts')
  const { forward, step, fmt } = await vite.ssrLoadModule('/src/journey/backpropData.ts')
  assert.deepEqual(
    trials.map((r) => r.pass),
    [true, true, false, false],
  )
  assert.deepEqual(
    trials.map((r) => fmt(r.last)),
    ['1.0387', '0.8831', '3.2616', '1.4490'],
  )
  for (const { rows, rate, adam } of trials) {
    assert.equal(rows.length, 4)
    if (!adam) assert.equal(rows[0].after.weight, step(2, rate).after.weight)
    for (const [i, row] of rows.entries()) {
      const w = row.before.weight
      assert.equal(w, i ? rows[i - 1].after.weight : 0.5)
      const eps = 1e-5
      const numeric = (forward(w + eps, 2).loss - forward(w - eps, 2).loss) / (2 * eps)
      assert(Math.abs(row.g - numeric) < 1e-8)
      // Direct weighted sums check both moving averages without using the recurrence.
      const moment = (beta, power) =>
        (rows.slice(0, i + 1).reduce((sum, r, j) => sum + beta ** (i - j) * r.g ** power, 0) * (1 - beta)) /
        (1 - beta ** (i + 1))
      const d = adam ? moment(0.9, 1) / (Math.sqrt(moment(0.999, 2)) + 1e-8) : numeric
      assert(Math.abs(row.after.weight - (w - rate * d)) < 1e-8)
      const { lines } = optimizerFile(row)
      assert.equal(lines.length, 10)
      assert(lines.every((l) => l.text && l.meaning && l.example))
      assert.equal(lines[7].text, adam ? 'd = mh / (vh**0.5 + 1e-8)' : 'd = g')
      assert.equal(Number(lines[9].example), Number(fmt(row.after.weight)))
    }
  }
  assert(trials[1].rows[3].g > 0 && trials[1].rows[3].direction < 0)
  console.log('Optimizer: 16 updates, numerical gradients, Adam moments and code examples passed')
} finally {
  await vite.close()
}

const { chromium } = await import('playwright')
const base = process.env.BASE ?? 'http://127.0.0.1:5183'
const browser = await chromium.launch()
try {
  const p = await browser.newPage({ viewport: { width: 375, height: 850 } })
  p.setDefaultTimeout(4000)
  const select = (name, i) =>
    p
      .locator('input[name="' + name + '"]')
      .nth(i)
      .check()
  const submit = () => p.locator('form .mission-next').click()
  const see = (text) => p.getByText(text, { exact: false }).first().waitFor()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('dialog', (dialog) => dialog.accept())
  await p.goto(base + '/#lab/optimizer')
  for (const [plan, retry, result] of [
    [0, 0, '유지'],
    [1, 2, '증가'],
    [3, 1, '감소'],
  ]) {
    await select('plan', plan)
    await select('forecast', 1)
    await submit()
    await select('cause', 0)
    await submit()
    await see('한 번 움직인 뒤')
    await p.goto(base + '/#lab/optimizer-check')
    await p.getByRole('button', { name: '학습 설정에 재도전' }).click()
    assert(await p.locator('input[name=plan]').nth(plan).isChecked())
    await select('plan', retry)
    await select('forecast', 0)
    await select('reason', 1)
    await submit()
    await p.getByRole('heading', { name: new RegExp('최종 검증 손실 .*' + result) }).waitFor()
    await select('decision', 2)
    await submit()
    await select('action', 0)
    await select('evidence', 0)
    await submit()
    await see('두 후보 모두 조건을 다시 확인하세요')
    await p.locator('summary').filter({ hasText: '최적화 기록' }).click()
    await p.getByRole('button', { name: '최적화 실습 다시 시작' }).click()
    await see('첫 설정 검사하기')
    assert.equal(await p.locator('input:checked').count(), 0)
  }
  assert.deepEqual(errors, [])
  console.log('Optimizer: same, worse, better, deferral and reset passed')
} finally {
  await browser.close()
}
