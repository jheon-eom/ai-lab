// Regression checks for the refactor:
//   1) 이해도(★) 분모가 registry의 quiz 챕터 수와 일치하고 한 챕터 통과 시 그에 해당하는 % 점프
//   2) CommandPalette가 keyword/glossary 검색을 잡음 (예: "KV 캐시" → memory, attention)
//   3) 4-memory 심화 섹션이 기본으로 접혀 있고 클릭하면 펼쳐짐
//   4) 오답 시 "관련 설명 다시 보기" 링크가 나타나 스크롤이 발생
import { chromium } from 'playwright'

const BASE = process.env.BASE ?? 'http://127.0.0.1:5173'
const browser = await chromium.launch({ headless: true })
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await context.newPage()

await page.addInitScript(() => {
  try {
    localStorage.removeItem('ai-lab.visited.v1')
    localStorage.removeItem('ai-lab.understood.v1')
  } catch {}
})

let failed = 0
const record = (label, ok, extra = '') => {
  console.log(`${ok ? 'OK  ' : 'FAIL'}  ${label}${extra ? ' · ' + extra : ''}`)
  if (!ok) failed++
}

// 1) understood 분모 확인: 초기 0%, memory quiz 통과 후 progressfill-understood 폭이
//    quiz 챕터 수 기준으로 계산되어야 함 (15챕터 × 확인문제 = 15, intro 제외)
await page.goto(`${BASE}/#memory`, { waitUntil: 'networkidle' })
await page.waitForSelector('.chapter-header h1', { timeout: 5000 })
await page.waitForTimeout(300)

const beforePct = await page.evaluate(() => {
  const el = document.querySelector('.progress-fill-understood')
  return el?.style.width
})
record('초기 이해도 = 0%', beforePct === '0%', `현재 "${beforePct}"`)

// scroll to quiz, answer correctly
await page.evaluate(() => document.querySelector('.content').scrollTo({ top: 999999 }))
await page.waitForTimeout(200)
const answers = [1, 1, 1, 1]
for (let qi = 0; qi < answers.length; qi++) {
  // 보기 순서는 매번 섞이므로 화면 위치가 아니라 원래 인덱스(value)로 고른다.
  await page.locator(`input[type="radio"][name="memory-q${qi}"][value="${answers[qi]}"]`).check()
}
await page.getByRole('button', { name: '정답 확인' }).click()
await page.waitForTimeout(400)

const afterPct = await page.evaluate(() => {
  const el = document.querySelector('.progress-fill-understood')
  return el?.style.width
})
// 분모는 registry의 quiz 챕터 수. 사이드바 텍스트에서 실제 분모를 읽어 검증한다.
const meta = await page.locator('.progress-meta > span').nth(1).textContent()
const denomMatch = meta?.match(/이해한 장\s*1\s*\/\s*(\d+)/)
const denom = denomMatch ? Number(denomMatch[1]) : NaN
const expectedPct = Number.isFinite(denom) ? `${Math.round((1 / denom) * 100)}%` : null
record(
  `한 챕터 통과 후 이해도 ≈ 1/${denom} = ${expectedPct}`,
  !!expectedPct && afterPct === expectedPct,
  `pct="${afterPct}", denom=${denom}`,
)
record('progress-meta에 "이해한 장 1 / N" 형태 노출 (N ≥ 15)', denom >= 15, meta)

// 2) 팔레트 통합 검색 — "KV 캐시"는 공통 사전의 KV 캐시 용어를 최상단에 찾아야 함
await page.keyboard.press('Meta+k')
await page.waitForSelector('.palette-input', { timeout: 3000 })
await page.locator('.palette-input').fill('KV 캐시')
await page.waitForTimeout(200)
const kvTitles = await page.$$eval('.palette-item .palette-title', (nodes) => nodes.map((n) => n.textContent ?? ''))
record(
  '"KV 캐시" 검색 → 공통 사전 KV 캐시 용어를 최상단으로 찾음',
  (kvTitles[0] ?? '').includes('KV 캐시'),
  `top="${kvTitles[0]}"`,
)

