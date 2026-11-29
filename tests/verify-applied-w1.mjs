// Browser regression for the Applied LLM curriculum W1 (C1 + C2).
// Verifies:
//   1) #prompt-spec renders lab (editor, preview, checklist, source badges).
//   2) Switching baseline B updates the preview and A/B example outputs.
//   3) fewShot select changes the preview.
//   4) 다섯 요소 편집 → 명세 체크리스트가 실시간으로 변한다 (실제 계산 뱃지).
//   5) #prompt-evaluation renders EvaluationLab with idle → dev → holdout transitions.
//   6) 개발 세트 실행 후 A/B 요약 카드가 A 대비 B의 회귀를 표시.
//   7) Mobile 390: prompt-spec-lab stacks single column, lab-shortcut is visible.
//   8) 홈에는 하드코딩 16이 없고 실제 챕터 수·퀴즈 수를 반영.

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

// ── C1 (prompt-spec) ───────────────────────────────────────
await page.goto(`${BASE}/#prompt-spec`, { waitUntil: 'networkidle' })
await page.waitForSelector('.chapter-header h1', { timeout: 5000 })
const title = await page.locator('.chapter-header h1').textContent()
record('C1 h2 제목', title?.includes('프롬프트를 작업 명세로'), `title=${title?.trim()}`)
const editorVisible = await page.locator('.prompt-spec-editor').isVisible()
const previewVisible = await page.locator('.prompt-spec-preview').isVisible()
record('C1 편집기·미리보기 렌더', editorVisible && previewVisible)
const checklistRows = await page.locator('.prompt-spec-checklist-row').count()
record('C1 체크리스트 5행', checklistRows === 5, `count=${checklistRows}`)
const sourceBadges = await page.locator('.source-badge').count()
record('C1 출처 뱃지(사전작성/실제계산) ≥ 2', sourceBadges >= 2, `count=${sourceBadges}`)

// Baseline A → B switch changes preview
const previewBeforeB = await page.locator('.prompt-spec-preview-body').textContent()
await page.locator('button', { hasText: '기준안 B · 과장된 프롬프트' }).click()
await page.waitForTimeout(80)
const previewAfterB = await page.locator('.prompt-spec-preview-body').textContent()
record('C1 baseline B 전환 시 미리보기 변경', previewBeforeB !== previewAfterB)
record('C1 B 미리보기에 완료 기준 포함', previewAfterB?.includes('완료 기준') ?? false)

// few-shot select changes preview
await page.selectOption('select[aria-label="few-shot 예시 개수"]', '0')
await page.waitForTimeout(80)
const previewFewShot0 = await page.locator('.prompt-spec-preview-body').textContent()
record('C1 fewShot=0 시 "예시" 섹션 사라짐', !(previewFewShot0?.includes('# 예시') ?? true), `len=${previewFewShot0?.length}`)

// 다섯 요소 편집 → 체크리스트 갱신 (기준안 A로 초기화 후 목표를 비운다)
await page.locator('button', { hasText: '기준안 A · 최소 프롬프트' }).click()
await page.waitForTimeout(60)
const filledBefore = await page.locator('.prompt-spec-checklist-row.filled').count()
await page.locator('#spec-goal').fill('')
await page.waitForTimeout(80)
const filledAfter = await page.locator('.prompt-spec-checklist-row.filled').count()
record('C1 목표 필드 지우면 체크리스트가 감소', filledAfter < filledBefore, `before=${filledBefore}, after=${filledAfter}`)

// ── C2 (prompt-evaluation) ─────────────────────────────────
await page.goto(`${BASE}/#prompt-evaluation`, { waitUntil: 'networkidle' })
await page.waitForSelector('.chapter-header h1', { timeout: 5000 })
const c2Title = await page.locator('.chapter-header h1').textContent()
record('C2 h2 제목', c2Title?.includes('평가하고 개선'), `title=${c2Title?.trim()}`)

// Idle: matrix should not render
const matrixInitial = await page.locator('.eval-matrix').count()
record('C2 초기 상태 idle (matrix 미노출)', matrixInitial === 0, `matrix count=${matrixInitial}`)

// Run dev set
await page.locator('button', { hasText: '개발 세트 실행 · 8건' }).click()
await page.waitForTimeout(120)
const matrixRows = await page.locator('.eval-matrix tbody tr').count()
record('C2 dev 실행 시 8행 매트릭스', matrixRows === 8, `rows=${matrixRows}`)
const summaryCards = await page.locator('.eval-summary-card').count()
record('C2 요약 카드 2개(A/B)', summaryCards === 2)

