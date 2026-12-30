import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
const base = process.env.BASE ?? 'http://127.0.0.1:5186'
assert(['localhost', '127.0.0.1'].includes(new URL(base).hostname))
const titles = [
  ...readFileSync(new URL('../docs/ai-lab/curriculum.md', import.meta.url), 'utf8').matchAll(
    /^\| (\d\d) \| (.*?) \|/gm,
  ),
].map((m) => m[2])
const browser = await chromium.launch()
try {
  const p = await browser.newPage({ viewport: { width: 375, height: 830 } })
  p.setDefaultTimeout(5000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.route('https://**', (r) => r.abort())
  await p.goto(base)
  await p.getByRole('link', { name: '1장부터 읽기' }).click()
  let sliders = 0
  for (const [index, title] of titles.entries()) {
    await p.getByRole('heading', { level: 1, name: title, exact: true }).waitFor()
    assert.equal(await p.evaluate(() => window.scrollY), 0, title)
    const slider = p.getByRole('slider')
    if (await slider.count()) {
      sliders++
      const read = () => p.locator('.dg-reading .rd-calculator p').innerText()
      const start = await read()
      await slider.press('End')
      assert.notEqual(await read(), start)
      const maximum = await read()
      await slider.press('Home')
      assert.notEqual(await read(), maximum)
      await p.getByRole('button', { name: '기본값 복원' }).click()
      assert.equal(await read(), start)
    }
    if (index < titles.length - 1) await p.locator('.rd-links a').last().click()
  }
  assert.equal(sliders, 11)
  const draft = p.locator('#workflow')
  const expected = (await draft.inputValue()) + '\n판정 · 비교 후 보류'
  await draft.fill(expected)
  const [download] = await Promise.all([p.waitForEvent('download'), p.locator('a[download]').click()])
  assert.equal(download.suggestedFilename(), 'ai-workflow.md')
  assert.equal(readFileSync(await download.path(), 'utf8'), expected)
  await p.locator('header a.co-logo').click()
  await p.locator('.co-hero .co-resume').waitFor()
  assert.match(await p.locator('.co-hero .co-resume').innerText(), /35장/)
  assert.deepEqual(errors, [])
  console.log('35 chapters in sequence, 11 sliders, Markdown export and resume OK')
} finally {
  await browser.close()
}
