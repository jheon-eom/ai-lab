// W6 integration coverage check.
// Spec §10 완료 정의 마무리:
//   - ⌘K 팔레트가 활용 파트 7개 챕터(#prompt-spec ~ #prompt-injection)를 이름 검색으로 찾는다.
//   - ⌘K 팔레트가 활용 파트에서 추가된 신규 용어들을 사전 매칭으로 찾는다.
//   - 사전 상세 페이지가 신규 용어 각각에 정상 렌더된다.
//   - 홈 히어로 리드가 실제 챕터 수(24 / 23 quiz)를 반영한다 (registry-derived).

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

async function paletteSearch(query) {
  await page.keyboard.press('Meta+k')
  await page.waitForSelector('.palette-input', { timeout: 3000 })
  await page.locator('.palette-input').fill(query)
  await page.waitForTimeout(150)
  const titles = await page.$$eval('.palette-item .palette-title', (ns) => ns.map((n) => n.textContent?.trim() ?? ''))
  await page.keyboard.press('Escape')
  await page.waitForTimeout(80)
  return titles
}

// ── 활용 챕터 7개 팔레트 스팟체크 ──────────────
await page.goto(`${BASE}/#intro`, { waitUntil: 'networkidle' })
const appliedChecks = [
  { q: '프롬프트를 작업 명세로', expectFragment: '프롬프트를 작업 명세로' },
  { q: '평가 세트', expectFragment: '프롬프트 평가와 개선' },
  { q: '컨텍스트 설계', expectFragment: '컨텍스트 설계와 근거' },
  { q: '도구 호출과 실행', expectFragment: '도구 호출과 실행 흐름' },
  { q: '컨텍스트 관리', expectFragment: '에이전트 루프와 컨텍스트 관리' },
  { q: '권한 경계', expectFragment: '권한 경계와 승인' },
  { q: '프롬프트 인젝션', expectFragment: '프롬프트 인젝션 최종 미션' },
]
for (const { q, expectFragment } of appliedChecks) {
  const titles = await paletteSearch(q)
  const hit = titles.some((t) => t.includes(expectFragment))
  record(`palette "${q}" → 활용 챕터 매칭`, hit, `top3=${titles.slice(0, 3).join(' | ')}`)
}

// ── C1~C6에서 새로 추가된 용어 팔레트 스팟체크 ──────
const glossaryChecks = [
  { q: '작업 명세', expectFragment: '작업 명세' },
  { q: 'few-shot', expectFragment: 'few-shot' },
  { q: '평가 세트', expectFragment: '평가 세트' },
  { q: '회귀', expectFragment: '회귀' },
  { q: '컨텍스트 예산', expectFragment: '컨텍스트 예산' },
  { q: '근거 연결', expectFragment: '근거 연결' },
  { q: '인용', expectFragment: '인용' },
  { q: '도구 호출', expectFragment: '도구 호출' },
  { q: '도구 스키마', expectFragment: '도구 스키마' },
  { q: '에이전트 루프', expectFragment: '에이전트 루프' },
  { q: '멱등성', expectFragment: '멱등성' },
  { q: '하네스', expectFragment: '하네스' },
  { q: '프롬프트 캐싱', expectFragment: '프롬프트 캐싱' },
  { q: '요약 압축', expectFragment: '요약 압축' },
  { q: '서브에이전트', expectFragment: '서브에이전트' },
  { q: 'MCP', expectFragment: 'MCP' },
  { q: '추론 토큰', expectFragment: '추론 토큰' },
  { q: '멀티모달 입력', expectFragment: '멀티모달 입력' },
  { q: '최소 권한', expectFragment: '최소 권한' },
  { q: '기본 거부', expectFragment: '기본 거부' },
  { q: '승인', expectFragment: '승인' },
  { q: '샌드박스', expectFragment: '샌드박스' },
  { q: '프롬프트 인젝션', expectFragment: '프롬프트 인젝션' },
  { q: '신뢰 경계', expectFragment: '신뢰 경계' },
  { q: '다층 방어', expectFragment: '다층 방어' },
  { q: '감사 기록', expectFragment: '감사 기록' },
]
for (const { q, expectFragment } of glossaryChecks) {
  const titles = await paletteSearch(q)
  const hit = titles.some((t) => t.includes(expectFragment))
  record(`palette "${q}" → 용어 매칭`, hit, `top3=${titles.slice(0, 3).join(' | ')}`)
}

