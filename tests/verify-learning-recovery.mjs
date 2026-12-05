import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
const page = await context.newPage()
const base = process.env.BASE ?? 'http://127.0.0.1:5173'
try {
  await page.goto(base)
  await page.getByRole('button', { name: '업무에 활용하고 싶어요', exact: true }).click()
  assert.equal(await page.locator('.learning-steps button').count(), 3)
  await page.locator('.learning-steps button').first().click()
  await page.locator('.quiz-section').waitFor()
  assert.ok(page.url().endsWith('#prompt-spec'))
  await page.goto(`${base}/#transistor`)
  const questions = page.locator('.quiz-question')
  await questions.first().waitFor()
  for (const [i, answer] of [1, 0, 1].entries()) {
    await questions.nth(i).locator(`input[value="${answer}"]`).check()
  }
  await page.getByRole('button', { name: '정답 확인', exact: true }).click()
  await page.getByRole('button', { name: /관련 설명 다시 보기/ }).click()
  assert.equal(await page.evaluate(() => document.activeElement.id), 'transistor-scale')
  assert.deepEqual((await new AxeBuilder({ page }).analyze()).violations, [], 'Review-return accessibility')
  await page.getByRole('button', { name: 'Q2 확인 문제로 돌아가기 ↓', exact: true }).click()
  await page.waitForFunction(() => document.querySelectorAll('.quiz-question')[1] === document.activeElement)
  assert.equal(await questions.nth(1).evaluate(el => el === document.activeElement), true)
  await page.getByRole('button', { name: '틀린 문제만 다시 풀기', exact: true }).click()
  assert.equal(await questions.nth(0).locator('input:checked').count(), 1)
  assert.equal(await questions.nth(1).locator('input:checked').count(), 0)
  assert.equal(await questions.nth(2).locator('input:checked').count(), 1)
  assert.equal(await page.getByRole('button', { name: '정답 확인', exact: true }).isEnabled(), false)
  await questions.nth(1).locator('input[value="1"]').check()
  await page.getByRole('button', { name: '정답 확인', exact: true }).click()
  assert.ok(await page.evaluate(() => JSON.parse(localStorage.getItem('ai-lab.understood.v1')).includes('transistor')))
  await page.getByRole('button', { name: '다시 풀기', exact: true }).click()
  assert.equal(await page.locator('.quiz-question input:checked').count(), 0)
  console.log('PASS: goal route, review focus and return, wrong-only retry, pass persistence, full reset')
} finally { await browser.close() }
