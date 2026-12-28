import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const base = process.env.BASE ?? 'http://127.0.0.1:5173'
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 800 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(4000)
  const go = (route) => page.goto(base + '/#lab/' + route)
  const radio = (name, i) => page.locator('input[name="' + name + '"]').nth(i)
  const select = (name, i) => radio(name, i).check()
  const click = (name) => page.getByRole('button', { name }).first().click()
  const see = (text) => page.getByText(text).filter({ visible: true }).first().waitFor()
  const fit = async () =>
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await go('matrix-parallel')
  await page.getByRole('link', { name: '실시간 추천 첫 시도부터 시작하기' }).click()
  for (const [first, retry, comparison, night, result] of [
    [1, 2, '첫 응답 4칸 증가 · 전체 완료 26칸 단축', 0, '납기 초과 · 전체 576칸'],
    [2, 2, '첫 응답 유지 · 전체 완료 유지', 1, '납기 초과 · 전체 80칸'],
    [3, 0, '직접 입력 포함 · 시간 비교 보류', 3, '담당자 인계 · 납기 판정 보류'],
    [0, 3, '직접 입력 포함 · 시간 비교 보류', 2, '납기 충족 · 전체 28칸'],
  ]) {
    await select('batch', first)
    await select('forecast', 1)
    await fit()
    await click('첫 처리 결과 확인하기')
    await select('cause', 0)
    await click('세 후보의 계산 살펴보기')
    await see('뉴런 저장 기록 없음')
    assert.equal(await page.getByRole('button', { name: '뉴런 설정 가져오기' }).count(), 0)
    await go('matrix-code')
    await click('오늘 · 직전 바나나')
    await page.locator('.j-source-line').nth(2).press('Enter')
    const explanation = page.locator('.j-line-note')
    assert.match(await explanation.innerText(), /\[1, 0\]/)
    await click('입력 순서 뒤집기')
    await see('입력 오류입니다')
    assert.match(await explanation.innerText(), /\[0, 1\]/)
    await fit()
    await go('matrix-parallel')
    await click('실시간 추천에 재도전')
    assert(await radio('batch', first).isChecked())
    await select('batch', retry)
    await select('forecast', 0)
    await select('reason', 0)
    await page.getByRole('link', { name: '전체 개발 로드맵' }).click()
    await page.getByRole('dialog').waitFor()
    await page.keyboard.press('Escape')
    assert(await radio('batch', retry).isChecked())
    await click('같은 32건으로 비교하기')
    await see(comparison)
    await fit()
    await select('decision', 1)
    await select('limit', 0)
    await click('야간 업무에 적용하기')
    await select('night', night)
    await select('ground', 0)
    await click('야간 처리 검증하기')
    await see(result)
    await fit()
    await page.locator('summary').filter({ hasText: '실시간 추천 기록' }).click()
    page.once('dialog', (d) => d.accept())
    await click('행렬 실습 다시 시작')
    await see('첫 처리 결과 확인하기')
    assert.equal(await page.locator('.mission input:checked').count(), 0)
  }
  console.log('Matrix direct entry, column order, batch decisions, transfer and reset passed')
} finally {
  await browser.close()
}
