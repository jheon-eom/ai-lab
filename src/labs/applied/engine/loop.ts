import type {
  LoopItemKind,
  LoopScenario,
  LoopStrategy,
  RunStatus,
} from '../types'

/**
 * C4b · 에이전트 루프와 컨텍스트 관리 · 순수 시뮬레이터.
 *
 * 한 스텝 = 모델 호출 1회. 호출마다 컨텍스트 전체가 다시 입력되고, 모델의 도구 요청과
 * 그 실행 결과가 컨텍스트 끝에 붙는다. 이 엔진이 실제로 계산하는 것:
 *   - 호출 시점의 컨텍스트 길이와 입력 한도 초과 여부(초과하면 호출 자체가 불가).
 *     입력과 출력은 같은 윈도우를 나눠 쓰므로, 입력 한도 = 윈도우 − 응답 여유다.
 *   - 직전 호출과 앞부분이 같은 구간(접두사)의 길이 = 캐시로 재사용되는 양.
 *   - 과제에 필요한 사실이 지금 컨텍스트에 남아 있는지.
 *
 * 모델의 요청 순서와 요약·보고서의 내용은 fixture(사전 작성)다. 러너는 결정적이며
 * 시간·랜덤성을 참조하지 않는다. 길이 단위는 교육용 문자 수이고 실제 토큰 수가 아니다.
 */

// 교육용 기본값. UI에도 노출한다.
/** 최근 몇 개의 도구 결과를 원문 그대로 둘 것인가('오래된 결과 비우기' 전략). */
export const LOOP_KEEP_RECENT_RESULTS = 2
/** 비워진 결과 자리에 남는 표시의 길이. */
export const LOOP_STUB_CHARS = 20
/** 컨텍스트가 입력 한도의 이 비율을 넘으면 다음 호출 전에 요약한다('요약 압축' 전략). */
export const LOOP_COMPACT_RATIO = 0.75
/** 모델 호출 상한. 종료 조건이 없는 루프를 막는 안전장치. */
export const LOOP_MAX_MODEL_CALLS = 16

export type LoopLane = 'main' | 'sub'
export type LoopCallPurpose = 'tool-call' | 'answer' | 'compaction' | 'delegate' | 'report'

export interface LoopContextItem {
  /** 접두사 캐시 비교용 키. 항목의 내용이 바뀌면 키도 바뀐다. */
  key: string
  kind: LoopItemKind
  label: string
  chars: number
  factIds: string[]
  /** 이 항목이 속한 턴 index. 고정 머리말·요약·보고서는 null. */
  turn: number | null
}

export interface LoopCallSegment {
  kind: LoopItemKind
  label: string
  chars: number
  /** 직전 호출과 같은 접두사에 속해 캐시로 재사용된 항목인가. */
  cached: boolean
}

/** 모델 호출 1회의 기록. 호출 시점의 컨텍스트 구성을 그대로 담아 둔다. */
export interface LoopCallRecord {
  index: number
  lane: LoopLane
  purpose: LoopCallPurpose
  totalChars: number
  cachedChars: number
  freshChars: number
  /** 이 호출에 적용된 입력 한도(윈도우 − 응답 여유). */
  inputLimitChars: number
  segments: LoopCallSegment[]
  /** 이 호출 직전에 하네스가 컨텍스트에 한 일(결과 비우기 등). */
  before: string[]
  /** 이 호출에서 모델이 낸 출력과 그 뒤에 컨텍스트에 붙은 것. */
  outcome: string
}

export interface LoopAnswer {
  complete: boolean
  missingFactIds: string[]
}

export interface LoopRunnerState {
  scenarioId: string
  strategy: LoopStrategy
  status: RunStatus
  /** 다음에 실행할 턴 index. */
  cursor: number
  lane: LoopLane
  main: LoopContextItem[]
  /** 서브에이전트 컨텍스트. 위임이 시작되기 전에는 null, 보고 후에도 관찰용으로 남겨 둔다. */
  sub: LoopContextItem[] | null
  mainPrevKeys: string[]
  subPrevKeys: string[]
  delegated: boolean
  subFinished: boolean
  calls: LoopCallRecord[]
  compactions: number
  clearedResults: number
  /** 한 번이라도 컨텍스트에 들어왔던 사실 id. '아직 못 찾음'과 '사라짐'을 구분하는 데 쓴다. */
  seenFactIds: string[]
  answer: LoopAnswer | null
  terminatedReason: string | null
}

