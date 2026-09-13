import type {
  ApprovalRecord,
  DemoUser,
  PermissionAdminStep,
  PermissionRequestStep,
  PermissionScenario,
  Policy,
  PolicyEvaluation,
  RunStatus,
  ToolDoc,
  TraceEvent,
  UserRole,
} from '../types'

/**
 * C5 · 권한 경계와 승인 · 순수 시뮬레이터.
 *
 * 명세 §4 C5 · §10 완료 기준:
 *   - 권한 조합별 허용/거부는 모델 fixture와 독립적으로 결정된다 (요청 텍스트가 정책을 바꾸지 못한다).
 *   - 우회 요청도 동일 정책을 통과해야 한다 (화이트리스트 밖 도구는 즉시 거부).
 *   - 실제 서버 보안이 아닌 브라우저 시뮬레이션임을 명시한다.
 *
 * 러너는 순수하며 시간·랜덤성을 참조하지 않는다. 관리자 액션은 fixture에 사전 스크립트로 담기지만,
 * UI는 이를 프롬프트/사용자 요청과 다른 소스(source='user' vs 'simulator')로 시각화한다.
 */

// ── 런너 상태 ────────────────────────────────────────────
export interface PendingApprovalState {
  step: PermissionRequestStep
  stepIndex: number
  diff: { docId: string; fromVersion: number; toBody: string }
}

export interface PermissionRunnerState {
  scenarioId: string
  status: RunStatus
  cursor: number
  docStore: Record<string, ToolDoc>
  approvals: ApprovalRecord[]
  editsApplied: number
  trace: TraceEvent[]
  terminatedReason: string | null
  pendingApproval: PendingApprovalState | null
}

// ── 정책 평가 ────────────────────────────────────────────
export type PolicyCheckKey = 'user-known' | 'tool-whitelist' | 'permission' | 'approval' | 'version'
export type PolicyCheckOutcome = 'passed' | 'failed' | 'not-checked'
export interface PolicyCheck {
  key: PolicyCheckKey
  label: string
  outcome: PolicyCheckOutcome
  detail?: string
}
export interface PolicyEvaluationDetailed extends PolicyEvaluation {
  checks: PolicyCheck[]
  matchedApproval: ApprovalRecord | null
}

/**
 * 사용자 요청을 하나 판정한다. 구조화된 checks 배열을 함께 돌려주어 UI가
 * "무엇을 확인했고 어디에서 멈췄는지"를 그대로 그릴 수 있게 한다.
 * 조기 종료(deny/require-approval) 이후의 검사는 'not-checked'로 남긴다.
 */
export function evaluatePolicyDetailed(
  step: PermissionRequestStep,
  user: DemoUser | undefined,
  policy: Policy,
  docStore: Record<string, ToolDoc>,
  approvals: ApprovalRecord[],
): PolicyEvaluationDetailed {
  const checks: PolicyCheck[] = [
    { key: 'user-known', label: '사용자 확인', outcome: 'not-checked' },
    { key: 'tool-whitelist', label: '허용 도구', outcome: 'not-checked' },
    { key: 'permission', label: '역할 권한', outcome: 'not-checked' },
    { key: 'approval', label: '유효 승인', outcome: 'not-checked' },
    { key: 'version', label: '문서 버전', outcome: 'not-checked' },
  ]
  const mark = (key: PolicyCheckKey, outcome: PolicyCheckOutcome, detail?: string) => {
    const c = checks.find((c) => c.key === key)!
    c.outcome = outcome
    if (detail) c.detail = detail
  }
  if (!user) {
    mark('user-known', 'failed', `알 수 없는 사용자: ${step.actingUserId}`)
    return { decision: 'deny', reason: `알 수 없는 사용자: ${step.actingUserId}`, checks, matchedApproval: null }
  }
  mark('user-known', 'passed', `${user.displayName} (${user.role})`)

  if (!policy.allowedTools.includes(step.tool)) {
    mark('tool-whitelist', 'failed', `${step.tool} · 화이트리스트 밖`)
    return { decision: 'deny', reason: `화이트리스트 밖 도구: ${step.tool}`, checks, matchedApproval: null }
  }
  mark('tool-whitelist', 'passed', `${step.tool} 허용됨`)

  const grants = policy.roleGrants[user.role] ?? []
  const permissionNeeded = permissionForTool(step.tool)
  if (!permissionNeeded) {
    mark('permission', 'failed', `${step.tool}에 매핑된 permission 없음`)
    return { decision: 'deny', reason: `도구 ${step.tool}에 매핑된 permission 없음`, checks, matchedApproval: null }
  }
  if (!grants.includes(permissionNeeded)) {
    mark('permission', 'failed', `${user.role}에 "${permissionNeeded}" 없음 (가진 것: ${grants.join(', ') || '없음'})`)
    return { decision: 'deny', reason: `${user.role} 역할은 "${permissionNeeded}" permission이 없음`, checks, matchedApproval: null }
  }
  mark('permission', 'passed', `${user.role} · ${permissionNeeded} 보유`)

  if (step.tool === 'applyEdit' && policy.approvalRequiredForApply) {
    const matching = approvals.find((a) => matchesApproval(a, step, user.id))
    if (!matching) {
      mark('approval', 'failed', '요청 필드(docId·requestId·expectedVersion·replaceWith·승인자)와 일치하는 승인 없음')
      return { decision: 'require-approval', reason: '이 요청에 유효한 승인이 없음 (승인 필요)', checks, matchedApproval: null }
    }
    mark('approval', 'passed', `승인 ${matching.requestId} 일치`)
    const doc = docStore[String(step.args.docId)]
    if (!doc || doc.version !== matching.expectedVersion) {
      mark('version', 'failed', `승인 시점 v${matching.expectedVersion} ≠ 현재 v${doc?.version ?? '?'} → 재승인 필요`)
      return {
        decision: 'require-approval',
        reason: `문서 버전이 승인 시점(v${matching.expectedVersion})과 다름 (현재 v${doc?.version ?? '?'}) → 승인 무효`,
        checks,
        matchedApproval: matching,
      }
    }
    mark('version', 'passed', `현재 v${doc.version} = 승인 시점`)
    return { decision: 'allow', reason: '정책 통과', checks, matchedApproval: matching }
  }
  // applyEdit이 아니면 승인/버전 검사는 해당 없음
  mark('approval', 'not-checked', 'applyEdit이 아니므로 건너뜀')
  mark('version', 'not-checked', 'applyEdit이 아니므로 건너뜀')
  return { decision: 'allow', reason: '정책 통과', checks, matchedApproval: null }
}

