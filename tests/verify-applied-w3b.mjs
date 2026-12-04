// Browser regression for the Applied LLM curriculum C4b (Agent loop · context management)
// and the two advanced sections added with it.
// Verifies:
//   1) #agent-loop renders chapter + AgentLoopLab (4 scenario chips, 4 strategy chips, cycle diagram).
//   2) 사이드바 순서: 도구 호출 → 에이전트 루프 → 권한 경계. ←/→ 이동도 같은 순서.
//   3) 짧은 작업 · 그대로 이어 붙이기 → "답변 완료 · 사실 모두 있음", 모델 호출 3회.
//   4) 긴 조사 · 그대로 이어 붙이기 → "입력 한도 초과", 보내지 못한 호출 행 표시, 종료 후 진행 버튼 비활성.
//   5) 긴 조사 · 오래된 결과 비우기 → "답변 완료 · 사실 누락", 사라진 사실 표시.
//   6) 긴 조사 · 요약 압축 → 사실 모두 있음, 요약 작성 호출 1회.
//   7) 긴 조사 · 서브에이전트 → 사실 모두 있음, 서브에이전트 컨텍스트 패널과 서브 호출 행 표시.
//   8) 전략을 바꾸면 러너가 처음부터 다시 시작한다. 초기화도 같다.
//   9) 비교표: 펼치면 4행, 현재 전략 행 강조.
//  10) 확인 문제 4문항 정답 → ★ 저장.
//  11) 사전 → 심화 섹션 직행: #sampling::sampling-reasoning, #embedding::embedding-multimodal 자동 펼침 + 데모 조작.
//  12) 모바일 390: 본문 가로 넘침 없음, tool-grid 단일 열.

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

const lab = page.locator('.loop-lab')
const stepBtn = lab.locator('.tool-controls button', { hasText: '모델 호출 1회 진행' })

async function selectScenario(fragment) {
  await lab.locator('.tool-scenario-chip', { hasText: fragment }).first().click()
  await page.waitForTimeout(60)
}
async function selectStrategy(label) {
  await lab.locator('.loop-strategy-chip', { has: page.locator('.loop-strategy-chip-title', { hasText: label }) }).first().click()
  await page.waitForTimeout(60)
}
async function readStatus() {
  return (await lab.locator('.tool-status').textContent())?.trim()
}
async function readCalls() {
  const line = (await lab.locator('.tool-controls .mono.mute').last().textContent()) ?? ''
  const m = line.match(/모델 호출\s+(\d+)/)
  return m ? Number(m[1]) : NaN
}
async function runToEnd(maxSteps = 20) {
  for (let i = 0; i < maxSteps; i++) {
    if (await stepBtn.isDisabled()) break
    await stepBtn.click()
    await page.waitForTimeout(40)
  }
  return await readStatus()
}

// ── 1) 챕터 · 실습 렌더 ──────────────────────────────
await page.goto(`${BASE}/#agent-loop`, { waitUntil: 'networkidle' })
await page.waitForSelector('.chapter-header h1', { timeout: 5000 })
const title = await page.locator('.chapter-header h1').textContent()
record('C4b 챕터 헤더', title?.includes('에이전트 루프와 컨텍스트 관리'), `title=${title?.trim()}`)
record('시나리오 chip 4개', (await lab.locator('.tool-scenario-chip').count()) === 4)
record('전략 chip 4개', (await lab.locator('.loop-strategy-chip').count()) === 4)
record('루프 다이어그램 렌더', (await page.locator('.loop-cycle svg').count()) === 1)
record('용어 카드 5개', (await page.locator('.chapter-terms-item').count()) === 5)
const defaultScenario = await lab.locator('.tool-scenario-chip.active .tool-scenario-chip-title').textContent()
const defaultStrategy = await lab.locator('.loop-strategy-chip.active .loop-strategy-chip-title').textContent()
record(
  '기본값 = 짧은 작업 · 그대로 이어 붙이기',
  !!defaultScenario?.includes('짧은 작업') && !!defaultStrategy?.includes('그대로 이어 붙이기'),
  `${defaultScenario} / ${defaultStrategy}`,
)
record('시작 전: 호출 기록 없음 안내', (await lab.locator('.loop-empty').count()) === 1)

