// End-to-end smoke test for ai-lab.
// Launches Chromium, visits every chapter via hash routing, and reports console errors + screenshots.

import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const shotsDir = resolve(__dirname, 'screenshots')
mkdirSync(shotsDir, { recursive: true })

const BASE = process.env.BASE ?? 'http://localhost:5173'
const CHAPTERS = [
  'intro','transistor','logic-gate','cpu-gpu','memory','matmul','precision',
  'neuron','training','transformer','tokenizer','embedding','attention','mlp','sampling','full','local-llm',
  'prompt-spec','prompt-evaluation','context-design','tool-workflows','agent-loop','harness-permissions','prompt-injection',
]

const IGNORE_MSG = [/vite/i, /HMR/i, /React DevTools/i]

const results = []
let hardFail = 0

const browser = await chromium.launch({ headless: true })
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await context.newPage()

const consoleErrors = []
const pageErrors = []

page.on('console', (msg) => {
  if (msg.type() === 'error' && !IGNORE_MSG.some((r) => r.test(msg.text()))) {
    consoleErrors.push({ where: page.url(), text: msg.text() })
  }
})
page.on('pageerror', (err) => {
  pageErrors.push({ where: page.url(), text: err.message })
})

async function testChapter(id, i) {
  const url = `${BASE}/#${id}`
  const t0 = Date.now()
  const before = consoleErrors.length + pageErrors.length
  await page.goto(url, { waitUntil: 'networkidle' })
  // wait for chapter header (Suspense resolved)
  const okHeader = await page.locator('.chapter-header h2').first().waitFor({ timeout: 5000 }).then(() => true).catch(() => false)
  const title = okHeader ? await page.locator('.chapter-header h2').first().textContent() : null
  const activeNav = await page.locator('.nav-item.active .nav-title').first().textContent().catch(() => null)
  const errs = consoleErrors.length + pageErrors.length - before

  const shot = `${String(i).padStart(2, '0')}-${id}.png`
  await page.screenshot({ path: resolve(shotsDir, shot), fullPage: false })

  const status = okHeader && errs === 0 ? 'OK' : okHeader ? 'ERR' : 'NO_RENDER'
  if (status !== 'OK') hardFail++

  results.push({ id, status, ms: Date.now() - t0, title, activeNav, errs, shot })
}

for (let i = 0; i < CHAPTERS.length; i++) await testChapter(CHAPTERS[i], i)

// interaction: cmd+k opens palette
await page.goto(`${BASE}/#intro`, { waitUntil: 'networkidle' })
await page.keyboard.press('Meta+k')
const paletteOpen = await page.locator('.palette-input').isVisible().catch(() => false)
await page.screenshot({ path: resolve(shotsDir, '99-palette.png') })
await page.keyboard.press('Escape')

// interaction: arrow-right advances
await page.goto(`${BASE}/#intro`, { waitUntil: 'networkidle' })
await page.keyboard.press('ArrowRight')
await page.waitForTimeout(200)
const afterRight = new URL(page.url()).hash

// interaction: mobile viewport hamburger
await page.setViewportSize({ width: 400, height: 800 })
await page.goto(`${BASE}/#intro`, { waitUntil: 'networkidle' })
const hamburgerVisible = await page.locator('.hamburger').isVisible().catch(() => false)
await page.locator('.hamburger').click().catch(() => {})
await page.waitForTimeout(200)
const sidebarOpen = await page.locator('.sidebar.open').isVisible().catch(() => false)
await page.screenshot({ path: resolve(shotsDir, '98-mobile.png') })

await browser.close()

// print report
console.log('\n=== Chapter smoke ===')
for (const r of results) {
  console.log(
    `${r.status.padEnd(9)} #${r.id.padEnd(12)}  ${String(r.ms).padStart(4)}ms  errs=${r.errs}  h2="${(r.title ?? '').slice(0, 40)}"  nav="${(r.activeNav ?? '').slice(0, 24)}"`,
  )
}

console.log('\n=== Interactions ===')
console.log(`Cmd+K opens palette: ${paletteOpen ? 'OK' : 'FAIL'}`)
console.log(`ArrowRight advances: ${afterRight === '#transistor' ? 'OK' : 'FAIL'} (hash=${afterRight})`)
console.log(`Mobile hamburger visible: ${hamburgerVisible ? 'OK' : 'FAIL'}`)
console.log(`Mobile sidebar opens: ${sidebarOpen ? 'OK' : 'FAIL'}`)

if (consoleErrors.length || pageErrors.length) {
  console.log('\n=== Errors ===')
  for (const e of consoleErrors) console.log('console  ', e.where, '|', e.text)
  for (const e of pageErrors) console.log('pageerror', e.where, '|', e.text)
}

const totalIntFails = [paletteOpen, afterRight === '#transistor', hamburgerVisible, sidebarOpen].filter((x) => !x).length
const exitCode = hardFail + totalIntFails > 0 ? 1 : 0
console.log(`\nRESULT: chapters ${results.length - hardFail}/${results.length} pass, interactions ${4 - totalIntFails}/4 pass. exit ${exitCode}`)
process.exit(exitCode)
