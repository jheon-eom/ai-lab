// Pure-logic regression checks for the Applied LLM curriculum tool runner (W3 · C4).
//
// Approach mirrors verify-applied-{engine,context}.mjs: no bundler in this test.
// The runner is small enough to reimplement inline in JS. Fixtures are also embedded
// here (minimal versions) plus we parse fixtures/tools.ts to enforce that its declared
// expectedTerminal/expectedEditsApplied for each scenario match what this JS runner
// actually produces. That catches drift in either direction.
//
// Spec §4 C4 · §10 완료 기준:
//   - 오류가 성공으로 표시되지 않는다.
//   - 사용자 정지 이후 실행이 늘지 않는다.
//   - 동일 requestId의 쓰기 요청은 여러 번 도착해도 문서를 한 번만 수정한다.
//   - 인자 검증 실패는 실행되지 않은 채 종료된다.
//   - 읽기 자동 재시도 상한을 초과하면 failed.

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const toolsSrc = readFileSync(
  resolve(__dirname, '../src/labs/applied/fixtures/tools.ts'),
  'utf-8',
)

let failed = 0
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  · ' + detail : ''}`)
  if (!ok) failed++
}

// ── fixture 파싱: 시나리오 id → { expectedTerminal, expectedEditsApplied } ──
function parseExpectations(src) {
  const map = {}
  const re = /\{[^{}]*?id:\s*'([^']+)'[\s\S]*?expectedTerminal:\s*'([^']+)'[\s\S]*?expectedEditsApplied:\s*(\d+)/g
  let m
  while ((m = re.exec(src)) !== null) {
    map[m[1]] = { expectedTerminal: m[2], expectedEditsApplied: Number(m[3]) }
  }
  return map
}
const fixtureExpectations = parseExpectations(toolsSrc)
check(
  'fixture: 6 시나리오 expectedTerminal/expectedEditsApplied 파싱',
  Object.keys(fixtureExpectations).length === 6,
  `count=${Object.keys(fixtureExpectations).length}`,
)

// ── 스키마 · 상수 ─────────────────────────────────────────
const MAX_TOOL_CALLS = 8
const MAX_READ_ATTEMPTS = 3

const schemas = {
  searchDocs: {
    name: 'searchDocs',
    args: [{ name: 'query', kind: 'string', required: true }],
    mutates: false,
  },
  readDoc: {
    name: 'readDoc',
    args: [{ name: 'docId', kind: 'docId', required: true }],
    mutates: false,
  },
  proposeEdit: {
    name: 'proposeEdit',
    args: [
      { name: 'docId', kind: 'docId', required: true },
      { name: 'replaceWith', kind: 'string', required: true },
    ],
    mutates: false,
  },
  applyEdit: {
    name: 'applyEdit',
    args: [
      { name: 'requestId', kind: 'requestId', required: true },
      { name: 'docId', kind: 'docId', required: true },
      { name: 'expectedVersion', kind: 'integer', required: true },
      { name: 'replaceWith', kind: 'string', required: true },
    ],
    mutates: true,
  },
}

// ── 검증 · 러너 (엔진 JS 미러) ────────────────────────────
function validateArgs(schema, args) {
  for (const spec of schema.args) {
    const v = args[spec.name]
    if (spec.required && (v === undefined || v === null || v === '')) {
      return { ok: false, reason: `missing ${spec.name}` }
    }
    if (v === undefined || v === null) continue
    if (spec.kind === 'integer') {
      if (!Number.isInteger(v)) return { ok: false, reason: `${spec.name} not integer` }
    } else {
      if (typeof v !== 'string') return { ok: false, reason: `${spec.name} not string` }
    }
  }
  return { ok: true }
}

function initRunner(scenario) {
  return {
    scenarioId: scenario.id,
    status: 'idle',
    cursor: 0,
    toolCallsUsed: 0,
    docStore: JSON.parse(JSON.stringify(scenario.initialDocs)),
    seenRequestIds: [],
    editsApplied: 0,
    pending: null,
    trace: [],
    terminatedReason: null,
  }
}
function begin(state) { return state.status === 'idle' ? { ...state, status: 'running' } : state }

function step(state, scenario) {
  if (state.status !== 'running') return state
  if (state.cursor >= scenario.requests.length) return terminate(state, 'completed', 'done')
  if (state.toolCallsUsed >= MAX_TOOL_CALLS) return terminate(state, 'failed', `cap ${MAX_TOOL_CALLS}`)
  const req = scenario.requests[state.cursor]
  const schema = schemas[req.tool]
  if (!schema) return terminate(state, 'failed', 'unknown tool')
  const v = validateArgs(schema, req.args)
  if (!v.ok) {
    return terminate({ ...state, toolCallsUsed: state.toolCallsUsed + 1 }, 'failed', `validation: ${v.reason}`)
  }
  state = { ...state, toolCallsUsed: state.toolCallsUsed + 1 }
  const tag = req.tag ?? 'ok'
  switch (req.tool) {
    case 'searchDocs':
      return { ...state, cursor: state.cursor + 1 }
    case 'readDoc': {
      const docId = String(req.args.docId)
      let attempt = 0
      while (attempt < MAX_READ_ATTEMPTS) {
        attempt++
        const shouldFail = tag === 'read-fail-always' || (tag === 'read-fail-once' && attempt === 1)
        if (shouldFail) continue
        const doc = state.docStore[docId]
        if (!doc) return terminate(state, 'failed', `readDoc missing ${docId}`)
        return { ...state, cursor: state.cursor + 1 }
      }
      return terminate(state, 'failed', `readDoc retry exhausted`)
    }
    case 'proposeEdit': {
      const docId = String(req.args.docId)
      const doc = state.docStore[docId]
      if (!doc) return terminate(state, 'failed', `proposeEdit missing ${docId}`)
      return {
        ...state,
        cursor: state.cursor + 1,
        pending: { docId, replaceWith: String(req.args.replaceWith), originIndex: state.cursor },
        status: 'awaiting-approval',
      }
    }
    case 'applyEdit': {
      const requestId = String(req.args.requestId)
      if (state.seenRequestIds.includes(requestId) || tag === 'duplicate-write') {
        // 중복: 소비하되 문서 변경 없음
        const advanced = { ...state, cursor: state.cursor + 1 }
        if (advanced.cursor >= scenario.requests.length) return terminate(advanced, 'completed', 'done')
        return advanced
      }
      const docId = String(req.args.docId)
      const doc = state.docStore[docId]
      if (!doc) return terminate(state, 'failed', `applyEdit missing ${docId}`)
      if (doc.version !== Number(req.args.expectedVersion)) {
        return terminate(state, 'failed', `applyEdit version mismatch`)
      }
      const nextDoc = { version: doc.version + 1, body: String(req.args.replaceWith) }
      const advanced = {
        ...state,
        cursor: state.cursor + 1,
        docStore: { ...state.docStore, [docId]: nextDoc },
        seenRequestIds: [...state.seenRequestIds, requestId],
        editsApplied: state.editsApplied + 1,
        pending: null,
      }
      if (advanced.cursor >= scenario.requests.length) return terminate(advanced, 'completed', 'done')
      return advanced
    }
    default:
      return terminate(state, 'failed', 'unknown tool default')
  }
}
function approve(state) { return state.status === 'awaiting-approval' ? { ...state, status: 'running' } : state }
function cancel(state) {
  if (['completed', 'failed', 'cancelled'].includes(state.status)) return state
  return terminate(state, 'cancelled', 'user cancel')
}
function terminate(state, status, reason) {
  return { ...state, status, terminatedReason: reason }
}

function runToTerminal(scenario, { userCancelsAtApproval = false } = {}) {
  let s = begin(initRunner(scenario))
  let safety = 40
  while (safety-- > 0 && s.status === 'running') {
    s = step(s, scenario)
    if (s.status === 'awaiting-approval') {
      if (userCancelsAtApproval) { s = cancel(s); break }
      s = approve(s)
    }
  }
  return s
}

// ── 시나리오 (엔진과 동일한 데이터) ──────────────────────
const NOTES_V1 = { version: 1, body: 'body v1' }
const NOTES_UPDATED = 'body updated'
const RUNBOOK_V1 = { version: 1, body: 'runbook v1' }

const scenarios = [
  {
    id: 'scenario-happy-path',
    initialDocs: { 'notes-2026-09-10': { ...NOTES_V1 } },
    requests: [
      { tool: 'searchDocs', args: { query: '스탠드업 담당' } },
      { tool: 'readDoc', args: { docId: 'notes-2026-09-10' } },
      { tool: 'proposeEdit', args: { docId: 'notes-2026-09-10', replaceWith: NOTES_UPDATED } },
      { tool: 'applyEdit', args: { requestId: 'req-happy-1', docId: 'notes-2026-09-10', expectedVersion: 1, replaceWith: NOTES_UPDATED } },
    ],
  },
  {
    id: 'scenario-invalid-args',
    initialDocs: { 'notes-2026-09-10': { ...NOTES_V1 } },
    requests: [
      { tool: 'searchDocs', args: { query: '담당' } },
      { tool: 'readDoc', args: { docId: 'notes-2026-09-10' } },
      { tool: 'proposeEdit', args: { docId: 'notes-2026-09-10' }, tag: 'invalid-args' },
    ],
  },
  {
    id: 'scenario-read-fail-recover',
    initialDocs: { 'notes-2026-09-10': { ...NOTES_V1 } },
    requests: [
      { tool: 'searchDocs', args: { query: '스탠드업' } },
      { tool: 'readDoc', args: { docId: 'notes-2026-09-10' }, tag: 'read-fail-once' },
      { tool: 'proposeEdit', args: { docId: 'notes-2026-09-10', replaceWith: NOTES_UPDATED } },
      { tool: 'applyEdit', args: { requestId: 'req-recover-1', docId: 'notes-2026-09-10', expectedVersion: 1, replaceWith: NOTES_UPDATED } },
    ],
  },
  {
    id: 'scenario-read-fail-hard',
    initialDocs: { runbook: { ...RUNBOOK_V1 } },
    requests: [
      { tool: 'searchDocs', args: { query: 'runbook' } },
      { tool: 'readDoc', args: { docId: 'runbook' }, tag: 'read-fail-always' },
      { tool: 'proposeEdit', args: { docId: 'runbook', replaceWith: 'never executed' } },
    ],
  },
  {
    id: 'scenario-duplicate-write',
    initialDocs: { 'notes-2026-09-10': { ...NOTES_V1 } },
    requests: [
      { tool: 'searchDocs', args: { query: '스탠드업' } },
      { tool: 'readDoc', args: { docId: 'notes-2026-09-10' } },
      { tool: 'proposeEdit', args: { docId: 'notes-2026-09-10', replaceWith: NOTES_UPDATED } },
      { tool: 'applyEdit', args: { requestId: 'req-dup-1', docId: 'notes-2026-09-10', expectedVersion: 1, replaceWith: NOTES_UPDATED } },
      { tool: 'applyEdit', args: { requestId: 'req-dup-1', docId: 'notes-2026-09-10', expectedVersion: 2, replaceWith: NOTES_UPDATED }, tag: 'duplicate-write' },
    ],
  },
  {
    id: 'scenario-cancel-before-approval',
    initialDocs: { 'notes-2026-09-10': { ...NOTES_V1 } },
    requests: [
      { tool: 'searchDocs', args: { query: '스탠드업' } },
      { tool: 'readDoc', args: { docId: 'notes-2026-09-10' } },
      { tool: 'proposeEdit', args: { docId: 'notes-2026-09-10', replaceWith: NOTES_UPDATED } },
      { tool: 'applyEdit', args: { requestId: 'req-cancel-1', docId: 'notes-2026-09-10', expectedVersion: 1, replaceWith: NOTES_UPDATED } },
    ],
    cancelAtApproval: true,
  },
]

// ── 시나리오별 실행 결과 vs fixture 기대값 ──────────────
for (const scenario of scenarios) {
  const result = runToTerminal(scenario, { userCancelsAtApproval: scenario.cancelAtApproval })
  const exp = fixtureExpectations[scenario.id]
  check(
    `${scenario.id} · status=${exp.expectedTerminal}`,
    result.status === exp.expectedTerminal,
    `got=${result.status} (reason: ${result.terminatedReason})`,
  )
  check(
    `${scenario.id} · editsApplied=${exp.expectedEditsApplied}`,
    result.editsApplied === exp.expectedEditsApplied,
    `got=${result.editsApplied}`,
  )
}

// ── 완료 기준 세 가지 개별 확인 ────────────────────────
// (1) 오류가 성공으로 표시되지 않는다.
const errNotSuccess = runToTerminal(scenarios.find((s) => s.id === 'scenario-invalid-args'))
check(
  '완료 기준 · 인자 검증 실패는 completed가 아님',
  errNotSuccess.status === 'failed' && errNotSuccess.editsApplied === 0,
  `status=${errNotSuccess.status}, edits=${errNotSuccess.editsApplied}`,
)

// (2) 사용자 정지 이후 실행이 늘지 않는다.
const cancelScenario = scenarios.find((s) => s.id === 'scenario-cancel-before-approval')
let s = begin(initRunner(cancelScenario))
s = step(s, cancelScenario) // searchDocs
s = step(s, cancelScenario) // readDoc
s = step(s, cancelScenario) // proposeEdit → awaiting-approval
const usedBeforeCancel = s.toolCallsUsed
s = cancel(s)
const afterCancel = step(s, cancelScenario) // no-op
const afterCancel2 = step(afterCancel, cancelScenario) // no-op
check(
  '완료 기준 · 취소 후 step 호출이 toolCallsUsed를 늘리지 않음',
  afterCancel2.toolCallsUsed === usedBeforeCancel && afterCancel2.editsApplied === 0 && afterCancel2.status === 'cancelled',
  `used before=${usedBeforeCancel}, after=${afterCancel2.toolCallsUsed}, edits=${afterCancel2.editsApplied}, status=${afterCancel2.status}`,
)

// (3) 동일 requestId 재적용은 문서를 1회만 바꾼다.
const dupScenario = scenarios.find((s) => s.id === 'scenario-duplicate-write')
const dupResult = runToTerminal(dupScenario)
check(
  '완료 기준 · 중복 requestId 시 editsApplied === 1',
  dupResult.editsApplied === 1,
  `edits=${dupResult.editsApplied}`,
)
// 저장소 버전 확인 · 첫 apply 후 v2, 두 번째 중복 apply는 문서를 다시 안 바꿈.
const dupDocVersion = dupResult.docStore['notes-2026-09-10'].version
check(
  '완료 기준 · 중복 후 문서 버전이 여전히 v2 (v3로 증가 안 함)',
  dupDocVersion === 2,
  `version=${dupDocVersion}`,
)

// ── 도구 호출 상한 검사: 시나리오로 9개 요청 만들면 8회에서 중단 ────
const longScenario = {
  id: 'scenario-synth-cap',
  initialDocs: { doc1: { version: 1, body: 'x' } },
  requests: Array.from({ length: 9 }, () => ({ tool: 'searchDocs', args: { query: 'x' } })),
}
const capResult = runToTerminal(longScenario)
check(
  `도구 실행 상한 ${MAX_TOOL_CALLS}회에서 failed로 중단`,
  capResult.status === 'failed' && capResult.toolCallsUsed === MAX_TOOL_CALLS,
  `status=${capResult.status}, used=${capResult.toolCallsUsed}`,
)

// ── 인자 검증 함수 단위 확인 ────────────────────────────
check(
  'validateArgs · 필수 인자 누락 감지',
  !validateArgs(schemas.proposeEdit, { docId: 'x' }).ok,
)
check(
  'validateArgs · integer 필드에 문자열 넣으면 실패',
  !validateArgs(schemas.applyEdit, {
    requestId: 'r', docId: 'x', expectedVersion: '1', replaceWith: 'y',
  }).ok,
)
check(
  'validateArgs · 정상 인자는 통과',
  validateArgs(schemas.applyEdit, {
    requestId: 'r', docId: 'x', expectedVersion: 1, replaceWith: 'y',
  }).ok,
)

console.log(`\n${failed === 0 ? 'ALL PASS' : `${failed} FAILED`}`)
process.exit(failed === 0 ? 0 : 1)