// ── 사전 상세 페이지가 새 용어 각각에 정상 렌더 ──────
const glossaryIds = [
  'task-spec', 'few-shot', 'eval-set', 'regression',
  'context-budget', 'retrieval', 'grounding', 'citation',
  'tool-call', 'tool-schema', 'agent-loop', 'idempotency',
  'harness', 'prompt-caching', 'compaction', 'subagent', 'mcp',
  'reasoning-tokens', 'multimodal-input',
  'least-privilege', 'default-deny', 'approval', 'sandbox',
  'prompt-injection', 'trust-boundary', 'defense-in-depth', 'audit-log',
]
for (const id of glossaryIds) {
  await page.goto(`${BASE}/#glossary/${id}`, { waitUntil: 'networkidle' })
  const title = await page.locator('h2').first().textContent().catch(() => null)
  const ok = !!title && title.trim().length > 0
  record(`glossary/${id} 상세 렌더`, ok, `title=${title?.trim()?.slice(0, 30)}`)
}

// ── 홈 히어로 리드 · 실제 챕터 수 반영 (24 · 23 quiz) ──
await page.goto(`${BASE}/#home`, { waitUntil: 'networkidle' })
await page.waitForSelector('.home', { timeout: 5000 })
const heroLead = await page.locator('.home-hero-lead').textContent()
const heroMatch = heroLead?.match(/(\d+)개 챕터의 확인 문제/)
const heroN = heroMatch ? Number(heroMatch[1]) : NaN
record('홈 히어로 · 확인 문제 챕터 수 = 23', heroN === 23, `heroN=${heroN}`)
const whatLead = await page.locator('#home-what + .home-section-lead').textContent()
const whatMatch = whatLead?.match(/(\d+)개 챕터/)
const whatN = whatMatch ? Number(whatMatch[1]) : NaN
record('홈 "이 서비스가 다루는 것" 리드 · 챕터 수 = 24', whatN === 24, `whatN=${whatN}`)
const roadmap = await page.locator('.home-roadmap-item').count()
record('홈 로드맵 5개 그룹', roadmap === 5, `count=${roadmap}`)

// ── README에서 "16개 챕터" 하드코딩 잔재 없어야 한다 ──
{
  const { readFileSync } = await import('node:fs')
  const { fileURLToPath } = await import('node:url')
  const { dirname, resolve } = await import('node:path')
  const __dirname = dirname(fileURLToPath(import.meta.url))
  const readme = readFileSync(resolve(__dirname, '../README.md'), 'utf-8')
  record('README에 "16개 챕터" 하드코딩 잔재 없음', !/총 16개 챕터/.test(readme))
  record('README에 "24개 챕터" 명시', /24개 챕터/.test(readme))
  record('README에 활용 7장 목록 명시', /C1.*C4b.*C6/.test(readme))
  record('README 안전 규칙(가짜 키·수신처) 명시', /DEMO_NOT_A_SECRET/.test(readme) && /example\.invalid/.test(readme))
}

await browser.close()
console.log(`\nconsoleErrs=${consoleErrs.length}`)
if (consoleErrs.length) console.log(consoleErrs.join('\n'))
console.log(`${failed === 0 && consoleErrs.length === 0 ? 'ALL PASS' : `${failed} FAILED`}`)
process.exit(failed === 0 && consoleErrs.length === 0 ? 0 : 1)
