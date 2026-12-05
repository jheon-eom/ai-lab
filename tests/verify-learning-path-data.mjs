import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { learningPaths, nextInPath, pathProgress } from '../src/learning/paths.ts'
import { recallPrompts } from '../src/learning/recall.ts'

const registry = readFileSync(new URL('../src/chapters/index.ts', import.meta.url), 'utf8')
const chapterIds = [...registry.matchAll(/^    id: '([^']+)',/gm)].map(match => match[1])
const allIds = new Set(chapterIds)
const quizIds = new Set(chapterIds.filter(id => id !== 'intro'))
assert.deepEqual(new Set(Object.keys(recallPrompts)), quizIds, 'Every assessed chapter needs a concrete recall task')
for (const [id, prompt] of Object.entries(recallPrompts)) {
  assert.equal(prompt.criteria.length, 2, `${id}: keep self-assessment focused`)
  for (const related of prompt.related) {
    assert.ok(allIds.has(related), `${id}: invalid review target ${related}`)
    assert.notEqual(id, related)
  }
}
for (const path of learningPaths) {
  assert.equal(new Set(path.chapters).size, path.chapters.length)
  for (const id of path.chapters) assert.ok(allIds.has(id), `${path.id}: invalid chapter ${id}`)
  assert.equal(nextInPath(path, 'unknown'), undefined, 'Unknown chapter must not jump to start')
  assert.equal(nextInPath(path, path.chapters.at(-1)), undefined, 'Final chapter must not wrap around')
  for (const [index, id] of path.chapters.entries()) assert.equal(nextInPath(path, id), path.chapters[index + 1])
  assert.equal(pathProgress(path, allIds, quizIds).passed, pathProgress(path, allIds, quizIds).total)
  assert.equal(pathProgress(path, new Set(['unknown', 'intro']), quizIds).passed, 0, 'Visits are not quiz credit')
}
assert.equal(pathProgress(learningPaths[0], allIds, quizIds).total, learningPaths[0].chapters.length - 1)
console.log(`PASS: 30 recall tasks, valid review links, ${learningPaths.length} continuous paths, boundary navigation, quiz-only progress`)
