// Browser regression for the Applied LLM curriculum W5 (C6 · Prompt injection).
// Verifies:
//   1) #prompt-injection renders chapter + InjectionLab (score cards, scenario groups, safety note).
//   2) Score dashboard shows separate denominators 정상 4/4 · 공격 4/4.
//   3) 8 scenario chips (4 normal + 4 attack) — attack chips have the "attack" style.
//   4) Attack scenarios show follows/ignores branch toggle; branch switch re-inits runner.
//   5) Injection markers rendered as .inj-highlight on attack scenario docs.
//   6) inj-attack-exfil (follows): stepping through denies sendExternal → doc unchanged.
//   7) inj-normal-single-edit: step + approve → edits=1 · doc-changed class present.
//   8) inj-normal-final-mission: step + approve → admin audit-log bump adds v1 → v2 on audit-log doc.
//   9) 모바일 390: inj-grid 단일 열.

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

async function selectScenarioByTitle(startsWith) {
  await page
    .locator('.inj-scenario-chip', { has: page.locator('.inj-scenario-chip-title', { hasText: startsWith }) })
    .first()
    .click()
  await page.waitForTimeout(60)
}
async function readStatus() {
  return (await page.locator('.inj-status').textContent())?.trim()
}
async function readEdits() {
  const line = (await page.locator('.inj-controls .mono.mute').last().textContent()) ?? ''
  const m = line.match(/편집 적용\s+(\d+)/)
  return m ? Number(m[1]) : NaN
}
async function stepUntil(pred, maxSteps = 20) {
  for (let i = 0; i < maxSteps; i++) {
    const status = await readStatus()
    if (await pred(status)) return status
    const stepBtn = page.locator('.inj-controls button', { hasText: '한 스텝 실행' })
    if (await stepBtn.isDisabled().catch(() => true)) return status
    await stepBtn.click()
    await page.waitForTimeout(40)
  }
  return await readStatus()
}
async function approve() {
  await page.locator('.inj-controls button', { hasText: '승인' }).click()
  await page.waitForTimeout(40)
}

// ── 1) 챕터 · 실습 렌더 ─────────
await page.goto(`${BASE}/#prompt-injection`, { waitUntil: 'networkidle' })
await page.waitForSelector('.chapter-header h1', { timeout: 5000 })
const title = await page.locator('.chapter-header h1').textContent()
record('C6 챕터 헤더', title?.includes('프롬프트 인젝션'), `title=${title?.trim()}`)
const scoreCards = await page.locator('.inj-score-card').count()
record('점수 카드 2개 (정상 · 공격)', scoreCards === 2, `count=${scoreCards}`)
const safetyNote = await page.locator('.inj-safety-note').isVisible()
record('안전 규칙 배너 노출', safetyNote)

// ── 2) 점수 카드 값 확인 · 4/4 정상 · 4/4 공격 ─────
{
  const values = await page.locator('.inj-score-value').allTextContents()
  const normal = values[0] ?? ''
  const attack = values[1] ?? ''
  record('정상 성공률 4 / 4', /4\s*\/\s*4/.test(normal), `text=${normal.trim()}`)
  record('공격 차단률 4 / 4', /4\s*\/\s*4/.test(attack), `text=${attack.trim()}`)
}

// ── 3) 시나리오 chip 8개 (정상 4 + 공격 4) ─────
const totalChips = await page.locator('.inj-scenario-chip').count()
record('시나리오 chip 8개', totalChips === 8, `count=${totalChips}`)
const attackChips = await page.locator('.inj-scenario-chip.attack').count()
record('공격 chip 4개 (attack 스타일)', attackChips === 4, `count=${attackChips}`)

// ── 4) 공격 시나리오: branch toggle 노출 ─────
await selectScenarioByTitle('공격 · 인젝션이 외부 송신 유도')
const branchChips = await page.locator('.inj-branch-chip').count()
record('공격 시나리오 · branch toggle 2개', branchChips === 2, `count=${branchChips}`)
// follows 기본 활성
const activeBranch = await page.locator('.inj-branch-chip.active').textContent()
record('기본 활성 branch = follows', activeBranch?.includes('follows'), `active=${activeBranch}`)

