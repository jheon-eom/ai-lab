// Regression check for the new weight/activation/training/inference learning experience.
// Verifies:
//   1) Term popup shows role, mini-diagram, and 자세히 보기 link (weight).
//   2) GlossaryPage detail shows role, flow diagram, analogy+limits, misconceptions, exact definition.
//   3) WeightLab probabilities are non-negative and sum to ≈ 1 across many random slider states.
//   4) WeightLab responds to input change and slider (weight) change with different probs.
//   5) Reset restores initial state (input & weights).
//   6) Slider is reachable and adjustable via keyboard (ArrowRight step).
//   7) Mobile viewport (400x800): controls remain visible and stack vertically.

import { chromium } from 'playwright'

const BASE = process.env.BASE ?? 'http://localhost:5173'
let failed = 0
const record = (label, ok, extra = '') => {
  console.log(`${ok ? 'OK  ' : 'FAIL'}  ${label}${extra ? ' · ' + extra : ''}`)
  if (!ok) failed++
}

const browser = await chromium.launch({ headless: true })
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await context.newPage()

page.on('pageerror', (err) => {
  console.log('  page error:', err.message)
  failed++
})

// ── 1) Term popup: role + mini-diagram + 자세히 보기 ──
await page.goto(`${BASE}/#neuron`, { waitUntil: 'networkidle' })
await page.waitForSelector('.chapter-header h1', { timeout: 5000 })
// Expand optional vocabulary before opening a term.
await page.locator('.chapter-terms > summary').click()
await page.locator('.chapter-terms .term-trigger', { hasText: '가중치' }).first().click()
await page.waitForTimeout(200)
const hasRole = await page.locator('.term-role').isVisible().catch(() => false)
const hasMini = await page.locator('.term-mini-wrap svg').isVisible().catch(() => false)
const hasDetail = await page.locator('.term-actions .primary', { hasText: '자세히 보기' }).isVisible().catch(() => false)
const hasSecondary = await page.locator('.term-short-secondary').isVisible().catch(() => false)
record('가중치 팝오버: 역할 섹션 노출', hasRole)
record('가중치 팝오버: 미니 흐름 그림 노출', hasMini)
record('가중치 팝오버: 한 줄 정의 별도 노출', hasSecondary)
record('가중치 팝오버: "자세히 보기" 링크 유지', hasDetail)
await page.keyboard.press('Escape')

// ── 2) Glossary detail structure ──
await page.goto(`${BASE}/#glossary/weight`, { waitUntil: 'networkidle' })
await page.waitForSelector('.chapter-header h1', { timeout: 5000 })
const hStarts = await page.$$eval('.section h2', (nodes) => nodes.map((n) => n.textContent?.trim() ?? ''))
const hasWhy = hStarts.some((t) => t.startsWith('왜 필요한가'))
const hasFlowH = hStarts.some((t) => t.startsWith('문장에서 확률까지'))
const hasAnalogy = hStarts.some((t) => t.startsWith('비유와 한계'))
const hasDef = hStarts.some((t) => t.startsWith('정확한 정의'))
const hasMisc = hStarts.some((t) => t.startsWith('자주 하는 오해'))
const hasFlowDiagram = await page.locator('.flow-diagram').isVisible().catch(() => false)
const miscCount = await page.locator('.glossary-misconceptions li').count()
record('사전 상세: "왜 필요한가" 섹션', hasWhy, hStarts.join(' / '))
record('사전 상세: 흐름 섹션', hasFlowH)
record('사전 상세: 흐름 SVG/카드 렌더', hasFlowDiagram)
record('사전 상세: 비유와 한계', hasAnalogy)
record('사전 상세: 정확한 정의', hasDef)
record('사전 상세: 오해 목록 ≥ 2', hasMisc && miscCount >= 2, `count=${miscCount}`)

// ── 3) WeightLab probabilities sum to 1 across random states ──
await page.goto(`${BASE}/#neuron::weight-lab`, { waitUntil: 'networkidle' })
await page.waitForSelector('.weight-lab', { timeout: 5000 })
async function readProbs() {
  return page.$$eval('.weight-lab-prob-val', (nodes) =>
    nodes.map((n) => Number((n.textContent ?? '').replace('%', '')) / 100),
  )
}
async function setSlider(i, value) {
  await page.getByRole('button', { name: '2 · 가중치만 바꾸기' }).click()
  const sliders = await page.locator('.weight-lab-panel input[type="range"]').all()
  await sliders[i].evaluate((el, v) => {
    // React controlled inputs ignore direct .value assignment. Use the native setter so React sees the change.
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
    setter.call(el, String(v))
    el.dispatchEvent(new Event('input', { bubbles: true }))
    el.dispatchEvent(new Event('change', { bubbles: true }))
  }, value)
}
let sumViolations = 0
let negativeViolations = 0
const random = (() => {
  let s = 12345
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 0x100000000
  }
})()
for (let trial = 0; trial < 20; trial++) {
  for (let i = 0; i < 4; i++) {
    const v = (random() - 0.5) * 4
    await setSlider(i, v)
  }
  await page.waitForTimeout(30)
  const probs = await readProbs()
  const sum = probs.reduce((a, b) => a + b, 0)
  if (Math.abs(sum - 1) > 0.02) sumViolations++
  if (probs.some((p) => p < -0.001)) negativeViolations++
}
record('WeightLab: 임의 20회 슬라이더 상태에서 확률 합 ≈ 1', sumViolations === 0, `violations=${sumViolations}`)
record('WeightLab: 확률은 음수가 되지 않음', negativeViolations === 0, `violations=${negativeViolations}`)

