import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'
const base = process.env.BASE ?? 'http://127.0.0.1:5186'
assert(['localhost', '127.0.0.1'].includes(new URL(base).hostname))
const browser = await chromium.launch()
try {
  for (const width of [1320, 320, 960, 375]) {
    const ctx = await browser.newContext({ viewport: { width, height: 840 }, reducedMotion: 'reduce' })
    const p = await ctx.newPage()
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.setDefaultTimeout(4000)
    await p.route('https://**', (r) => r.abort())
    if (width === 320)
      await p.addInitScript(() =>
        Object.defineProperty(window, 'sessionStorage', {
          get() {
            throw Error('blocked')
          },
        }),
      )
    const btn = (name) => p.getByRole('button', { name, exact: true })
    const chapter = base + '/#course/chapter/delegation'
    const audit = async () => {
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width, p.url())
      if (width === 1320 || width === 320) {
        const result = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
        assert.deepEqual(
          result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
          [],
        )
      }
    }
    if (width === 1320) {
      await p.goto(base)
      await p.locator('.co-cards button').first().click()
      await p.getByRole('link', { name: '23장 읽기' }).click()
      await p.waitForURL(chapter)
    } else await p.goto(chapter)
    await p.locator('.dg-flow').waitFor()
    assert.equal(await p.locator('.dg-copy section').count(), 6)
    await audit()
    await btn('4. 대조').press('Enter')
    assert.match(await p.locator('figcaption').innerText(), /3초/)
    await btn('요청 ID 빼기').click()
    assert.match(await p.locator('.dg-logs p').innerText(), /다시 확인/)
    await btn('요청 ID 복원').click()
    const ref = p.locator('.dg-copy a[href="#course/reference/context"]')
    await ref.focus()
    const before = await p.evaluate(() => scrollY)
    await ref.press('Enter')
    await p.locator('.dg-memory').waitFor()
    await audit()
    await p.goBack()
    await ref.waitFor()
    await p.waitForFunction(
      () => document.activeElement?.getAttribute('href') === '#course/reference/context',
    )
    assert(Math.abs((await p.evaluate(() => scrollY)) - before) < 5)
    await p.locator('.dg-trace button').nth(3).press('Enter')
    assert.equal(await btn('3. 요약').getAttribute('aria-pressed'), 'true')
    const lab = p.locator('.dg-lab:visible')
    assert.match(await lab.innerText(), /42,000토큰/)
    await btn('장애 · 순차 조사').click()
    assert.match(await lab.innerText(), /시간은 같습니다/)
    await p.getByRole('link', { name: /실험실에서/ }).click()
    await p.locator('.dg-timeline').waitFor()
    assert.match(await p.locator('.dg-timeline').innerText(), /105~150초/)
    await audit()
    await btn('버튼 색상 수정').click()
    assert.match(await lab.innerText(), /기록 없음/)
    assert.match(await lab.innerText(), /12,600토큰/)
    await p.locator('.dg-extra footer a').click()
    await p.locator('.dg-flow').waitFor()
    assert.equal(await btn('버튼 색상 수정').getAttribute('aria-pressed'), 'true')
    if (width !== 320) {
      await p.reload()
      await p.locator('.dg-flow').waitFor()
      assert.equal(await btn('버튼 색상 수정').getAttribute('aria-pressed'), 'true')
      assert.equal(await btn('3. 요약').getAttribute('aria-pressed'), 'true')
    }
    await btn('초기화').click()
    assert.match(await lab.innerText(), /105초/)
    await p.locator('.dg-copy footer a').click()
    await p.locator('#catalog').waitFor()
    assert.deepEqual(errors, [])
    await ctx.close()
    console.log(width, 'delegation OK')
  }
} finally {
  await browser.close()
}
