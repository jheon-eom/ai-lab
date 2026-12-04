// Browser regression for the local LLM chapter (14b) and its sizing lab.
// Verifies:
//   1) #local-llm renders chapter + LocalSizingLab (4 choice rows, diagram, term card).
//   2) 사이드바 순서: 전체 흐름 → 로컬 LLM 구축 → 프롬프트를 작업 명세로. ←/→ 이동도 같은 순서.
//   3) 기본값(8B · Q4_K_M · 8K · GPU 12GB): 전부 GPU, 합계 6.0 GiB, 명령에 -c 8192 -ngl all.
//   4) 컨텍스트 128K → 분할, 시스템 RAM 막대 등장, 명령의 -ngl이 숫자로 바뀜.
//   5) GPU 24GB + 70B → 42/80층 분할.
//   6) CPU만 + 70B → 올라가지 않음, 명령을 만들지 않음, 제안은 "없음".
//   7) CPU만 + 8B → -ngl 0.
//   8) 양자화 비교표 6행, 현재 행 강조가 선택을 따라감.
//   9) 확인 문제 4문항 정답 → ★ 저장.
//  10) ⌘K 팔레트: 챕터와 새 용어 5개 검색, 사전 상세 렌더.
//  11) 모바일 360/390: 본문 가로 넘침 없음.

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

const lab = page.locator('.local-lab')

async function choose(groupLabel, optionLabel) {
  await lab.locator(`[role="radiogroup"][aria-label="${groupLabel}"] [role="radio"]`, { hasText: optionLabel }).first().click()
  await page.waitForTimeout(50)
}
const verdict = async () => (await lab.locator('.local-verdict').textContent())?.trim() ?? ''
const numbers = async () => (await lab.locator('.local-numbers').textContent()) ?? ''
const command = async () => ((await lab.locator('.local-cmd').count()) ? (await lab.locator('.local-cmd').textContent()) ?? '' : '')

// ── 1) 챕터 · 실습 렌더 ──────────────────────────────
await page.goto(`${BASE}/#local-llm`, { waitUntil: 'networkidle' })
await page.waitForSelector('.chapter-header h1', { timeout: 5000 })
const title = await page.locator('.chapter-header h1').textContent()
record('14b 챕터 헤더', !!title?.includes('로컬 LLM 구축'), `title=${title?.trim()}`)
record('선택 줄 4개(모델·양자화·컨텍스트·장치)', (await lab.locator('.local-choice').count()) === 4)
record('구성 다이어그램 렌더', (await page.locator('.loop-cycle svg').count()) === 1)
record('용어 카드 5개', (await page.locator('.chapter-terms-item').count()) === 5)

// ── 2) 사이드바 순서 · 키보드 이동 ───────────────────
{
  const navTitles = await page.$$eval('.nav-item .nav-title', (ns) => ns.map((n) => n.textContent?.trim() ?? ''))
  const iFull = navTitles.findIndex((t) => t.includes('전체 흐름'))
  const iLocal = navTitles.findIndex((t) => t.includes('로컬 LLM 구축'))
  const iSpec = navTitles.findIndex((t) => t.includes('프롬프트를 작업 명세로'))
  record('사이드바: 전체 흐름 → 로컬 LLM 구축 → 프롬프트 명세', iFull >= 0 && iLocal === iFull + 1 && iSpec === iLocal + 1, `${iFull},${iLocal},${iSpec}`)
  await page.goto(`${BASE}/#full`, { waitUntil: 'networkidle' })
  await page.waitForSelector('.chapter-header h1')
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(250)
  const h1 = new URL(page.url()).hash
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(250)
  const h2 = new URL(page.url()).hash
  record('→ 이동: full → local-llm → prompt-spec', h1 === '#local-llm' && h2 === '#prompt-spec', `${h1} ${h2}`)
  await page.goto(`${BASE}/#local-llm`, { waitUntil: 'networkidle' })
  await page.waitForSelector('.local-lab')
}

