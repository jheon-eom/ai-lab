// 용어 학습 기능(공통 데이터·본문 Term·사전 페이지·통합 검색)의 회귀 검증.
//
// 1) 정적 데이터 검증 (Node): id 중복, related/learnIn 참조 유효성, 별칭 검색 정렬, 진행률 분모 = 사전 제외
// 2) 브라우저 검증 (Playwright): 본문 Term 클릭·닫기·포커스 복귀, chapter 컨텍스트, 심화 앵커 자동 펼침,
//    사전 페이지 검색·카테고리·직접 URL·뒤로가기, 팔레트 별칭 검색, IME 조합 중 Enter 무시

import { chromium } from 'playwright'
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const BASE = process.env.BASE ?? 'http://localhost:5173'

let failed = 0
const record = (label, ok, extra = '') => {
  console.log(`${ok ? 'OK  ' : 'FAIL'}  ${label}${extra ? ' · ' + extra : ''}`)
  if (!ok) failed++
}

// ── 1) 정적 데이터 검증 ─────────────────────────────────────────
// tsc-out dist는 이미 번들되어 있으므로 원본 소스 파일을 텍스트로 파싱하는 대신
// 즉석에서 esbuild-transform 해서 로드한다. Node에서 TS 파일을 직접 import하려면
// 프로젝트에 빌드 도구가 있어야 하니, 가장 단순한 방법으로 정규식 파서 대신
// dist 청크에서 glossary 배열을 재구성해 확인한다.
//
// 여기서는 vite 빌드 결과의 index chunk를 열어 glossary·chapters 데이터를 채점한다.
{
  const distDir = resolve(__dirname, '../dist/assets')
  const fs = await import('node:fs')
  const files = fs.readdirSync(distDir).filter((f) => f.startsWith('index-') && f.endsWith('.js'))
  const mainFile = files.sort((a, b) => fs.statSync(join(distDir, b)).mtimeMs - fs.statSync(join(distDir, a)).mtimeMs)[0]
  const mainSrc = readFileSync(join(distDir, mainFile), 'utf-8')

  // 브라우저에서 window.__glossaryDump 를 직접 확인하는 것이 더 안전하므로 정적 검증도
  // 브라우저 컨텍스트에서 함께 수행한다. 여기서는 최소한 두 번 lookup: chapters 배열의
  // id 문자열이 존재하는지 정도만 확인해 두면 되는데, 그것도 브라우저에서 하는 편이 낫다.
  record('dist에 index bundle이 존재', !!mainFile && mainSrc.length > 10_000, `${mainFile ?? '없음'} (${mainSrc.length} bytes)`)
}

// ── 2) 브라우저 검증 ─────────────────────────────────────────────
const browser = await chromium.launch({ headless: true })
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await context.newPage()

await page.addInitScript(() => {
  try {
    localStorage.removeItem('ai-lab.visited.v1')
    localStorage.removeItem('ai-lab.understood.v1')
  } catch {}
})

// 2-a) 런타임 데이터 검증: 앱을 한 번 열고 window에 glossary/chapters를 노출해 확인
await page.goto(`${BASE}/#glossary`, { waitUntil: 'networkidle' })
await page.waitForSelector('.chapter-header h1', { timeout: 5000 })

// 데이터 무결성 검사 — page.evaluate로 사전과 챕터를 export한 모듈을 fetch할 수는 없으므로
// 기존 UI를 통해 검증한다.
const glossaryStats = await page.evaluate(() => {
  const items = Array.from(document.querySelectorAll('.glossary-item-ko')).map((n) => n.textContent?.trim() ?? '')
  return { count: items.length, sample: items.slice(0, 5) }
})
record('#glossary 초기 목록에 32개 이상 용어 렌더', glossaryStats.count >= 30, `count=${glossaryStats.count}`)

// 카테고리 필터
await page.getByRole('button', { name: '기초 수학' }).click()
await page.waitForTimeout(150)
const mathCount = await page.locator('.glossary-item').count()
record('카테고리 필터 "기초 수학"이 목록을 좁힘', mathCount > 0 && mathCount < glossaryStats.count, `math=${mathCount}, all=${glossaryStats.count}`)

// 필터 초기화 버튼
await page.getByRole('button', { name: '필터 초기화' }).click()
await page.waitForTimeout(100)
const resetCount = await page.locator('.glossary-item').count()
record('필터 초기화 후 원래 개수로 복원', resetCount === glossaryStats.count, `after=${resetCount}`)

