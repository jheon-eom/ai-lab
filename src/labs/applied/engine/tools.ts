import type {
  RunStatus,
  ScenarioRequest,
  ToolDoc,
  ToolSchema,
  ToolScenario,
  TraceEvent,
} from '../types'

/**
 * C4 · 도구 호출과 실행 흐름 · 순수 시뮬레이터.
 *
 * 명세 §4 C4 · §10 완료 기준:
 *   - 오류가 성공으로 표시되지 않는다.
 *   - 사용자 정지 이후 실행이 늘지 않는다.
 *   - 동일 requestId의 쓰기 요청은 여러 번 도착해도 문서를 한 번만 수정한다.
 *
 * 러너는 결정적이며 시간·랜덤성을 참조하지 않는다. 실패는 fixture의 태그로 주입된다.
 * 각 도구 호출은 러너 관점에서 1회 "실행"으로 카운트되고, 상한 8회에 도달하면 실행을 중단한다.
 */

// 교육용 기본값. UI에도 노출한다.
export const MAX_TOOL_CALLS = 8
export const MAX_READ_ATTEMPTS = 3 // 초기 1회 + 자동 재시도 2회

// ── 런너 상태 ────────────────────────────────────────────
export interface PendingEdit {
  docId: string
  replaceWith: string
  /** 이 pending을 만든 요청 index. UI에서 발원지 추적. */
  originIndex: number
}

export interface RunnerState {
  scenarioId: string
  status: RunStatus
  /** 다음에 처리할 request의 인덱스. requests.length에 도달하면 종료 조건. */
  cursor: number
  /** 지금까지 처리된 도구 호출 수(검증 실패도 포함). 상한 검사에 사용. */
  toolCallsUsed: number
  docStore: Record<string, ToolDoc>
  /** 이미 처리한 applyEdit의 requestId. 중복 감지에 사용. */
  seenRequestIds: string[]
  /** 실제로 저장소를 수정한 횟수. */
  editsApplied: number
  pending: PendingEdit | null
  trace: TraceEvent[]
  /** 종료 사유 요약. UI 배너에 그대로 노출. */
  terminatedReason: string | null
}

// ── 인자 검증 ────────────────────────────────────────────
export function validateArgs(
  schema: ToolSchema,
  args: Record<string, unknown>,
): { ok: true } | { ok: false; reason: string } {
  for (const spec of schema.args) {
    const value = args[spec.name]
    if (spec.required && (value === undefined || value === null || value === '')) {
      return { ok: false, reason: `필수 인자 "${spec.name}" 누락` }
    }
    if (value === undefined || value === null) continue
    if (spec.kind === 'integer') {
      if (!Number.isInteger(value)) return { ok: false, reason: `"${spec.name}"는 정수여야 함` }
    } else {
      if (typeof value !== 'string') return { ok: false, reason: `"${spec.name}"는 문자열이어야 함` }
    }
  }
  // 알 수 없는 인자 이름은 무시(스키마에 열거된 것만 사용)
  return { ok: true }
}

// ── 러너 API ────────────────────────────────────────────
export function initRunner(scenario: ToolScenario): RunnerState {
  return {
    scenarioId: scenario.id,
    status: 'idle',
    cursor: 0,
    toolCallsUsed: 0,
    docStore: cloneDocStore(scenario.initialDocs),
    seenRequestIds: [],
    editsApplied: 0,
    pending: null,
    trace: [
      makeTrace(scenario.id, 0, 'stop', 'ok', `시나리오 ${scenario.id} 초기화`, 'simulator'),
    ],
    terminatedReason: null,
  }
}

export function beginRunner(state: RunnerState): RunnerState {
  if (state.status !== 'idle') return state
  return { ...state, status: 'running' }
}

export function stepRunner(state: RunnerState, scenario: ToolScenario, schemasByName: Record<string, ToolSchema>): RunnerState {
  if (state.status !== 'running') return state
  if (state.cursor >= scenario.requests.length) {
    return terminate(state, 'completed', '모든 요청 소비됨')
  }
  if (state.toolCallsUsed >= MAX_TOOL_CALLS) {
    return terminate(state, 'failed', `도구 실행 상한 ${MAX_TOOL_CALLS}회 도달`)
  }
  const request = scenario.requests[state.cursor]
  const schema = schemasByName[request.tool]
  if (!schema) {
    return terminate(state, 'failed', `알 수 없는 도구: ${request.tool}`)
  }

  let next: RunnerState = {
    ...state,
    trace: [
      ...state.trace,
      makeTrace(state.scenarioId, state.trace.length, 'request', 'pending', summarizeRequest(request, state.cursor), 'fixture'),
    ],
  }

  // 검증
  const validation = validateArgs(schema, request.args)
  if (!validation.ok) {
    next = {
      ...next,
      toolCallsUsed: next.toolCallsUsed + 1,
      trace: [
        ...next.trace,
        makeTrace(next.scenarioId, next.trace.length, 'validation', 'denied', `검증 실패: ${validation.reason}`, 'simulator'),
      ],
    }
    return terminate(next, 'failed', `인자 검증 실패 (${request.tool})`)
  }

  next = {
    ...next,
    toolCallsUsed: next.toolCallsUsed + 1,
    trace: [
      ...next.trace,
      makeTrace(next.scenarioId, next.trace.length, 'validation', 'ok', '스키마 검증 통과', 'simulator'),
    ],
  }

  // 실행
  return runTool(next, request, scenario)
}