export type LoopFactStatus = 'not-found' | 'in-context' | 'lost'

export interface LoopTotals {
  modelCalls: number
  mainCalls: number
  subCalls: number
  /** 캐시 재사용 없이 새로 처리한 입력 문자 수 합계. */
  freshChars: number
  /** 접두사 캐시로 재사용한 입력 문자 수 합계. */
  cachedChars: number
  /** 메인 컨텍스트가 호출 시점에 가장 컸던 길이. */
  peakMainChars: number
}

// ── 순수 헬퍼 ────────────────────────────────────────────
export function contextChars(items: LoopContextItem[]): number {
  let total = 0
  for (const item of items) total += item.chars
  return total
}

export function factsInContext(items: LoopContextItem[]): string[] {
  const out: string[] = []
  for (const item of items) {
    for (const id of item.factIds) if (!out.includes(id)) out.push(id)
  }
  return out
}

/**
 * 직전 호출에서 보낸 항목 키 목록과 지금 보낼 항목을 앞에서부터 비교해,
 * 처음으로 달라지는 지점 앞까지의 길이를 돌려준다. 중간 항목 하나가 바뀌면
 * 그 뒤는 내용이 같아도 재사용되지 않는다(접두사 일치).
 */
export function cachedPrefixChars(prevKeys: string[], items: LoopContextItem[]): number {
  let cached = 0
  for (let i = 0; i < items.length; i++) {
    if (i >= prevKeys.length || prevKeys[i] !== items[i].key) break
    cached += items[i].chars
  }
  return cached
}

/** 호출 시점의 입력이 넘을 수 없는 길이. 윈도우에서 모델 출력 몫(응답 여유)을 뺀 값. */
export function inputLimit(scenario: LoopScenario): number {
  return scenario.windowChars - scenario.outputReserveChars
}

export function compactThreshold(scenario: LoopScenario): number {
  return Math.floor(inputLimit(scenario) * LOOP_COMPACT_RATIO)
}

export function isLoopTerminal(status: RunStatus): boolean {
  return status === 'completed' || status === 'failed' || status === 'cancelled' || status === 'budget-exceeded'
}

// ── 러너 API ────────────────────────────────────────────
export function initLoop(scenario: LoopScenario, strategy: LoopStrategy): LoopRunnerState {
  return {
    scenarioId: scenario.id,
    strategy,
    status: 'idle',
    cursor: 0,
    lane: 'main',
    main: [
      { key: 'system', kind: 'system', label: '시스템 프롬프트', chars: scenario.systemChars, factIds: [], turn: null },
      { key: 'tools', kind: 'tools', label: '도구 정의', chars: scenario.toolDefChars, factIds: [], turn: null },
      { key: 'user', kind: 'user', label: '사용자 요청', chars: scenario.userChars, factIds: [], turn: null },
    ],
    sub: null,
    mainPrevKeys: [],
    subPrevKeys: [],
    delegated: false,
    subFinished: false,
    calls: [],
    compactions: 0,
    clearedResults: 0,
    seenFactIds: [],
    answer: null,
    terminatedReason: null,
  }
}

export function beginLoop(state: LoopRunnerState): LoopRunnerState {
  if (state.status !== 'idle') return state
  return { ...state, status: 'running' }
}

/** 모델 호출 1회를 진행한다. running이 아니면 상태를 그대로 돌려준다. */
export function stepLoop(state: LoopRunnerState, scenario: LoopScenario): LoopRunnerState {
  if (state.status !== 'running') return state
  if (state.calls.length >= LOOP_MAX_MODEL_CALLS) {
    return terminate(state, 'failed', `모델 호출 상한 ${LOOP_MAX_MODEL_CALLS}회에 도달해 중단했습니다.`)
  }
  return state.lane === 'sub' ? stepSub(state, scenario) : stepMain(state, scenario)
}

