// Multi-viewport audit of the pages the review flagged, at 360/390/430/1440.
// Checks that:
//   1) The footer "next" button is inside the viewport (no horizontal spill of the button itself).
//   2) The #full pipeline stage description is at least 220px wide on mobile (single-column card).
//   3) The training chapter renders the new "training vs inference" lab and the SFT/RLHF disclaimer.
//   4) The full pipeline chapter renders the new sentence trace.
//   5) The attention chapter renders the new one-cell calculator.
//   6) Home hero copy is derived from the chapter registry (no hardcoded chapter counts) and CTA number matches sidebar 00.

import { chromium } from 'playwright'

const BASE = process.env.BASE ?? 'http://localhost:5173'
const WIDTHS = [360, 390, 430, 1440]

let failed = 0
const record = (label, ok, extra = '') => {
  console.log(`${ok ? 'OK  ' : 'FAIL'}  ${label}${extra ? ' · ' + extra : ''}`)
  if (!ok) failed++
}

const browser = await chromium.launch()
const context = await browser.newContext()
const page = await context.newPage()

for (const width of WIDTHS) {
  await page.setViewportSize({ width, height: 900 })
  const isMobile = width < 720
  const tag = `w=${width}`

  // ── Home: hero copy + CTA number ──
  await page.goto(`${BASE}/#home`, { waitUntil: 'networkidle' })
  await page.waitForSelector('.home')
  const lead = await page.locator('.home-hero-lead').textContent()
  // "N개 챕터의 확인 문제" 형태로 표시되어야 함. N은 registry에서 계산되며 하드코딩이 아니어야 한다.
  const quizCountMatch = lead?.match(/(\d+)개 챕터의 확인 문제/)
  record(
    `[${tag}] home 히어로에 registry 기반 확인 문제 챕터 수 명시`,
    !!quizCountMatch && Number(quizCountMatch[1]) >= 15,
    `lead=${lead?.slice(0, 80)}…`,
  )
  const ctaSub = await page.locator('.home-cta-primary .home-cta-sub').textContent()
  record(`[${tag}] home 처음부터 시작 CTA 번호가 00으로 사이드바와 일치`, ctaSub?.startsWith('00') ?? false, `sub="${ctaSub?.trim()}"`)

  // ── Chapter #intro: footer 다음 button inside viewport ──
  await page.goto(`${BASE}/#intro`, { waitUntil: 'networkidle' })
  await page.waitForSelector('.chapter-header h1')
  const nextRect = await page.locator('.footer-nav .fn-btn').last().boundingBox()
  record(
    `[${tag}] intro 다음 버튼이 뷰포트 내부`,
    !!nextRect && nextRect.x >= 0 && nextRect.x + nextRect.width <= width + 2,
    `rect=${JSON.stringify(nextRect)}`,
  )

  // ── #full: pipeline stage description column width ──
  await page.goto(`${BASE}/#full`, { waitUntil: 'networkidle' })
  await page.waitForSelector('.chapter-header h1')
  const detailWidth = await page.locator('.pipeline-stage-detail').first().evaluate((el) => el.getBoundingClientRect().width)
  const detailOk = isMobile ? detailWidth >= 220 : detailWidth >= 300
  record(`[${tag}] #full 단계 설명 폭이 충분`, detailOk, `width=${detailWidth?.toFixed?.(0)}`)

  // ── #full: 새 sentence trace 섹션 노출 ──
  const sentTraceExists = await page.locator('.sent-trace').count()
  record(`[${tag}] #full sentence trace 섹션 렌더`, sentTraceExists === 1)

  // ── #training: TrainingVsInferenceLab + SFT/RLHF disclaimer ──
  await page.goto(`${BASE}/#training`, { waitUntil: 'networkidle' })
  await page.waitForSelector('.chapter-header h1')
  const tvsiCount = await page.locator('.tvsi').count()
  record(`[${tag}] #training 학습 vs 추론 실습 렌더`, tvsiCount === 1)
  // 이 콜아웃은 심화 섹션(#training-exposure) 안에 있으므로 먼저 펼친다.
  await page.locator('#training-exposure .advanced-toggle').click()
  const tfDisclaimer = await page.locator('.callout.warn').filter({ hasText: 'SFT/RLHF는 exposure bias 해소용이 아닙니다' }).count()
  record(`[${tag}] #training SFT/RLHF 오해 방지 콜아웃 노출`, tfDisclaimer >= 1)

  // ── #attention: one-cell calculator ──
  await page.goto(`${BASE}/#attention`, { waitUntil: 'networkidle' })
  await page.waitForSelector('.chapter-header h1')
  const oneCellCount = await page.locator('.one-cell').count()
  record(`[${tag}] #attention one-cell calculator 렌더`, oneCellCount === 1)
  const oneCellCells = await page.locator('.one-cell-cell').count()
  record(`[${tag}] one-cell 그리드에 3×3 = 9개 셀 노출`, oneCellCells === 9, `count=${oneCellCells}`)
}

