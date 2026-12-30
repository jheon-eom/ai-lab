import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import AxeBuilder from '@axe-core/playwright'

const base = process.env.BASE ?? 'http://127.0.0.1:5183'
const v = await createServer({
  server: { middlewareMode: true, hmr: false },
  cacheDir: 'node_modules/.code-reading-tests',
  optimizeDeps: { noDiscovery: true },
})
const load = (key) => v.ssrLoadModule('/src/journey/' + key + '.ts')
const { routes } = await load('routes')
const { readingFor } = await load('code/reading')
const { sampleAt } = await load('samplingData')
const { experiments } = await load('traces/index')
const { decode, decoderFile } = await load('decoderData')
const { blockRun, blockFile } = await load('blockData')
const { attention, attentionFile } = await load('attentionData')
const { maskRun, maskFile } = await load('maskData')
const { clean, cleanFiles } = await load('cleanData')
await v.close()

function checkLinks(name, count) {
  const entry = readingFor({ name, lines: Array(count) })
  assert.equal(entry.links.length, count, name)
  for (const [i, [target, why]] of entry.links.entries()) {
    assert(target > 0 && target <= count && target !== i + 1, name + ' ' + (i + 1))
    assert(why.length >= 15, name + ' ' + why)
  }
  for (const [target, label] of entry.path) {
    assert(label.length > 0)
    assert(target >= 1 && target <= count, name)
  }
}
for (const [key, exp] of Object.entries(experiments)) {
  for (const method of [0, 1])
    for (const variant of [0, 1, 2])
      for (const setting of [0, 1, 2])
        for (const fixed of [false, true]) {
          const run = exp.run({ method, variant, setting, fixed })
          checkLinks(key + '_trace.py', run.lines.length)
          assert(run.lines.every((l) => l.meaning.trim() && l.example.trim()))
        }
}
assert.match(sampleAt(0).lines[10].example, /0.16 × 4/)
assert.match(sampleAt(1).lines[10].example, /0.92 × 5/)
assert.match(decoderFile(decode(2), 0).lines[22].meaning, /pass/)
assert.match(blockFile(blockRun(0)).lines[10].meaning, /끊고/)
assert.match(blockFile(blockRun(4)).lines[14].meaning, /끊어/)
assert.match(blockFile(blockRun(3)).lines[5].meaning, /생략/)
assert.match(attentionFile(attention(true, true, 2)).lines[8].meaning, /버리고/)
assert.match(maskFile(maskRun(2, true, false)).lines[6].meaning, /복사/)
assert.match(cleanFiles(clean(false, false), 4)[1].lines[9].meaning, /False/)
const b = await chromium.launch()
try {
  for (const width of [320, 1360]) {
    const ctx = await b.newContext({ viewport: { width, height: 880 }, reducedMotion: 'reduce' })
    const p = await ctx.newPage()
    p.setDefaultTimeout(4500)
    await p.route('https://**', (r) => r.abort())
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    const seen = new Map()
    const group = p.locator('.j-source-lines')
    const rows = group.locator('.j-source-line')
    const note = group.locator('.j-line-note')
    let syntax = 0
    async function audit() {
      await group.waitFor()
      const file = (await group.getAttribute('aria-label')).split(' ')[0]
      const count = await rows.count()
      const isRules = file.endsWith('_rules.py')
      const linked = file.endsWith('.py') && !isRules
      const largest = seen.get(file) ?? 0
      seen.set(file, Math.max(largest, count))
      if (linked) checkLinks(file, count)
      if (largest === count) return
      for (let i = 0; i < count; i++) {
        await rows.nth(i).press('Enter')
        assert.equal(await note.locator('strong').first().innerText(), i + 1 + '행', file)
        assert((await note.locator('code').innerText()).trim(), file)
        assert((await note.locator('.code-context').innerText()).length > 10, file + ' ' + i)
        if (isRules) assert((await note.locator('.code-contrast').innerText()).includes('→'))
        assert.doesNotMatch(await note.innerText(), /undefined|NaN|\[object Object\]/, file)
        if (await note.locator('summary').count()) {
          await note.locator('summary').press('Enter')
          assert((await note.locator('details p').first().innerText()).length > 12)
          syntax++
        }
        if (linked) {
          const target = readingFor({ name: file, lines: Array(count) }).links[i][0]
          await note.locator('.code-jump').press('Enter')
          assert.equal(await note.locator('strong').first().innerText(), target + '행')
          assert(await rows.nth(target - 1).evaluate((el) => el === document.activeElement), file)
        }
        assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), file)
        await p.keyboard.press('Escape')
        assert.equal(await note.count(), 0, file)
      }
      if (linked) {
        for (const btn of await p.locator('.code-map button').all()) {
          await btn.press('Enter')
          assert.equal(await btn.getAttribute('aria-pressed'), 'true')
          if (
            width === 320 &&
            ['train.py', 'cache_trace.py'].includes(file) &&
            (await btn.innerText()).startsWith('1행')
          ) {
            const report = await new AxeBuilder({ page: p })
              .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
              .analyze()
            assert.deepEqual(
              report.violations.map((r) => [r.id, r.nodes.map((n) => n.target)]),
              [],
            )
          }
          await p.keyboard.press('Escape')
        }
      }
    }
    const go = async (route) => {
      await p.goto(base + '/#lab/' + route)
      await p.waitForFunction(
        (r) =>
          location.hash === '#lab/' + r &&
          document.querySelector('main h1') &&
          !document.body.innerText.includes('불러오는 중'),
        route,
      )
    }
    const press = async (name) => p.getByRole('button', { name }).first().press('Enter')
    for (const route of routes) {
      if (
        !route.endsWith('-code') &&
        !route.endsWith('-trace') &&
        !['report', 'predict', 'bigram', 'compare', 'unseen'].includes(route)
      )
        continue
      await go(route)
      await audit()
      if (route === 'report') {
        await press('반복과 출처 검사 적용하기')
        await audit()
      }
      if (route === 'predict') {
        await press('vocab.py')
        await audit()
        await press('미등록 처리와 복원')
        await audit()
      }
      if (route === 'compare') {
        await press('바나나 문장 2줄')
        await audit()
      }
      if (route === 'unseen') {
        await press('백오프 코드 적용')
        await audit()
      }
      if (route === 'evaluation-code') {
        await press('history.txt')
        await audit()
        await press('valid.txt')
        await audit()
      }
      if (route === 'clean-code') {
        await press('notes.jsonl')
        await audit()
        await press('clean.py')
        await audit()
      }
    }
    assert.deepEqual(errors, [])
    console.log(
      width,
      seen.size,
      'files',
      [...seen.values()].reduce((a, b) => a + b, 0),
      'lines',
      syntax,
      'syntax checks',
    )
    assert.equal(seen.size, 49)
    await ctx.close()
  }
} finally {
  await b.close()
}
