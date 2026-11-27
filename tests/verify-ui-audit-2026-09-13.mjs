// Regression coverage for the 2026-09-13 UI audit.
// Covers the P1/P2 items that shipped in the follow-up:
//   1) 모바일 본문 가로 넘침: main.scrollWidth <= main.clientWidth + 1 across all 24 chapters at 360 / 390.
//   2) CommandPalette Tab 포커스와 Enter 선택 대상이 일치.
//   3) CommandPalette Esc 후 opener 로 포커스 복원.
//   4) CommandPalette Shift+Tab 이 팔레트 안에 갇힘.
//   5) 한글 IME 조합 중 Enter 는 결과를 activate 하지 않음.
//   6) 모바일 사이드바 닫힘 상태에서 Tab 이 숨은 항목으로 새지 않음.
//   7) 모바일 사이드바 열림 상태에서 Esc → 닫히고 포커스가 햄버거로 복원.

import { chromium } from 'playwright'

const BASE = process.env.BASE ?? 'http://localhost:5173'
const CHAPTERS = [
  'intro', 'transistor', 'logic-gate', 'cpu-gpu', 'memory', 'matmul', 'precision',
  'neuron', 'training', 'transformer', 'tokenizer', 'embedding', 'attention', 'mlp',
  'sampling', 'full', 'local-llm', 'prompt-spec', 'prompt-evaluation', 'context-design',
  'tool-workflows', 'agent-loop', 'harness-permissions', 'prompt-injection',
]

let failed = 0
const record = (label, ok, extra = '') => {
  console.log(`${ok ? 'OK  ' : 'FAIL'}  ${label}${extra ? ' · ' + extra : ''}`)
  if (!ok) failed++
}

const browser = await chromium.launch()
const context = await browser.newContext()
const page = await context.newPage()

// (1) main scrollWidth <= clientWidth (+1 rounding tolerance) at mobile widths.
for (const width of [360, 390]) {
  await page.setViewportSize({ width, height: 900 })
  for (const id of CHAPTERS) {
    await page.goto(`${BASE}/#${id}`, { waitUntil: 'networkidle' })
    await page.waitForSelector('.chapter-header')
    const info = await page.evaluate(() => {
      const m = document.querySelector('main.content')
      return { w: m.clientWidth, sw: m.scrollWidth }
    })
    record(
      `[w=${width}] #${id} 본문이 뷰포트 안에 담김 (main.scrollWidth<=clientWidth+1)`,
      info.sw <= info.w + 1,
      `w=${info.w} sw=${info.sw}`,
    )
  }
}

// (2) CommandPalette: Tab 으로 포커스를 옮긴 결과가 Enter 로 선택되는 결과와 같아야 한다.
await page.setViewportSize({ width: 1440, height: 900 })
await page.goto(`${BASE}/#intro`, { waitUntil: 'networkidle' })
await page.waitForSelector('.palette-open-btn')
await page.locator('.palette-open-btn').first().click()
await page.locator('.palette-input').waitFor()
await page.waitForTimeout(150)
await page.locator('.palette-input').focus()
await page.keyboard.press('Tab')
await page.keyboard.press('Tab')
// 활성 요소가 팔레트 결과 버튼 위에 있어야 한다. 없으면 다음 Tab 을 시도한다.
await page.waitForFunction(() => document.activeElement?.classList?.contains('palette-item'), null, { timeout: 500 }).catch(() => {})
const focusedTitle = await page.evaluate(() => {
  const el = document.activeElement
  return {
    text: el?.textContent?.trim() || '',
    title: el?.querySelector('.palette-title')?.textContent?.trim() || '',
    cls: (el?.className || '').toString(),
  }
})
await page.keyboard.press('Enter')
await page.waitForTimeout(300)
const routeHash = new URL(page.url()).hash
record(
  'palette Tab 포커스와 Enter 선택 대상이 일치 (Tab→ 트랜지스터 → Enter → #transistor)',
  focusedTitle.text.includes('트랜지스터') && routeHash === '#transistor',
  `focused=${JSON.stringify(focusedTitle)} route=${routeHash}`,
)