// A summary should NOT show regression chip; B should show at least one regression
const bRegressionText = await page.locator('.eval-summary-card-b .eval-summary-chip.regression').textContent().catch(() => null)
record('C2 B 요약에 회귀 표시', !!bRegressionText, `text=${bRegressionText}`)
const aRegressionCount = await page.locator('.eval-summary-card-a .eval-summary-chip.regression').count()
record('C2 A 요약에는 회귀 표시 없음', aRegressionCount === 0)

// Expand a case row
await page.locator('.eval-matrix tbody tr').first().locator('button', { hasText: '펼치기' }).click()
await page.waitForTimeout(80)
const failureItems = await page.locator('.eval-failure-item').count()
record('C2 사례 상세 펼치기', failureItems >= 1, `items=${failureItems}`)

// Switch to holdout warning
await page.locator('button', { hasText: '검증(holdout) 세트' }).click()
await page.waitForTimeout(80)
const holdoutWarn = await page.locator('.eval-holdout-warning').isVisible()
record('C2 holdout 경고 노출', holdoutWarn)
const holdoutRows = await page.locator('.eval-matrix tbody tr').count()
record('C2 holdout 4건', holdoutRows === 4, `rows=${holdoutRows}`)

// Reset
await page.locator('.eval-controls button', { hasText: '초기화' }).click()
await page.waitForTimeout(60)
const matrixAfterReset = await page.locator('.eval-matrix').count()
record('C2 초기화 후 idle 상태', matrixAfterReset === 0)

// ── 홈 페이지 텍스트 · 하드코딩 16 제거 확인 (registry-derived) ─────
await page.goto(`${BASE}/#home`, { waitUntil: 'networkidle' })
await page.waitForSelector('.home', { timeout: 5000 })
const lead = await page.locator('.home-hero-lead').textContent()
// 히어로 리드에서 "N개 챕터의 확인 문제" 형태로 N을 읽어 registry-derived인지 확인.
const has16 = /16개 챕터/.test(lead ?? '')
const heroQuizMatch = lead?.match(/(\d+)개 챕터의 확인 문제/)
const heroQuizN = heroQuizMatch ? Number(heroQuizMatch[1]) : NaN
record('홈 히어로: "16개 챕터" 하드코딩 제거', !has16, `has16=${has16}`)
record('홈 히어로: 확인 문제 챕터 수 registry-derived (N ≥ 17)', heroQuizN >= 17, `heroQuizN=${heroQuizN}`)
const whatLead = await page.locator('#home-what + .home-section-lead').textContent().catch(() => null)
const whatMatch = whatLead?.match(/(\d+)개 챕터/)
const whatN = whatMatch ? Number(whatMatch[1]) : NaN
record('홈 "이 서비스가 다루는 것" 리드도 registry-derived (N ≥ 17)', whatN >= 17, `whatN=${whatN}, lead=${whatLead?.slice(0, 60)}`)
const roadmapItems = await page.locator('.home-roadmap-item').count()
record('홈 로드맵에 활용과 검증(5번째) 추가', roadmapItems === 5, `count=${roadmapItems}`)

// ── Mobile 390 ────────────────────────────────────────────
await page.setViewportSize({ width: 390, height: 900 })
await page.goto(`${BASE}/#prompt-spec`, { waitUntil: 'networkidle' })
await page.waitForSelector('.chapter-header h1')
const grid = await page.locator('.prompt-spec-lab').evaluate((el) => getComputedStyle(el).gridTemplateColumns)
record('모바일 C1 실습이 단일 열로 스택', /^\d+px\s*$/.test(grid) || !grid.includes(' '), `grid=${grid}`)
const labShortcut = await page.locator('.lab-shortcut').first().evaluate((el) => getComputedStyle(el).display).catch(() => null)
record('모바일 C1 LabShortcut 표시', labShortcut === 'flex', `display=${labShortcut}`)

await page.goto(`${BASE}/#prompt-evaluation`, { waitUntil: 'networkidle' })
await page.waitForSelector('.chapter-header h1')
await page.locator('button', { hasText: '개발 세트 실행 · 8건' }).click()
await page.waitForTimeout(80)
const summaryGrid = await page.locator('.eval-summary-cards').evaluate((el) => getComputedStyle(el).gridTemplateColumns)
record('모바일 C2 요약 카드 단일 열', /^\d+px\s*$/.test(summaryGrid) || !summaryGrid.includes(' '), `grid=${summaryGrid}`)

await browser.close()
console.log(`\nconsoleErrs=${consoleErrs.length}`)
if (consoleErrs.length) console.log(consoleErrs.join('\n'))
console.log(`${failed === 0 && consoleErrs.length === 0 ? 'ALL PASS' : `${failed} FAILED`}`)
process.exit(failed === 0 && consoleErrs.length === 0 ? 0 : 1)