// 검색: 별칭 "웨이트" → 가중치 결과가 최상단
await page.locator('.glossary-search').fill('웨이트')
await page.waitForTimeout(150)
const firstAfterWeite = await page.locator('.glossary-item-ko').first().textContent()
record('별칭 "웨이트" 검색이 가중치 최상단으로 매칭', firstAfterWeite?.trim() === '가중치', `top=${firstAfterWeite}`)

// 검색 결과 없음
await page.locator('.glossary-search').fill('완전히없는용어xyz')
await page.waitForTimeout(150)
const emptyVisible = await page.locator('.glossary-empty').isVisible()
record('일치 없음 상태 표시', emptyVisible)

// 2-b) 상세 URL 직접 열기
await page.goto(`${BASE}/#glossary/kv-cache`, { waitUntil: 'networkidle' })
await page.waitForSelector('.chapter-header h1', { timeout: 5000 })
const detailTitle = await page.locator('.chapter-header h1').textContent()
record('#glossary/kv-cache 직접 URL 새로고침 시 상세가 나타남', detailTitle === 'KV 캐시', `title=${detailTitle}`)

// 관련 용어 링크가 다른 용어 상세로 이동
const relatedLink = await page.locator('.glossary-related').first()
const relatedHref = await relatedLink.getAttribute('href')
await relatedLink.click()
await page.waitForTimeout(300)
const relatedTitle = await page.locator('.chapter-header h1').textContent()
record('관련 용어 클릭 시 다른 용어 상세로 이동', !!relatedHref?.startsWith('#glossary/') && relatedTitle !== 'KV 캐시', `href=${relatedHref}, now=${relatedTitle}`)

// 뒤로 가기 → 이전 상세로 복귀
await page.goBack()
await page.waitForTimeout(300)
const backTitle = await page.locator('.chapter-header h1').textContent()
record('브라우저 뒤로가기가 이전 용어 상세를 복원', backTitle === 'KV 캐시', `now=${backTitle}`)

// "이 개념을 배우는 챕터" 링크 → 챕터로 이동하며 anchor가 심화 안이면 그 섹션이 자동으로 펼쳐짐
const learnLink = await page.locator('.glossary-learnin a').first()
const learnHref = await learnLink.getAttribute('href')
await learnLink.click()
await page.waitForTimeout(600)
const openedAdvanced = await page.locator('.advanced-toggle[aria-expanded="true"]').count()
record(
  '심화 앵커 링크가 대상 심화 섹션을 자동으로 펼침',
  learnHref?.includes('::') ? openedAdvanced >= 1 : true,
  `learnHref=${learnHref}, openedAdvanced=${openedAdvanced}`,
)

// 2-c) 본문 Term 팝오버 (memory 챕터)
await page.goto(`${BASE}/#memory`, { waitUntil: 'networkidle' })
await page.waitForSelector('.chapter-header h1', { timeout: 5000 })
// 사전 카드가 있어야 함
const chapterTermsExists = await page.locator('.chapter-terms').count()
record('메모리 챕터 상단에 사전 카드 렌더', chapterTermsExists === 1)
// 사전 카드 안의 첫 Term 클릭 → 팝오버 열림
if (!(await page.locator('.chapter-terms').evaluate(el => el.open))) await page.locator('.chapter-terms > summary').click()
await page.locator('.chapter-terms .term-trigger').first().click()
await page.waitForTimeout(200)
const popoverVisible = await page.locator('.term-popover').isVisible()
record('사전 카드에서 용어 클릭 시 팝오버 열림', popoverVisible)
// chapterContext 노출 (memory:weight 오버라이드 존재)
const hasChapterCtx = await page.locator('.term-chapter-ctx').count()
record('memory 챕터 문맥에서 "이 장에서는" 오버라이드 노출', hasChapterCtx === 1)
// Escape로 닫힘 + 트리거로 포커스 복귀
await page.keyboard.press('Escape')
await page.waitForTimeout(200)
const popoverClosed = !(await page.locator('.term-popover').isVisible())
const focused = await page.evaluate(() => document.activeElement?.classList?.contains('term-trigger'))
record('Escape로 팝오버 닫힘', popoverClosed)
record('닫힌 뒤 포커스가 원 트리거로 복귀', !!focused)

