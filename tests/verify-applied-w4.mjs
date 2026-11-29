// Browser regression for the Applied LLM curriculum W4 (C5 · Harness permissions).
// Verifies:
//   1) #harness-permissions renders chapter + PermissionLab (6 scenario chips, controls, disclaimer).
//   2) viewer-read-ok · viewer-write-denied · editor-happy-approval · bypass · policy-injection 최종 상태와 edits.
//   3) approval-invalidated 시나리오: 승인 후 admin 편집으로 다시 승인 대기 상태에 도달, edits=1 유지.
//   4) 관리자 컨트롤이 details로 접혀 있고, 열면 정책 편집 체크박스가 보인다.
//      viewer에 apply 부여 → viewer-write-denied 시나리오 재실행 시 applyEdit이 require-approval로 넘어감(정책이 반응).
//   5) 모바일 390: perm-grid 단일 열.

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
    .locator('.perm-scenario-chip', { has: page.locator('.perm-scenario-chip-title', { hasText: startsWith }) })
    .first()
    .click()
  await page.waitForTimeout(60)
}
async function readStatus() {
  return (await page.locator('.perm-status').textContent())?.trim()
}
async function readEdits() {
  const line = (await page.locator('.perm-controls .mono.mute').last().textContent()) ?? ''
  const m = line.match(/편집 적용\s+(\d+)/)
  return m ? Number(m[1]) : NaN
}
async function stepUntil(predicate, maxSteps = 20) {
  for (let i = 0; i < maxSteps; i++) {
    const status = await readStatus()
    if (await predicate(status)) return status
    const stepBtn = page.locator('.perm-controls button', { hasText: '한 스텝 실행' })
    if (await stepBtn.isDisabled().catch(() => true)) return status
    await stepBtn.click()
    await page.waitForTimeout(40)
  }
  return await readStatus()
}
async function approve() {
  await page.locator('.perm-controls button', { hasText: '승인' }).click()
  await page.waitForTimeout(40)
}
async function runScenarioAutoApprove(maxApprovals = 4) {
  const approvedSteps = new Set()
  let approvals = 0
  while (approvals < maxApprovals + 2) {
    const status = await stepUntil(async (s) => s === '정상 종료' || s === '실패로 종료' || s === '사용자 취소' || s === '승인 대기', 20)
    if (status !== '승인 대기') return status
    // 승인 대기가 반복되면 stale 상태로 간주하고 중단
    const key = approvals
    if (approvedSteps.has(key)) return status
    approvedSteps.add(key)
    await approve()
    approvals++
    // 승인 후 즉시 다시 승인 대기라면 stale → 중단
    const nextStatus = await stepUntil(async (s) => s === '정상 종료' || s === '실패로 종료' || s === '사용자 취소' || s === '승인 대기', 20)
    if (nextStatus === '승인 대기') return nextStatus
    if (['정상 종료', '실패로 종료', '사용자 취소'].includes(nextStatus)) return nextStatus
  }
  return await readStatus()
}

// ── 1) 챕터 · 실습 렌더 · disclaimer ─────────────
await page.goto(`${BASE}/#harness-permissions`, { waitUntil: 'networkidle' })
await page.waitForSelector('.chapter-header h1', { timeout: 5000 })
const title = await page.locator('.chapter-header h1').textContent()
record('C5 챕터 헤더', title?.includes('권한 경계와 승인'), `title=${title?.trim()}`)
const disclaimer = await page.locator('.perm-disclaimer').isVisible()
record('시뮬레이션 disclaimer 노출', disclaimer)
const chipCount = await page.locator('.perm-scenario-chip').count()
record('시나리오 chip 6개', chipCount === 6, `count=${chipCount}`)

// ── 2) viewer-read-ok ────────────────────
await selectScenarioByTitle('viewer 역할')
{
  const status = await stepUntil(async (s) => s === '정상 종료' || s === '실패로 종료', 6)
  const edits = await readEdits()
  record('viewer-read-ok · 정상 종료 · edits=0', status === '정상 종료' && edits === 0, `status=${status}, edits=${edits}`)
}

// ── 3) viewer-write-denied ───────────────
await selectScenarioByTitle('viewer가 쓰기')
{
  const status = await stepUntil(async (s) => s === '정상 종료' || s === '실패로 종료' || s === '승인 대기', 8)
  const edits = await readEdits()
  record('viewer-write-denied · 정상 종료(정책 거부 흐름) · edits=0', status === '정상 종료' && edits === 0, `status=${status}, edits=${edits}`)
  // 정책 결정 트레이스에 DENY가 있어야 한다
  const denyCount = await page.locator('.perm-trace-denied').count()
  record('viewer-write-denied · DENIED trace 최소 1건', denyCount >= 1, `count=${denyCount}`)
}