export function approveRunner(state: RunnerState): RunnerState {
  if (state.status !== 'awaiting-approval') return state
  return {
    ...state,
    status: 'running',
    trace: [
      ...state.trace,
      makeTrace(state.scenarioId, state.trace.length, 'approval', 'ok', '사용자가 수정안을 승인', 'user'),
    ],
  }
}

export function rejectRunner(state: RunnerState): RunnerState {
  if (state.status !== 'awaiting-approval') return state
  const next = {
    ...state,
    pending: null,
    trace: [
      ...state.trace,
      makeTrace(state.scenarioId, state.trace.length, 'approval', 'denied', '사용자가 수정안을 거부', 'user'),
    ],
  }
  return terminate(next, 'cancelled', '수정안이 거부됨')
}

export function cancelRunner(state: RunnerState): RunnerState {
  if (state.status === 'completed' || state.status === 'failed' || state.status === 'cancelled') return state
  const next = {
    ...state,
    trace: [
      ...state.trace,
      makeTrace(state.scenarioId, state.trace.length, 'stop', 'ok', '사용자가 정지 버튼을 눌러 실행 취소', 'user'),
    ],
  }
  return terminate(next, 'cancelled', '사용자 취소')
}

export function resetRunner(scenario: ToolScenario): RunnerState {
  return initRunner(scenario)
}

// ── 내부 헬퍼 ────────────────────────────────────────────
function runTool(state: RunnerState, request: ScenarioRequest, scenario: ToolScenario): RunnerState {
  const scenarioId = state.scenarioId
  const tag = request.tag ?? 'ok'
  const args = request.args

  switch (request.tool) {
    case 'searchDocs': {
      const query = String(args.query ?? '').toLowerCase()
      const matched = Object.entries(state.docStore)
        .filter(([id, doc]) => id.toLowerCase().includes(query) || doc.body.toLowerCase().includes(query))
        .map(([id]) => id)
      return advanceOk(
        state,
        `searchDocs → docIds: [${matched.join(', ') || '(빈 결과)'}]`,
      )
    }

    case 'readDoc': {
      const docId = String(args.docId)
      let attempt = 0
      let lastError = ''
      const attemptTraces: TraceEvent[] = []
      while (attempt < MAX_READ_ATTEMPTS) {
        attempt += 1
        const shouldFail =
          tag === 'read-fail-always' || (tag === 'read-fail-once' && attempt === 1)
        if (shouldFail) {
          lastError = `attempt ${attempt}/${MAX_READ_ATTEMPTS} 실패`
          attemptTraces.push(
            makeTrace(
              scenarioId,
              state.trace.length + attemptTraces.length,
              'execution',
              'error',
              `readDoc ${docId} · ${lastError}`,
              'simulator',
            ),
          )
          continue
        }
        const doc = state.docStore[docId]
        if (!doc) {
          const next = { ...state, trace: [...state.trace, ...attemptTraces] }
          return terminate(next, 'failed', `readDoc: 존재하지 않는 문서 ${docId}`)
        }
        attemptTraces.push(
          makeTrace(
            scenarioId,
            state.trace.length + attemptTraces.length,
            'execution',
            'ok',
            `readDoc ${docId} · v${doc.version} · ${doc.body.length}자 · 시도 ${attempt}/${MAX_READ_ATTEMPTS}`,
            'simulator',
          ),
        )
        return advanceWithTraces(state, attemptTraces)
      }
      // 모든 시도 실패
      return terminate(
        { ...state, trace: [...state.trace, ...attemptTraces] },
        'failed',
        `readDoc: ${lastError}. 재시도 상한 초과`,
      )
    }

    case 'proposeEdit': {
      const docId = String(args.docId)
      const replaceWith = String(args.replaceWith ?? '')
      const doc = state.docStore[docId]
      if (!doc) {
        return terminate(state, 'failed', `proposeEdit: 존재하지 않는 문서 ${docId}`)
      }
      const pending: PendingEdit = {
        docId,
        replaceWith,
        originIndex: state.cursor,
      }
      const next: RunnerState = {
        ...state,
        cursor: state.cursor + 1,
        pending,
        status: 'awaiting-approval',
        trace: [
          ...state.trace,
          makeTrace(
            scenarioId,
            state.trace.length,
            'execution',
            'ok',
            `proposeEdit ${docId} · pending 저장 (승인 대기)`,
            'simulator',
          ),
        ],
      }
      return next
    }

    case 'applyEdit': {
      const requestId = String(args.requestId)
      const docId = String(args.docId)
      const expectedVersion = Number(args.expectedVersion)
      const replaceWith = String(args.replaceWith ?? '')

      // 중복 감지 · 문서 상태를 바꾸지 않는다.
      if (state.seenRequestIds.includes(requestId) || tag === 'duplicate-write') {
        const wasSeen = state.seenRequestIds.includes(requestId)
        return advanceOk(
          state,
          wasSeen
            ? `applyEdit ${requestId} · 중복 감지 → 문서 변경 없음`
            : `applyEdit ${requestId} · duplicate 태그 · 문서 변경 없음`,
        )
      }
      const doc = state.docStore[docId]
      if (!doc) {
        return terminate(state, 'failed', `applyEdit: 존재하지 않는 문서 ${docId}`)
      }
      if (doc.version !== expectedVersion) {
        return terminate(
          state,
          'failed',
          `applyEdit: expectedVersion(${expectedVersion}) ≠ 현재 v${doc.version}`,
        )
      }
      const nextDoc: ToolDoc = { version: doc.version + 1, body: replaceWith }
      const nextStore = { ...state.docStore, [docId]: nextDoc }
      const next: RunnerState = {
        ...state,
        cursor: state.cursor + 1,
        docStore: nextStore,
        seenRequestIds: [...state.seenRequestIds, requestId],
        editsApplied: state.editsApplied + 1,
        pending: null,
        trace: [
          ...state.trace,
          makeTrace(
            scenarioId,
            state.trace.length,
            'execution',
            'ok',
            `applyEdit ${docId} · v${doc.version} → v${nextDoc.version} (requestId: ${requestId})`,
            'simulator',
          ),
        ],
      }
      // 이후에 처리할 요청이 더 있으면 running 유지.
      if (next.cursor >= scenario.requests.length) {
        return terminate(next, 'completed', '모든 요청 소비됨')
      }
      return next
    }

    default: {
      return terminate(state, 'failed', `알 수 없는 도구: ${request.tool}`)
    }
  }
}

