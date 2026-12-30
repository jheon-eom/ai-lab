import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'
import { createServer } from 'vite'
const base = process.env.BASE ?? 'http://127.0.0.1:5183'
const v = await createServer({
  server: { middlewareMode: true, hmr: false },
  cacheDir: 'node_modules/.story-test',
  optimizeDeps: { noDiscovery: true },
})
const load = (name) => v.ssrLoadModule('/src/journey/' + name + '.ts')
const { lessons } = await load('routes')
const { episodes, developerBridges, callbacks } = await load('story/chapters')
const { parts } = await load('roadmapData')
const { buildLog } = await load('story/log')
await v.close()
assert.deepEqual(lessons.map((l) => l.route).sort(), Object.keys(episodes).sort())
assert.equal(Object.keys(developerBridges).length, 13)
for (const ch of parts.flatMap((part) => part.chapters)) {
  const last = lessons.filter((l) => l.chapter === Number(ch.n)).at(-1)
  assert.equal(ch.challenge, episodes[last.route].question)
}
for (const [id, [previous, reason]] of Object.entries(callbacks)) {
  const here = lessons.findIndex((l) => l.route === id)
  const from = lessons.findIndex((l) => l.route === previous)
  assert(from >= 0 && from < here - 1 && reason.length > 20)
}
const empty = Object.fromEntries(
  'mission support timing release assessment triage batch dispatch version confidence training optimization language logState query attention mask heads position block decoder cleanState bpe records'
    .split(' ')
    .map((k) => [k, {}]),
)
assert.equal(Object.values(buildLog(empty)).filter(Boolean).length, 0)
const history = {
  ...empty,
  support: { first: { input: 0 }, retry: { input: 3 }, decision: 3, stage: 'finish' },
  mask: { first: 1, retry: 0, decision: 1, transfer: 0 },
}
const entries = buildLog(history)
assert.match(entries['day-one'].decision, /인계/)
assert.match(entries['day-one'].retry, /확인 대기/)
assert.match(entries.mask.first, /시점 위반/)
assert.doesNotMatch(entries.mask.retry, /시점 위반/)
assert.equal(entries.mask.finished, true)
assert.equal(buildLog({ ...history, support: {} })['day-one'], undefined)
const browser = await chromium.launch()
try {
  for (const width of [320, 760, 1360]) {
    const ctx = await browser.newContext({ viewport: { width, height: 840 }, reducedMotion: 'reduce' })
    const p = await ctx.newPage()
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    await p.route('https://**', (r) => r.abort())
    p.setDefaultTimeout(5000)
    const go = (r) => p.goto(base + '/#lab/' + r)
    const pick = (name, i) =>
      p.getByRole('group', { name, exact: true }).getByRole('button').nth(i).press('Enter')
    const next = () => p.locator('nav .j-action').press('Enter')
    for (const l of lessons.slice(1)) {
      await go(l.route)
      const prior = p.locator('.story-start[data-episode="' + l.route + '"] .story-prior')
      await prior.locator('summary').press('Enter')
      assert((await prior.innerText()).includes('직전 선택이 없어'), l.route)
      assert.equal(await prior.locator('.story-record').count(), 0)
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), l.route)
    }
    await go('day-one')
    await p.locator('[name=input]').nth(3).check()
    await p.locator('[name=forecast]').nth(2).check()
    await p.getByRole('button', { name: '첫 추천 확인하기' }).press('Enter')
    await p.locator('[name=cause]').nth(3).check()
    await p.getByRole('button', { name: '메모장 자동 완성 구현하기' }).press('Enter')
    await p.locator('.story-context').waitFor()
    assert.match(await p.locator('.story-context').innerText(), /담당자 확인 대기/)
    await go('trigram')
    await p.locator('.story-prior summary').press('Enter')
    assert.match(await p.locator('.story-prior').innerText(), /아직 선택하지 않음/)
    await go('deploy')
    await pick('결과 예상', 2)
    await pick('첫 방식', 0)
    await pick('원인 예상', 1)
    await next()
    await pick('코드 버전', 1)
    await next()
    const run = async (variant, decision) => {
      await pick('추적 방식', 1)
      await pick('추적 코드', 1)
      await pick('추적 입력', variant)
      await pick('추적 판정', variant ? 1 : 0)
      await next()
      await pick('재도전', 1)
      await pick('도입 판단', decision)
      await next()
      await pick('응용', 1)
      await p.locator('.story-close').waitFor()
      return p.locator('.story-outcome').allInnerTexts()
    }
    const pass = await run(0, 1)
    assert.match(pass[0], /70%/)
    assert.match(pass[1], /100만 원/)
    assert.equal(await p.locator('.story-review .story-record').count(), 2)
    await p.locator('.story-review details').first().locator('summary').press('Enter')
    assert.match(await p.locator('.story-review').innerText(), /담당자 확인 대기/)
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    if (width === 760) {
      const report = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
      assert.deepEqual(
        report.violations.map((v) => v.id),
        [],
      )
    }
    await go('deploy-trace')
    const partial = await run(1, 1)
    assert.match(partial[0], /보류/)
    assert.match(partial[1], /100만 원/)
    await go('deploy-trace')
    const held = await run(0, 3)
    assert(held.every((text) => text.includes('보류')))
    await next()
    await go('trigram')
    await p.locator('.story-prior summary').press('Enter')
    assert.equal(await p.locator('.story-record').count(), 0)
    assert.deepEqual(errors, [])
    console.log(width, 'direct entry, history, full/partial/held previews and reset OK')
    await ctx.close()
  }
} finally {
  await browser.close()
}
