import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const base = process.env.BASE ?? 'http://127.0.0.1:5183'
const vite = await createServer({
  server: { middlewareMode: true, hmr: false },
  cacheDir: 'node_modules/.vite-inspect',
  optimizeDeps: { noDiscovery: true },
})
const { routes, lessons, chapterAt } = await vite.ssrLoadModule('/src/journey/routes.ts')
await vite.close()
assert.equal(new Set(routes).size, routes.length)
const browser = await chromium.launch()
try {
  for (const width of [320, 768, 1360]) {
    const ctx = await browser.newContext({ viewport: { width, height: 800 } })
    const p = await ctx.newPage()
    p.setDefaultTimeout(5000)
    await p.route('https://**', (r) => r.abort())
    const errors = []
    p.on('pageerror', (e) => errors.push([p.url(), e.message]))
    let files = 0,
      forms = 0
    for (const [scene, route] of routes.entries()) {
      const url = base + '/#lab/' + route
      await p.goto(url)
      await p.waitForFunction(
        (r) =>
          location.hash === '#lab/' + r &&
          document.querySelector('main h1') &&
          !document.body.innerText.includes('불러오는 중'),
        route,
      )
      assert((await p.locator('.j-flag').innerText()).startsWith(chapterAt(scene).label.slice(0, 2)), url)
      assert.equal(await p.locator('main h1').count(), 1, url)
      assert.doesNotMatch(await p.locator('main').innerText(), /undefined|NaN|Infinity/, url)
      const form = p.locator('.mission form').first()
      if (
        lessons.some((l) => l.route === route) &&
        (await form.locator('input[type=radio]:invalid').count())
      ) {
        await form.locator('button.mission-next').press('Enter')
        assert((await form.locator('.mission-required:visible').count()) > 0, url)
        assert(
          await form
            .locator('input:invalid')
            .first()
            .evaluate((el) => el === document.activeElement),
          url,
        )
        forms++
      }
      for (const file of await p.locator('.j-source-lines').all()) {
        const rows = file.locator('.j-source-line')
        const count = await rows.count()
        if (count < 2) continue
        await rows.first().press('Home')
        if ((await rows.first().getAttribute('aria-expanded')) !== 'true') await rows.first().press('Enter')
        for (const [key, i] of [
          ['ArrowDown', 1],
          ['ArrowUp', 0],
          ['End', count - 1],
          ['Home', 0],
        ]) {
          await p.keyboard.press(key)
          assert(
            await rows
              .nth(i)
              .evaluate((el) => el === document.activeElement && el.getAttribute('aria-expanded') === 'true'),
            url + ' ' + key,
          )
          assert.equal(await file.locator('.j-line-note strong').first().innerText(), i + 1 + '행', url)
        }
        await p.keyboard.press('Escape')
        assert.equal(await file.locator('.j-line-note').count(), 0, url)
        files++
      }
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), url)
    }
    assert.deepEqual(errors, [])
    assert(forms >= 14)
    assert(files >= 30)
    console.log(width, routes.length, 'screens', forms, 'forms', files, 'files passed')
    await ctx.close()
  }
} finally {
  await browser.close()
}
