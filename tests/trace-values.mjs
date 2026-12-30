import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { execFileSync } from 'node:child_process'
const v = await createServer({
  server: { middlewareMode: true, hmr: false },
  cacheDir: 'node_modules/.vite-trace-check',
  optimizeDeps: { noDiscovery: true },
})
const samples = []
try {
  const { experiments } = await v.ssrLoadModule('/src/journey/traces/index.ts')
  const { workshops } = await v.ssrLoadModule('/src/journey/workshops.ts')
  for (const lab of workshops) {
    const exp = experiments[lab.id]
    assert(lab.trials[exp.feature])
    const outcomes = new Set()
    const normal = exp.run({ method: 1, variant: 0, setting: 0, fixed: true })
    const known = {
      generate: [[200, 350, 600, 900], 'E42 · 점검 · 복구', 2],
      chat: [[0, 0, 0, 0, 1, 1], 0.3],
      spec: [[1, 1, 0, 0, 0], 0],
      cache: [200, 100],
      rag: [['P7', 'P2'], 0, 1],
      serve: [[120, 30, 150, 150, 270, 180, 300, 300, 420, 330], 420, 0],
      tools: [[25, 21, 18, 16, 12, 8], 100, 'ABCDE'],
      harness: [200, '검증 완료', 1],
      deploy: [[1, 1], 0, 2, 24],
    }
    if (lab.id === 'sequence') {
      const { corpus, encode } = await v.ssrLoadModule('/src/journey/bpeData.ts')
      const n = corpus.reduce((total, doc) => total + encode(doc).length - 1, 0)
      assert.deepEqual(normal.result, [n, n, n])
    } else assert.deepEqual(normal.result, known[lab.id], lab.id)
    for (const method of [0, 1])
      for (const variant of [0, 1, 2])
        for (const setting of [0, 1, 2])
          for (const fixed of [false, true]) {
            const input = { method, variant, setting, fixed }
            const run = exp.run(input)
            assert(run.frames.length >= 2)
            const plot = run.plot
            if (plot?.type === 'bars') assert.equal(plot.amounts.length, run.frames.length)
            if (plot?.type === 'checks') assert.equal(plot.values.length, run.frames.length)
            if (plot?.type === 'time')
              assert(plot.intervals.every(([start, end]) => start >= 0 && start <= end))
            assert(
              run.frames.every(
                (f) => f.line >= 1 && f.line <= run.lines.length && f.cells.length === exp.columns.length,
              ),
            )
            assert(run.lines.every((l) => l.text.trim() && l.meaning.trim() && l.example.length))
            assert(!/NaN|undefined|Infinity/.test(JSON.stringify(run)))
            samples.push({
              name: lab.id,
              input,
              source: run.lines.map((l) => l.text).join('\n'),
              expected: run.result,
            })
            outcomes.add(run.pass)
            if (method === 1 && variant === 0 && setting === 0 && fixed) assert.equal(run.pass, true, lab.id)
            if (method === 0 && variant === 0 && setting === 0 && !fixed)
              assert.equal(run.pass, false, lab.id)
          }
    assert.equal(outcomes.size, 2, lab.id)
  }
} finally {
  await v.close()
}
assert.equal(samples.length, 360)
// Developer-only parity check of the project's own lesson snippets. The browser never executes Python.
const actual = JSON.parse(
  execFileSync(
    'python3',
    [
      '-I',
      '-c',
      `
import json,sys
results=[]
for item in json.load(sys.stdin):
    env={}
    exec(compile(item['source'],item['name']+'.py','exec'),env)
    results.append(env['result'])
print(json.dumps(results))
`,
    ],
    { input: JSON.stringify(samples), encoding: 'utf8' },
  ),
)
for (const [i, { name, input, expected }] of samples.entries())
  assert.deepEqual(actual[i], expected, name + JSON.stringify(input))
console.log(samples.length, 'Python traces and UI results agree')