// ── 3) 기본값 ────────────────────────────────────────
{
  const v = await verdict()
  const n = await numbers()
  const c = await command()
  record('기본값: 전부 GPU 메모리에 올라감', v.includes('전부 GPU 메모리(VRAM)에 올라갑니다'), v.slice(0, 40))
  record('기본값: 가중치 4.5 GiB · KV 1.0 GiB · 합계 6.0 GiB', n.includes('4.5 GiB') && n.includes('1.0 GiB') && n.includes('6.0 GiB'))
  record('기본값: 토큰당 128 KiB × 8,192', n.includes('토큰당 128 KiB × 8,192'))
  record('기본값: 명령에 -c 8192 -ngl all, 127.0.0.1', c.includes('-c 8192 -ngl all') && c.includes('--host 127.0.0.1') && c.includes('OLLAMA_CONTEXT_LENGTH=8192'))
  record('기본값: 막대 1개(시스템 RAM 막대 없음)', (await lab.locator('.local-pool').count()) === 1)
}

// ── 4) 컨텍스트 128K → 분할 ──────────────────────────
{
  await choose('컨텍스트 길이', '128K')
  const v = await verdict()
  const n = await numbers()
  const c = await command()
  record('128K: 나눠 올림', v.includes('나눠 올립니다'), v.slice(0, 40))
  record('128K: KV 캐시 16.0 GiB', n.includes('16.0 GiB'))
  record('128K: 시스템 RAM 막대 등장', (await lab.locator('.local-pool').count()) === 2)
  record('128K: -ngl이 숫자', /-ngl \d+ /.test(c) && c.includes('-c 131072'), c.split('\n')[2]?.trim())
  await choose('컨텍스트 길이', '8K')
}

// ── 5) GPU 24GB + 70B → 42/80층 ──────────────────────
{
  await choose('장치', 'GPU 24GB')
  await choose('모델', '70B')
  const v = await verdict()
  const n = await numbers()
  record('70B·GPU 24GB: 80개 층 중 42개만 GPU', v.includes('80개 층 중 42개만'), v.slice(0, 60))
  record('70B·GPU 24GB: 배치 표기 42/80층', n.includes('42/80층'))
}

// ── 6) CPU만 + 70B → 올라가지 않음 ───────────────────
{
  await choose('장치', 'CPU만')
  const v = await verdict()
  record('70B·CPU 16GB: 올라가지 않음', v.includes('올라가지 않습니다'), v.slice(0, 40))
  record('올라가지 않으면 명령을 만들지 않음', (await lab.locator('.local-cmd').count()) === 0 && (await lab.locator('.local-no-cmd').count()) === 1)
  const sug = (await lab.locator('.local-suggestions').textContent()) ?? ''
  record('제안: 올라가는 정밀도 없음', (sug.match(/없음/g) ?? []).length === 2, sug.slice(0, 60))
  record('막대에 초과 표시', (await lab.locator('.local-pool .loop-over').count()) === 1)
}

// ── 7) CPU만 + 8B → -ngl 0 ───────────────────────────
{
  await choose('모델', '8B')
  const c = await command()
  const v = await verdict()
  record('8B·CPU: 전부 시스템 RAM에 올라감', v.includes('시스템 RAM에 올라갑니다'), v.slice(0, 40))
  record('8B·CPU: -ngl 0', c.includes('-ngl 0 '))
}

// ── 8) 양자화 비교표 ─────────────────────────────────
{
  record('양자화 비교표 6행', (await lab.locator('.local-quant-table tbody tr').count()) === 6)
  const cur1 = await lab.locator('.local-quant-table tbody tr.current th').textContent()
  await choose('양자화', 'Q8_0')
  const cur2 = await lab.locator('.local-quant-table tbody tr.current th').textContent()
  record('현재 행 강조가 선택을 따라감', cur1 === 'Q4_K_M' && cur2 === 'Q8_0', `${cur1} → ${cur2}`)
  const c = await command()
  record('명령의 파일 이름에 양자화 표기 반영', c.includes('Q8_0.gguf'))
  const rows = await lab.locator('.local-quant-table tbody tr').allTextContents()
  record('8B·CPU 16GB: F16은 ✗, Q4_K_M은 ✓', rows[0].includes('✗') && rows[4].includes('✓'))
}

