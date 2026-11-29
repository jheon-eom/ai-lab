// Browser regression for the Applied LLM curriculum W2 (C3 · Context design).
// Verifies:
//   1) #context-design renders chapter + ContextLab (scenario chips, search panel, budget panel, response panel).
//   2) 6 시나리오 chips present; default success scenario shows hits with score/snippets.
//   3) Toggling a hit updates budget bar (실제 계산) and included list.
//   4) budget-overflow 시나리오: select all → excluded 표시, budget 슬라이더를 400으로 낮추면 included 1건만.
//   5) wrong-claim 시나리오: 응답 인용 chip에 "원문에 없음" 상태가 최소 1건.
//   6) permission-block 시나리오 (viewer): 온콜 매뉴얼이 "권한 필터로 제외" 배너에 등장.
//   7) conflict 시나리오: 두 문서 선택 시 모든 인용이 grounded.
//   8) 인용 chip 클릭 → 해당 evidence 카드로 스크롤 + 하이라이트 클래스 부여.
//   9) 시나리오 전환 시 선택/예산이 초기화된다.
//  10) 모바일 390: context-grid가 단일 열로 스택.

import { chromium } from 'playwright'

const BASE = process.env.BASE ?? 'http://localhost:5173'
let failed = 0
const record = (label, ok, extra = '') => {
  console.log(`${ok ? 'OK  ' : 'FAIL'}  ${label}${extra ? ' · ' + extra : ''}`)
  if (!ok) failed++
}

const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await context.newPage()
const consoleErrs = []
page.on('console', (msg) => {
  if (msg.type() === 'error' && !/HMR|vite|React DevTools/i.test(msg.text())) consoleErrs.push(msg.text())
})
page.on('pageerror', (err) => consoleErrs.push('pageerror: ' + err.message))

async function selectScenario(labelText) {
  await page
    .locator('.context-scenario-chip', { has: page.locator('.context-scenario-chip-kind', { hasText: labelText }) })
    .first()
    .click()
  await page.waitForTimeout(80)
}

// ── 1) 챕터 · 실습 렌더 ───────────────────────────────────
await page.goto(`${BASE}/#context-design`, { waitUntil: 'networkidle' })
await page.waitForSelector('.chapter-header h1', { timeout: 5000 })
const title = await page.locator('.chapter-header h1').textContent()
record('C3 챕터 헤더', title?.includes('컨텍스트를 선택'), `title=${title?.trim()}`)
const labVisible = await page.locator('.context-lab').isVisible()
record('C3 ContextLab 렌더', labVisible)

// ── 2) 시나리오 6개 · 기본 success ─────────────────────
const chipCount = await page.locator('.context-scenario-chip').count()
record('시나리오 chips 6개', chipCount === 6, `count=${chipCount}`)
const activeChip = await page.locator('.context-scenario-chip.active .context-scenario-chip-kind').textContent()
record('기본 활성 = 검색 성공', activeChip?.includes('검색 성공'), `active=${activeChip}`)
const hitsInitial = await page.locator('.context-hit').count()
record('success 시나리오 · hits ≥ 1', hitsInitial >= 1, `hits=${hitsInitial}`)

// ── 3) 문서 선택 → 예산 바 갱신 ──────────────────────────
const usedBefore = await page.locator('.context-budget-numbers').textContent()
await page.locator('.context-hit').first().locator('input[type="checkbox"]').check()
await page.waitForTimeout(60)
const usedAfter = await page.locator('.context-budget-numbers').textContent()
record('선택 시 예산 사용량 변경', usedBefore !== usedAfter, `before="${usedBefore?.trim()}" after="${usedAfter?.trim()}"`)
const includedCount = await page.locator('.context-included-list li').count()
record('선택 시 included 목록 갱신', includedCount === 1, `count=${includedCount}`)

// ── 4) budget-overflow 시나리오 ──────────────────────────
await selectScenario('예산 초과')
await page.locator('.context-hit input[type="checkbox"]').evaluateAll((els) => els.forEach((el) => el.click()))
await page.waitForTimeout(80)
const budgetTextAt800 = await page.locator('.context-budget-numbers').textContent()
record(
  'budget-overflow · 800에서 excluded 발생',
  budgetTextAt800?.includes('초과') ?? false,
  `text="${budgetTextAt800?.trim()}"`,
)
const excludedCount = await page.locator('.context-excluded-list li').count()
record('excluded 목록 ≥ 1', excludedCount >= 1, `count=${excludedCount}`)
// 예산을 400으로 낮추기
await page.locator('input[type="range"][aria-label="입력 문자 예산"]').fill('400')
await page.waitForTimeout(60)
const includedAt400 = await page.locator('.context-included-list li').count()
record('budget=400 · included 최대 1건', includedAt400 <= 1, `count=${includedAt400}`)