// ── 2) 사이드바 순서 · 키보드 이동 ───────────────────
{
  const navTitles = await page.$$eval('.nav-item .nav-title', (ns) => ns.map((n) => n.textContent?.trim() ?? ''))
  const iTool = navTitles.findIndex((t) => t.includes('도구 호출과 실행 흐름'))
  const iLoop = navTitles.findIndex((t) => t.includes('에이전트 루프와 컨텍스트 관리'))
  const iPerm = navTitles.findIndex((t) => t.includes('권한 경계와 승인'))
  record('사이드바: 도구 호출 → 에이전트 루프 → 권한 경계', iTool >= 0 && iLoop === iTool + 1 && iPerm === iLoop + 1, `${iTool},${iLoop},${iPerm}`)
  const active = await page.locator('.nav-item.active .nav-title').first().textContent()
  record('사이드바 활성 항목 = 에이전트 루프', !!active?.includes('에이전트 루프'), `active=${active}`)

  await page.goto(`${BASE}/#tool-workflows`, { waitUntil: 'networkidle' })
  await page.waitForSelector('.chapter-header h1')
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(250)
  const h1 = new URL(page.url()).hash
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(250)
  const h2 = new URL(page.url()).hash
  record('→ 이동: tool-workflows → agent-loop → harness-permissions', h1 === '#agent-loop' && h2 === '#harness-permissions', `${h1} ${h2}`)
  await page.goto(`${BASE}/#agent-loop`, { waitUntil: 'networkidle' })
  await page.waitForSelector('.loop-lab')
}

// ── 3) 짧은 작업 · 그대로 이어 붙이기 ────────────────
{
  const status = await runToEnd()
  const calls = await readCalls()
  record('짧은 작업 · append-only → 사실 모두 있음', status === '답변 완료 · 사실 모두 있음', `status=${status}`)
  record('짧은 작업 · 모델 호출 3회', calls === 3 && (await lab.locator('.loop-call').count()) === 3, `calls=${calls}`)
  record('종료 후 학습 포인트 표시', (await lab.locator('.loop-lesson').count()) === 1)
}

// ── 4) 긴 조사 · 그대로 이어 붙이기 → 입력 한도 초과 ──
{
  await selectScenario('긴 조사')
  record('시나리오 전환 시 러너 초기화', (await readStatus()) === '대기 중' && (await readCalls()) === 0)
  const status = await runToEnd()
  record('긴 조사 · append-only → 입력 한도 초과', status === '입력 한도 초과', `status=${status}`)
  record('보내지 못한 호출 행 표시', (await lab.locator('.loop-call-blocked').count()) === 1)
  const blockedText = await lab.locator('.loop-call-blocked .loop-call-nums').textContent()
  record('초과분 숫자 표시', /입력 한도를 110자 넘음/.test(blockedText ?? ''), blockedText?.trim())
  const before = await readCalls()
  record('종료 후 진행 버튼 비활성', await stepBtn.isDisabled())
  await stepBtn.click({ force: true }).catch(() => {})
  await page.waitForTimeout(60)
  record('종료 후 모델 호출 수가 늘지 않음', (await readCalls()) === before, `before=${before}`)
}

// ── 5) 긴 조사 · 오래된 결과 비우기 → 사실 누락 ──────
{
  await selectStrategy('오래된 결과 비우기')
  record('전략 전환 시 러너 초기화', (await readStatus()) === '대기 중' && (await readCalls()) === 0)
  const status = await runToEnd()
  record('긴 조사 · clear → 답변 완료 · 사실 누락', status === '답변 완료 · 사실 누락', `status=${status}`)
  const lost = await lab.locator('.loop-fact-fail').count()
  record('사라진 사실이 표시됨', lost === 5, `lost=${lost}`)
  record('호출 전 비우기 기록 표시', (await lab.locator('.loop-call-before').count()) > 0)
  record('비워진 자리 표시가 컨텍스트 목록에 있음', (await lab.locator('.loop-context-item.stub').count()) > 0)
}