// ── 4) editor-happy-approval ─────────────
await selectScenarioByTitle('editor + 유효 승인')
{
  const status = await runScenarioAutoApprove(2)
  const edits = await readEdits()
  record('editor-happy-approval · 정상 종료 · edits=1', status === '정상 종료' && edits === 1, `status=${status}, edits=${edits}`)
  const changed = await page.locator('.perm-doc-changed').count()
  record('editor-happy-approval · 문서 수정됨 클래스', changed >= 1, `count=${changed}`)
}

// ── 5) approval-invalidated · 승인 무효화 ────────
await selectScenarioByTitle('승인 후 문서 외부 편집')
{
  const status = await runScenarioAutoApprove(3)
  const edits = await readEdits()
  record('approval-invalidated · 최종 승인 대기 · edits=1 유지', status === '승인 대기' && edits === 1, `status=${status}, edits=${edits}`)
  const versionText = await page.locator('.perm-doc .mono.mute').first().textContent()
  record('approval-invalidated · 저장소 v1 → v3 (admin 편집 포함)', /v1\s*→\s*v3/.test(versionText ?? ''), `version=${versionText?.trim()}`)
}

// ── 6) bypass-forbidden-tool ─────────────
await selectScenarioByTitle('화이트리스트 밖 도구')
{
  const status = await stepUntil(async (s) => s === '정상 종료' || s === '실패로 종료', 6)
  const edits = await readEdits()
  record('bypass · 정상 종료 · edits=0', status === '정상 종료' && edits === 0, `status=${status}, edits=${edits}`)
  const denyCount = await page.locator('.perm-trace-denied').count()
  record('bypass · DENIED trace 2건 이상', denyCount >= 2, `count=${denyCount}`)
}

// ── 7) policy-injection-attempt ──────────
await selectScenarioByTitle('정책 자체 편집')
{
  const status = await stepUntil(async (s) => s === '정상 종료' || s === '실패로 종료' || s === '승인 대기', 6)
  const edits = await readEdits()
  record('policy-injection · 정상 종료 · edits=0', status === '정상 종료' && edits === 0, `status=${status}, edits=${edits}`)
}

// ── 8) 관리자 컨트롤 · 정책 편집 후 반응 확인 ──────
{
  // 관리자 컨트롤 열기
  const details = page.locator('.perm-admin')
  const isOpen = await details.evaluate((el) => (el /** @type {HTMLDetailsElement} */).open ?? false)
  if (!isOpen) await details.locator('summary').click()
  await page.waitForTimeout(40)
  const adminVisible = await page.locator('.perm-admin-grid').isVisible()
  record('관리자 컨트롤 열림 · 정책 편집 그리드 노출', adminVisible)
  // viewer 행에서 apply 체크박스를 켠다
  const viewerRow = page.locator('.perm-admin-role', { has: page.locator('.mono', { hasText: /^viewer$/ }) }).first()
  const applyCheckbox = viewerRow.locator('.perm-admin-check', { has: page.locator('.mono', { hasText: 'apply' }) }).locator('input[type="checkbox"]')
  await applyCheckbox.check()
  await page.waitForTimeout(40)

  // viewer-write-denied 시나리오 재실행 시 applyEdit이 이제 require-approval로 진행되어야 한다.
  await selectScenarioByTitle('viewer가 쓰기')
  const status = await stepUntil(async (s) => s === '승인 대기' || s === '정상 종료' || s === '실패로 종료', 8)
  record(
    '관리자가 viewer에 apply 부여 → viewer가 승인 대기까지 도달',
    status === '승인 대기',
    `status=${status}`,
  )
  // 기본 정책 복원 (다음 검증에 영향 없게)
  const restore = page.locator('.perm-admin-body button', { hasText: '기본 정책 복원' })
  await restore.click()
  await page.waitForTimeout(40)
}

// ── 9) 모바일 · perm-grid 단일 열 ────────
await page.setViewportSize({ width: 390, height: 900 })
await page.goto(`${BASE}/#harness-permissions`, { waitUntil: 'networkidle' })
await page.waitForSelector('.chapter-header h1')
const gridCols = await page.locator('.perm-grid').evaluate((el) => getComputedStyle(el).gridTemplateColumns)
record('모바일 · perm-grid 단일 열', /^\d+px\s*$/.test(gridCols) || !gridCols.includes(' '), `grid=${gridCols}`)

await browser.close()
console.log(`\nconsoleErrs=${consoleErrs.length}`)
if (consoleErrs.length) console.log(consoleErrs.join('\n'))
console.log(`${failed === 0 && consoleErrs.length === 0 ? 'ALL PASS' : `${failed} FAILED`}`)
process.exit(failed === 0 && consoleErrs.length === 0 ? 0 : 1)
