import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'

const browser = await chromium.launch()
try {
  for (const [width, first, retry] of [[375,0,1],[760,1,1],[1360,1,0],[375,2,2]]) {
    const context = await browser.newContext({ viewport: { width, height: 800 } })
    const page = await context.newPage()
    page.setDefaultTimeout(3000)
    await page.goto((process.env.BASE ?? 'http://127.0.0.1:5183') + '/docs/ai-company/04-design/practice.html')
    const body = () => page.locator('main').innerText()
    const radio = (name, value) => page.locator(`input[name="${name}"][value="${value}"]`)
    async function advance(fields) {
      for (const [key, value] of Object.entries(fields)) await radio(key, value).check()
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      if (width === 760) {
        const { violations } = await new AxeBuilder({ page }).analyze()
        assert.deepEqual(violations.map(v => v.id), [])
      }
      await page.locator('#work button').click()
      assert.ok(await page.locator('h1:focus').count())
    }
    await radio('strategy',first).check()
    for (const button of await page.locator('header button').all()) {
      await button.click()
      await page.keyboard.press('Escape')
      assert.ok(await button.evaluate(el => el === document.activeElement))
      assert.ok(await radio('strategy',first).isChecked())
    }
    await advance({expect:0})
    await advance({cause:1})
    for (const [i, word] of ['우산','방수','여벌'].entries()) {
      await radio('branch',i).check()
      assert.match(await page.locator('#trace').innerText(),new RegExp(word+'.*조회 0회'))
    }
    await advance({})
    assert.ok(await radio('strategy',first).isChecked())
    await advance({strategy:retry, reason:1})
    assert.match(await body(), /이론 참고/)
    assert.ok((await body()).includes(first === retry ? '유지했습니다' : first === 0 ? '감소' : '증가'))
    await advance({verdict:1,limit:0})
    assert.doesNotMatch(await body(), /출근길|이론 참고|우산/)
    await advance({strategy:first,reason:2})
    assert.match(await body(), [/현장 확인 대기/,/게시 보류/,/지연 시각을 단정하지/][first])
    await advance({})
    assert.equal(await page.locator('input:checked').count(),0)
    await context.close()
  }
  console.log('Practice design passed')
} finally {
  await browser.close()
}