// ── 6) 긴 조사 · 요약 압축 ───────────────────────────
{
  await selectStrategy('요약 압축')
  const status = await runToEnd()
  record('긴 조사 · compact → 사실 모두 있음', status === '답변 완료 · 사실 모두 있음', `status=${status}`)
  const compactionRows = await lab.locator('.loop-call-head', { hasText: '요약 작성' }).count()
  record('요약 작성 호출 1회', compactionRows === 1, `rows=${compactionRows}`)
  record('사라진 사실 없음', (await lab.locator('.loop-fact-fail').count()) === 0)
}

// ── 7) 긴 조사 · 서브에이전트 ────────────────────────
{
  await selectStrategy('서브에이전트 위임')
  const status = await runToEnd()
  record('긴 조사 · subagent → 사실 모두 있음', status === '답변 완료 · 사실 모두 있음', `status=${status}`)
  record('서브에이전트 호출 행 표시', (await lab.locator('.loop-call-sub').count()) === 5)
  record('서브에이전트 컨텍스트 패널 표시', (await lab.locator('.loop-context-sub').count()) === 1)
  record('계획에 위임 표시 4개', (await lab.locator('.tool-plan-tag', { hasText: '위임' }).count()) === 4)
  record('답변을 붙인 뒤 컨텍스트 목록에 초과 표시 없음', (await lab.locator('.loop-over').count()) === 0)
}

// ── 8) 초기화 ────────────────────────────────────────
{
  await lab.locator('.tool-controls button', { hasText: '초기화' }).click()
  await page.waitForTimeout(60)
  record('초기화 → 대기 중 · 호출 0', (await readStatus()) === '대기 중' && (await readCalls()) === 0)
  record('초기화 후 서브에이전트 패널 사라짐', (await lab.locator('.loop-context-sub').count()) === 0)
}

// ── 9) 비교표 ────────────────────────────────────────
{
  record('비교표는 기본 접힘', (await lab.locator('.loop-compare').count()) === 0)
  await lab.locator('button', { hasText: '비교표 펼치기' }).click()
  await page.waitForTimeout(60)
  const rows = await lab.locator('.loop-compare tbody tr').count()
  record('비교표 4행', rows === 4, `rows=${rows}`)
  const current = await lab.locator('.loop-compare tbody tr.current th').textContent()
  record('현재 전략 행 강조', !!current?.includes('서브에이전트 위임'), `current=${current}`)
  const cells = await lab.locator('.loop-compare tbody tr').allTextContents()
  record(
    '비교표: 이어 붙이기는 입력 한도 초과 · 비우기는 누락 · 요약/위임은 완전',
    cells[0].includes('입력 한도 초과') && cells[1].includes('누락') && cells[2].includes('완전') && cells[3].includes('완전'),
  )
}

// ── 10) 확인 문제 ────────────────────────────────────
{
  await page.evaluate(() => localStorage.clear())
  await page.goto(`${BASE}/#agent-loop`, { waitUntil: 'networkidle' })
  await page.waitForSelector('input[type="radio"][name="agent-loop-q0"]', { timeout: 5000 })
  const answers = [1, 2, 3, 1]
  const qCount = await page.evaluate(
    () => new Set(Array.from(document.querySelectorAll('input[type="radio"][name^="agent-loop-q"]')).map((n) => n.getAttribute('name'))).size,
  )
  record('확인 문제 4문항', qCount === 4, `count=${qCount}`)
  for (let i = 0; i < answers.length; i++) {
    await page.locator(`input[type="radio"][name="agent-loop-q${i}"][value="${answers[i]}"]`).check()
  }
  await page.locator('button', { hasText: '정답 확인' }).click()
  await page.waitForTimeout(150)
  const passedChip = await page.locator('.chip', { hasText: '확인 문제 통과' }).count()
  record('모두 정답 → 통과 표시', passedChip === 1, `chip=${passedChip}`)
  const understood = await page.evaluate(() => (localStorage.getItem('ai-lab.understood.v1') ?? '').includes('agent-loop'))
  record('모두 정답 → 이해(★) 저장에 agent-loop 포함', understood)
}