// (3) CommandPalette Esc 후 opener 로 포커스 복원.
await page.goto(`${BASE}/#intro`, { waitUntil: 'networkidle' })
await page.locator('.palette-open-btn').focus()
await page.keyboard.press('Enter')
await page.locator('.palette-input').waitFor()
await page.keyboard.press('Escape')
await page.waitForTimeout(200)
const restoredCls = await page.evaluate(() => (document.activeElement?.className || '').toString())
record(
  'palette Esc 후 opener(.palette-open-btn) 로 포커스 복원',
  restoredCls.includes('palette-open-btn'),
  `cls="${restoredCls}"`,
)

// (4) CommandPalette Shift+Tab 이 팔레트 안에 갇힘.
await page.goto(`${BASE}/#intro`, { waitUntil: 'networkidle' })
await page.locator('.palette-open-btn').click()
await page.locator('.palette-input').waitFor()
await page.keyboard.press('Shift+Tab')
const stillInside = await page.evaluate(() => !!document.activeElement?.closest('.palette'))
record('palette Shift+Tab 이 배경으로 새어 나가지 않음', stillInside)
await page.keyboard.press('Escape')

// (5) 한글 IME 조합 중 Enter 는 선택으로 처리되지 않는다.
await page.goto(`${BASE}/#intro`, { waitUntil: 'networkidle' })
await page.locator('.palette-open-btn').click()
const input = page.locator('.palette-input')
await input.waitFor()
await input.focus()
// composing 상태 진입: React 이벤트 발화. 그리고 그 상태에서 Enter.
await page.evaluate(() => {
  const el = document.querySelector('.palette-input')
  el.dispatchEvent(new CompositionEvent('compositionstart'))
})
const startRoute = new URL(page.url()).hash
await input.press('Enter')
await page.waitForTimeout(200)
const afterRoute = new URL(page.url()).hash
record(
  'IME composing 상태의 Enter 는 결과를 activate 하지 않음',
  startRoute === afterRoute,
  `before=${startRoute} after=${afterRoute}`,
)
await page.evaluate(() => {
  const el = document.querySelector('.palette-input')
  el?.dispatchEvent(new CompositionEvent('compositionend'))
})
await page.keyboard.press('Escape')

// (6) 모바일: 닫힌 사이드바로 Tab 이 새지 않는다.
await page.setViewportSize({ width: 390, height: 900 })
await page.goto(`${BASE}/#intro`, { waitUntil: 'networkidle' })
await page.waitForSelector('.chapter-header')
// 화면 폭이 바뀐 것을 앱이 반영해 사이드바를 inert로 만들 때까지 기다린다(반영 전에 Tab을 누르면 결과가 타이밍에 좌우된다).
await page.waitForFunction(() => document.querySelector('.sidebar')?.hasAttribute('inert'), null, { timeout: 3000 }).catch(() => {})
await page.locator('.hamburger').focus()
await page.keyboard.press('Tab')
await page.keyboard.press('Tab')
await page.keyboard.press('Tab')
const closedSidebarFocus = await page.evaluate(() => {
  const a = document.activeElement
  const r = a?.getBoundingClientRect()
  return {
    inSidebar: !!a?.closest('.sidebar'),
    inertAncestor: !!a?.closest('[inert]'),
    right: r ? Math.round(r.right) : null,
  }
})
record(
  '모바일 닫힘 사이드바에 포커스가 새지 않음 (inert 적용)',
  !closedSidebarFocus.inSidebar && !closedSidebarFocus.inertAncestor,
  JSON.stringify(closedSidebarFocus),
)

// (7) 모바일: Esc 로 열린 사이드바가 닫히고 포커스가 햄버거로 복원.
await page.locator('.hamburger').click()
await page.waitForTimeout(200)
await page.keyboard.press('Escape')
await page.waitForTimeout(300)
const sidebarCls = await page.locator('.sidebar').getAttribute('class')
const restoredHamburger = await page.evaluate(() => (document.activeElement?.className || '').toString())
record(
  '모바일 Esc → 사이드바 닫힘 + 포커스가 햄버거로 복원',
  !sidebarCls.includes('open') && restoredHamburger.includes('hamburger'),
  `class="${sidebarCls}" focus="${restoredHamburger}"`,
)

await browser.close()
console.log(`\n${failed === 0 ? 'ALL PASS' : `${failed} FAILED`}`)
process.exit(failed === 0 ? 0 : 1)