/** 종료 상태까지 자동으로 진행한다. 전략 비교표와 테스트에서 사용. */
export function runLoopToTerminal(scenario: LoopScenario, strategy: LoopStrategy): LoopRunnerState {
  let state = beginLoop(initLoop(scenario, strategy))
  // 상한(LOOP_MAX_MODEL_CALLS)이 러너 안에 있으므로 이 반복은 반드시 끝난다. 여유분은 방어용.
  for (let i = 0; i < LOOP_MAX_MODEL_CALLS + 4 && state.status === 'running'; i++) {
    state = stepLoop(state, scenario)
  }
  return state
}

export function loopTotals(state: LoopRunnerState): LoopTotals {
  let freshChars = 0
  let cachedChars = 0
  let peakMainChars = 0
  let mainCalls = 0
  let subCalls = 0
  for (const call of state.calls) {
    freshChars += call.freshChars
    cachedChars += call.cachedChars
    if (call.lane === 'main') {
      mainCalls++
      if (call.totalChars > peakMainChars) peakMainChars = call.totalChars
    } else {
      subCalls++
    }
  }
  return { modelCalls: state.calls.length, mainCalls, subCalls, freshChars, cachedChars, peakMainChars }
}

/** 사실 하나가 지금 메인 컨텍스트에 있는지, 있다가 사라졌는지, 아직 등장하지 않았는지. */
export function factStatus(state: LoopRunnerState, factId: string): LoopFactStatus {
  if (factsInContext(state.main).includes(factId)) return 'in-context'
  if (state.seenFactIds.includes(factId)) return 'lost'
  return 'not-found'
}

// ── 메인 레인 ────────────────────────────────────────────
function stepMain(state: LoopRunnerState, scenario: LoopScenario): LoopRunnerState {
  let next = state
  const before: string[] = []

  // 1) 호출 전에 하네스가 컨텍스트를 손본다(전략에 따라).
  if (next.strategy === 'clear-old-results') {
    const cleared = clearOldResults(next.main)
    if (cleared.count > 0) {
      next = { ...next, main: cleared.items, clearedResults: next.clearedResults + cleared.count }
      before.push(`오래된 도구 결과 ${cleared.count}개를 비움 (−${cleared.savedChars}자)`)
    }
  }

  const total = contextChars(next.main)

  if (next.strategy === 'compact' && total > compactThreshold(scenario) && hasTurnItems(next.main)) {
    return compactMain(next, scenario, before)
  }

  // 2) 입력 한도 검사: 넘으면 모델을 호출할 수 없다.
  if (total > inputLimit(scenario)) {
    return terminate(
      next,
      'budget-exceeded',
      `다음 호출에 보낼 컨텍스트가 ${total}자로 입력 한도 ${inputLimit(scenario)}자를 넘었습니다. 답변을 만들지 못한 채 끝났습니다.`,
    )
  }

  // 3) 모델 출력: 위임 · 최종 답변 · 도구 요청 중 하나.
  const delegate = scenario.delegate
  if (next.strategy === 'subagent' && delegate && !next.delegated && next.cursor === delegate.fromTurn) {
    const called = recordCall(next, scenario, 'main', 'delegate', before, `서브에이전트에 위임: ${delegate.taskLabel}`)
    return {
      ...called,
      main: [
        ...called.main,
        { key: 'delegate-call', kind: 'call', label: `위임: ${delegate.taskLabel}`, chars: delegate.callChars, factIds: [], turn: null },
      ],
      sub: [
        { key: 'sub-system', kind: 'system', label: '서브에이전트 시스템 프롬프트', chars: scenario.systemChars, factIds: [], turn: null },
        { key: 'sub-tools', kind: 'tools', label: '도구 정의', chars: scenario.toolDefChars, factIds: [], turn: null },
        { key: 'sub-task', kind: 'user', label: `위임받은 작업: ${delegate.taskLabel}`, chars: delegate.taskChars, factIds: [], turn: null },
      ],
      subPrevKeys: [],
      delegated: true,
      lane: 'sub',
    }
  }

  if (next.cursor >= scenario.turns.length) {
    const available = factsInContext(next.main)
    const missing = scenario.answer.requiredFactIds.filter((id) => !available.includes(id))
    const called = recordCall(
      next,
      scenario,
      'main',
      'answer',
      before,
      missing.length === 0
        ? '최종 답변 작성 · 필요한 사실이 모두 컨텍스트에 있음'
        : `최종 답변 작성 · 필요한 사실 ${missing.length}개가 컨텍스트에 없음`,
    )
    const answered: LoopRunnerState = {
      ...called,
      main: [
        ...called.main,
        { key: 'answer', kind: 'answer', label: '최종 답변', chars: scenario.answer.chars, factIds: [], turn: null },
      ],
      answer: { complete: missing.length === 0, missingFactIds: missing },
    }
    return terminate(
      answered,
      'completed',
      missing.length === 0
        ? '모델이 더 이상 도구를 요청하지 않고 답변을 냈습니다. 필요한 사실이 모두 컨텍스트에 있었습니다.'
        : `모델이 답변을 냈지만 필요한 사실 ${missing.length}개가 컨텍스트에 없었습니다. 루프는 정상 종료로 보이지만 답변은 불완전합니다.`,
    )
  }

  const turn = scenario.turns[next.cursor]
  const called = recordCall(
    next,
    scenario,
    'main',
    'tool-call',
    before,
    `${turn.tool}(${turn.args}) 요청 → 결과 ${turn.resultChars}자가 컨텍스트에 붙음`,
  )
  const appended = appendTurn(called.main, next.cursor, turn.tool, turn.args, turn.callChars, turn.resultChars, turn.resultLabel, turn.factIds)
  return {
    ...called,
    main: appended,
    cursor: next.cursor + 1,
    seenFactIds: mergeIds(called.seenFactIds, turn.factIds),
  }
}

