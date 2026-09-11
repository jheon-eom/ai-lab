import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
mkdirSync('/tmp/ai-lab-visuals', { recursive: true })

const browser = await chromium.launch({ headless: true })
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 4400 } })
  for (const c of ['memory', 'training', 'attention', 'mlp', 'sampling', 'full']) {
    await page.goto(`http://localhost:5173/#${c}`, { waitUntil: 'networkidle' })
    await page.waitForSelector('.chapter-header h2', { timeout: 5000 })
    await page.waitForTimeout(500)
    await page.screenshot({ path: `/tmp/ai-lab-visuals/${c}.png`, fullPage: false })
    console.log(`desktop ${c} ok`)
  }
  await page.close()
}
{
  const page = await browser.newPage({ viewport: { width: 400, height: 3600 } })
  for (const c of ['memory', 'training', 'attention', 'full']) {
    await page.goto(`http://localhost:5173/#${c}`, { waitUntil: 'networkidle' })
    await page.waitForSelector('.chapter-header h2', { timeout: 5000 })
    await page.waitForTimeout(700)
    await page.screenshot({ path: `/tmp/ai-lab-visuals/mobile-${c}.png`, fullPage: false })
    console.log(`mobile ${c} ok`)
  }
  await page.close()
}
await browser.close()
