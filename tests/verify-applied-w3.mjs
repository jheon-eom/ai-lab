// Browser regression for the Applied LLM curriculum W3 (C4 · Tool workflows).
// Verifies:
//   1) #tool-workflows renders chapter + ToolWorkflowLab (scenario chips, controls, panels).
//   2) 6 scenario chips; default = happy-path; step through to completed (edits=1).
//   3) invalid-args scenario terminates as failed with edits=0.
//   4) read-fail-recover completes with edits=1 (retry worked).
//   5) read-fail-hard terminates as failed with edits=0.
//   6) duplicate-write completes with edits=1 (v2, not v3).
//   7) cancel-before-approval: step to await-approval → 정지 → status=cancelled, edits=0,
//      후속 step 눌러도 도구 실행 카운트가 증가하지 않는다.
//   8) 모바일 390: tool-grid 단일 열.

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
    .locator('.tool-scenario-chip', { has: page.locator('.tool-scenario-chip-title', { hasText: startsWith }) })
    .first()
    .click()
  await page.waitForTimeout(60)
}

async function readStatus() {
  return (await page.locator('.tool-status').textContent())?.trim()
}
async function readEditsAndCalls() {
  const line = (await page.locator('.tool-controls .mono.mute').last().textContent()) ?? ''
  const cm = line.match(/도구 실행\s+(\d+)/)
  const em = line.match(/편집 적용\s+(\d+)/)
  return { calls: cm ? Number(cm[1]) : NaN, edits: em ? Number(em[1]) : NaN }
}
async function stepUntil(predicate, maxSteps = 12) {
  for (let i = 0; i < maxSteps; i++) {
    const status = await readStatus()
    if (await predicate(status)) return status
    const step = page.locator('.tool-controls button', { hasText: '한 스텝 실행' })
    if (await step.isDisabled().catch(() => true)) return status
    await step.click()
    await page.waitForTimeout(60)
  }
  return await readStatus()
}

// ── 1) 챕터 · 실습 렌더 ──────────────────────────────
await page.goto(`${BASE}/#tool-workflows`, { waitUntil: 'networkidle' })
await page.waitForSelector('.chapter-header h2', { timeout: 5000 })
const title = await page.locator('.chapter-header h2').textContent()
record('C4 챕터 헤더', title?.includes('도구 호출과 실행 흐름'), `title=${title?.trim()}`)
const chipCount = await page.locator('.tool-scenario-chip').count()
record('시나리오 chip 6개', chipCount === 6, `count=${chipCount}`)
const defaultActive = await page.locator('.tool-scenario-chip.active .tool-scenario-chip-title').textContent()
record('기본 활성 = 정상 흐름', defaultActive?.includes('정상 흐름'), `active=${defaultActive}`)

// ── 2) happy-path 실행 → completed, edits=1 ─────────
{
  await stepUntil(async (s) => s === '실행 중', 3) // begin + first steps
  // Approve when awaiting
  await stepUntil(async (s) => s === '승인 대기' || s === '정상 종료' || s === '실패로 종료', 6)
  if ((await readStatus()) === '승인 대기') {
    await page.locator('.tool-controls button', { hasText: '승인' }).click()
    await page.waitForTimeout(60)
  }
  await stepUntil(async (s) => s === '정상 종료' || s === '실패로 종료' || s === '사용자 취소', 6)
  const status = await readStatus()
  const { calls, edits } = await readEditsAndCalls()
  record('happy-path · status=정상 종료', status === '정상 종료', `status=${status}`)
  record('happy-path · edits=1 · calls=4', edits === 1 && calls === 4, `edits=${edits}, calls=${calls}`)
  const changedDoc = await page.locator('.tool-doc-changed').count()
  record('happy-path · 문서 카드가 수정됨 클래스', changedDoc >= 1, `count=${changedDoc}`)
}

// ── 3) invalid-args → failed, edits=0 ─────────────
await selectScenarioByTitle('잘못된 인자')
await page.locator('.tool-controls button', { hasText: '초기화' }).click()
await page.waitForTimeout(60)
await stepUntil(async (s) => s === '실패로 종료' || s === '사용자 취소' || s === '정상 종료', 8)
{
  const status = await readStatus()
  const { edits } = await readEditsAndCalls()
  record('invalid-args · status=실패로 종료', status === '실패로 종료', `status=${status}`)
  record('invalid-args · edits=0', edits === 0, `edits=${edits}`)
}

