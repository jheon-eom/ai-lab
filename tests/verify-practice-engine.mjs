import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  rankingMetrics,
  reciprocalRankFusion,
  estimateBudget,
  percentile,
  completionTime,
  normalizeKorean,
  documentTotal,
} from '../src/labs/practice/engine.ts'
import { searchDocs, keywordRanking, semanticRanking } from '../src/labs/practice/scenarios.ts'
import { practiceLessons } from '../src/chapters/practical-content.ts'
assert.deepEqual(rankingMetrics(['a', 'a', 'b', 'c'], ['a', 'c'], 2), {
  top: ['a', 'b'],
  hits: 1,
  precision: 0.5,
  recall: 0.5,
  reciprocalRank: 1,
})
assert.equal(rankingMetrics(['x', 'a'], ['a'], 1).reciprocalRank, 0)
assert.equal(rankingMetrics(['a'], ['a'], 3).precision, 1 / 3)
const permitted = new Set(searchDocs.filter((d) => d.allowed && d.current).map((d) => d.id))
const rank = reciprocalRankFusion([
  keywordRanking.filter((id) => permitted.has(id)),
  semanticRanking.filter((id) => permitted.has(id)),
])
assert.equal(rank.includes('f'), false)
assert.equal(rank.includes('b'), false)
assert.equal(rankingMetrics(rank, ['a', 'c', 'd'], 3).recall, 2 / 3)
assert.equal(rankingMetrics(rank, ['a', 'c', 'd'], 4).recall, 1)
const base = {
  requests: 10000,
  inputTokens: 2000,
  outputTokens: 400,
  inputRate: 2000,
  outputRate: 8000,
  cachedRate: 500,
  cachedFraction: 0,
  retryFraction: 0,
}
assert.equal(estimateBudget(base).monthly, 72000)
assert.equal(estimateBudget({ ...base, cachedFraction: 0.5 }).monthly, 57000)
assert.equal(estimateBudget({ ...base, cachedFraction: 0.5, retryFraction: 0.1 }).monthly, 62700)
assert.equal(estimateBudget({ ...base, requests: 0 }).monthly, 0)
assert.equal(percentile([...Array(18).fill(1), 8, 12], 0.95), 8)
assert.equal(percentile([], 0.95), 0)
assert.equal(completionTime(600, 400, 50), 8.58)
assert.equal(documentTotal('천원', [120, 35, 40]), 195000)
assert.equal(documentTotal('원', [120, 35, 40]), 195)
assert.equal(documentTotal('천원', [120, 350, 40]), 510000)
assert.equal(normalizeKorean('한글'.normalize('NFD')), '한글')
const registry = readFileSync(new URL('../src/chapters/index.ts', import.meta.url), 'utf8')
const glossary = readFileSync(new URL('../src/glossary/data.ts', import.meta.url), 'utf8')
assert.equal(Object.keys(practiceLessons).length, 5)
for (const [id, lesson] of Object.entries(practiceLessons)) {
  assert.ok(registry.includes(`id: '${id}'`))
  assert.ok(lesson.sections.length >= 4)
  assert.equal(lesson.questions.length, 3)
  const anchors = new Set(lesson.sections.map((s) => s.id))
  for (const q of lesson.questions) {
    assert.ok(q.answer >= 0 && q.answer < q.options.length)
    assert.ok(anchors.has(q.review.href))
  }
  for (const term of lesson.terms)
    assert.ok(glossary.includes(`id: '${term}'`), `Unknown term ${term}`)
  for (const prior of lesson.prereqs)
    assert.ok(registry.includes(`id: '${prior}'`), `Unknown prerequisite ${prior}`)
  for (const source of lesson.sources) assert.ok(source.url.startsWith('https://'))
}
console.log(
  'PASS ranking, RRF, permissions, cost/cache/retry, P95, latency, units, Korean normalization, 5 lessons and 15 quiz references',
)