// ── 11) 심화 섹션 직행 ───────────────────────────────
{
  await page.goto(`${BASE}/#sampling::sampling-reasoning`, { waitUntil: 'networkidle' })
  await page.waitForSelector('#sampling-reasoning', { timeout: 5000 })
  const open = await page.locator('#sampling-reasoning .advanced-toggle').getAttribute('aria-expanded')
  record('13장 추론 토큰 심화: 앵커 진입 시 자동 펼침', open === 'true', `expanded=${open}`)
  const slider = page.locator('#sampling-reasoning input[type="range"]')
  await slider.focus()
  await page.keyboard.press('End')
  await page.waitForTimeout(80)
  const txt = await page.locator('#sampling-reasoning').textContent()
  record('추론 토큰 데모: 끝까지 진행 시 출력 14토큰 중 풀이 11토큰', /출력 14토큰 중 풀이가 11토큰/.test(txt ?? ''))

  await page.goto(`${BASE}/#embedding::embedding-multimodal`, { waitUntil: 'networkidle' })
  await page.waitForSelector('#embedding-multimodal', { timeout: 5000 })
  const open2 = await page.locator('#embedding-multimodal .advanced-toggle').getAttribute('aria-expanded')
  record('10장 이미지 입력 심화: 앵커 진입 시 자동 펼침', open2 === 'true', `expanded=${open2}`)
  const t1 = await page.locator('#embedding-multimodal').textContent()
  record('패치 데모 기본값: 14 × 14 = 196', /14 × 14 = 196개 위치/.test(t1 ?? ''))
  await page.locator('#embedding-multimodal select').first().selectOption('448')
  await page.waitForTimeout(80)
  const t2 = await page.locator('#embedding-multimodal').textContent()
  record('패치 데모: 한 변 2배 → 위치 4배(784)', /28 × 28 = 784개 위치/.test(t2 ?? ''))

  for (const id of ['reasoning-tokens', 'multimodal-input', 'harness', 'prompt-caching', 'compaction', 'subagent', 'mcp']) {
    await page.goto(`${BASE}/#glossary/${id}`, { waitUntil: 'networkidle' })
    const h = await page.locator('h2').first().textContent().catch(() => null)
    record(`glossary/${id} 상세 렌더`, !!h && h.trim().length > 0, `title=${h?.trim()?.slice(0, 24)}`)
  }
}

// ── 12) 모바일 ───────────────────────────────────────
for (const width of [360, 390]) {
  await page.setViewportSize({ width, height: 900 })
  await page.goto(`${BASE}/#agent-loop`, { waitUntil: 'networkidle' })
  await page.waitForSelector('.loop-lab')
  await selectScenario('긴 조사')
  await selectStrategy('서브에이전트 위임')
  await runToEnd()
  await lab.locator('button', { hasText: '비교표 펼치기' }).click()
  await page.waitForTimeout(80)
  const overflow = await page.evaluate(() => {
    const main = document.querySelector('main')
    return main ? main.scrollWidth - main.clientWidth : -1
  })
  record(`모바일 ${width}: 본문 가로 넘침 없음`, overflow >= 0 && overflow <= 1, `overflow=${overflow}`)
  const gridCols = await lab.locator('.tool-grid').evaluate((el) => getComputedStyle(el).gridTemplateColumns)
  record(`모바일 ${width}: tool-grid 단일 열`, !gridCols.trim().includes(' '), `grid=${gridCols}`)
}

await browser.close()
console.log(`\nconsoleErrs=${consoleErrs.length}`)
if (consoleErrs.length) console.log(consoleErrs.join('\n'))
console.log(`${failed === 0 && consoleErrs.length === 0 ? 'ALL PASS' : `${failed} FAILED`}`)
process.exit(failed === 0 && consoleErrs.length === 0 ? 0 : 1)
