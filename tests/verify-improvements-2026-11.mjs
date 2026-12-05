// Regression checks for the 2026-11 UI · content · visualization improvement pass.
// Verifies:
//   A. 구조(소스 정적 검사)
//      1) 도입을 뺀 모든 챕터의 확인 문제에 "관련 설명 다시 보기" 링크가 있고, 링크 대상 id가 그 챕터에 실제로 있다.
//      2) 11px 미만 글자 크기가 스타일시트와 인라인 스타일에 남아 있지 않다.
//   B. 화면
//      3) 챕터 머리말 번호 = 사이드바 번호 (24개 챕터 전부).
//      4) 현재 위치 막대: 긴 챕터에서 보이고, 스크롤하면 위치가 바뀌고, 목록에서 이동할 수 있다.
//         긴 챕터 → 짧은 챕터 → 홈으로 옮겨도 앱이 죽지 않는다(막대가 이전 챕터의 섹션 번호를 참조하던 버그).
//      5) 모든 챕터(심화 펼침 포함)에서 이름 없는 입력이 없다.
//      6) 모바일 390: 심화를 펼쳐도 본문 가로 넘침이 없다.
//      7) 도입 장: 코스 지도가 레지스트리와 같은 수의 링크를 갖고, 링크로 이동된다.
//      8) 정밀도 장: 양자화 오차 전파 실습(비트 · 튀는 가중치).
//      9) 평가 실습: 사례별 변화 묶음의 합 = 사례 수, 회귀만 걸러 보기.
//     10) 명세 실습: 필드를 고르면 프롬프트 구간이 강조되고, 구간을 누르면 필드로 이동한다.

import { chromium } from 'playwright'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const src = (p) => resolve(__dirname, '../src', p)
const BASE = process.env.BASE ?? 'http://localhost:5173'
let failed = 0
const record = (label, ok, extra = '') => {
  console.log(`${ok ? 'OK  ' : 'FAIL'}  ${label}${extra ? ' · ' + extra : ''}`)
  if (!ok) failed++
}

