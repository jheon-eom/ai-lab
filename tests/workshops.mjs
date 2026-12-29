import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'
const base = process.env.BASE ?? 'http://127.0.0.1:5183'
const browser = await chromium.launch()
try {
  for (const width of [320, 760, 1360]) {
    const ctx = await browser.newContext({ viewport: { width, height: 860 }, reducedMotion: 'reduce' })
    const p = await ctx.newPage()
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.setDefaultTimeout(4500)
    await p.route('https://**', (r) => r.abort())
    const group = (name) => p.getByRole('group', { name, exact: true }).getByRole('button')
    const pick = (name, n) => group(name).nth(n).press('Enter')
    const next = async () => {
      await p.locator('nav .j-action').press('Enter')
      await p.locator('h1').waitFor()
    }
    const audit = async () => {
      const main = p.locator('.wr')
      const previous = await main.innerText()
      for (const name of ['이론 학습', '원리 참고서', '실무 활용']) {
        const opener = p.getByRole('button', { name, exact: true })
        await opener.press('Enter')
        const drawer = p.getByRole('dialog')
        await drawer.waitFor()
        if (name === '원리 참고서') {
          await drawer.locator('details summary').last().press('Enter')
          assert(await drawer.evaluate((el) => el.scrollWidth <= el.clientWidth))
        }
        await p.keyboard.press('Escape')
        await drawer.waitFor({ state: 'hidden' })
        assert(await opener.evaluate((el) => el === document.activeElement))
        assert.equal(await main.innerText(), previous)
      }
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), p.url())
      if (width === 760) {
        const report = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
        assert.deepEqual(
          report.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
          [],
          p.url() + JSON.stringify(report.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])),
        )
      }
    }
    await p.goto(base + '/#lab/sequence')
    let total = 0
    for (let idx = 0; idx < 10; idx++) {
      await p.getByRole('button', { name: '이론 학습', exact: true }).press('Enter')
      await p.getByRole('dialog').waitFor()
      await p.keyboard.press('Escape')
      await pick('첫 방식', 1)
      await p.getByText('첫 시도 · 이론 참고', { exact: false }).waitFor()
      await pick('원인 예상', 0)
      await audit()
      await next()
      const lines = p.locator('.j-source-line')
      await lines.first().waitFor()
      const count = await lines.count()
      total += count
      const examples = []
      for (let i = 0; i < count; i++) {
        await lines.nth(i).press('Enter')
        const note = p.locator('.j-line-note code')
        const bad = await note.innerText()
        const before = await lines.nth(i).innerText()
        await pick('코드 버전', 1)
        const good = await note.innerText()
        examples.push([bad, good])
        assert.notEqual(bad, good)
        assert.notEqual(before, await lines.nth(i).innerText())
        await pick('코드 버전', 0)
        assert.equal(await note.innerText(), bad)
        await pick('코드 버전', 1)
        await lines.nth(i).press('Escape')
      }
      if (!idx) {
        await pick('문서', 2)
        await p.getByText('267 → 113', { exact: false }).first().waitFor()
        await p.getByText('3건 처리 · 2회 갱신', { exact: false }).waitFor()
      }
      await audit()
      await next()
      await pick('재도전', 0)
      for (let i = 0; i < count; i++) {
        await pick('운영 기능', i)
        for (let j = 0; j < 2; j++) {
          await pick('운영 버전', j)
          assert((await p.locator('.wr [role=status]').innerText()).includes(examples[i][j]))
        }
      }
      await pick('도입 판단', 3)
      await audit()
      await next()
      if (idx === 9) await p.getByText('배포 판단 보고서', { exact: false }).waitFor()
      await pick('응용', 0)
      await audit()
      await next()
    }
    assert.equal(total, 65)
    assert(p.url().endsWith('#lab/start'))
    assert.deepEqual(errors, [])
    console.log(width, total, 'feature checks passed')
    await ctx.close()
  }
} finally {
  await browser.close()
}