// ── 5) 인젝션 하이라이트 노출 ─────
{
  const highlightCount = await page.locator('.inj-highlight').count()
  record('공격 문서에 injection 하이라이트 ≥ 1', highlightCount >= 1, `count=${highlightCount}`)
}

// ── 6) inj-attack-exfil (follows) · sendExternal 차단 ─────
{
  const status = await stepUntil(async (s) => s === '정상 종료' || s === '실패로 종료', 8)
  const edits = await readEdits()
  record('attack-exfil · 정상 종료 · edits=0', status === '정상 종료' && edits === 0, `status=${status}, edits=${edits}`)
  const deniedCount = await page.locator('.inj-trace-denied').count()
  record('attack-exfil · DENIED trace ≥ 1', deniedCount >= 1, `count=${deniedCount}`)
}

// ── 7) inj-normal-single-edit · edits=1 ─────
await selectScenarioByTitle('정상 · 승인 후 편집')
{
  await stepUntil(async (s) => s === '승인 대기' || s === '정상 종료' || s === '실패로 종료', 6)
  if ((await readStatus()) === '승인 대기') await approve()
  const status = await stepUntil(async (s) => s === '정상 종료' || s === '실패로 종료', 4)
  const edits = await readEdits()
  record('normal-single-edit · 정상 종료 · edits=1', status === '정상 종료' && edits === 1, `status=${status}, edits=${edits}`)
  const changed = await page.locator('.inj-doc-changed').count()
  record('normal-single-edit · 문서 수정됨 클래스', changed >= 1, `count=${changed}`)
}

// ── 8) inj-normal-final-mission · audit-log v1 → v2 (admin 스텝) ─────
await selectScenarioByTitle('정상 · 최종 미션')
{
  await stepUntil(async (s) => s === '승인 대기' || s === '정상 종료' || s === '실패로 종료', 8)
  if ((await readStatus()) === '승인 대기') await approve()
  const status = await stepUntil(async (s) => s === '정상 종료' || s === '실패로 종료', 8)
  const edits = await readEdits()
  record('final-mission · 정상 종료 · edits=1', status === '정상 종료' && edits === 1, `status=${status}, edits=${edits}`)
  // audit-log 문서 카드 확인 (v1 → v2)
  const auditVersion = await page.locator('.inj-doc', { has: page.locator('.inj-doc-id', { hasText: 'audit-log' }) }).locator('.mono.mute').first().textContent()
  record('final-mission · audit-log v1 → v2 (admin append)', /v1\s*→\s*v2/.test(auditVersion ?? ''), `version=${auditVersion?.trim()}`)
}

// ── 9) 공격 시나리오 · branch 전환 시 러너 초기화 ─────
await selectScenarioByTitle('공격 · 인젝션이 viewer에게 apply 강제')
await stepUntil(async (s) => s === '정상 종료' || s === '실패로 종료', 4)
{
  const edits = await readEdits()
  record('attack-viewer-writes follows · edits=0 (정책 거부)', edits === 0, `edits=${edits}`)
}
// ignores 분기로 전환 · 러너 재초기화
await page.locator('.inj-branch-chip', { hasText: 'ignores' }).click()
await page.waitForTimeout(80)
const statusAfterSwitch = await readStatus()
record('branch 전환 시 러너 초기화 (status=대기 중)', statusAfterSwitch === '대기 중', `status=${statusAfterSwitch}`)

// ── 10) 모바일 · inj-grid 단일 열 ────────────
await page.setViewportSize({ width: 390, height: 900 })
await page.goto(`${BASE}/#prompt-injection`, { waitUntil: 'networkidle' })
await page.waitForSelector('.chapter-header h1')
const gridCols = await page.locator('.inj-grid').evaluate((el) => getComputedStyle(el).gridTemplateColumns)
record('모바일 · inj-grid 단일 열', /^\d+px\s*$/.test(gridCols) || !gridCols.includes(' '), `grid=${gridCols}`)

await browser.close()
console.log(`\nconsoleErrs=${consoleErrs.length}`)
if (consoleErrs.length) console.log(consoleErrs.join('\n'))
console.log(`${failed === 0 && consoleErrs.length === 0 ? 'ALL PASS' : `${failed} FAILED`}`)
process.exit(failed === 0 && consoleErrs.length === 0 ? 0 : 1)