// ── A. 소스 정적 검사 ────────────────────────────────────
const registry = readFileSync(src('chapters/index.ts'), 'utf-8')
const chapterFiles = [...registry.matchAll(/id: '([a-z0-9-]+)',[\s\S]*?import\('\.\/([^']+)'\)/g)].map((m) => ({ id: m[1], file: `${m[2]}.tsx` }))
record('레지스트리에서 챕터 24개 파싱', chapterFiles.length === 24, `count=${chapterFiles.length}`)
{
  const missing = []
  const dangling = []
  for (const c of chapterFiles) {
    if (c.id === 'intro') continue
    const text = readFileSync(src(`chapters/${c.file}`), 'utf-8')
    const quiz = text.slice(text.indexOf('<Quiz'))
    const questions = (quiz.match(/\n\s+q: ['"`]/g) ?? []).length
    const reviews = [...quiz.matchAll(/review: \{ label: '[^']*', href: '([^']+)' \}/g)].map((m) => m[1])
    if (questions === 0 || reviews.length !== questions) missing.push(`${c.id}(${reviews.length}/${questions})`)
    for (const href of reviews) if (!text.includes(`id="${href}"`)) dangling.push(`${c.id}→${href}`)
  }
  record('모든 확인 문제에 관련 설명 링크', missing.length === 0, missing.join(', '))
  record('관련 설명 링크의 대상 id가 같은 챕터에 존재', dangling.length === 0, dangling.join(', '))
}
{
  const css = readFileSync(src('styles/global.css'), 'utf-8')
  const cssSmall = (css.match(/font-size: (?:[0-9]|10)px/g) ?? []).length
  let inlineSmall = 0
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = resolve(dir, e.name)
      if (e.isDirectory()) walk(p)
      else if (e.name.endsWith('.tsx')) inlineSmall += (readFileSync(p, 'utf-8').match(/fontSize: (?:[0-9]|10)\b/g) ?? []).length
    }
  }
  walk(src('.'))
  record('11px 미만 글자 크기 없음 (CSS · 인라인)', cssSmall === 0 && inlineSmall === 0, `css=${cssSmall} inline=${inlineSmall}`)
  record('보조 글자색 대비 상향(#85858f)', /--text-mute: #85858f;/.test(css))
}

// ── B. 화면 ──────────────────────────────────────────────
const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await context.newPage()
const consoleErrs = []
page.on('console', (msg) => {
  if (msg.type() === 'error' && !/HMR|vite|React DevTools/i.test(msg.text())) consoleErrs.push(msg.text())
})
page.on('pageerror', (err) => consoleErrs.push('pageerror: ' + err.message))

async function openChapter(id) {
  await page.goto(`${BASE}/#${id}`, { waitUntil: 'networkidle' })
  await page.waitForSelector('.chapter-header h1', { timeout: 8000 })
  await page.waitForFunction((cid) => document.querySelector('.nav-item.active') && location.hash === '#' + cid, id)
  await page.waitForTimeout(200)
}
async function expandAdvanced() {
  for (const t of await page.$$('.advanced-toggle[aria-expanded="false"]')) await t.click().catch(() => {})
  await page.waitForTimeout(100)
}

// 3) 머리말 번호 = 사이드바 번호 · 5) 이름 없는 입력
{
  const mismatched = []
  const unnamed = []
  for (const c of chapterFiles) {
    await openChapter(c.id)
    const eyebrow = (await page.locator('.chapter-header .eyebrow').textContent()) ?? ''
    const navIdx = (await page.locator('.nav-item.active .idx').textContent()) ?? ''
    if (eyebrow.split('·')[0].trim() !== navIdx.trim()) mismatched.push(`${c.id}: "${eyebrow.split('·')[0].trim()}" vs "${navIdx.trim()}"`)
    await expandAdvanced()
    const n = await page.evaluate(() => {
      const main = document.querySelector('main')
      const vis = (el) => { const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0 }
      const named = (el) => el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.getAttribute('title') || (el.labels && el.labels.length) || el.closest('label')
      return [...main.querySelectorAll('input, select, textarea')].filter(vis).filter((el) => !named(el)).length
    })
    if (n > 0) unnamed.push(`${c.id}:${n}`)
  }
  record('머리말 번호 = 사이드바 번호 (24개)', mismatched.length === 0, mismatched.slice(0, 3).join(' | '))
  record('이름 없는 입력 없음 (심화 펼침 포함)', unnamed.length === 0, unnamed.join(', '))
}

// 4) 현재 위치 막대
{
  await openChapter('training')
  const nav = page.locator('.section-nav')
  record('긴 챕터에서 위치 막대 표시', (await nav.count()) === 1)
  const before = (await nav.locator('.section-nav-pos').textContent())?.trim()
  await page.evaluate(() => { const m = document.querySelector('main'); m.scrollTop = m.scrollHeight })
  await page.waitForTimeout(250)
  const after = (await nav.locator('.section-nav-pos').textContent())?.trim()
  const m = after?.match(/^(\d+) \/ (\d+)$/)
  record('스크롤하면 위치가 바뀜', !!m && before !== after && Number(m[1]) === Number(m[2]), `${before} → ${after}`)

  await nav.locator('.section-nav-toggle').click()
  const items = await nav.locator('.section-nav-item').count()
  record('목록에 섹션 8개 이상', items >= 8, `items=${items}`)
  await nav.locator('.section-nav-item').nth(1).click()
  // 맨 아래에서 위로 부드럽게 올라오므로, 도착할 때까지 기다린다.
  await page
    .waitForFunction(() => /^2 \/ /.test(document.querySelector('.section-nav-pos')?.textContent?.trim() ?? ''), null, { timeout: 6000 })
    .catch(() => {})
  const pos2 = (await nav.locator('.section-nav-pos').textContent())?.trim()
  record('항목을 누르면 그 섹션으로 이동하고 목록이 닫힘', /^2 \/ /.test(pos2 ?? '') && (await nav.locator('.section-nav-list').count()) === 0, `pos=${pos2}`)
  await nav.locator('.section-nav-toggle').click()
  await page.keyboard.press('Escape')
  record('Esc로 목록 닫힘', (await nav.locator('.section-nav-list').count()) === 0)

  // 긴 챕터 끝까지 내린 뒤 섹션이 적은 챕터로 이동 → 앱이 살아 있어야 한다.
  await page.evaluate(() => { const m = document.querySelector('main'); m.scrollTop = m.scrollHeight })
  await page.waitForTimeout(200)
  await openChapter('intro')
  const alive1 = (await page.locator('main.content').count()) === 1 && (await page.locator('.chapter-header h1').count()) === 1
  await page.goto(`${BASE}/#home`, { waitUntil: 'networkidle' })
  await page.waitForSelector('.home', { timeout: 5000 }).catch(() => {})
  const alive2 = (await page.locator('.home').count()) === 1
  record('긴 챕터 → 짧은 챕터 → 홈 이동 후에도 화면이 살아 있음', alive1 && alive2, `intro=${alive1} home=${alive2}`)
  record('홈에서는 위치 막대 없음', (await page.locator('.section-nav').count()) === 0)
}

// 7) 도입 장 코스 지도
{
  await openChapter('intro')
  const layers = await page.locator('.intro-layer').count()
  // The "why hardware" cards above the map link to chapters too, so count only the map's links.
  const links = await page.locator('.intro-stack .intro-chapter-link').count()
  record('코스 지도: 6개 층', layers === 6, `layers=${layers}`)
  record('코스 지도: 링크 수 = 챕터 수 − 1', links === chapterFiles.length - 1, `links=${links}`)
  const first = await page.locator('.intro-layer').first().locator('.intro-layer-title').textContent()
  const last = await page.locator('.intro-layer').last().locator('.intro-layer-title').textContent()
  record('위에서부터 실전 설계 … 하드웨어 순', first === '실전 설계' && last === '하드웨어', `${first} … ${last}`)
  record('층마다 단계 표시', (await page.locator('.intro-layer-stage').count()) === layers)
  await page.locator('.intro-stack .intro-chapter-link', { hasText: '로컬 LLM 구축' }).click()
  await page.waitForTimeout(300)
  record('지도 링크로 이동', new URL(page.url()).hash === '#local-llm')
  await openChapter('intro')
  record('읽는 경로 = 홈과 같은 공통 경로 4개', (await page.locator('.intro-path').count()) === 4)
  await page.locator('.intro-path', { hasText: 'LLM의 원리가 궁금해요' }).locator('.intro-path-start').click()
  await page.waitForTimeout(300)
  const chosen = await page.evaluate(() => sessionStorage.getItem('ai-lab.learning-path.v1'))
  record('경로 시작 → 첫 장으로 이동하고 경로를 기억', new URL(page.url()).hash === '#neuron' && chosen === 'llm', `hash=${new URL(page.url()).hash} path=${chosen}`)
}

// 8) 정밀도 장 · 양자화 오차 전파
{
  await openChapter('precision')
  const demo = page.locator('.quant-err')
  record('양자화 오차 전파 실습 렌더', (await demo.count()) === 1)
  const chipText = async () => (await demo.locator('.chip').allTextContents()).join(' | ')
  const base = await chipText()
  await demo.locator('[role="radiogroup"][aria-label="가중치 비트 수"] [role="radio"]', { hasText: /^2$/ }).click()
  const low = await chipText()
  const gap = (t) => Number(t.match(/눈금 간격 ([\d.]+)/)?.[1])
  record('비트를 낮추면 눈금 간격이 넓어짐', gap(low) > gap(base), `${gap(base)} → ${gap(low)}`)
  await demo.locator('[role="radiogroup"][aria-label="가중치 비트 수"] [role="radio"]', { hasText: /^4$/ }).click()
  const zeroed = (t) => Number(t.match(/0으로 뭉개진 가중치 (\d+)/)?.[1])
  const z0 = zeroed(await chipText())
  await demo.locator('input[type="checkbox"]').check()
  const z1 = zeroed(await chipText())
  record('튀는 가중치를 넣으면 0으로 뭉개지는 가중치가 늘어남', z1 > z0, `${z0} → ${z1}`)
  record('출력 표 3행', (await demo.locator('.quant-err-out tbody tr').count()) === 3)
  record('확인 문제 4문항', (await page.evaluate(() => new Set([...document.querySelectorAll('input[type="radio"][name^="precision-q"]')].map((n) => n.name)).size)) === 4)
}

// 9) 평가 실습 · 변화 묶음
{
  await openChapter('prompt-evaluation')
  const lab = page.locator('.eval-lab')
  await lab.locator('button', { hasText: '개발 세트 실행' }).click()
  await page.waitForTimeout(100)
  const counts = await lab.locator('.eval-change-chip b').allTextContents()
  const nums = counts.map(Number)
  record('변화 묶음: 전체 = 개선 + 회귀 + 둘 다 통과 + 둘 다 실패', nums.length === 5 && nums[0] === nums.slice(1).reduce((a, b) => a + b, 0) && nums[0] === 8, counts.join(','))
  const allRows = await lab.locator('.eval-matrix tbody tr').count()
  await lab.locator('.eval-change-chip-regressed').click()
  await page.waitForTimeout(80)
  const regRows = await lab.locator('.eval-matrix tbody tr').count()
  const regMarked = await lab.locator('.eval-matrix tbody tr .eval-cell-regression').count()
  record('회귀만 걸러 보기', nums[2] > 0 && regRows === nums[2] && regMarked === regRows && regRows < allRows, `rows=${regRows}/${allRows}`)
  await lab.locator('.eval-change-chip', { hasText: '전체' }).click()
  record('전체로 되돌리기', (await lab.locator('.eval-matrix tbody tr').count()) === allRows)
}

// 10) 명세 실습 · 필드 ↔ 구간
{
  await openChapter('prompt-spec')
  const body = page.locator('.prompt-spec-preview-body')
  const text = (await body.textContent()) ?? ''
  record('미리보기 문자열 형식 유지', text.startsWith('# 목표\n') && text.includes('\n\n# 입력·근거\n'))
  record('처음에는 강조된 구간 없음', (await body.locator('.prompt-seg.active').count()) === 0)
  await page.locator('#spec-constraints').focus()
  const active1 = await body.locator('.prompt-seg.active').getAttribute('data-field')
  record('제약 필드를 고르면 제약 구간 강조', active1 === 'constraints', `active=${active1}`)
  await body.locator('.prompt-seg[data-field="goal"]').click()
  const focused = await page.evaluate(() => document.activeElement?.id)
  const active2 = await body.locator('.prompt-seg.active').getAttribute('data-field')
  record('구간을 누르면 그 필드로 이동', focused === 'spec-goal' && active2 === 'goal', `focus=${focused}`)
}

// 6) 모바일 가로 넘침 (심화 펼침)
{
  await page.setViewportSize({ width: 390, height: 900 })
  const over = []
  for (const c of chapterFiles) {
    await openChapter(c.id)
    await expandAdvanced()
    const o = await page.evaluate(() => { const m = document.querySelector('main'); return m.scrollWidth - m.clientWidth })
    if (o > 1) over.push(`${c.id}:${o}`)
  }
  record('모바일 390: 심화를 펼쳐도 가로 넘침 없음 (24개)', over.length === 0, over.join(', '))
  await openChapter('memory')
  await expandAdvanced()
  record('모바일: 넓은 도식은 카드 안에서 좌우 스크롤', (await page.locator('.diagram-scroll').count()) >= 1)
}

await browser.close()
console.log(`\nconsoleErrs=${consoleErrs.length}`)
if (consoleErrs.length) console.log(consoleErrs.slice(0, 5).join('\n'))
console.log(`${failed === 0 && consoleErrs.length === 0 ? 'ALL PASS' : `${failed} FAILED`}`)
process.exit(failed === 0 && consoleErrs.length === 0 ? 0 : 1)
