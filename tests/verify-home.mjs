// Regression check for the landing (home) screen.
// Verifies:
//   1) Empty hash lands on home (not on first chapter).
//   2) Home renders hero title, "왜 이 학습이 필요한가", 로드맵, "어떻게 배우나요".
//   3) 시작 CTA 클릭 시 첫 챕터로 이동.
//   4) 사이드바 AI Lab 로고 · 모바일 상단 로고 클릭 시 홈으로 이동.
//   5) lastView가 저장되어 있을 때 "이어서 학습"이 그 챕터를 가리키고, 스크롤 위치도 복원된다.
//      (챕터 배열 순서상 뒤가 아니라, 실제로 마지막에 본 챕터여야 한다.)
//   6) 로고에 aria-current="page" 표시가 홈에서만 붙음.
//   7) Unknown hash도 홈으로 안전 착지.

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

async function clearProgress() {
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' })
  await page.evaluate(() => {
    try {
      localStorage.removeItem('ai-lab.visited.v1')
      localStorage.removeItem('ai-lab.understood.v1')
      localStorage.removeItem('ai-lab.lastView.v1')
    } catch {}
  })
}

// ── 1) Empty hash → home ──
await clearProgress()
await page.goto(`${BASE}/`, { waitUntil: 'networkidle' })
await page.waitForSelector('.home', { timeout: 5000 })
const heroTitle = await page.locator('.home-hero-title').textContent()
record('빈 해시로 접속하면 시작 화면(.home)이 뜬다', !!heroTitle, `title="${heroTitle?.trim()}"`)
const chapterHeaderVisible = await page.locator('.chapter-header').isVisible().catch(() => false)
record('시작 화면에서는 챕터 헤더가 렌더되지 않음', !chapterHeaderVisible)

// ── 2) Content sections present ──
const sectionTitles = await page.$$eval('.home-section-title', (ns) => ns.map((n) => n.textContent?.trim() ?? ''))
record('시작 화면 3개 섹션 타이틀', sectionTitles.length === 3, sectionTitles.join(' / '))
const whyCards = await page.locator('.home-why-card').count()
const roadmapItems = await page.locator('.home-roadmap-item').count()
const howItems = await page.locator('.home-how-item').count()
record('왜 필요한가 카드 3개', whyCards === 3, `count=${whyCards}`)
record('로드맵 5개 그룹 (원리 4 + 활용 1)', roadmapItems === 5, `count=${roadmapItems}`)
record('학습 방법 3개', howItems === 3, `count=${howItems}`)

// ── 3) 시작 CTA → 첫 챕터 ──
await page.locator('.home-cta-primary').click()
await page.waitForTimeout(150)
const hashAfterStart = await page.evaluate(() => window.location.hash)
record('처음부터 시작 버튼 → #intro', hashAfterStart === '#intro', `hash=${hashAfterStart}`)

// ── 4a) 사이드바 로고 클릭 → 홈 ──
await page.locator('.sidebar-home-btn').click()
await page.waitForTimeout(150)
const hashAfterLogo = await page.evaluate(() => window.location.hash)
record('사이드바 AI Lab 로고 클릭 → #home', hashAfterLogo === '#home' || hashAfterLogo === '', `hash=${hashAfterLogo}`)
const homeStillRendered = await page.locator('.home-hero-title').isVisible().catch(() => false)
record('사이드바 로고 클릭 후 시작 화면 재렌더', homeStillRendered)

// ── 4b) 모바일 상단 로고 클릭 → 홈 ──
await page.setViewportSize({ width: 400, height: 800 })
await page.goto(`${BASE}/#memory`, { waitUntil: 'networkidle' })
await page.waitForSelector('.chapter-header h2', { timeout: 5000 })
await page.locator('.top-title-btn').click()
await page.waitForTimeout(150)
const hashAfterTopLogo = await page.evaluate(() => window.location.hash)
record('모바일 상단 AI Lab 로고 클릭 → 홈', hashAfterTopLogo === '#home', `hash=${hashAfterTopLogo}`)
const homeMobileOk = await page.locator('.home-hero-title').isVisible().catch(() => false)
record('모바일 폭에서 시작 화면 렌더', homeMobileOk)