// ── 9) 확인 문제 ─────────────────────────────────────
{
  await page.evaluate(() => localStorage.clear())
  await page.goto(`${BASE}/#local-llm`, { waitUntil: 'networkidle' })
  await page.waitForSelector('input[type="radio"][name="local-llm-q0"]', { timeout: 5000 })
  const answers = [1, 0, 2, 1]
  const qCount = await page.evaluate(
    () => new Set(Array.from(document.querySelectorAll('input[type="radio"][name^="local-llm-q"]')).map((n) => n.getAttribute('name'))).size,
  )
  record('확인 문제 4문항', qCount === 4, `count=${qCount}`)
  for (let i = 0; i < answers.length; i++) {
    await page.locator(`input[type="radio"][name="local-llm-q${i}"][value="${answers[i]}"]`).check()
  }
  await page.locator('button', { hasText: '정답 확인' }).click()
  await page.waitForTimeout(150)
  record('모두 정답 → 통과 표시', (await page.locator('.chip', { hasText: '확인 문제 통과' }).count()) === 1)
  const understood = await page.evaluate(() => (localStorage.getItem('ai-lab.understood.v1') ?? '').includes('local-llm'))
  record('이해(★) 저장에 local-llm 포함', understood)
}

// ── 10) 팔레트 · 사전 ────────────────────────────────
{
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
  for (const [q, frag] of [
    ['로컬 LLM', '로컬 LLM 구축'],
    ['Ollama', '로컬 LLM 구축'],
    ['GGUF', 'GGUF'],
    ['오픈 가중치', '오픈 가중치 모델'],
    ['추론 런타임', '추론 런타임'],
    ['오프로딩', 'GPU 오프로딩'],
    ['채팅 템플릿', '채팅 템플릿'],
  ]) {
    const titles = await paletteSearch(q)
    record(`palette "${q}" → ${frag}`, titles.some((t) => t.includes(frag)), `top3=${titles.slice(0, 3).join(' | ')}`)
  }
  for (const id of ['open-weights', 'gguf', 'inference-runtime', 'gpu-offload', 'chat-template']) {
    await page.goto(`${BASE}/#glossary/${id}`, { waitUntil: 'networkidle' })
    const h = await page.locator('h2').first().textContent().catch(() => null)
    record(`glossary/${id} 상세 렌더`, !!h && h.trim().length > 0, `title=${h?.trim()?.slice(0, 24)}`)
  }
}

// ── 11) 모바일 ───────────────────────────────────────
for (const width of [360, 390]) {
  await page.setViewportSize({ width, height: 900 })
  await page.goto(`${BASE}/#local-llm`, { waitUntil: 'networkidle' })
  await page.waitForSelector('.local-lab')
  await choose('컨텍스트 길이', '128K')
  const overflow = await page.evaluate(() => {
    const main = document.querySelector('main')
    return main ? main.scrollWidth - main.clientWidth : -1
  })
  record(`모바일 ${width}: 본문 가로 넘침 없음`, overflow >= 0 && overflow <= 1, `overflow=${overflow}`)
  const cols = await lab.locator('.local-controls').evaluate((el) => getComputedStyle(el).gridTemplateColumns)
  record(`모바일 ${width}: 선택 줄 단일 열`, !cols.trim().includes(' '), `grid=${cols}`)
}

await browser.close()
console.log(`\nconsoleErrs=${consoleErrs.length}`)
if (consoleErrs.length) console.log(consoleErrs.join('\n'))
console.log(`${failed === 0 && consoleErrs.length === 0 ? 'ALL PASS' : `${failed} FAILED`}`)
process.exit(failed === 0 && consoleErrs.length === 0 ? 0 : 1)
