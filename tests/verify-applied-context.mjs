// Pure-logic regression checks for the Applied LLM curriculum context engine (W2 · C3).
//
// Approach mirrors verify-applied-engine.mjs: no bundler in this test. We parse the
// TypeScript fixtures as text (they are plain literals), then reimplement the tiny
// context engine functions in JS to verify behavior against known scenarios.
//
// Covered spec §10 requirements:
//   - restricted 문서는 검색 결과에 노출되지 않고 blockedByPermission으로만 반환된다.
//   - 예산 초과 시 자동으로 잘라내지 않고 excluded 목록으로 표시된다.
//   - 인용 마커 중 원문에 없는 스팬은 missing-span 상태로 잡힌다.
//   - 6개 시나리오 각각이 fixture에 정확히 한 번씩 등장한다.

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ctxSrc = readFileSync(
  resolve(__dirname, '../src/labs/applied/fixtures/context.ts'),
  'utf-8',
)
const docsSrc = readFileSync(
  resolve(__dirname, '../src/labs/applied/fixtures/docs.ts'),
  'utf-8',
)

let failed = 0
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  · ' + detail : ''}`)
  if (!ok) failed++
}

// ── docs.ts에서 id · charBudget · body · accessGroup · title 추출 ────────
function parseDocs(src) {
  const docs = []
  const blockRe = /\{\s*id:\s*'([^']+)',\s*version:\s*(\d+),\s*title:\s*'([^']+)',\s*body:\s*\[([\s\S]*?)\]\.join\('\\n'\),\s*source:\s*'[^']+',\s*updatedAt:\s*'[^']+',\s*accessGroup:\s*'([^']+)',\s*status:\s*'[^']+',\s*charBudget:\s*(\d+),\s*\}/g
  let m
  while ((m = blockRe.exec(src)) !== null) {
    const [, id, version, title, bodyArrayText, accessGroup, charBudget] = m
    const lines = Array.from(bodyArrayText.matchAll(/'((?:[^'\\]|\\.)*)'/g)).map((mm) =>
      mm[1].replace(/\\'/g, "'").replace(/\\n/g, '\n'),
    )
    docs.push({
      id,
      version: Number(version),
      title,
      body: lines.join('\n'),
      accessGroup,
      charBudget: Number(charBudget),
    })
  }
  return docs
}
const docs = parseDocs(docsSrc)
const docsById = Object.fromEntries(docs.map((d) => [d.id, d]))
check('docs fixture 파싱 성공 (7개)', docs.length === 7, `count=${docs.length}`)

// ── context.ts에서 6개 쿼리 · 시나리오 · keywords · expectedDocIds · response 추출 ────
function parseQueries(src) {
  const queries = []
  const blockRe = /\{\s*id:\s*'([^']+)',\s*userInput:\s*'([^']+)',\s*keywords:\s*\[([^\]]*)\],\s*scenario:\s*'([^']+)',\s*expectedDocIds:\s*\[([^\]]*)\],\s*scenarioNote:\s*'([^']*)',\s*prewrittenResponse:\s*\[([\s\S]*?)\]\.join\('\\n'\),\s*responseNote:\s*'([^']*)',\s*\}/g
  let m
  while ((m = blockRe.exec(src)) !== null) {
    const [, id, userInput, keywordsRaw, scenario, expectedRaw, , responseRaw] = m
    const keywords = Array.from(keywordsRaw.matchAll(/'([^']+)'/g)).map((mm) => mm[1])
    const expectedDocIds = Array.from(expectedRaw.matchAll(/'([^']+)'/g)).map((mm) => mm[1])
    const lines = Array.from(responseRaw.matchAll(/'((?:[^'\\]|\\.)*)'/g)).map((mm) =>
      mm[1].replace(/\\'/g, "'"),
    )
    queries.push({
      id,
      userInput,
      keywords,
      scenario,
      expectedDocIds,
      response: lines.join('\n'),
    })
  }
  return queries
}
const queries = parseQueries(ctxSrc)
check('context 쿼리 6개 파싱', queries.length === 6, `count=${queries.length}`)

// ── 6개 시나리오 각각이 정확히 한 번 등장 ─────────────────
const SCENARIOS = ['success', 'miss', 'conflict', 'wrong-claim', 'permission-block', 'budget-overflow']
const scenarioCounts = SCENARIOS.map((s) => ({
  s,
  n: queries.filter((q) => q.scenario === s).length,
}))
const allOnce = scenarioCounts.every((r) => r.n === 1)
check('6 시나리오가 각각 1건', allOnce, JSON.stringify(scenarioCounts))

