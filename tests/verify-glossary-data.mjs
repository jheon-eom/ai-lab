// 정적 데이터 무결성 검사. tsx/ts를 파싱하지 않고 소스 텍스트를 정규식으로 훑어
// 용어 id 중복, related/learnIn 참조 유효성, 챕터 참조 유효성을 확인한다.
// 새 의존성 없이 Node로 즉시 실행 가능.

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const dataSrc = readFileSync(resolve(__dirname, '../src/glossary/data.ts'), 'utf-8')
const chapterSrc = readFileSync(resolve(__dirname, '../src/chapters/index.ts'), 'utf-8')

const results = []
let failed = 0
const check = (name, ok, detail = '') => {
  results.push({ name, ok, detail })
  if (!ok) failed++
}

// ── 챕터 id 목록 (chapters/index.ts) ────────────────────────────
const chapterIds = new Set(
  Array.from(chapterSrc.matchAll(/id:\s*'([a-z0-9-]+)'/g)).map((m) => m[1]),
)
check(
  'chapters/index.ts에서 챕터 id를 파싱',
  chapterIds.size >= 15,
  `id count=${chapterIds.size}`,
)

// ── glossary 파싱 ──────────────────────────────────────────────
// 각 term 객체를 얕게 파싱. 완벽한 파서가 아니라 필드 존재/참조를 확인할 정도.
const termBlocks = dataSrc
  .split(/\{\s*id:\s*'/)
  .slice(1)
  .map((block) => '{id:\'' + block.slice(0, block.indexOf('\n  },') + 4))

const terms = termBlocks.map((block) => {
  const id = block.match(/id:\s*'([^']+)'/)?.[1]
  const category = block.match(/category:\s*'([^']+)'/)?.[1]
  const ko = block.match(/ko:\s*'([^']+)'/)?.[1]
  const related = Array.from(block.matchAll(/'([a-z0-9-]+)'/g))
    .map((m) => m[1])
  // learnIn 참조에서 chapterId 추출
  const learnBlock = block.match(/learnIn:\s*\[([\s\S]*?)\]/)?.[1] ?? ''
  const learnChapterIds = Array.from(learnBlock.matchAll(/chapterId:\s*'([a-z0-9-]+)'/g)).map((m) => m[1])
  const learnStringIds = Array.from(learnBlock.matchAll(/^\s*'([a-z0-9-]+)'/gm)).map((m) => m[1])
  return { id, category, ko, relatedRefs: related, learnRefs: [...learnChapterIds, ...learnStringIds] }
})

check('용어 개수 ≥ 32 (명세 최소 범위)', terms.length >= 32, `count=${terms.length}`)

// id 중복
const ids = terms.map((t) => t.id)
const dupIds = ids.filter((id, i) => ids.indexOf(id) !== i)
check('용어 id 중복 없음', dupIds.length === 0, dupIds.length ? `dup=${dupIds.join(',')}` : '')

// 각 term에 category, ko 존재
const missing = terms.filter((t) => !t.category || !t.ko || !t.id)
check('모든 용어에 id/ko/category 존재', missing.length === 0, missing.map((m) => m.id).join(','))

// category 값은 5개 중 하나
const cats = new Set(terms.map((t) => t.category))
const validCats = new Set(['math', 'nn', 'llm', 'applied', 'hw'])
const badCats = [...cats].filter((c) => !validCats.has(c))
check('category 값이 모두 유효 (math/nn/llm/applied/hw)', badCats.length === 0, `bad=${badCats.join(',')}`)

// 명세에 명시된 필수 id 존재 확인
const required = [
  'vector', 'matrix', 'dim', 'tensor', 'dot-product', 'transpose',
  'weight', 'bias', 'parameter', 'activation-fn', 'activation',
  'loss', 'gradient', 'lr', 'backprop', 'training', 'inference',
  'token', 'embedding', 'attention', 'qkv', 'logits', 'softmax', 'temperature',
  'context', 'batch', 'bandwidth', 'latency', 'kv-cache', 'quantization',
  'prefill', 'decode', 'rope',
]
const idSet = new Set(ids)
const missingIds = required.filter((r) => !idSet.has(r))
check(
  '명세 최소 범위 32개 용어가 모두 존재',
  missingIds.length === 0,
  missingIds.length ? `없음: ${missingIds.join(',')}` : '',
)

// related 참조: 각 term의 related 배열을 정확히 추출해 idSet과 대조.
const relatedIssues = []
for (const block of termBlocks) {
  const id = block.match(/id:\s*'([^']+)'/)?.[1]
  const rel = block.match(/related:\s*\[([\s\S]*?)\]/)
  if (!rel) continue
  const refs = Array.from(rel[1].matchAll(/'([a-z0-9-]+)'/g)).map((m) => m[1])
  for (const r of refs) {
    if (!idSet.has(r)) relatedIssues.push(`${id} → ${r}`)
  }
}
check(
  'related 참조가 모두 유효한 용어 id',
  relatedIssues.length === 0,
  relatedIssues.length ? `문제: ${relatedIssues.join(', ')}` : '',
)

// learnIn 참조는 모두 실제 챕터 id
const learnIssues = []
for (const t of terms) {
  for (const r of t.learnRefs) {
    if (!chapterIds.has(r)) learnIssues.push(`${t.id} → ${r}`)
  }
}
check(
  'learnIn 챕터 참조가 모두 실제 챕터 id',
  learnIssues.length === 0,
  learnIssues.length ? `문제: ${learnIssues.join(', ')}` : '',
)

// chapterContext 키의 챕터 id도 유효해야 함
const ctxKeys = Array.from(dataSrc.matchAll(/'([a-z0-9-]+):([a-z0-9-]+)'/g)).map((m) => [m[1], m[2]])
const ctxIssues = ctxKeys.filter(([chap, term]) => !chapterIds.has(chap) || !idSet.has(term))
check(
  'chapterContext 키의 챕터·용어 id가 모두 유효',
  ctxIssues.length === 0,
  ctxIssues.length ? ctxIssues.map((x) => x.join(':')).join(', ') : `keys=${ctxKeys.length}`,
)

// ── 결과 리포트 ──────────────────────────────────────────────
console.log('\n=== Glossary data integrity ===')
for (const r of results) {
  const badge = r.ok ? 'PASS' : 'FAIL'
  console.log(`${badge}  ${r.name}${r.detail ? '  · ' + r.detail : ''}`)
}
console.log(`\n${results.length - failed}/${results.length} passed`)
process.exit(failed === 0 ? 0 : 1)