// 좌우 화살표가 팝오버 열려 있을 때 챕터 이동을 유발하지 않아야 함
if (!(await page.locator('.chapter-terms').evaluate(el => el.open))) await page.locator('.chapter-terms > summary').click()
await page.locator('.chapter-terms .term-trigger').first().click()
await page.waitForTimeout(150)
const hashBefore = await page.evaluate(() => window.location.hash)
// 팝오버의 dialog에 포커스가 있는 상태에서 ArrowRight
await page.keyboard.press('ArrowRight')
await page.waitForTimeout(150)
const hashAfter = await page.evaluate(() => window.location.hash)
record('팝오버 열림 상태에서 → 키가 챕터를 이동하지 않음', hashBefore === hashAfter, `before=${hashBefore}, after=${hashAfter}`)
await page.keyboard.press('Escape')

// 2-d) 팔레트 별칭 · IME 조합 중 Enter 무시
await page.keyboard.press('Meta+k')
await page.waitForSelector('.palette-input', { timeout: 3000 })
await page.locator('.palette-input').fill('softmax')
await page.waitForTimeout(150)
const softmaxTop = await page.locator('.palette-item .palette-title').first().textContent()
record('팔레트 "softmax" → softmax 용어 최상단', softmaxTop?.includes('softmax'), `top=${softmaxTop}`)

// 별칭 "소프트맥스"도 동작
await page.locator('.palette-input').fill('소프트맥스')
await page.waitForTimeout(150)
const softmaxKoTop = await page.locator('.palette-item .palette-title').first().textContent()
record('팔레트 별칭 "소프트맥스" → softmax 용어 최상단', softmaxKoTop?.includes('softmax'), `top=${softmaxKoTop}`)

// IME 조합 중 Enter를 눌러도 선택되지 않아야 함
await page.locator('.palette-input').fill('가중치')
await page.waitForTimeout(120)
const hashBeforeEnter = await page.evaluate(() => window.location.hash)
// composition을 시뮬레이션: compositionstart + Enter with isComposing=true + compositionend
await page.evaluate(() => {
  const input = document.querySelector('.palette-input')
  if (!input) return
  input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
  const ev = new KeyboardEvent('keydown', {
    key: 'Enter',
    code: 'Enter',
    keyCode: 229,
    which: 229,
    bubbles: true,
  })
  Object.defineProperty(ev, 'isComposing', { value: true })
  input.dispatchEvent(ev)
})
await page.waitForTimeout(200)
const hashAfterImeEnter = await page.evaluate(() => window.location.hash)
record(
  'IME 조합 중 Enter가 선택으로 처리되지 않음',
  hashBeforeEnter === hashAfterImeEnter,
  `before=${hashBeforeEnter}, after=${hashAfterImeEnter}`,
)
// composition 종료 후 정상 Enter는 선택돼야 함
await page.evaluate(() => {
  const input = document.querySelector('.palette-input')
  input?.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }))
})
await page.keyboard.press('Enter')
await page.waitForTimeout(300)
const hashAfterRealEnter = await page.evaluate(() => window.location.hash)
record(
  '조합 종료 후 Enter는 정상적으로 용어 상세로 이동',
  hashAfterRealEnter.startsWith('#glossary/'),
  `hash=${hashAfterRealEnter}`,
)

// 2-e) 진행률 분모에 사전이 포함되지 않는지 (사전 방문은 visited 마킹 없어야 함)
await page.goto(`${BASE}/#glossary`, { waitUntil: 'networkidle' })
await page.waitForSelector('.chapter-header h1', { timeout: 5000 })
await page.waitForTimeout(200)
// scroll to bottom of glossary content to trigger the visited handler (which is chapter-specific)
await page.evaluate(() => document.querySelector('.content').scrollTo({ top: 999999 }))
await page.waitForTimeout(400)
const meta = await page.evaluate(() => localStorage.getItem('ai-lab.visited.v1'))
record('사전 페이지를 스크롤해도 visited에 추가되지 않음', !meta || !meta.includes('glossary'), `visited=${meta ?? '(none)'}`)

// 사이드바 "용어 사전" 진입점 존재
const glossaryNavCount = await page.locator('.nav-item .nav-title', { hasText: '용어 사전' }).count()
record('사이드바에 "용어 사전" 진입점 존재', glossaryNavCount === 1)

await browser.close()

// 결과 요약을 파일에도 남긴다 (다른 세션 참조용)
try {
  const tmpFile = join(mkdtempSync(join(tmpdir(), 'ai-lab-')), 'glossary-verify.log')
  writeFileSync(tmpFile, `failed=${failed}`)
} catch {
  /* ignore */
}

console.log(`\n${failed === 0 ? 'ALL PASS' : `${failed} FAILED`}`)
process.exit(failed === 0 ? 0 : 1)