// ── 4) read-fail-recover → completed, edits=1 ────
await selectScenarioByTitle('읽기 실패 · 자동 재시도 성공')
await stepUntil(async (s) => s === '승인 대기' || s === '실패로 종료' || s === '정상 종료', 8)
if ((await readStatus()) === '승인 대기') {
  await page.locator('.tool-controls button', { hasText: '승인' }).click()
  await page.waitForTimeout(60)
}
await stepUntil(async (s) => s === '정상 종료' || s === '실패로 종료', 6)
{
  const status = await readStatus()
  const { edits } = await readEditsAndCalls()
  record('read-fail-recover · status=정상 종료', status === '정상 종료', `status=${status}`)
  record('read-fail-recover · edits=1', edits === 1, `edits=${edits}`)
}

// ── 5) read-fail-hard → failed, edits=0 ─────────
await selectScenarioByTitle('읽기 실패 · 재시도 상한')
await stepUntil(async (s) => s === '실패로 종료' || s === '정상 종료', 8)
{
  const status = await readStatus()
  const { edits } = await readEditsAndCalls()
  record('read-fail-hard · status=실패로 종료', status === '실패로 종료', `status=${status}`)
  record('read-fail-hard · edits=0', edits === 0, `edits=${edits}`)
}

// ── 6) duplicate-write → completed, edits=1, v=2 ────
await selectScenarioByTitle('중복 쓰기')
await stepUntil(async (s) => s === '승인 대기' || s === '실패로 종료' || s === '정상 종료', 8)
if ((await readStatus()) === '승인 대기') {
  await page.locator('.tool-controls button', { hasText: '승인' }).click()
  await page.waitForTimeout(60)
}
await stepUntil(async (s) => s === '정상 종료' || s === '실패로 종료', 8)
{
  const status = await readStatus()
  const { edits } = await readEditsAndCalls()
  record('duplicate-write · status=정상 종료', status === '정상 종료', `status=${status}`)
  record('duplicate-write · edits=1 (중복은 반영 안 됨)', edits === 1, `edits=${edits}`)
  const versionText = await page.locator('.tool-doc .mono.mute').first().textContent()
  record('duplicate-write · 문서 버전이 v1 → v2 (v3 아님)', /v1\s*→\s*v2/.test(versionText ?? ''), `version=${versionText?.trim()}`)
}

// ── 7) cancel-before-approval → cancelled, edits=0, 이후 step 무효 ────
await selectScenarioByTitle('승인 대기 중 사용자 취소')
await stepUntil(async (s) => s === '승인 대기' || s === '실패로 종료' || s === '정상 종료', 8)
{
  const beforeStatus = await readStatus()
  const beforeStats = await readEditsAndCalls()
  await page.locator('.tool-controls button', { hasText: '정지' }).click()
  await page.waitForTimeout(60)
  const afterStatus = await readStatus()
  record('cancel · 정지 후 status=사용자 취소', afterStatus === '사용자 취소', `before=${beforeStatus}, after=${afterStatus}`)
  const afterStats = await readEditsAndCalls()
  record('cancel · 편집 적용 0 유지', afterStats.edits === 0, `edits=${afterStats.edits}`)
  // Step should now be disabled or a no-op
  const stepBtn = page.locator('.tool-controls button', { hasText: '한 스텝 실행' })
  const disabled = await stepBtn.isDisabled().catch(() => false)
  record('cancel · 정지 후 한 스텝 버튼 비활성', disabled, `disabled=${disabled}`)
  // Force click to verify counts don't advance even if enabled (in case of race)
  if (!disabled) await stepBtn.click({ force: true }).catch(() => {})
  await page.waitForTimeout(60)
  const finalStats = await readEditsAndCalls()
  record(
    'cancel · 취소 이후 도구 실행 카운트가 늘지 않음',
    finalStats.calls === beforeStats.calls && finalStats.edits === 0,
    `calls before=${beforeStats.calls}, after=${finalStats.calls}, edits=${finalStats.edits}`,
  )
}

// ── 8) 모바일 · tool-grid 단일 열 ────────────
await page.setViewportSize({ width: 390, height: 900 })
await page.goto(`${BASE}/#tool-workflows`, { waitUntil: 'networkidle' })
await page.waitForSelector('.chapter-header h2')
const gridCols = await page.locator('.tool-grid').evaluate((el) => getComputedStyle(el).gridTemplateColumns)
record('모바일 · tool-grid 단일 열', /^\d+px\s*$/.test(gridCols) || !gridCols.includes(' '), `grid=${gridCols}`)

await browser.close()
console.log(`\nconsoleErrs=${consoleErrs.length}`)
if (consoleErrs.length) console.log(consoleErrs.join('\n'))
console.log(`${failed === 0 && consoleErrs.length === 0 ? 'ALL PASS' : `${failed} FAILED`}`)
process.exit(failed === 0 && consoleErrs.length === 0 ? 0 : 1)
