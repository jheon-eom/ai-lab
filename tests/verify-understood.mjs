// 퀴즈 통과 → understood 저장 + 사이드바 별표 표시 확인
import { chromium } from 'playwright'

const BASE = process.env.BASE ?? 'http://localhost:5173'
const browser = await chromium.launch({ headless: true })
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await context.newPage()

await page.addInitScript(() => {
  try {
    localStorage.removeItem('ai-lab.visited.v1')
    localStorage.removeItem('ai-lab.understood.v1')
  } catch {}
})

await page.goto(`${BASE}/#memory`, { waitUntil: 'networkidle' })
await page.waitForSelector('.chapter-header h1', { timeout: 5000 })
await page.waitForTimeout(400)

// Scroll to bottom of content pane to reach Quiz
await page.evaluate(() => {
  const el = document.querySelector('.content')
  if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'instant' })
})
await page.waitForTimeout(200)

// Answer all correct: every question's correct original index is 1 (Ch4 quiz, 4문항)
const correctIdx = [1, 1, 1, 1]
for (let qi = 0; qi < correctIdx.length; qi++) {
  const oi = correctIdx[qi]
  // 보기 순서는 매번 섞이므로 화면 위치가 아니라 원래 인덱스(value)로 고른다.
  await page.locator('input[type="radio"][name="memory-q' + qi + '"][value="' + oi + '"]').check()
}
// hit '정답 확인'
await page.getByRole('button', { name: '정답 확인' }).click()
await page.waitForTimeout(300)

const stored = await page.evaluate(() => localStorage.getItem('ai-lab.understood.v1'))
const activeMark = await page.evaluate(() => {
  const el = document.querySelector('.nav-item.active .nav-check')
  return { text: el?.textContent?.trim() ?? '', classes: el?.className ?? '' }
})

await browser.close()

const storedOk = (stored ?? '').includes('memory')
const starOk = activeMark.text === '★' && activeMark.classes.includes('understood')

console.log('localStorage.understood:', stored)
console.log('active mark:', activeMark)
console.log('\nRESULT:')
console.log(` understood persisted           : ${storedOk ? 'OK' : 'FAIL'}`)
console.log(` sidebar shows ★ for memory     : ${starOk ? 'OK' : 'FAIL'}`)
process.exit(storedOk && starOk ? 0 : 1)
