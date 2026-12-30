import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'

const base = process.env.BASE ?? 'http://127.0.0.1:5186'
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(base).hostname))
const spec = readFileSync(new URL('../docs/ai-lab/curriculum.md', import.meta.url), 'utf8')
const titles = [...spec.matchAll(/^\| (\d\d) \| (.*?) \|/gm)].map((m) => m[2])
assert.equal(titles.length, 35)
const counts = [4, 4, 4, 4, 4, 6, 5, 4]
const browser = await chromium.launch()
try {
  for (const width of [1320, 800, 375, 320]) {
    const ctx = await browser.newContext({ viewport: { width, height: 840 } })
    const page = await ctx.newPage()
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.setDefaultTimeout(5000)
    await page.route('https://**', (r) => r.abort())
    if (width === 320)
      await page.addInitScript(() =>
        Object.defineProperty(window, 'localStorage', {
          get() {
            throw Error('blocked')
          },
        }),
      )
    await page.goto(base)
    const cards = page.locator('.co-cards button')
    const groups = page.locator('.co-groups section')
    const rows = groups.locator('button')
    const dialog = page.getByRole('dialog')
    const search = page.getByRole('searchbox')
    const button = (name) => page.getByRole('button', { name, exact: true })
    const audit = async () => {
      const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
      assert.deepEqual(
        result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
        [],
      )
    }
    await cards.first().waitFor()
    assert.equal(await groups.count(), 8)
    assert.equal(await rows.count(), titles.length)
    for (const [index, count] of counts.entries())
      assert.equal(await groups.nth(index).locator('button').count(), count)
    assert.match(await page.locator('#catalog').innerText(), /8부 · 35장/)
    assert.match(await cards.last().innerText(), /CH. 30/)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    if (width === 1320 || width === 320) await audit()
    await cards.first().scrollIntoViewIfNeeded()
    const before = await cards.first().boundingBox()
    await cards.first().hover()
    assert.deepEqual(await cards.first().boundingBox(), before)
    await cards.first().press('Enter')
    await dialog.waitFor()
    assert.equal(await dialog.locator('h2').textContent(), titles[22])
    if (width === 1320 || width === 320) await audit()
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    assert(await cards.first().evaluate((el) => el === document.activeElement))
    if (width !== 320) await page.reload()
    await button('23장 다시 보기').click()
    await button('닫기').click()
    await button('커리큘럼 검색').click()
    assert(await search.evaluate((el) => el === document.activeElement))
    await search.fill('/compact')
    assert.equal(await rows.count(), 1)
    await rows.first().click()
    assert.equal(await dialog.locator('h2').textContent(), titles[10])
    await button('닫기').click()
    await search.fill('없는검색어')
    await page.getByText(/일치하는 장이 없습니다/).waitFor()
    await page.locator('.co-groups [role=status] button').click()
    for (const [term, number] of [
      ['impeccable', 25],
      ['tools/call', 26],
      ['Agent Environment Design', 31],
    ]) {
      await search.fill(term)
      assert.equal(await rows.count(), 1)
      await rows.first().click()
      assert.equal(await dialog.locator('h2').textContent(), titles[number - 1])
      assert.equal(await dialog.getByRole('link', { name: number + '장 읽기' }).count(), 1)
      await button('닫기').click()
    }
    await search.fill('')
    if (width !== 320) {
      await page.reload()
      await button('31장 다시 보기').click()
      assert.equal(await dialog.locator('h2').textContent(), titles[30])
      await button('닫기').click()
    }
    for (const part of [6, 7, 8]) {
      await page.locator('aside button').nth(part).click()
      assert.equal(await rows.count(), counts[part - 1])
    }
    await page.locator('aside button').first().click()
    await rows.first().click()
    assert(await button('이전 장').isDisabled())
    if (width === 1320) {
      for (const [i, title] of titles.entries()) {
        assert.equal(await dialog.locator('h2').textContent(), title)
        assert((await rows.nth(i).innerText()).includes(title))
        assert.equal(await rows.nth(i).locator('b').innerText(), String(i + 1).padStart(2, '0'))
        if (i < titles.length - 1) await button('다음 장').click()
      }
      await button('이전 장').click()
      assert.equal(await dialog.locator('h2').textContent(), titles.at(-2))
    }
    await page.keyboard.press('Escape')
    await page.goto(base + '/#book')
    await page.locator('.bk').waitFor()
    await page.goto(base + '/#course')
    await cards.first().waitFor()
    assert.deepEqual(errors, [])
    await ctx.close()
    console.log(width, 'OK')
  }
} finally {
  await browser.close()
}