// ── Mobile only: LabShortcut 노출 여부 확인 ──
await page.setViewportSize({ width: 390, height: 900 })
await page.goto(`${BASE}/#neuron`, { waitUntil: 'networkidle' })
await page.waitForSelector('.chapter-header h1')
const labShortcutDisplayMobile = await page
  .locator('.lab-shortcut')
  .first()
  .evaluate((el) => getComputedStyle(el).display)
  .catch(() => null)
record('모바일에서 LabShortcut 표시', labShortcutDisplayMobile === 'flex', `display=${labShortcutDisplayMobile}`)
await page.setViewportSize({ width: 1440, height: 900 })
await page.goto(`${BASE}/#neuron`, { waitUntil: 'networkidle' })
await page.waitForSelector('.chapter-header h1')
const labShortcutHiddenDesktop = await page.locator('.lab-shortcut').first().evaluate((el) => getComputedStyle(el).display)
record('데스크톱에서 LabShortcut 숨김 (display:none)', labShortcutHiddenDesktop === 'none', `display=${labShortcutHiddenDesktop}`)

// ── Interactive: one-cell 셀 클릭 시 스텝 1의 dot product 갱신 ──
await page.setViewportSize({ width: 1440, height: 900 })
await page.goto(`${BASE}/#attention`, { waitUntil: 'networkidle' })
await page.waitForSelector('.one-cell')
const initialStep1 = await page.locator('.one-cell-steps > li').first().textContent()
await page.locator('.one-cell-cell').nth(4).click() // [1][1]
await page.waitForTimeout(80)
const afterStep1 = await page.locator('.one-cell-steps > li').first().textContent()
record('one-cell 셀 선택 → 스텝 1 계산 갱신', initialStep1 !== afterStep1, `same? ${initialStep1 === afterStep1}`)

// ── TrainingVsInferenceLab: 1-스텝 학습 후 정답 확률이 오르는지 ──
await page.goto(`${BASE}/#training`, { waitUntil: 'networkidle' })
await page.waitForSelector('.tvsi')
// 정답 선택: 이미 '달렸어요'가 기본. 초기 확률 읽기.
const probBefore = await page.locator('.tvsi-panel').nth(1).locator('.tvsi-row-val').nth(1).textContent()
await page.locator('.tvsi-panel button', { hasText: '1 스텝 학습' }).click()
await page.waitForTimeout(80)
const probAfter = await page.locator('.tvsi-panel').nth(1).locator('.tvsi-row-val').nth(1).textContent()
record('학습 1 스텝 후 정답 확률이 오름', parsePct(probAfter) > parsePct(probBefore), `before=${probBefore} after=${probAfter}`)

function parsePct(s) {
  const m = s?.match(/([\d.]+)%/)
  return m ? Number(m[1]) : NaN
}

await browser.close()
console.log(`\n${failed === 0 ? 'ALL PASS' : `${failed} FAILED`}`)
process.exit(failed === 0 ? 0 : 1)