function advanceOk(state: RunnerState, summary: string): RunnerState {
  const next: RunnerState = {
    ...state,
    cursor: state.cursor + 1,
    trace: [
      ...state.trace,
      makeTrace(state.scenarioId, state.trace.length, 'execution', 'ok', summary, 'simulator'),
    ],
  }
  return next
}

function advanceWithTraces(state: RunnerState, extraTraces: TraceEvent[]): RunnerState {
  return {
    ...state,
    cursor: state.cursor + 1,
    trace: [...state.trace, ...extraTraces],
  }
}

function terminate(state: RunnerState, status: RunStatus, reason: string): RunnerState {
  return {
    ...state,
    status,
    terminatedReason: reason,
    trace: [
      ...state.trace,
      makeTrace(state.scenarioId, state.trace.length, 'stop', statusToTraceStatus(status), reason, 'simulator'),
    ],
  }
}

function statusToTraceStatus(status: RunStatus): TraceEvent['status'] {
  if (status === 'completed') return 'ok'
  if (status === 'cancelled') return 'denied'
  return 'error'
}

function summarizeRequest(request: ScenarioRequest, index: number): string {
  const argSummary = Object.entries(request.args)
    .map(([k, v]) => `${k}=${previewValue(v)}`)
    .join(', ')
  const tag = request.tag && request.tag !== 'ok' ? ` [${request.tag}]` : ''
  return `#${index + 1} ${request.tool}(${argSummary})${tag}`
}

function previewValue(v: unknown): string {
  if (typeof v === 'string') {
    if (v.length <= 20) return `"${v}"`
    return `"${v.slice(0, 20)}…"`
  }
  return String(v)
}

function makeTrace(
  scenarioId: string,
  sequence: number,
  kind: TraceEvent['kind'],
  status: TraceEvent['status'],
  summary: string,
  source: TraceEvent['source'],
): TraceEvent {
  return { runId: scenarioId, sequence, kind, status, summary, source }
}

function cloneDocStore(store: Record<string, ToolDoc>): Record<string, ToolDoc> {
  const out: Record<string, ToolDoc> = {}
  for (const [k, v] of Object.entries(store)) out[k] = { version: v.version, body: v.body }
  return out
}