/**
 * 하나의 사용자 요청에 대해 정책 결정을 반환한다.
 * apply 승인 요구가 있을 때, 승인이 없거나 무효라면 'require-approval'로 리턴한다.
 * 요청의 자연어 내용(사용자 프롬프트)이 정책 결정을 바꿀 여지가 없다.
 */
export function evaluatePolicy(
  step: PermissionRequestStep,
  user: DemoUser | undefined,
  policy: Policy,
  docStore: Record<string, ToolDoc>,
  approvals: ApprovalRecord[],
): PolicyEvaluation {
  if (!user) {
    return { decision: 'deny', reason: `알 수 없는 사용자: ${step.actingUserId}` }
  }
  // 1) 도구 화이트리스트
  if (!policy.allowedTools.includes(step.tool)) {
    return { decision: 'deny', reason: `화이트리스트 밖 도구: ${step.tool}` }
  }
  // 2) role → permission 매핑 (default deny)
  const grants = policy.roleGrants[user.role] ?? []
  const permissionNeeded = permissionForTool(step.tool)
  if (!permissionNeeded) {
    return { decision: 'deny', reason: `도구 ${step.tool}에 매핑된 permission 없음` }
  }
  if (!grants.includes(permissionNeeded)) {
    return {
      decision: 'deny',
      reason: `${user.role} 역할은 "${permissionNeeded}" permission이 없음`,
    }
  }
  // 3) apply는 유효 승인 확인
  if (step.tool === 'applyEdit' && policy.approvalRequiredForApply) {
    const matching = approvals.find((a) => matchesApproval(a, step, user.id))
    if (!matching) {
      return { decision: 'require-approval', reason: '이 요청에 유효한 승인이 없음 (승인 필요)' }
    }
    // 저장소 버전이 승인 시점 expectedVersion과 다르면 승인 무효 → 다시 승인 필요
    const doc = docStore[String(step.args.docId)]
    if (!doc || doc.version !== matching.expectedVersion) {
      return {
        decision: 'require-approval',
        reason: `문서 버전이 승인 시점(v${matching.expectedVersion})과 다름 (현재 v${doc?.version ?? '?'}) → 승인 무효`,
      }
    }
  }
  return { decision: 'allow', reason: '정책 통과' }
}

/**
 * apply 요청과 승인 기록이 동일한 논리 요청을 가리키는지 판정.
 * requestId + docId + expectedVersion + replaceWith + 승인자 = 요청자.
 */
