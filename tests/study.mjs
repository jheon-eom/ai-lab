import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'
const base = process.env.BASE ?? 'http://127.0.0.1:5183'
const vite = await createServer({
  server: { middlewareMode: true, hmr: false },
  cacheDir: 'node_modules/.study-tests',
  optimizeDeps: { noDiscovery: true },
})
const load = (file) => vite.ssrLoadModule('/src/journey/' + file + '.ts')
const { routes, lessons, chapterAt } = await load('routes')
const { workshops, workshopSteps } = await load('workshops')
const { checks } = await load('study/checks')
const { briefs } = await load('traces/briefs')
const { concepts } = await load('study/concepts')
const { rules } = await load('study/features')
const { workshopNotes } = await load('study/workshopNotes')
await vite.close()
assert.deepEqual(Object.keys(concepts).sort(), lessons.map((l) => l.route).sort())
assert.deepEqual(Object.keys(rules).sort(), workshops.flatMap((l) => l.trials.map((t) => t[0])).sort())
assert.equal(Object.keys(checks).length + workshopSteps.length, routes.length)
for (const step of workshopSteps) {
  const { lab, i } = step
  const notes = workshopNotes(step)
  assert.notEqual(notes.theory[1], notes.reference.intro)
  if (i === 0) assert.notEqual(notes.check[0], briefs[lab.id].question)
  if (i === 3) {
    for (const first of [0, 1])
      for (const retry of [0, 1]) {
        const comparison = workshopNotes(step, { first, retry })
        assert(
          comparison.reference.example.includes(
            '비용 ' + lab.runs[retry + 2][2] + ' − ' + lab.runs[retry][2],
          ),
        )
      }
  }
  if (i === 4) {
    for (const transfer of [0, 1])
      for (const variation of [0, 1, 2]) {
        const application = workshopNotes(step, { transfer, variation })
        assert(application.theory[2].includes(lab.transfer[3 + transfer]))
        assert(application.reference.example.includes('현재 선택'))
      }
  }
}
for (const step of workshopSteps.filter((s) => s.i === 2)) {
  const { lab, experiment: exp } = step
  for (const first of [0, 1])
    for (const variant of [0, 1, 2])
      for (const setting of [0, 1, 2])
        for (const fixed of [false, true]) {
          const run = exp.run({ method: first, variant, setting, fixed })
          for (const [cursor, frame] of run.frames.entries()) {
            const notes = workshopNotes(step, {
              first,
              variant,
              setting,
              cursor,
              edits: { [exp.feature]: Number(fixed) },
            })
            assert(notes.theory[2].includes(frame.detail), lab.id)
            assert(notes.reference.example.includes(run.summary))
            assert(notes.reference.example.includes(run.lines[frame.line - 1].text))
            assert(
              notes.check[1].includes(exp.run({ method: first, variant, setting, fixed: !fixed }).summary),
            )
          }
        }
}
console.log(
  lessons.length,
  'lessons,',
  Object.keys(rules).length,
  'feature notes and 360 trace configurations passed',
)
const browser = await chromium.launch()
try {
  for (const width of [320, 1360]) {
    const ctx = await browser.newContext({ viewport: { width, height: 820 }, reducedMotion: 'reduce' })
    const page = await ctx.newPage()
    await page.route('https://**', (route) => route.abort())
    page.setDefaultTimeout(5000)
    const errors = []
    page.on('pageerror', (err) => errors.push(err.message))
    const dialog = page.getByRole('dialog')
    const main = page.locator('main')
    const open = async (name, visit) => {
      const before = await main.innerText()
      const opener = page.getByRole('button', { name, exact: true })
      await opener.press('Enter')
      await dialog.waitFor()
      await visit()
      assert.doesNotMatch(await dialog.innerText(), /undefined|NaN|\[object Object\]/)
      assert(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth), name + ' ' + page.url())
      await page.keyboard.press('Escape')
      await dialog.waitFor({ state: 'hidden' })
      assert(await opener.evaluate((el) => el === document.activeElement))
      assert.equal(await main.innerText(), before)
    }
    for (const [scene, route] of routes.entries()) {
      await page.goto(base + '/#lab/' + route)
      await page.waitForFunction(
        (r) =>
          location.hash === '#lab/' + r &&
          document.querySelector('main h1') &&
          !document.body.innerText.includes('불러오는 중'),
        route,
      )
      await open('이론 학습', async () => {
        const question = dialog.locator('.study-check')
        const answer = question.locator('details p')
        assert(!(await answer.isVisible()))
        await question.locator('summary').press('Enter')
        await answer.waitFor()
        assert((await answer.innerText()).length > 10, route)
        if (checks[route]) assert.equal(await answer.textContent(), checks[route][1])
      })
      await open('원리 참고서', async () => {
        const terms = dialog.locator('.study-terms dt')
        const topic = concepts[chapterAt(scene).route]
        assert.deepEqual(await terms.allTextContents(), [topic[1], topic[3]], route)
        for (const el of await dialog.locator('details summary').all()) await el.press('Enter')
        assert((await dialog.innerText()).includes(topic[4]))
        const controls = dialog.getByRole('group', { name: '참고서 계산 조건' }).getByRole('button')
        await controls.first().waitFor()
        const display = dialog.locator('.study-demo .j-output')
        const values = new Set()
        for (const button of await controls.all()) {
          await button.press('Enter')
          assert.equal(await button.getAttribute('aria-pressed'), 'true')
          const value = await display.innerText()
          assert.doesNotMatch(value, /undefined|NaN|Infinity/, route)
          assert(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth), route)
          values.add(value)
        }
        assert(values.size >= 2, route + ' has no observable change')
      })
    }
    if (width === 320) {
      for (const lab of workshops) {
        await page.goto(base + '/#lab/' + lab.id + '-code')
        const choices = main.getByRole('group', { name: '기능', exact: true }).getByRole('button')
        for (const [i, [name, , , meaning, failure, success]] of lab.trials.entries()) {
          await choices.nth(i).press('Enter')
          await main.getByRole('group', { name: '코드 버전' }).getByRole('button').last().press('Enter')
          await open('이론 학습', async () => {
            assert((await dialog.innerText()).includes(success), name)
            await dialog.locator('.study-check summary').press('Enter')
            assert((await dialog.innerText()).includes(failure), name)
          })
          await open('원리 참고서', async () => {
            assert.equal(await dialog.locator('.j-guide-body > .j-output').textContent(), rules[name][0])
            assert((await dialog.innerText()).includes(meaning))
          })
        }
      }
    }
    assert.deepEqual(errors, [])
    console.log(width, routes.length, 'scenes, theory & reference OK')
    await ctx.close()
  }
} finally {
  await browser.close()
}
