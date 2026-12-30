import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import AxeBuilder from '@axe-core/playwright'

const base = process.env.BASE ?? 'http://127.0.0.1:5183'
const v = await createServer({
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
  cacheDir: 'node_modules/.book-test',
})
const { pages } = await v.ssrLoadModule('/src/book/pages.ts')
const { lessons } = await v.ssrLoadModule('/src/journey/routes.ts')
await v.close()
assert.deepEqual(
  Object.keys(pages),
  lessons.map((l) => l.route),
)
for (const [id, article] of Object.entries(pages)) {
  assert.equal(article.code.split('\n\n').length, 3, id)
  assert.equal(
    execFileSync('python3', ['-I', '-c', article.code], { encoding: 'utf8' }).trim(),
    article.output,
    id,
  )
}
const browser = await chromium.launch()
try {
  for (const width of [320, 1280]) {
    const context = await browser.newContext({
      viewport: { width, height: 850 },
      reducedMotion: width === 320 ? 'reduce' : 'no-preference',
    })
    const p = await context.newPage()
    p.setDefaultTimeout(6000)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    await p.route('https://**', (r) => r.abort())
    await p.goto(base + '/#book')
    const go = async (name) => p.getByRole('button', { name, exact: true }).press('Enter')
    const audit = async () => {
      const result = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
      assert.deepEqual(
        result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
        [],
        p.url(),
      )
    }
    let extra = 0
    for (const [i, { route: id }] of lessons.entries()) {
      const item = pages[id]
      await p.getByRole('heading', { level: 1, name: item.title, exact: true }).waitFor()
      assert.equal(await p.locator('.bk .j-art').count(), Number(i === 0))
      assert.equal(
        await p.locator('.bk').evaluate((el) => getComputedStyle(el).backgroundColor),
        'rgb(13, 16, 22)',
      )
      if (i === 0) {
        await audit()
        await go('그림 재생')
        await go('일시 정지')
        await go('그림 재생')
        await p.getByRole('button', { name: '다시 재생' }).waitFor({ timeout: 9500 })
      }
      assert.equal(await p.locator('.bk-source pre').textContent(), item.code)
      assert.equal(await p.locator('samp').innerText(), item.output)
      for (const [n, [name, value]] of item.steps.entries()) {
        await p.locator('.bk-controls [aria-pressed]').nth(n).press('Enter')
        assert.equal(await p.locator('figure svg').getAttribute('aria-label'), name + ' · ' + value)
        assert.equal((await p.locator('.bk-highlight').textContent()).trimEnd(), item.code.split('\n\n')[n])
      }
      extra += await p.locator('.bk-more summary').count()
      if (id === 'serve') {
        await p.locator('.bk-more summary').first().press('Enter')
        await audit()
      }
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), id)
      assert.equal(await p.locator('.bk-lab').getAttribute('href'), '#lab/' + id)
      if (i < lessons.length - 1) await p.locator('.bk-pages a').last().press('Enter')
    }
    assert.equal(extra, 65)
    await go('큰 글씨')
    for (const title of ['원리 참고서', '실무 활용', '이론 학습']) {
      await go(title)
      assert.equal(
        await p.evaluate(() => document.activeElement.innerText.trim()),
        title === '이론 학습' ? pages.deploy.title : title,
      )
    }
    await p.locator('.bk-menu').press('Enter')
    await p.getByRole('dialog').waitFor()
    await audit()
    const toc = p.locator('.bk-list:visible')
    assert.equal(await toc.locator('section').count(), 6)
    assert.equal(await toc.locator('details').count(), 18)
    await toc.getByRole('searchbox').fill('RoPE')
    await toc.locator('a[href="#book/position"]').press('Enter')
    await p.getByText(pages.position.title, { exact: true }).waitFor()
    assert.equal(await p.getByRole('button', { name: '큰 글씨' }).getAttribute('aria-pressed'), 'true')
    await p.locator('.bk-lab').click()
    await p.locator('.journey .j-brand').click()
    await p.getByText(pages.position.title, { exact: true }).waitFor()
    assert.deepEqual(errors, [])
    console.log(width, 'book and practice navigation, 33 pages, 65 further readings, animation and code OK')
    await context.close()
  }
} finally {
  await browser.close()
}