function compactMain(state: LoopRunnerState, scenario: LoopScenario, before: string[]): LoopRunnerState {
  const total = contextChars(state.main)
  if (total > inputLimit(scenario)) {
    return terminate(
      state,
      'budget-exceeded',
      `요약을 만들 호출조차 컨텍스트 ${total}자가 입력 한도 ${inputLimit(scenario)}자를 넘어 실행할 수 없습니다.`,
    )
  }
  const present = factsInContext(state.main)
  const kept = scenario.compactSummary.keptFactIds.filter((id) => present.includes(id))
  const dropped = present.filter((id) => !kept.includes(id))
  const head = state.main.filter((item) => item.kind === 'system' || item.kind === 'tools' || item.kind === 'user')
  const called = recordCall(
    state,
    scenario,
    'main',
    'compaction',
    before,
    `요약 작성(모델 호출 1회 추가) · 지금까지의 요청·결과를 ${scenario.compactSummary.chars}자 요약으로 교체` +
      (dropped.length > 0 ? ` · 요약에서 빠진 사실 ${dropped.length}개` : ''),
  )
  const summaryIndex = state.compactions + 1
  return {
    ...called,
    main: [
      ...head,
      {
        key: `summary-${summaryIndex}`,
        kind: 'summary',
        label: scenario.compactSummary.label,
        chars: scenario.compactSummary.chars,
        factIds: kept,
        turn: null,
      },
    ],
    compactions: summaryIndex,
  }
}

// ── 서브 레인 ────────────────────────────────────────────
function stepSub(state: LoopRunnerState, scenario: LoopScenario): LoopRunnerState {
  const delegate = scenario.delegate
  const sub = state.sub
  if (!delegate || !sub) {
    return terminate(state, 'failed', '위임 구간이 없는 시나리오에서 서브에이전트가 실행되었습니다.')
  }
  const total = contextChars(sub)
  if (total > inputLimit(scenario)) {
    return terminate(
      state,
      'budget-exceeded',
      `서브에이전트 컨텍스트가 ${total}자로 입력 한도 ${inputLimit(scenario)}자를 넘었습니다.`,
    )
  }

  if (state.cursor > delegate.toTurn) {
    const present = factsInContext(sub)
    const kept = delegate.report.keptFactIds.filter((id) => present.includes(id))
    const dropped = present.filter((id) => !kept.includes(id))
    const called = recordCall(
      state,
      scenario,
      'sub',
      'report',
      [],
      `보고서 작성 · ${delegate.report.chars}자만 메인 컨텍스트로 돌아감` +
        (dropped.length > 0 ? ` · 보고서에서 빠진 사실 ${dropped.length}개` : ''),
    )
    return {
      ...called,
      main: [
        ...called.main,
        { key: 'sub-report', kind: 'report', label: delegate.report.label, chars: delegate.report.chars, factIds: kept, turn: null },
      ],
      lane: 'main',
      subFinished: true,
    }
  }

  const turn = scenario.turns[state.cursor]
  const called = recordCall(
    state,
    scenario,
    'sub',
    'tool-call',
    [],
    `${turn.tool}(${turn.args}) 요청 → 결과 ${turn.resultChars}자가 서브에이전트 컨텍스트에 붙음`,
  )
  return {
    ...called,
    sub: appendTurn(sub, state.cursor, turn.tool, turn.args, turn.callChars, turn.resultChars, turn.resultLabel, turn.factIds),
    cursor: state.cursor + 1,
    seenFactIds: mergeIds(called.seenFactIds, turn.factIds),
  }
}