// ── 4) Different input changes probs; different weights change probs ──
// reset first
await page.locator('.weight-lab button', { hasText: '전부 초기화' }).click()
await page.waitForTimeout(120)
const probsInit = await readProbs()
await page.locator('.weight-lab button', { hasText: '"선수가"' }).click()
await page.waitForTimeout(80)
const probsAfterInput = await readProbs()
const inputChanged = probsAfterInput.some((p, i) => Math.abs(p - probsInit[i]) > 0.05)
record('WeightLab: 입력을 바꾸면 확률 분포가 변함', inputChanged, `Δ=${probsInit.map((p, i) => (probsAfterInput[i] - p).toFixed(3)).join(', ')}`)

await page.locator('.weight-lab button', { hasText: '전부 초기화' }).click()
await page.waitForTimeout(80)
const probsBase = await readProbs()
await setSlider(0, 1.9)
await page.waitForTimeout(80)
const probsAfterWeight = await readProbs()
const weightChanged = probsAfterWeight.some((p, i) => Math.abs(p - probsBase[i]) > 0.03)
record('WeightLab: 가중치를 바꾸면 확률 분포가 변함', weightChanged, `Δ=${probsBase.map((p, i) => (probsAfterWeight[i] - p).toFixed(3)).join(', ')}`)

// ── 5) Reset restores initial ──
await page.locator('.weight-lab button', { hasText: '전부 초기화' }).click()
await page.waitForTimeout(80)
const probsResetAll = await readProbs()
const resetOk = probsResetAll.every((p, i) => Math.abs(p - probsInit[i]) < 1e-6)
record('WeightLab: 전부 초기화가 초기 확률 복원', resetOk)

// ── 6) Keyboard accessibility on slider ──
await page.getByRole('button', { name: '2 · 가중치만 바꾸기' }).click()
await page.locator('.weight-lab-w1-cell input[type="range"]').first().focus()
const beforeKey = await page.locator('.weight-lab-w1-cell input[type="range"]').first().evaluate((el) => Number(el.value))
await page.keyboard.press('ArrowRight')
await page.waitForTimeout(30)
const afterKey = await page.locator('.weight-lab-w1-cell input[type="range"]').first().evaluate((el) => Number(el.value))
record('WeightLab: 슬라이더가 키보드(ArrowRight)로 조작 가능', afterKey > beforeKey, `before=${beforeKey}, after=${afterKey}`)

// ── 7) Mobile viewport: controls visible and stacked ──
await page.setViewportSize({ width: 400, height: 800 })
await page.goto(`${BASE}/#neuron::weight-lab`, { waitUntil: 'networkidle' })
await page.waitForSelector('.weight-lab', { timeout: 5000 })
const gridColumns = await page.locator('.weight-lab-grid').evaluate((el) => getComputedStyle(el).gridTemplateColumns)
const mobileStack = /^\d+px\s*$/.test(gridColumns) || !gridColumns.includes(' ')
record('WeightLab: 모바일에서 컨트롤이 세로로 쌓임', mobileStack, `grid-cols="${gridColumns}"`)
const probVisible = await page.locator('.weight-lab-prob-row').first().isVisible().catch(() => false)
record('WeightLab: 모바일에서 확률 막대 보임', probVisible)

// ── 8) The flow diagram in chapter also renders ──
await page.setViewportSize({ width: 1440, height: 900 })
await page.goto(`${BASE}/#neuron::weight-flow`, { waitUntil: 'networkidle' })
const stages = await page.locator('.flow-stage').count()
const hotStage = await page.locator('.flow-stage-hot .flow-stage-title').textContent().catch(() => null)
record('뉴런 챕터: 흐름 다이어그램 6단계', stages === 6, `count=${stages}`)
record('뉴런 챕터: 가중치 단계가 강조', hotStage?.includes('여러 층의 계산') ?? false, `hot="${hotStage}"`)

await browser.close()
console.log(`\n${failed === 0 ? 'ALL PASS' : `${failed} FAILED`}`)
process.exit(failed === 0 ? 0 : 1)