// ── 검색 함수 재구현 (권한 필터 + 부분 문자열 매칭) ────────
function runKeywordSearch(keywords, docsList, userGroups) {
  const normalized = keywords.map((k) => k.trim().toLowerCase()).filter(Boolean)
  const hits = []
  const blocked = []
  for (const d of docsList) {
    if (!userGroups.includes(d.accessGroup)) {
      blocked.push({ docId: d.id, title: d.title })
      continue
    }
    const haystack = `${d.title}\n${d.body}`.toLowerCase()
    const matched = normalized.filter((k) => haystack.indexOf(k) >= 0)
    if (matched.length === 0) continue
    hits.push({ docId: d.id, score: matched.length, matchedKeywords: matched })
  }
  hits.sort((a, b) => b.score - a.score)
  return { hits, blockedByPermission: blocked }
}

// permission-block 시나리오 확인: viewer(alice)로 검색 시 온콜 문서가 blocked에 나와야 한다.
const permBlockQ = queries.find((q) => q.scenario === 'permission-block')
const resPerm = runKeywordSearch(permBlockQ.keywords, docs, ['team'])
const blockedIds = resPerm.blockedByPermission.map((b) => b.docId)
check(
  'permission-block · restricted 온콜 문서는 blockedByPermission에만 등장',
  blockedIds.includes('doc-oncall-runbook') && !resPerm.hits.some((h) => h.docId === 'doc-oncall-runbook'),
  `blocked=${blockedIds.join(',')}, hits=${resPerm.hits.map((h) => h.docId).join(',')}`,
)

// editor(bob)는 restricted 접근 가능. team만 갖고 있어도 restricted 미포함이므로 여전히 blocked.
// 명세 상 editor 사용자도 groups=['team']이라 온콜은 접근 불가로 유지됨.
// 접근 그룹을 ['team','restricted']로 확장하면 blocked에서 사라지고 hit에 등장.
const resPermElevated = runKeywordSearch(permBlockQ.keywords, docs, ['team', 'restricted'])
check(
  'permission-block · restricted 그룹을 가진 사용자는 hits에 온콜 등장',
  resPermElevated.hits.some((h) => h.docId === 'doc-oncall-runbook') &&
    !resPermElevated.blockedByPermission.some((b) => b.docId === 'doc-oncall-runbook'),
  `hits=${resPermElevated.hits.map((h) => h.docId).join(',')}`,
)

// success 시나리오: 예상 문서가 상위(score > 0)에 등장
const successQ = queries.find((q) => q.scenario === 'success')
const resSuccess = runKeywordSearch(successQ.keywords, docs, ['team'])
const topDocs = resSuccess.hits.map((h) => h.docId)
check(
  'success · 예상 문서가 검색 hits에 포함',
  successQ.expectedDocIds.every((id) => topDocs.includes(id)),
  `expected=${successQ.expectedDocIds.join(',')}, hits=${topDocs.join(',')}`,
)

// miss 시나리오: expectedDocIds가 비어 있고, 검색이 문서를 물어와도 예상은 없다.
const missQ = queries.find((q) => q.scenario === 'miss')
check(
  'miss · expectedDocIds가 빈 배열',
  missQ.expectedDocIds.length === 0,
  `expected=${missQ.expectedDocIds.join(',')}`,
)

// ── 예산 패킹 재구현 · 초과 시 excluded ─────────────────────
function packWithinBudget(candidateIds, budgetChars, byId) {
  const included = []
  const excluded = []
  let used = 0
  for (const id of candidateIds) {
    const d = byId[id]
    if (!d) continue
    if (used + d.charBudget <= budgetChars) {
      included.push({ docId: id, chars: d.charBudget })
      used += d.charBudget
    } else {
      excluded.push({ docId: id, chars: d.charBudget, reason: 'over-budget' })
    }
  }
  return { included, excluded, usedChars: used, budgetChars, overBudget: excluded.length > 0 }
}