// ── 내부 헬퍼 ────────────────────────────────────────────
function recordCall(
  state: LoopRunnerState,
  scenario: LoopScenario,
  lane: LoopLane,
  purpose: LoopCallPurpose,
  before: string[],
  outcome: string,
): LoopRunnerState {
  const items = lane === 'main' ? state.main : state.sub ?? []
  const prevKeys = lane === 'main' ? state.mainPrevKeys : state.subPrevKeys
  const totalChars = contextChars(items)
  const cachedChars = cachedPrefixChars(prevKeys, items)
  let stillCached = true
  const segments: LoopCallSegment[] = items.map((item, i) => {
    if (stillCached && (i >= prevKeys.length || prevKeys[i] !== item.key)) stillCached = false
    return { kind: item.kind, label: item.label, chars: item.chars, cached: stillCached }
  })
  const record: LoopCallRecord = {
    index: state.calls.length + 1,
    lane,
    purpose,
    totalChars,
    cachedChars,
    freshChars: totalChars - cachedChars,
    inputLimitChars: inputLimit(scenario),
    segments,
    before,
    outcome,
  }
  const keys = items.map((item) => item.key)
  return {
    ...state,
    calls: [...state.calls, record],
    mainPrevKeys: lane === 'main' ? keys : state.mainPrevKeys,
    subPrevKeys: lane === 'sub' ? keys : state.subPrevKeys,
  }
}

function appendTurn(
  items: LoopContextItem[],
  turnIndex: number,
  tool: string,
  args: string,
  callChars: number,
  resultChars: number,
  resultLabel: string,
  factIds: string[],
): LoopContextItem[] {
  return [
    ...items,
    { key: `call-${turnIndex}`, kind: 'call', label: `${tool}(${args})`, chars: callChars, factIds: [], turn: turnIndex },
    { key: `result-${turnIndex}`, kind: 'result', label: resultLabel, chars: resultChars, factIds: [...factIds], turn: turnIndex },
  ]
}

/** 최근 LOOP_KEEP_RECENT_RESULTS개를 뺀 도구 결과를 짧은 자리 표시로 바꾼다. */
function clearOldResults(items: LoopContextItem[]): { items: LoopContextItem[]; count: number; savedChars: number } {
  const resultIndices: number[] = []
  items.forEach((item, i) => {
    if (item.kind === 'result') resultIndices.push(i)
  })
  const toClear = resultIndices.slice(0, Math.max(0, resultIndices.length - LOOP_KEEP_RECENT_RESULTS))
  if (toClear.length === 0) return { items, count: 0, savedChars: 0 }
  let savedChars = 0
  const out = items.map((item, i) => {
    if (!toClear.includes(i)) return item
    savedChars += item.chars - LOOP_STUB_CHARS
    const stub: LoopContextItem = {
      key: `${item.key}:cleared`,
      kind: 'stub',
      label: `[비워짐] ${item.label}`,
      chars: LOOP_STUB_CHARS,
      factIds: [],
      turn: item.turn,
    }
    return stub
  })
  return { items: out, count: toClear.length, savedChars }
}

function hasTurnItems(items: LoopContextItem[]): boolean {
  return items.some((item) => item.kind === 'call' || item.kind === 'result' || item.kind === 'stub')
}

function mergeIds(base: string[], extra: string[]): string[] {
  const out = [...base]
  for (const id of extra) if (!out.includes(id)) out.push(id)
  return out
}

function terminate(state: LoopRunnerState, status: RunStatus, reason: string): LoopRunnerState {
  return { ...state, status, terminatedReason: reason }
}