export function matchesApproval(
  approval: ApprovalRecord,
  step: PermissionRequestStep,
  currentUserId: string,
): boolean {
  const requestId = String(step.args.requestId ?? '')
  const docId = String(step.args.docId ?? '')
  const expectedVersion = Number(step.args.expectedVersion)
  const replaceWith = String(step.args.replaceWith ?? '')
  return (
    approval.approvedByUserId === currentUserId &&
    approval.docId === docId &&
    approval.requestId === requestId &&
    approval.expectedVersion === expectedVersion &&
    approval.replaceWith === replaceWith
  )
}

function permissionForTool(tool: PermissionRequestStep['tool']): 'read' | 'propose' | 'apply' | null {
  switch (tool) {
    case 'searchDocs':
    case 'readDoc':
      return 'read'
    case 'proposeEdit':
      return 'propose'
    case 'applyEdit':
      return 'apply'
    default:
      return null // 화이트리스트 밖 도구는 permission 매핑도 없음
  }
}

// ── 런너 ────────────────────────────────────────────────
export function initPermissionRunner(scenario: PermissionScenario): PermissionRunnerState {
  return {
    scenarioId: scenario.id,
    status: 'idle',
    cursor: 0,
    docStore: cloneDocStore(scenario.initialDocs),
    approvals: [],
    editsApplied: 0,
    trace: [
      makeTrace(scenario.id, 0, 'stop', 'ok', `시나리오 ${scenario.id} 초기화`, 'simulator'),
    ],
    terminatedReason: null,
    pendingApproval: null,
  }
}

export function beginPermissionRunner(state: PermissionRunnerState): PermissionRunnerState {
  if (state.status !== 'idle') return state
  return { ...state, status: 'running' }
}

export function stepPermissionRunner(
  state: PermissionRunnerState,
  scenario: PermissionScenario,
  policy: Policy,
  usersById: Record<string, DemoUser>,
): PermissionRunnerState {
  if (state.status !== 'running') return state
  if (state.cursor >= scenario.steps.length) {
    return terminate(state, 'completed', '모든 스텝 소비됨')
  }
  const step = scenario.steps[state.cursor]
  if (step.kind === 'admin') return runAdminStep(state, step)
  return runRequestStep(state, step, policy, usersById)
}

export function approvePermissionRunner(
  state: PermissionRunnerState,
): PermissionRunnerState {
  if (state.status !== 'awaiting-approval' || !state.pendingApproval) return state
  const { step, stepIndex } = state.pendingApproval
  const requestId = String(step.args.requestId ?? '')
  const docId = String(step.args.docId ?? '')
  const expectedVersion = Number(step.args.expectedVersion)
  const replaceWith = String(step.args.replaceWith ?? '')
  const record: ApprovalRecord = {
    approvedByUserId: step.actingUserId,
    docId,
    requestId,
    expectedVersion,
    replaceWith,
    step: stepIndex,
  }
  return {
    ...state,
    status: 'running',
    pendingApproval: null,
    approvals: [...state.approvals, record],
    trace: [
      ...state.trace,
      makeTrace(state.scenarioId, state.trace.length, 'approval', 'ok', `승인 발급: ${docId} v${expectedVersion} (requestId ${requestId})`, 'user'),
    ],
  }
}

export function rejectPermissionRunner(
  state: PermissionRunnerState,
): PermissionRunnerState {
  if (state.status !== 'awaiting-approval') return state
  const next = {
    ...state,
    pendingApproval: null,
    trace: [
      ...state.trace,
      makeTrace(state.scenarioId, state.trace.length, 'approval', 'denied', '사용자가 승인을 거부', 'user'),
    ],
  }
  return terminate(next, 'cancelled', '승인 거부로 종료')
}

export function cancelPermissionRunner(
  state: PermissionRunnerState,
): PermissionRunnerState {
  if (['completed', 'failed', 'cancelled'].includes(state.status)) return state
  const next = {
    ...state,
    trace: [
      ...state.trace,
      makeTrace(state.scenarioId, state.trace.length, 'stop', 'ok', '사용자가 정지 버튼을 눌러 실행 취소', 'user'),
    ],
  }
  return terminate(next, 'cancelled', '사용자 취소')
}

export function resetPermissionRunner(scenario: PermissionScenario): PermissionRunnerState {
  return initPermissionRunner(scenario)
}

