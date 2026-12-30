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
        const feature = main.locator(
          '.j-choices:is([aria-label="기능"],[aria-label="운영 기능"]) [aria-pressed="true"]',
        )
        if (await feature.count()) {
          assert((await drawer.innerText()).includes(await feature.innerText()), name + ' ' + p.url())
        }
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
      if (idx === 9) {
        const history = p.locator('.wr details')
        await history.locator('summary').press('Enter')
        assert.match(await history.innerText(), /주문 분석 · /)
        assert.match(await history.innerText(), /출근길 기록이 없습니다/)
        await history.locator('summary').press('Enter')
      }
      await pick('결과 예상', 1)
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
      await p.locator('.tr-matrix').waitFor()
      assert.equal(await p.locator('nav .j-action').count(), 0)
      await p.getByRole('button', { name: '다음 기록', exact: true }).press('Enter')
      await p.locator('.tr-detail button').press('Enter')
      await p.locator('.j-line-note').waitFor()
      const original = await p.locator('.tr-snapshot h3').innerText()
      await p.getByRole('button', { name: '비교 기준 저장' }).press('Enter')
      await pick('추적 코드', 0)
      await p.getByText('나머지 조건은 같습니다.', { exact: false }).waitFor()
      assert.equal(await p.locator('.j-line-note').count(), 0)
      await pick('추적 판정', 1)
      await pick('추적 입력', 1)
      assert.equal(await p.locator('nav .j-action').count(), 0)
      await p.getByText('여러 조건을 바꿔', { exact: false }).waitFor()
      await p.getByRole('button', { name: '저장한 조건 복원' }).press('Enter')
      assert.equal(await p.locator('.tr-snapshot h3').innerText(), original)
      assert.equal(await group('추적 코드').nth(1).getAttribute('aria-pressed'), 'true')
      assert.equal(await group('추적 입력').first().getAttribute('aria-pressed'), 'true')
      await pick('추적 입력', 1)
      await pick('추적 설정', 2)
      await pick('추적 방식', 0)
      await pick('추적 코드', 1)
      await pick('추적 판정', 0)
      await audit()
      await next()
      await pick('재도전', 1)
      await p.getByText('재도전 방식으로 다시 계산', { exact: false }).waitFor()
      assert.equal(await p.locator('.wr-compare article').count(), 2)
      assert.equal(await p.locator('.wr-deltas > div').count(), 1)
      await pick('재도전', 0)
      assert.equal(await p.locator('.wr-compare article').count(), 4)
      assert.equal(await p.locator('.wr-deltas > div').count(), 4)
      if (idx === 4) {
        const rows = await p.locator('.wr-deltas > div').allInnerTexts()
        assert.match(rows[1], /−100점/)
        assert.match(rows[2], /\+160점/)
        assert.match(rows[3], /\+60점/)
      }
      for (let i = 0; i < count; i++) {
        await pick('운영 기능', i)
        for (let j = 0; j < 2; j++) {
          await pick('운영 버전', j)
          assert((await p.locator('.wr [role=status]').innerText()).includes(examples[i][j]))
        }
      }
      const slot = width === 320 ? 4 : width === 760 ? 3 : 5
      const expected = await p
        .locator('.wr-compare article')
        .nth(slot === 4 ? 1 : slot === 5 ? 2 : 3)
        .locator('h3')
        .innerText()
      await pick('도입 판단', slot)
      await audit()
      await next()
      if (idx === 9) await p.getByText('배포 판단 보고서', { exact: false }).waitFor()
      assert((await p.locator('.wr > .wr-run').innerText()).includes(expected))
      await pick('응용', 0)
      const variations = []
      for (let j = 0; j < 3; j++) {
        await pick('추가 조건', j)
        variations.push(await p.locator('.wr-variation').innerText())
      }
      assert.equal(new Set(variations).size, 3)
      if (idx === 4)
        assert.deepEqual(
          variations.map((s) => s.match(/= (\d+)점/)[1]),
          ['360', '280', '200'],
        )
      await pick('응용', 1)
      assert.equal(await p.locator('.wr-variation').count(), 0)
      await pick('추가 조건', 1)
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