// glossary/keyword chip 표시 확인 (용어 뱃지 또는 매칭 뱃지)
const hasKeywordChip = await page.locator('.palette-item .chip').count()
record('키워드/용어 매칭 시 chip 뱃지가 표시됨', hasKeywordChip > 0, `chip count=${hasKeywordChip}`)

await page.keyboard.press('Escape')

// 3) 4-memory 심화 섹션이 기본 접혀 있음 (React state 완전 리셋을 위해 reload)
await page.goto(`${BASE}/#memory`, { waitUntil: 'networkidle' })
// Step 1 passed this quiz, and the quiz restores its graded state in the same tab. Clear that draft
// so this step starts from an unanswered quiz.
await page.evaluate(() => sessionStorage.removeItem('ai-lab.quiz-draft.v1.memory'))
await page.reload({ waitUntil: 'networkidle' })
await page.waitForSelector('.chapter-header h1', { timeout: 5000 })
await page.waitForTimeout(300)
const advancedCount = await page.locator('.advanced-toggle').count()
const advancedExpanded = await page.locator('.advanced-toggle[aria-expanded="true"]').count()
record('심화 섹션 4개 렌더 & 모두 접혀 있음', advancedCount === 4 && advancedExpanded === 0, `total=${advancedCount}, expanded=${advancedExpanded}`)

// 첫 심화 섹션 펼치기
await page.locator('.advanced-toggle').first().click()
await page.waitForTimeout(200)
const expandedAfter = await page.locator('.advanced-toggle[aria-expanded="true"]').count()
record('클릭 후 심화 섹션 1개가 펼쳐짐', expandedAfter === 1)

// 4) 오답 → review link 노출 및 스크롤 동작
await page.goto(`${BASE}/#memory`, { waitUntil: 'networkidle' })
// Step 1 passed this quiz, and the quiz restores its graded state in the same tab. Clear that draft
// so this step starts from an unanswered quiz.
await page.evaluate(() => sessionStorage.removeItem('ai-lab.quiz-draft.v1.memory'))
await page.reload({ waitUntil: 'networkidle' })
await page.waitForSelector('.chapter-header h1', { timeout: 5000 })
await page.waitForTimeout(400)
await page.evaluate(() => document.querySelector('.content').scrollTo({ top: 999999 }))
await page.waitForTimeout(400)

// intentionally answer all wrong (correct index for every question is 1, so pick 0)
for (let qi = 0; qi < 4; qi++) {
  await page.locator(`input[type="radio"][name="memory-q${qi}"][value="0"]`).check()
}
// wait for check button to enable
await page.waitForSelector('button.primary:not([disabled]):has-text("정답 확인")', { timeout: 5000 })
await page.locator('button.primary:has-text("정답 확인")').click()
await page.waitForTimeout(300)
const reviewLinks = await page.locator('.quiz-review-link').count()
record('오답 시 관련 설명 링크가 등장', reviewLinks >= 3, `links=${reviewLinks}`)

// 링크 클릭 → 대상 앵커로 스크롤
const targetId = 'memory-pyramid'
const beforeScroll = await page.evaluate(() => document.querySelector('.content').scrollTop)
await page.locator('.quiz-review-link').first().click()
await page.waitForTimeout(700) // smooth scroll
const afterScroll = await page.evaluate(() => document.querySelector('.content').scrollTop)
const targetTop = await page.evaluate((id) => {
  const el = document.getElementById(id)
  return el?.getBoundingClientRect().top ?? 9999
}, targetId)
record(
  '관련 설명 링크 클릭이 대상 앵커로 스크롤',
  afterScroll < beforeScroll && Math.abs(targetTop) < 200,
  `beforeScroll=${beforeScroll}, afterScroll=${afterScroll}, target rect.top=${targetTop.toFixed(0)}`,
)

await browser.close()
console.log(`\n${failed === 0 ? 'ALL PASS' : `${failed} FAILED`}`)
process.exit(failed === 0 ? 0 : 1)