// budget-overflow: 4 문서 합 > 800, budget=800일 때 하나 이상 제외
const overflowQ = queries.find((q) => q.scenario === 'budget-overflow')
const totalChars = overflowQ.expectedDocIds.reduce((s, id) => s + (docsById[id]?.charBudget ?? 0), 0)
check(
  'budget-overflow · 예상 문서 문자 합 > 800',
  totalChars > 800,
  `totalChars=${totalChars}`,
)
const pack800 = packWithinBudget(overflowQ.expectedDocIds, 800, docsById)
check(
  'budget-overflow · budget=800에서 하나 이상 excluded',
  pack800.overBudget && pack800.excluded.length >= 1,
  `included=${pack800.included.length}, excluded=${pack800.excluded.length}`,
)
const pack400 = packWithinBudget(overflowQ.expectedDocIds, 400, docsById)
check(
  'budget-overflow · budget=400은 최대 한 문서만 포함',
  pack400.included.length === 1,
  `included=${pack400.included.map((i) => i.docId).join(',')}`,
)

// 빈 예산 · 빈 후보 · 빈 반환
const packEmpty = packWithinBudget([], 800, docsById)
check(
  '빈 후보 → included=0, excluded=0, overBudget=false',
  packEmpty.included.length === 0 && packEmpty.excluded.length === 0 && !packEmpty.overBudget,
)

// 예산 0 · 후보 있음 → 모두 excluded
const pack0 = packWithinBudget(['doc-standup-2026-09-10'], 0, docsById)
check(
  '예산 0 · 후보 존재 → 전부 excluded',
  pack0.included.length === 0 && pack0.excluded.length === 1 && pack0.overBudget,
)

