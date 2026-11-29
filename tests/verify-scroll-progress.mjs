// Verify a chapter is marked visited only after scrolling to bottom.
import { chromium } from 'playwright'

const BASE = 'http://localhost:5173'
const browser = await chromium.launch({ headless: true })
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await context.newPage()

// clear stored progress before app boots so React state also starts empty
await page.addInitScript(() => {
  try { localStorage.removeItem('ai-lab.visited.v1') } catch {}
})

const target = 'attention'
await page.goto(`${BASE}/#${target}`, { waitUntil: 'networkidle' })
await page.waitForSelector('.chapter-header h1', { timeout: 5000 })
await page.waitForTimeout(400)

const readState = () =>
  page.evaluate(() => {
    const active = document.querySelector('.nav-item.active')
    const check = active?.querySelector('.nav-check')
    const el = document.querySelector('.content')
    return {
      hasOn: !!check?.classList.contains('on'),
      checkText: check?.textContent ?? '',
      scrollTop: el.scrollTop,
      scrollHeight: el.scrollHeight,
      clientHeight: el.clientHeight,
    }
  })

const before = await readState()
console.log('BEFORE scroll:', before)

// scroll to bottom
await page.evaluate(() => {
  const el = document.querySelector('.content')
  el.scrollTo({ top: el.scrollHeight, behavior: 'instant' })
})
await page.waitForTimeout(300)

const after = await readState()
console.log('AFTER  scroll:', after)

// scroll partway on a fresh chapter and confirm it's NOT marked
const partial = 'mlp'
await page.goto(`${BASE}/#${partial}`, { waitUntil: 'networkidle' })
await page.waitForSelector('.chapter-header h1', { timeout: 5000 })
await page.waitForTimeout(300)
const partialBefore = await readState()
await page.evaluate(() => {
  const el = document.querySelector('.content')
  el.scrollTo({ top: 200, behavior: 'instant' })
})
await page.waitForTimeout(300)
const partialAfter = await readState()
console.log('\nPARTIAL scroll (mlp) before:', partialBefore)
console.log('PARTIAL scroll (mlp) after :', partialAfter)

const stored = await page.evaluate(() => localStorage.getItem('ai-lab.visited.v1'))
console.log('\nlocalStorage:', stored)

await browser.close()

const beforeOK = before.hasOn === false
const afterOK = after.hasOn === true
const partialOK = partialAfter.hasOn === false
const storeOK = (stored ?? '').includes(target) && !(stored ?? '').includes(partial)

console.log('\nRESULT:')
console.log(` before-scroll  not-checked (attention) : ${beforeOK ? 'OK' : 'FAIL'}`)
console.log(` after-scroll   is-checked  (attention) : ${afterOK ? 'OK' : 'FAIL'}`)
console.log(` partial-scroll not-checked (mlp)       : ${partialOK ? 'OK' : 'FAIL'}`)
console.log(` persisted only completed chapter       : ${storeOK ? 'OK' : 'FAIL'}`)
process.exit(beforeOK && afterOK && partialOK && storeOK ? 0 : 1)
