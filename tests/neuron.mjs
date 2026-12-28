import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const base = process.env.BASE ?? 'http://127.0.0.1:5173'
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 800 } })
  page.setDefaultTimeout(4000)
  const go = (route) => page.goto(base + '/#lab/' + route)
  const choose = (name, i) =>
    page
      .locator('input[name="' + name + '"]')
      .nth(i)
      .check()
  const click = (name) => page.getByRole('button', { name }).first().click()
  const see = (text) => page.getByText(text).filter({ visible: true }).first().waitFor()
  await go('neuron-check')
  await page.getByRole('link', { name: '긴급 문의 첫 시도부터 시작하기' }).click()
  for (const [first, retry, expected, action, result] of [
    [2, 0, '악화 · 오류 증가', 0, '오탐 1건'],
    [0, 1, '오류 수 유지', 1, '오탐 0건'],
    [3, 3, '자동 판정 비교 보류', 2, '결제팀의 규격 확인'],
  ]) {
    await choose('strategy', first)
    await choose('forecast', 1)
    await click('첫 분류 확인하기')
    await choose('cause', 0)
    await click('메모장 뉴런으로 확인하기')
    await see('입력 하나만 바꿔 볼까요?')
    await go('neuron-check')
    await click('같은 문의에 재도전')
    await choose('strategy', retry)
    await choose('forecast', 2)
    await choose('reason', 2)
    await page.getByRole('link', { name: '전체 개발 로드맵' }).click()
    await page.getByRole('dialog').waitFor()
    await page.keyboard.press('Escape')
    assert(await page.locator('input[name=strategy]').nth(retry).isChecked())
    await click('같은 네 건으로 비교하기')
    await see(expected)
    await choose('decision', 1)
    await choose('limit', 0)
    await click('결제 알림에 적용하기')
    await choose('action', action)
    await choose('ground', action)
    await click('두 알림 검증하기')
    await see(result)
    await see('3/4 통과')
    await page.locator('.mission summary').click()
    page.once('dialog', (d) => d.accept())
    await click('뉴런 실습 다시 시작')
    await see('첫 분류 확인하기')
    assert.equal(await page.locator('.mission input:checked').count(), 0)
  }
  console.log('Neuron comparison, transfer, roadmap return and reset passed')
} finally {
  await browser.close()
}