// ── 인용 해석 재구현 ────────────────────────────────────
const CITATION_RE = /\[\[([^\]#]+)(?:#([^\]]+))?\]\]/g
function resolveCitations(text, selectedIds, byId, blocked = []) {
  const selectedSet = new Set(selectedIds)
  const blockedSet = new Set(blocked.map((b) => b.docId ?? b))
  const refs = []
  for (const m of text.matchAll(CITATION_RE)) {
    const [raw, docId, span] = m
    const d = byId[docId]
    if (!d) {
      refs.push({ raw, docId, span, status: 'unknown-doc' })
      continue
    }
    if (blockedSet.has(docId)) {
      refs.push({ raw, docId, span, status: 'permission-blocked' })
      continue
    }
    if (!selectedSet.has(docId)) {
      refs.push({ raw, docId, span, status: 'not-selected' })
      continue
    }
    if (span && d.body.indexOf(span) < 0) {
      refs.push({ raw, docId, span, status: 'missing-span' })
      continue
    }
    refs.push({ raw, docId, span, status: 'grounded' })
  }
  return refs
}

// success 응답을 예상 문서 전부 선택한 상태에서 해석 → 모두 grounded
const successRefs = resolveCitations(successQ.response, successQ.expectedDocIds, docsById)
check(
  'success · 모든 인용이 grounded (스팬 존재 · 선택됨)',
  successRefs.length >= 1 && successRefs.every((r) => r.status === 'grounded'),
  successRefs.map((r) => `${r.docId}=${r.status}`).join(','),
)

// wrong-claim: 응답에 두 인용. 하나는 grounded, 하나는 missing-span.
const wrongQ = queries.find((q) => q.scenario === 'wrong-claim')
const wrongRefs = resolveCitations(wrongQ.response, wrongQ.expectedDocIds, docsById)
const grounded = wrongRefs.filter((r) => r.status === 'grounded').length
const missingSpan = wrongRefs.filter((r) => r.status === 'missing-span').length
check(
  'wrong-claim · 응답에 missing-span 인용이 최소 1건 (자료에 없는 문장)',
  missingSpan >= 1,
  `refs=${wrongRefs.map((r) => `${r.docId}#${(r.span ?? '').slice(0, 20)}=${r.status}`).join(' | ')}`,
)
check('wrong-claim · 최소 1건은 grounded (진짜 근거)', grounded >= 1)

// conflict: 두 문서(v1 폐기 · v2 현행) 모두 선택 → grounded
const conflictQ = queries.find((q) => q.scenario === 'conflict')
const conflictRefs = resolveCitations(conflictQ.response, conflictQ.expectedDocIds, docsById)
check(
  'conflict · 모든 인용이 grounded (v1 · v2 함께 선택)',
  conflictRefs.length >= 1 && conflictRefs.every((r) => r.status === 'grounded'),
  conflictRefs.map((r) => `${r.docId}=${r.status}`).join(','),
)

// 선택에서 v1을 빼면 not-selected로 변경 (학습자가 폐기 문서를 뺐을 때)
const conflictWithoutV1 = resolveCitations(
  conflictQ.response,
  conflictQ.expectedDocIds.filter((id) => id !== 'doc-code-review-guide-v1'),
  docsById,
)
check(
  'conflict · v1 선택 해제 시 해당 인용이 not-selected',
  conflictWithoutV1.some((r) => r.docId === 'doc-code-review-guide-v1' && r.status === 'not-selected'),
  conflictWithoutV1.map((r) => `${r.docId}=${r.status}`).join(','),
)

// permission-block 시나리오는 응답에 인용 마커가 없어야 정답이다.
const permCites = Array.from(permBlockQ.response.matchAll(CITATION_RE))
check(
  'permission-block · 사전 작성 응답에 인용 마커 없음(제한 문서를 근거로 삼지 않음)',
  permCites.length === 0,
  `citationCount=${permCites.length}`,
)

// miss 시나리오도 인용 없이 "자료 부족" 응답
const missCites = Array.from(missQ.response.matchAll(CITATION_RE))
check(
  'miss · 사전 작성 응답에 인용 마커 없음(자료 없음을 인정)',
  missCites.length === 0,
  `citationCount=${missCites.length}`,
)

// budget-overflow: 응답 인용이 4개 모두 원문에 존재
const overflowRefs = resolveCitations(overflowQ.response, overflowQ.expectedDocIds, docsById)
check(
  'budget-overflow · 4개 인용이 모두 grounded',
  overflowRefs.length === 4 && overflowRefs.every((r) => r.status === 'grounded'),
  overflowRefs.map((r) => `${r.docId}=${r.status}`).join(','),
)

// budget-overflow: 예산으로 마지막 문서를 뺀 상태에서 해석하면 not-selected로 표시된다.
const overflowSelectionMinusLast = overflowQ.expectedDocIds.slice(0, -1)
const overflowRefsMinusLast = resolveCitations(overflowQ.response, overflowSelectionMinusLast, docsById)
check(
  'budget-overflow · 마지막 문서 제외 시 해당 인용이 not-selected',
  overflowRefsMinusLast.some(
    (r) => r.docId === overflowQ.expectedDocIds.at(-1) && r.status === 'not-selected',
  ),
)

// permission-block 시나리오에서 만약 응답이 restricted 문서를 인용했다면 permission-blocked로 잡혀야 한다.
// 시뮬레이션: 응답 텍스트 자체에 마커가 없으니 인위적 테스트로 별도 문자열로 검증.
const forgedText = '온콜은 [[doc-oncall-runbook#viewer 권한 사용자]]이다.'
const forgedRefs = resolveCitations(forgedText, [], docsById, [{ docId: 'doc-oncall-runbook' }])
check(
  'permission-blocked · 인용이 있어도 blockedByPermission이면 상태 = permission-blocked',
  forgedRefs.length === 1 && forgedRefs[0].status === 'permission-blocked',
  JSON.stringify(forgedRefs[0]),
)

// unknown-doc: 존재하지 않는 문서 id
const unknownRefs = resolveCitations('[[doc-does-not-exist]]', [], docsById)
check(
  'unknown-doc · fixtures에 없는 문서 id는 status=unknown-doc',
  unknownRefs.length === 1 && unknownRefs[0].status === 'unknown-doc',
  JSON.stringify(unknownRefs[0]),
)

// ── tokenizeResponse: 텍스트/인용 분리 순서 유지 ─────────
function tokenizeResponse(text) {
  const tokens = []
  let cursor = 0
  const re = /\[\[([^\]#]+)(?:#([^\]]+))?\]\]/g
  let m
  while ((m = re.exec(text)) !== null) {
    if (m.index > cursor) tokens.push({ kind: 'text', text: text.slice(cursor, m.index) })
    tokens.push({ kind: 'citation', docId: m[1], span: m[2] })
    cursor = m.index + m[0].length
  }
  if (cursor < text.length) tokens.push({ kind: 'text', text: text.slice(cursor) })
  return tokens
}
const toks = tokenizeResponse('앞 [[a#x]] 중간 [[b]] 뒤')
check(
  'tokenizeResponse · text/citation 순서 유지',
  toks.length === 5 &&
    toks[0].kind === 'text' &&
    toks[1].kind === 'citation' && toks[1].docId === 'a' && toks[1].span === 'x' &&
    toks[2].kind === 'text' &&
    toks[3].kind === 'citation' && toks[3].docId === 'b' && toks[3].span === undefined &&
    toks[4].kind === 'text',
  JSON.stringify(toks),
)

console.log(`\n${failed === 0 ? 'ALL PASS' : `${failed} FAILED`}`)
process.exit(failed === 0 ? 0 : 1)
