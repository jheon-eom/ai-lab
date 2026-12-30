import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'

const base = process.env.BASE ?? 'http://127.0.0.1:5186'
assert(['localhost', '127.0.0.1'].includes(new URL(base).hostname))
const browser = await chromium.launch()
try {
  for (const width of [1440, 375, 320, 820]) {
    const ctx = await browser.newContext({ viewport: { width, height: 850 }, hasTouch: true })
    const p = await ctx.newPage()
    p.setDefaultTimeout(5000)
    const errors = [],
      legacy = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('request', (r) => {
      if (/googleapis|styles\/crt|legacy\.css/i.test(r.url())) legacy.push(r.url())
    })
    await p.route('https://**', (r) => r.abort())
    if (width === 320)
      await p.addInitScript(() => {
        for (const k of ['sessionStorage', 'localStorage'])
          Object.defineProperty(window, k, {
            get() {
              throw new Error('blocked')
            },
          })
      })
    const measure = async () => {
      const m = await p.evaluate(() => ({
        width: document.documentElement.scrollWidth,
        taps: [...document.querySelectorAll('header a,header button')].map((e) => e.offsetHeight),
      }))
      assert.equal(m.width, width)
      assert(
        m.taps.every((n) => n >= 44),
        JSON.stringify(m),
      )
    }
    const style = (selector, property) =>
      p
        .locator(selector)
        .first()
        .evaluate((e, k) => getComputedStyle(e)[k], property)
    await p.goto(base)
    await p.locator('.co-hero').waitFor()
    await measure()
    assert.equal(await style('.co-cards button', 'borderRadius'), '7px')
    await p.locator('nav a[href*="experiment"]').tap()
    await p.locator('.dg-extra .rd-output').first().waitFor()
    await p.goto(base + '/#course/experiment/delegation')
    await p.locator('.dg-timeline').waitFor()
    await measure()
    assert.equal(await style('.dg-extra .dg-lab', 'borderRadius'), '14px')
    assert.deepEqual(await p.locator('.dg-extra .dg-metric>div>span:first-child').allInnerTexts(), [
      '직접',
      '위임',
      '직접',
      '위임',
      '직접',
      '위임',
    ])
    await p.keyboard.press('/')
    const modal = p.getByRole('dialog')
    await modal.waitFor()
    assert(await modal.getByRole('searchbox').evaluate((e) => e === document.activeElement))
    await modal.getByRole('searchbox').fill('없는검색어')
    await modal.getByText(/검색 결과가 없습니다/).waitFor()
    await modal.getByRole('searchbox').fill('컨텍스트')
    if (width === 375) {
      const result = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
      assert.deepEqual(
        result.violations.map((v) => v.id),
        [],
      )
    }
    await modal.locator('a[href="#course/reference/context"]').tap()
    await p.locator('.dg-memory').waitFor()
    await measure()
    await p.locator('.co-search').tap()
    await modal.getByRole('searchbox').fill('gather')
    await modal.locator('a[href$="/4"]').click()
    await p.locator('.dg-trace').waitFor()
    await measure()
    const top = () => p.locator('#dg-3').evaluate((e) => e.getBoundingClientRect().top)
    assert(Math.abs((await top()) - (width <= 680 ? 120 : 96)) < 4, String(await top()))
    await p.evaluate(() => scrollBy(0, 148))
    await p.waitForTimeout(110)
    const before = await top()
    await p.locator('nav a[href*="catalog"]').tap()
    await p.locator('#catalog').waitFor()
    if (width !== 320) await p.reload()
    await p.locator('.co-groups .co-resume').tap()
    await p.locator('.dg-trace').waitFor()
    assert(Math.abs((await top()) - before) < 4, JSON.stringify([width, before, await top()]))
    await p.locator('aside button').first().click()
    await p.getByRole('button', { name: '다음 단계' }).tap()
    await p.getByRole('button', { name: '이전 단계' }).tap()
    assert(await p.getByRole('button', { name: '이전 단계' }).isDisabled())
    await p.locator('.co-search').tap()
    await modal.getByRole('searchbox').fill('impeccable')
    await modal.locator('a').first().tap()
    await p.getByRole('heading', { name: /스킬/, level: 1 }).waitFor()
    await p.locator('nav a[href*="catalog"]').tap()
    await p.waitForURL('**/#course/catalog')
    assert.deepEqual(legacy, [])
    await p.goto(base + '/#book')
    await p.locator('.bk').waitFor()
    await p.goto(base + '/#course/chapter/delegation')
    await p.locator('.dg-flow').waitFor()
    assert.equal(await style('.dg-lab', 'borderRadius'), '14px')
    assert.equal(
      await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--font-crt')),
      '',
    )
    assert.deepEqual(errors, [])
    await ctx.close()
    console.log(width, 'system OK')
  }
} finally {
  await browser.close()
}