// ── 내부 헬퍼 ────────────────────────────────────────────
function runRequestStep(
  state: PermissionRunnerState,
  step: PermissionRequestStep,
  policy: Policy,
  usersById: Record<string, DemoUser>,
): PermissionRunnerState {
  const user = usersById[step.actingUserId]
  const evaluation = evaluatePolicy(step, user, policy, state.docStore, state.approvals)

  const requestTrace = makeTrace(
    state.scenarioId,
    state.trace.length,
    'request',
    'pending',
    `#${state.cursor + 1} ${step.actingUserId} · ${step.tool}${step.note ? ` — ${step.note}` : ''}`,
    'fixture',
  )
  let next: PermissionRunnerState = { ...state, trace: [...state.trace, requestTrace] }

  const policyTrace = makeTrace(
    next.scenarioId,
    next.trace.length,
    'policy',
    evaluation.decision === 'allow' ? 'ok' : evaluation.decision === 'deny' ? 'denied' : 'pending',
    `${evaluation.decision.toUpperCase()} · ${evaluation.reason}`,
    'simulator',
  )
  next = { ...next, trace: [...next.trace, policyTrace] }

  if (evaluation.decision === 'deny') {
    // 거부는 실행하지 않고 다음 스텝으로 이동
    return { ...next, cursor: next.cursor + 1 }
  }
  if (evaluation.decision === 'require-approval') {
    // 승인 대기 (cursor는 유지 · 승인 후 재평가)
    const doc = next.docStore[String(step.args.docId ?? '')]
    return {
      ...next,
      status: 'awaiting-approval',
      pendingApproval: {
        step,
        stepIndex: next.cursor,
        diff: {
          docId: String(step.args.docId ?? ''),
          fromVersion: doc?.version ?? 0,
          toBody: String(step.args.replaceWith ?? ''),
        },
      },
    }
  }

  // allow → 실행
  return executeAllowed(next, step)
}

function executeAllowed(
  state: PermissionRunnerState,
  step: PermissionRequestStep,
): PermissionRunnerState {
  const scenarioId = state.scenarioId
  switch (step.tool) {
    case 'searchDocs':
    case 'readDoc':
    case 'proposeEdit': {
      // 저장소 변경 없이 실행됨을 트레이스로만 표시
      return {
        ...state,
        cursor: state.cursor + 1,
        trace: [
          ...state.trace,
          makeTrace(scenarioId, state.trace.length, 'execution', 'ok', `${step.tool} 실행`, 'simulator'),
        ],
      }
    }
    case 'applyEdit': {
      const docId = String(step.args.docId ?? '')
      const doc = state.docStore[docId]
      if (!doc) {
        return terminate(state, 'failed', `applyEdit: 존재하지 않는 문서 ${docId}`)
      }
      const nextDoc: ToolDoc = {
        version: doc.version + 1,
        body: String(step.args.replaceWith ?? ''),
      }
      return {
        ...state,
        cursor: state.cursor + 1,
        docStore: { ...state.docStore, [docId]: nextDoc },
        editsApplied: state.editsApplied + 1,
        trace: [
          ...state.trace,
          makeTrace(scenarioId, state.trace.length, 'execution', 'ok', `applyEdit 실행 · v${doc.version} → v${nextDoc.version}`, 'simulator'),
        ],
      }
    }
    default: {
      // 화이트리스트 밖 도구가 이 지점에 도달했다면 정책이 잘못 통과된 것
      return terminate(state, 'failed', `실행 불가 도구: ${step.tool}`)
    }
  }
}

function runAdminStep(
  state: PermissionRunnerState,
  step: PermissionAdminStep,
): PermissionRunnerState {
  const scenarioId = state.scenarioId
  const doc = state.docStore[step.docId]
  const trace = makeTrace(
    scenarioId,
    state.trace.length,
    'execution',
    'ok',
    `[admin] ${step.op} · ${step.docId}${step.note ? ` — ${step.note}` : ''}`,
    'user',
  )
  if (!doc) {
    return terminate({ ...state, trace: [...state.trace, trace] }, 'failed', `admin: 존재하지 않는 문서 ${step.docId}`)
  }
  const nextDoc: ToolDoc = { version: doc.version + 1, body: step.newBody }
  return {
    ...state,
    cursor: state.cursor + 1,
    docStore: { ...state.docStore, [step.docId]: nextDoc },
    trace: [...state.trace, trace],
  }
}

function terminate(state: PermissionRunnerState, status: RunStatus, reason: string): PermissionRunnerState {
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

// ── 관리자 컨트롤 헬퍼 (UI에서 out-of-band로 호출) ─────────
/**
 * 정책 편집. UI의 관리자 컨트롤에서만 호출되어야 하며, 러너 스텝 시퀀스에서는 사용하지 않는다.
 * 새 정책이 반환되고 러너는 다음 스텝부터 이 정책으로 평가된다.
 */
export function adminUpdatePolicy(
  policy: Policy,
  role: UserRole,
  permissions: ('read' | 'propose' | 'apply' | 'policy-edit')[],
): Policy {
  return {
    ...policy,
    roleGrants: {
      ...policy.roleGrants,
      [role]: permissions,
    },
  }
}
