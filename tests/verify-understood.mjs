// 퀴즈 통과 → understood 저장 + 사이드바 별표 표시 확인
import { chromium } from 'playwright'

const BASE = 'http://localhost:5173'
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
await page.waitForSelector('.chapter-header h2', { timeout: 5000 })
await page.waitForTimeout(400)

// Scroll to bottom of content pane to reach Quiz
await page.evaluate(() => {
  const el = document.querySelector('.content')
  if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'instant' })
})
await page.waitForTimeout(200)

// Answer all correct: q1 → option index 1, q2 → 2, q3 → 1 (from Ch4 quiz definition)
const correctIdx = [1, 2, 1]
for (let qi = 0; qi < correctIdx.length; qi++) {
  const oi = correctIdx[qi]
  // click nth radio in quiz block. Each question has 4 options.
  const radios = await page.$$('input[type="radio"][name="memory-q' + qi + '"]')
  if (radios[oi]) await radios[oi].click()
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
