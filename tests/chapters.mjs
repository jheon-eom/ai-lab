import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import AxeBuilder from '@axe-core/playwright'
const base = process.env.BASE ?? 'http://127.0.0.1:5186'
assert(['localhost', '127.0.0.1'].includes(new URL(base).hostname))
const v = await createServer({
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
  cacheDir: 'node_modules/.chapters-test',
})
const { chapters } = await v.ssrLoadModule('/src/course/catalog.ts')
const { lessons } = await v.ssrLoadModule('/src/course/lessons/index.ts')
const { urls, chapterSection, lessonRoute, published } = await v.ssrLoadModule('/src/course/navigation.ts')
await v.close()
const selected = chapters.filter((c) => !process.env.PART || c.part === Number(process.env.PART))
assert(selected.length > 0)
if (!process.env.PART) assert.equal(Object.keys(lessons).length, 34)
const browser = await chromium.launch()
try {
  for (const width of [1320, 320]) {
    const ctx = await browser.newContext({ viewport: { width, height: 850 }, reducedMotion: 'reduce' })
    const p = await ctx.newPage()
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.setDefaultTimeout(6000)
    await p.route('https://**', (r) => r.abort())
    const fit = async () =>
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width, p.url())
    for (const c of selected) {
      assert(published(c.id), c.id)
      const r = urls(c.id)
      for (let n = 1; n <= 6; n++) assert.equal(chapterSection(r.chapter + '/' + n), n - 1)
      for (const u of [r.chapter, r.reference, r.experiment]) assert.equal(lessonRoute(u), c.id)
      await p.goto(base + '/' + r.chapter)
      await p.getByRole('heading', { name: c.question, exact: true, level: 1 }).waitFor()
      await fit()
      const i = chapters.indexOf(c)
      for (const delta of [-1, 1]) {
        const next = chapters[i + delta]
        if (next && published(next.id))
          assert.equal(
            await p.locator('.rd-links a[href="' + urls(next.id).chapter + '/start"]').count(),
            1,
            c.id,
          )
      }
      if (c.id !== 'request') {
        const body = p.locator('.dg-reading')
        assert.deepEqual(await body.locator('.rd-speaker').allTextContents(), ['개발자', 'Claude', '개발자', 'Claude'])
        if (c.id === 'delegation') continue
        const lesson = lessons[c.id]
        assert.equal(await body.locator('.rd-trials tbody tr').count(), lesson.trials.length)
        assert.equal(await body.locator('.rd-copy-value').count(), lesson.steps.length)
        assert.equal(await body.locator('#dg-1').innerText(), lesson.followup.question)
        assert.equal(await body.locator('#dg-4').innerText(), lesson.followup.lab)
        if (c.id === 'window') {
          assert.match(await body.locator('.rd-calculator p').innerText(), /-1,500토큰/)
          await body.getByRole('slider').press('Home')
          assert.match(await body.locator('.rd-calculator p').innerText(), /5,000토큰/)
          await body.getByRole('button', { name: '기본값 복원' }).click()
        }
      }
      const l = lessons[c.id]
      assert.equal(await p.locator('.dg-reading section').count(), 6)
      assert(l.steps.length >= 3 && l.trials.length >= 2)
      for (const row of [...l.steps, ...l.trials])
        assert(
          Object.values(row).every((x) => (typeof x === 'number' ? Number.isFinite(x) && x >= 0 : x.trim())),
        )
      if (c.id === 'request') {
        const lab = p.locator('.dg-reading .dg-lab')
        await lab.getByRole('button', { name: '초기화' }).click()
        assert.match(await lab.innerText(), /960토큰 감소/)
        await lab.getByRole('button', { name: '질문만', exact: true }).press('Enter')
        assert.match(await lab.innerText(), /세션 만료를 뒷받침할 근거가 없습니다/)
        assert.match(await p.locator('.dg-reading section').nth(5).innerText(), /결과 저장이 1분에서 6분/)
        const trace = p.locator('.dg-reading .rq')
        assert.match(await trace.locator('.rq-pieces').innerText(), /ID 1521/)
        for (const [i, query] of ['return', 'return␣', 'return␣401'].entries()) {
          await trace.getByRole('button').nth(i).press('Enter')
          assert.equal(await trace.locator('.rq-output b').textContent(), query)
          const percentages = await trace.locator('.rq-bar span:nth-child(3)').allTextContents()
          assert.equal(percentages.reduce((sum, v) => sum + parseInt(v), 0), 100)
        }
        const [call, result] = (await trace.locator('pre').allTextContents()).map(s => JSON.parse(s))
        assert.equal(call.input.query, 'return 401')
        assert.equal(result.tool_use_id, call.id)
        assert.match(result.content, /auth.ts:18/)
      }
      const last = l.steps.length - 1
      await p.locator('.dg-trace button').nth(last).press('Enter')
      assert.equal(await p.locator('.rd-path button').nth(last).getAttribute('aria-pressed'), 'true')
      assert((await p.locator('figcaption').innerText()).includes(l.steps[last].note))
      await p.locator('.dg-reading a[href*="reference"]').click()
      await p.locator('.rd-reference').first().waitFor()
      await fit()
      assert.equal(await p.locator('.rd-reference').count(), l.steps.length)
      await p.locator('.dg-extra footer a').click()
      await p.locator('.dg-reading a[href*="experiment"]').click()
      const lab = p.locator('.dg-extra .dg-lab')
      await lab.waitFor()
      await fit()
      await lab.getByRole('button', { name: '100회', exact: true }).click()
      if (l.trials.length > 2)
        await lab.getByRole('group', { name: '비교할 방법' }).getByRole('button').last().click()
      assert(
        (await lab.innerText()).includes((l.trials.at(-1).tokens * 100).toLocaleString('ko-KR') + '토큰'),
      )
      await fit()
      await p.locator('.dg-extra footer a').click()
      await p.locator('.dg-reading').waitFor()
      assert.equal(
        await p.locator('.dg-reading .rd-count button').last().getAttribute('aria-pressed'),
        'true',
      )
      await p.locator('.dg-reading .dg-lab .dg-caption button').click()
      if (c.id === 'request' && !process.env.PART) {
        const audit = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
        assert.deepEqual(
          audit.violations.map((x) => x.id),
          [],
        )
      }
      console.log(width, c.number, c.id)
    }
    assert.deepEqual(errors, [])
    await ctx.close()
  }
} finally {
  await browser.close()
}
