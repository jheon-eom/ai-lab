import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'
import { createServer } from 'vite'
const base = process.env.BASE ?? 'http://127.0.0.1:5183'
const vite = await createServer({
  server: { middlewareMode: true, hmr: false },
  cacheDir: 'node_modules/.vite-field-tests',
  optimizeDeps: { noDiscovery: true },
})
const load = (path) => vite.ssrLoadModule('/src/journey/' + path + '.ts')
const { routes, chapterAt, lessons } = await load('routes')
const { workshopSteps, workshops } = await load('workshops')
const { cases } = await load('field/cases')
const { comparisons, estimate } = await load('field/comparisons')
const { featureCases } = await load('field/featureCases')
const { templates } = await load('field/templates')
const { workshopNote } = await load('field/workshops')
await vite.close()
const ids = lessons.map((l) => l.route).sort()
assert.deepEqual(Object.keys(comparisons).sort(), ids)
assert.deepEqual(Object.keys(templates).sort(), ids)
assert.deepEqual(Object.keys(featureCases).sort(), workshops.flatMap((l) => l.trials.map((t) => t[0])).sort())
const samples = routes.map((route) => {
  if (cases[route]) return cases[route]
  const step = workshopSteps.find((s) => s.route === route)
  // Open the same feature the code editor selects on a fresh visit.
  if (step.i === 1) return featureCases[step.lab.trials[step.experiment.feature][0]]
  return workshopNote(step).example
})
assert.equal(new Set(samples.map((s) => s[0])).size, routes.length)
for (const [record, a, b, reason, risk] of [...samples, ...Object.values(featureCases)]) {
  assert(record.length > 10 && reason.length > 10 && risk.length > 10)
  assert.notEqual(a, b)
}
for (const route of ids) {
  const plan = comparisons[route]
  assert.notEqual(plan.options[0].name, plan.options[1].name)
  for (const count of [1, 10, 100])
    for (const i of [0, 1]) {
      const { input, output } = plan.options[i]
      const result = estimate(route, i, count)
      const milli = route === 'cache' ? (i === 0 ? 300 : 300 + 20 - 2 * 60) * 1000 : input + output * 4
      assert.equal(result.total, (input + output) * count)
      assert.equal(result.milli, milli * count)
      assert.equal(result.calls, plan.calls[i] * count)
      assert.equal(result.minutes, plan.minutes[i] * count)
      assert.equal(result.calls === 0, result.total === 0)
    }
}
let traces = 0
for (const step of workshopSteps.filter((s) => s.i === 2)) {
  const { experiment } = step
  for (const first of [0, 1])
    for (const fixed of [false, true])
      for (const variant of [0, 1, 2])
        for (const setting of [0, 1, 2]) {
          const run = experiment.run({ method: first, fixed, variant, setting })
          for (const [cursor, f] of run.frames.entries()) {
            const note = workshopNote(step, {
              first,
              edits: { [experiment.feature]: Number(fixed) },
              variant,
              setting,
              cursor,
            })
            assert(note.example[0].includes(run.summary))
            assert.equal(note.example[3], run.reason)
            assert(note.check.includes(f.detail))
          }
          traces++
        }
}
console.log(routes.length, 'distinct cases,', ids.length, 'comparisons,', traces, 'trace settings')
const browser = await chromium.launch()
try {
  for (const width of [320, 1360]) {
    const ctx = await browser.newContext({ viewport: { width, height: 820 }, reducedMotion: 'reduce' })
    const p = await ctx.newPage()
    p.setDefaultTimeout(5000)
    p.on('pageerror', (err) => errors.push(err.message))
    const errors = []
    await p.route('https://**', (r) => r.abort())
    const main = p.locator('main')
    const dialog = p.getByRole('dialog')
    const opener = p.getByRole('button', { name: '실무 활용', exact: true })
    const open = async () => {
      const before = await main.innerText()
      await opener.press('Enter')
      await dialog.waitFor()
      return async () => {
        assert(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth), p.url())
        assert.doesNotMatch(await dialog.innerText(), /undefined|Infinity|\[object Object\]/)
        // The Softmax incident deliberately quotes NaN in a server log.
        assert.doesNotMatch((await dialog.locator('.field-cost').allInnerTexts()).join(' '), /NaN/)
        await p.keyboard.press('Escape')
        await dialog.waitFor({ state: 'hidden' })
        assert(await opener.evaluate((el) => el === document.activeElement))
        assert.equal(await main.innerText(), before)
      }
    }
    const pick = (label, i) =>
      dialog.getByRole('group', { name: label, exact: true }).getByRole('button').nth(i).press('Enter')
    for (const [scene, route] of routes.entries()) {
      const chapter = chapterAt(scene)
      await p.goto(base + '/#lab/' + route)
      await p.waitForFunction(
        (route) =>
          location.hash === '#lab/' + route &&
          document.querySelector('main h1') &&
          !document.body.innerText.includes('불러오는 중'),
        route,
      )
      const close = await open()
      assert.equal(
        await dialog.locator('.field-decision .field-record').textContent(),
        samples[scene][0],
        route,
      )
      const answers = new Set()
      for (const i of [0, 1]) {
        await pick('업무 대응', i)
        const result = dialog.locator('.field-feedback')
        const risk = await result.getAttribute('data-risk')
        answers.add(risk)
        assert((await result.innerText()).includes(samples[scene][risk === 'true' ? 4 : 3]))
      }
      assert.equal(answers.size, 2)
      await dialog.locator('.field-template summary').press('Enter')
      const area = dialog.getByRole('textbox')
      await area.focus()
      assert.equal(await area.inputValue(), templates[chapter.route])
      assert(await area.evaluate((el) => el.readOnly && el.selectionEnd === el.value.length))
      const last = scene === chapter.end - 1
      assert.equal(await dialog.locator('.field-cost').count(), Number(last))
      if (last) {
        for (const i of [0, 1]) {
          await pick('처리 방식', i)
          const one = estimate(chapter.route, i, 1)
          assert.equal(
            await dialog.locator('.field-total strong').innerText(),
            '총 ' + one.total.toLocaleString('ko-KR') + '토큰',
          )
        }
        for (const [k, count] of [1, 10, 100].entries()) {
          await pick('업무 묶음 수', k)
          assert((await dialog.locator('.field-review').innerText()).includes(count + '묶음 검토 계획'))
          for (const i of [0, 1]) {
            const r = estimate(chapter.route, i, count)
            const card = dialog.locator('.field-plans article').nth(i)
            assert.equal(await card.locator('.field-cap').getAttribute('data-over'), String(r.minutes > 60))
            const amounts = await card.locator('dd').allInnerTexts()
            assert.equal(amounts[0], r.calls.toLocaleString('ko-KR') + '회')
            assert.equal(amounts[1], r.total.toLocaleString('ko-KR') + '개')
            if (amounts.length === 4)
              assert.equal(amounts[2], (r.milli / 1000).toLocaleString('ko-KR') + '점')
            assert.equal(amounts.at(-1), r.minutes.toLocaleString('ko-KR') + '분')
          }
        }
      }
      if (
        width === 320 &&
        ['start', 'trace', 'unseen', 'optimizer-check', 'cache-trace', 'deploy-apply'].includes(route)
      ) {
        const audit = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
        assert.deepEqual(
          audit.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
          [],
          route,
        )
      }
      await close()
    }
    if (width === 320)
      for (const lab of workshops) {
        await p.goto(base + '/#lab/' + lab.id + '-code')
        for (const [i, [name, , , , failure, success]] of lab.trials.entries()) {
          await main
            .getByRole('group', { name: '기능', exact: true })
            .getByRole('button')
            .nth(i)
            .press('Enter')
          for (const [version, outcome] of [failure, success].entries()) {
            await main
              .getByRole('group', { name: '코드 버전' })
              .getByRole('button')
              .nth(version)
              .press('Enter')
            const close = await open()
            assert(
              (await dialog.locator('.field-body > .field-record').first().innerText()).includes(outcome),
            )
            assert.equal(
              await dialog.locator('.field-decision .field-record').textContent(),
              featureCases[name][0],
            )
            await close()
          }
        }
      }
    assert.deepEqual(errors, [])
    await ctx.close()
    console.log(width, 'field note interactions, review budgets and keyboard return passed')
  }
} finally {
  await browser.close()
}
