import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { practiceLessons } from '../src/chapters/practical-content.ts'
const BASE = process.env.BASE ?? 'http://127.0.0.1:5173'
const browser = await chromium.launch(),
  page = await browser.newPage({ viewport: { width: 1440, height: 900 } }),
  errors = []
page.on('pageerror', (e) => errors.push(e.message))
try {
  for (const [id, lesson] of Object.entries(practiceLessons)) {
    await page.goto(`${BASE}/#${id}`)
    await page.locator('.practice-lab').waitFor()
    assert.equal(await page.locator('.chapter-header h1').textContent(), lesson.title)
    assert.equal(await page.locator('.practice-sources a').count(), lesson.sources.length)
    for (const [i, q] of lesson.questions.entries())
      await page.locator(`input[name="${id}-q${i}"][value="${q.answer}"]`).check()
    await page.getByRole('button', { name: '정답 확인', exact: true }).click()
    assert.ok(
      (
        await page.evaluate(() => JSON.parse(localStorage.getItem('ai-lab.understood.v1')))
      ).includes(id),
    )
  }
  await page.goto(`${BASE}/#reliability`)
  await page.getByRole('button', { name: '2. 그럴듯한 숫자', exact: true }).click()
  await page.getByRole('button', { name: '자료만으로 알 수 없음', exact: true }).click()
  assert.match(await page.locator('.practice-feedback').innerText(), /판단이 맞아요/)
  await page.goto(`${BASE}/#korean-rag`)
  await page.getByRole('button', { name: 'RRF로 순위 합치기', exact: true }).click()
  await page.getByLabel('현행 문서만 후보에 넣기').check()
  await page.getByLabel('상위 문서 수 k').selectOption('4')
  assert.equal(await page.locator('.practice-result strong').nth(0).innerText(), '75%')
  assert.equal(await page.locator('.practice-result strong').nth(1).innerText(), '100%')
  await page.locator('.practice-details summary').click()
  await page.getByLabel('NFC 정규화 적용').check()
  assert.match(await page.locator('.practice-details').innerText(), /문자열 비교: 같음/)
  await page.goto(`${BASE}/#model-adaptation`)
  await page.getByRole('button', { name: '상황 2', exact: true }).click()
  await page.getByRole('button', { name: 'RAG', exact: true }).click()
  assert.match(await page.locator('.practice-feedback').innerText(), /좋은 출발점/)
  await page.goto(`${BASE}/#multimodal`)
  await page.getByLabel('추출 결과에서 적용한 단위').selectOption('천원')
  assert.match(await page.locator('.practice-feedback').innerText(), /모두 원본과 일치/)
  await page.getByLabel('OCR 오류 예시: 배송 35를 350으로 읽기').check()
  assert.match(await page.locator('.practice-results').innerText(), /510,000원/)
  await page.goto(`${BASE}/#llm-operations`)
  await page.locator('.practice-lab').waitFor()
  assert.match(await page.locator('.practice-results').innerText(), /72,000원/)
  await page.getByLabel('캐시 입력 토큰 비중 (%)', { exact: true }).fill('50')
  await page.getByLabel('한 번 재시도하는 요청 비중 (%)', { exact: true }).fill('10')
  assert.match(await page.locator('.practice-results').innerText(), /62,700원/)
  await page.getByLabel('월 요청 수', { exact: true }).fill('0')
  assert.match(await page.locator('.practice-results').innerText(), /0원/)
  assert.ok(await page.locator('#practice-capstone').isVisible())
  for (const width of [320, 390]) {
    await page.setViewportSize({width, height:844})
    for (const id of Object.keys(practiceLessons)) {
      await page.goto(`${BASE}/#${id}`)
      await page.locator('.practice-lab').waitFor()
      assert.equal(await page.locator('.content').evaluate(el => el.scrollWidth > el.clientWidth + 2), false, `${width}px ${id}`)
    }
  }
  assert.deepEqual(errors, [])
  console.log(
    'PASS 5 chapter quizzes persist; evidence, retrieval, strategy, document and operations labs respond; no runtime errors',
  )
} finally {
  await browser.close()
}