// ── 5) lastView가 있으면 "이어서 학습" 노출, 실제 최근 챕터를 가리킴 ──
await page.setViewportSize({ width: 1440, height: 900 })
// visited 목록에는 attention이 챕터 순서상 뒤이지만, lastView는 memory이므로 이어서 학습은 memory여야 한다.
await page.evaluate(() => {
  localStorage.setItem('ai-lab.visited.v1', JSON.stringify(['memory', 'attention']))
  localStorage.setItem(
    'ai-lab.lastView.v1',
    JSON.stringify({ chapterId: 'memory', scrollTop: 800, ts: Date.now() }),
  )
})
await page.reload({ waitUntil: 'networkidle' })
await page.waitForSelector('.home', { timeout: 5000 })
const seededStorage = await page.evaluate(() => localStorage.getItem('ai-lab.lastView.v1'))
record('localStorage에 lastView가 유지됨', seededStorage?.includes('memory') ?? false, `raw=${seededStorage}`)
const continueLabel = await page.locator('.home-cta-secondary .home-cta-label').textContent().catch(() => null)
const continueSub = await page.locator('.home-cta-secondary .home-cta-sub').textContent().catch(() => null)
record('lastView가 있을 때 "이어서 학습" 버튼 노출', !!continueLabel, `label=${continueLabel} sub=${continueSub}`)
record(
  '"이어서 학습"이 실제 마지막 열람 챕터를 가리킴 (챕터 배열 순서 아님)',
  continueSub?.includes('메모리 계층') ?? false,
  `sub=${continueSub}`,
)

// 클릭 시 memory로 이동, 저장된 스크롤(800px)로 복원
await page.locator('.home-cta-secondary').click()
// Suspense가 챕터를 lazy 로드하는 동안 App이 짧은 재시도로 복원한다. 여유 있게 대기.
await page.waitForFunction(() => (document.querySelector('.content')?.scrollTop ?? 0) > 100, undefined, {
  timeout: 4000,
}).catch(() => {})
const hashAfterContinue = await page.evaluate(() => window.location.hash)
record('이어서 학습 클릭 → lastView 챕터로 이동', hashAfterContinue === '#memory', `hash=${hashAfterContinue}`)
const restoredScroll = await page.evaluate(() => document.querySelector('.content')?.scrollTop ?? -1)
record(
  '이어서 학습 후 콘텐츠 스크롤 위치가 저장값 근처로 복원',
  Math.abs(restoredScroll - 800) < 40,
  `scrollTop=${restoredScroll}`,
)

// ── 6) aria-current 표시 ──
await page.goto(`${BASE}/#home`, { waitUntil: 'networkidle' })
await page.waitForSelector('.sidebar-home-btn', { timeout: 5000 })
const homeAriaCurrent = await page.locator('.sidebar-home-btn').getAttribute('aria-current')
record('홈에서 로고에 aria-current="page"', homeAriaCurrent === 'page', `aria-current=${homeAriaCurrent}`)
await page.goto(`${BASE}/#intro`, { waitUntil: 'networkidle' })
await page.waitForSelector('.sidebar-home-btn', { timeout: 5000 })
const introAriaCurrent = await page.locator('.sidebar-home-btn').getAttribute('aria-current')
record('챕터에서는 로고의 aria-current가 붙지 않음', introAriaCurrent === null, `aria-current=${introAriaCurrent}`)

// ── 7) unknown hash → home ──
await page.goto(`${BASE}/#does-not-exist`, { waitUntil: 'networkidle' })
await page.waitForTimeout(200)
const unknownRedirected = await page.locator('.home-hero-title').isVisible().catch(() => false)
record('알 수 없는 해시도 시작 화면으로 안전 착지', unknownRedirected)

await browser.close()
console.log(`\n${failed === 0 ? 'ALL PASS' : `${failed} FAILED`}`)
process.exit(failed === 0 ? 0 : 1)