// ── 5) wrong-claim 시나리오 ──────────────────────────
await selectScenario('잘못된 주장')
// 관련 문서 모두 선택
await page.locator('.context-hit input[type="checkbox"]').evaluateAll((els) => els.forEach((el) => el.click()))
await page.waitForTimeout(60)
const missingSpanCount = await page.locator('.context-citation-fail .context-citation-status').filter({ hasText: '원문에 없음' }).count()
record('wrong-claim · "원문에 없음" 인용 ≥ 1', missingSpanCount >= 1, `count=${missingSpanCount}`)
const groundedCount = await page.locator('.context-citation-ok .context-citation-status').filter({ hasText: '인용 연결 확인' }).count()
record('wrong-claim · "인용 연결 확인" 인용 ≥ 1 (구절 존재 검사)', groundedCount >= 1, `count=${groundedCount}`)

// ── 6) permission-block 시나리오 (Alice viewer 기본) ─
await selectScenario('권한 제한')
const blockedBanner = await page.locator('.context-blocked-banner').isVisible().catch(() => false)
record('permission-block · 권한 필터 배너 노출', blockedBanner)
const blockedIdText = await page.locator('.context-blocked-list li .mono.mute').first().textContent()
record('배너에 온콜 매뉴얼 id 표시', blockedIdText?.includes('doc-oncall-runbook'), `id=${blockedIdText}`)
// 사용자를 editor로 바꿔도 groups=['team']이라 restricted가 남아 있는지 확인 (fixture 상 그렇다)
await page.selectOption('select[aria-label="가상 사용자 선택"]', 'bob-editor')
await page.waitForTimeout(60)
const stillBlocked = await page.locator('.context-blocked-banner').isVisible().catch(() => false)
record('editor(bob)도 restricted 접근 불가 (groups=team 뿐)', stillBlocked)
// 시나리오 재선택으로 사용자 alice로 되돌림
await page.selectOption('select[aria-label="가상 사용자 선택"]', 'alice-viewer')
await page.waitForTimeout(60)

// ── 7) conflict 시나리오 ──────────────────────────
await selectScenario('상충 문서')
await page.locator('.context-hit input[type="checkbox"]').evaluateAll((els) => els.forEach((el) => el.click()))
await page.waitForTimeout(60)
const conflictOk = await page.locator('.context-citation-ok').count()
const conflictFail = await page.locator('.context-citation-fail').count()
record('conflict · 인용 전부 grounded (fail 0)', conflictOk >= 2 && conflictFail === 0, `ok=${conflictOk} fail=${conflictFail}`)
// v1 선택 해제 시 not-selected로 변경
const v1Hit = page.locator('.context-hit').filter({ hasText: 'doc-code-review-guide-v1' })
if ((await v1Hit.count()) > 0) {
  await v1Hit.locator('input[type="checkbox"]').uncheck()
  await page.waitForTimeout(60)
  const notSelected = await page.locator('.context-citation-warn .context-citation-status').filter({ hasText: '선택 안 됨' }).count()
  record('conflict · v1 선택 해제 시 "선택 안 됨" 인용 등장', notSelected >= 1, `count=${notSelected}`)
}

// ── 8) 인용 chip 클릭 → 스크롤 + 하이라이트 ───────────
await selectScenario('검색 성공')
await page.locator('.context-hit input[type="checkbox"]').evaluateAll((els) => els.forEach((el) => el.click()))
await page.waitForTimeout(60)
await page.locator('.context-citation').first().click()
await page.waitForTimeout(120)
const highlightedCount = await page.locator('.context-evidence-slot.highlighted').count()
record('인용 클릭 → highlighted slot 등장', highlightedCount >= 1, `count=${highlightedCount}`)
const markCount = await page.locator('.evidence-highlight').count()
record('원문 스팬에 <mark> 하이라이트', markCount >= 1, `count=${markCount}`)

// ── 9) 시나리오 전환 시 초기화 ──────────────────
await selectScenario('검색 누락')
await page.waitForTimeout(60)
const includedAfterSwitch = await page.locator('.context-included-list li').count()
record('시나리오 전환 시 included 초기화', includedAfterSwitch === 0, `count=${includedAfterSwitch}`)
const budgetTextReset = await page.locator('.context-budget-numbers').textContent()
record('시나리오 전환 시 예산 800으로 초기화', budgetTextReset?.includes('/ 800자'), `text="${budgetTextReset?.trim()}"`)

// ── 10) 모바일 390 · context-grid 단일 열 ──────────────
await page.setViewportSize({ width: 390, height: 900 })
await page.goto(`${BASE}/#context-design`, { waitUntil: 'networkidle' })
await page.waitForSelector('.chapter-header h1')
const gridCols = await page.locator('.context-grid').evaluate((el) => getComputedStyle(el).gridTemplateColumns)
record('모바일 · context-grid 단일 열', /^\d+px\s*$/.test(gridCols) || !gridCols.includes(' '), `grid=${gridCols}`)

await browser.close()
console.log(`\nconsoleErrs=${consoleErrs.length}`)
if (consoleErrs.length) console.log(consoleErrs.join('\n'))
console.log(`${failed === 0 && consoleErrs.length === 0 ? 'ALL PASS' : `${failed} FAILED`}`)
process.exit(failed === 0 && consoleErrs.length === 0 ? 0 : 1)
