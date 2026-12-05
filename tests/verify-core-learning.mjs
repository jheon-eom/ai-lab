// Learning regressions: unseen-data checkpoint selection and concept boundaries.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const BASE = process.env.BASE ?? 'http://127.0.0.1:5173'
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const errors = []
page.on('pageerror', error => errors.push(error.message))
try {
  // The generalization exercise lives in a collapsed advanced section; this anchor opens it.
  await page.goto(`${BASE}/#training::training-generalization`)
  const exercise = page.getByRole('group', { name: '검증 손실로 저장 시점 선택' })
  await exercise.waitFor()
  const choices = exercise.getByRole('button')
  assert.equal(await choices.count(), 3)
  const feedback = page.locator('#training-generalization [role=status]')
  await choices.nth(2).click()
  assert.match(await feedback.innerText(), /과적합/)
  assert.equal(await choices.nth(2).getAttribute('aria-pressed'), 'true')
  await choices.nth(1).focus()
  await page.keyboard.press('Enter')
  assert.match(await feedback.innerText(), /검증 손실이 가장 낮/)
  assert.equal(await choices.nth(1).getAttribute('aria-pressed'), 'true')
  assert.equal(await choices.nth(2).getAttribute('aria-pressed'), 'false')
  await choices.nth(0).click()
  assert.match(await feedback.innerText(), /더 나은 후보/)
  assert.equal(await page.locator('.quiz-question').count(), 5)

  await page.goto(`${BASE}/#full`)
  const timing = page.locator('#full-prefill-decode')
  await timing.waitFor()
  const latency = async () => Number((await timing.locator('.chip').filter({ hasText: /^TPOT/ }).innerText()).match(/TPOT = (\d+)/)[1])
  const throughput = async () => Number((await timing.getByTestId('decode-throughput').innerText()).match(/≈ ([\d.]+)/)[1])
  const firstLatency = await latency()
  const firstThroughput = await throughput()
  await timing.getByRole('slider', { name: '배치 크기', exact: true }).fill('16')
  assert.ok(await latency() > firstLatency, 'More sequences increase per-response latency in the memory approximation')
  assert.ok(await throughput() > firstThroughput, 'Sharing weight reads improves aggregate throughput')

  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    for (const [chapter, section, text] of [
      ['training::training-generalization', 'training-generalization', '데이터 누수'],
      ['embedding', 'embedding-retrieval', '검색용 임베딩'],
      ['attention', 'attn-heatmap', '판단의 근거'],
      ['sampling', 'sampling-softmax', '토큰 확률은 사실일 확률이 아닙니다'],
      ['full', 'full-prefill-decode', '개별 응답의 TPOT는 오히려 늘어납니다'],
    ]) {
      await page.goto(`${BASE}/#${chapter}`)
      const content = page.locator(`#${section}`)
      await content.waitFor()
      assert.ok((await content.innerText()).includes(text), `${chapter}: expected learning boundary`)
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${chapter}: no page overflow at ${width}`)
    }
  }
  assert.deepEqual(errors, [])
  console.log('PASS: checkpoint decision feedback, keyboard choice, exclusive state, preserved quiz count, latency versus throughput, five concept boundaries at 320/390/768/1440px')
} finally {
  await browser.close()
}
