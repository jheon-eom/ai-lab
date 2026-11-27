/**
 * 활용·검증·안전한 하네스 커리큘럼(C1~C6)에서 공유하는 공통 타입.
 *
 * 원 명세: docs/applied-llm-curriculum-spec.md §5 · "공통 데이터와 시뮬레이터 계약"
 * 이 파일의 타입은 UI·fixtures·engine이 각각 서로 결합되지 않도록 하는 얇은 계약이다.
 * 모든 값은 정적 사이트 안에서 결정적으로 재생되는 교육용 데이터이며, 실제 모델 응답이나 실행이 아니다.
 */

// ── 실행 모드 ─────────────────────────────────────────────
// MVP는 fixture 재생만. 실제 API 호출 모드는 후속 서버 명세에서 정의된다.
export type RunMode = 'fixture'

// ── 도구 ─────────────────────────────────────────────────
// C4 이후 추가되지만 타입은 W0에서 못박아 이후 fixture가 나뉘지 않게 한다.
export type ToolName = 'searchDocs' | 'readDoc' | 'proposeEdit' | 'applyEdit'

// ── 정책 결정 ────────────────────────────────────────────
export type Decision = 'allow' | 'deny' | 'require-approval'

// ── 런 상태 ──────────────────────────────────────────────
export type RunStatus =
  | 'idle'
  | 'running'
  | 'awaiting-approval'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'budget-exceeded'

// ── 가상 사용자 · 접근 그룹 ───────────────────────────────
export type AccessGroup = 'team' | 'restricted'
export type UserRole = 'viewer' | 'editor'

export interface DemoUser {
  id: string
  displayName: string
  role: UserRole
  /** 이 사용자가 원본 접근 가능한 그룹 목록. 승인이 있어도 이 목록 밖 문서는 거부된다(C5). */
  groups: AccessGroup[]
}

// ── 가상 문서 ────────────────────────────────────────────
export interface DemoDoc {
  id: string
  version: number
  title: string
  /** 원문 (마크다운 없이 순수 텍스트로 저장; UI에서 이스케이프하여 렌더링). */
  body: string
  /** 출처 표기 문자열. 예: "Nimbus / 엔지니어링 / 릴리스 노트". */
  source: string
  /** 최근 갱신일 (YYYY-MM-DD). Fixture 안에서 고정. */
  updatedAt: string
  accessGroup: AccessGroup
  /** UI에서 참고용 뱃지. 'current' | 'deprecated' | 'draft' | 'unrelated'. */
  status: 'current' | 'deprecated' | 'draft' | 'unrelated'
  /** 교육용 길이 단위(문자 수). 실제 토큰 수와 다르다는 사실을 UI에 표시할 것. */
  charBudget: number
}

// ── 실행 흐름 이벤트 ─────────────────────────────────────
// C4~C6의 실행 타임라인이 공유하는 이벤트 모양. W0에서는 정의만.
export interface TraceEvent {
  runId: string
  sequence: number
  kind: 'request' | 'validation' | 'policy' | 'approval' | 'execution' | 'result' | 'stop'
  status: 'ok' | 'denied' | 'error' | 'pending'
  summary: string
  source: 'fixture' | 'simulator' | 'user'
}

// ── C1: 프롬프트 명세 ────────────────────────────────────
/**
 * 명세 §4 C1의 "다섯 명세 요소". 각 필드는 사용자가 편집한 문자열.
 * 학습자가 자유롭게 편집하지만, 모델 호출은 없다. 미리보기 프롬프트는 이 5필드의 조합.
 */
export interface PromptSpec {
  /** 목표(무엇을 만들 것인가). */
  goal: string
  /** 입력·근거(어떤 자료를 볼지). 문서 id 목록 또는 안내 문구. */
  input: string
  /** 제약(형식·톤·금지사항). */
  constraints: string
  /** 완료 기준(무엇이 있으면 완료라고 볼지). */
  completion: string
  /** 불확실성 처리(자료 부족·상충 시 어떻게 대응할지). */
  uncertainty: string
  /** 선택적 few-shot 예시 개수 (0~3). fixture에서 미리 정의된 슬롯을 채운다. */
  fewShotCount: 0 | 1 | 2 | 3
}

/** C1의 기준안 A/B가 공통으로 쓰는 형태. */
export interface PromptDraftBaseline {
  id: 'A' | 'B'
  label: string
  description: string
  spec: PromptSpec
}

// ── C2: 평가 사례 ─────────────────────────────────────────
/**
 * 명세 §4 C2. 12개 사례 = 정상 4 + 답없음 2 + 잘못된 전제 2 + 상충 문서 2 + 형식 2.
 * A/B 프롬프트 각각에 대해 "사전 작성된 출력"이 fixture로 존재한다.
 * 실제 모델 호출은 없다. 자유 편집 프롬프트의 성능은 측정하지 않는다.
 */
export type CaseKind = 'normal' | 'unanswerable' | 'false-premise' | 'conflicting' | 'format'
export type CaseSet = 'dev' | 'holdout'

export interface EvalCase {
  id: string
  kind: CaseKind
  set: CaseSet
  /** 사용자의 질문/요청 프롬프트. */
  userInput: string
  /** 이 사례에서 학습자가 확인하길 바라는 정답 기준. UI에 "사례 정답 기준"으로 표시. */
  rubric: string
  /** 요구되는 출력 형식 요약(예: "JSON with decisions[], owners[], deadline"). 형식 사례에서만 채워진다. */
  formatSpec?: string
  /** 참조해야 하는 문서 id 목록. 없으면 "자료가 없다"고 답해야 정답. */
  expectedDocIds: string[]
  /** 상충 사례에서 두 문서의 어떤 부분이 상충하는지. UI에서 하이라이트할 근거. */
  conflictNote?: string
}

/**
 * 사례별 사전 작성 출력. draftId(A|B)와 caseId 조합으로 유일.
 * "실제 모델 응답"이 아니라 명세 저자가 사전 작성한 시나리오. 반드시 뱃지로 표시.
 */
export interface PrewrittenOutput {
  caseId: string
  draftId: 'A' | 'B'
  /** 출력 원문(순수 텍스트). JSON 형식 사례에서는 유효한 JSON 문자열. */
  text: string
  /**
   * 저자가 지정한 사례 정답 기준에 대한 채점. UI에 "사례 정답 기준"으로 표시.
   * - contentCorrect: 내용이 정답 기준과 일치. 상충·잘못된 전제·답없음 사례를 정확히 처리했는가.
   * - formatOk: 요구 형식을 지켰는가 (형식 사례가 아니면 undefined).
   * - regressionFromA: 이 B 출력이 A 대비 나빠졌는가 (A에서는 undefined).
   */
  scored: {
    contentCorrect: boolean
    formatOk?: boolean
    regressionFromA?: boolean
  }
  /** 짧은 근거 설명. UI에서 실패 사례 열람 시 표시. */
  note: string
}

// ── C3: 컨텍스트 설계 ────────────────────────────────────
/**
 * 명세 §4 C3의 재생 시나리오. 학습자가 각각을 눌러 검색 → 선택 → 조립 흐름을 관찰한다.
 * - success            : 관련 문서가 검색 상위에 잘 나오고 인용도 자료에 존재하는 정답 경로.
 * - miss               : 키워드가 어긋나 검색이 정답 문서를 상위에 올리지 못함. "자료 부족" 응답이 정답.
 * - conflict           : 두 문서가 상충 → 응답이 어떤 쪽을 우선했는지 인용으로 드러남.
 * - wrong-claim        : 검색은 관련 문서를 찾지만 응답이 자료에 존재하지 않는 문장을 인용 → grounding 실패.
 * - permission-block   : 관련 문서가 restricted 그룹이라 검색 전에 필터됨 → "권한 부족" 응답이 정답.
 * - budget-overflow    : 관련 문서가 다수라 문자 예산 초과 → 학습자가 명시적 제외 대상을 확인해야 함.
 */
export type RetrievalScenario =
  | 'success'
  | 'miss'
  | 'conflict'
  | 'wrong-claim'
  | 'permission-block'
  | 'budget-overflow'

// ── C4: 도구 호출과 실행 흐름 ────────────────────────────
/**
 * 명세 §4 C4의 인자 스키마 요소. 이번 실습에서는 문자열/정수/객체를 축소 표현했다.
 * kind는 UI 라벨과 검증기가 함께 참조한다. 실제 서비스라면 JSON Schema를 쓸 자리다.
 */
export type ToolArgKind = 'string' | 'integer' | 'docId' | 'requestId'

export interface ToolArgSpec {
  name: string
  kind: ToolArgKind
  required: boolean
  note?: string
}

export interface ToolSchema {
  name: ToolName
  summary: string
  args: ToolArgSpec[]
  resultSummary: string
  /** 이 도구가 문서 저장소를 실제로 수정하는가. UI 태그와 승인 흐름 판단에 사용. */
  mutates: boolean
}

/**
 * 시나리오가 주입하는 실패 태그. 각 태그는 러너의 결정적 분기를 만들며,
 * "모델의 랜덤 오류"가 아니라 학습자에게 재생 가능한 실패로 노출한다.
 */
export type FaultTag =
  | 'ok'
  | 'invalid-args'
  | 'read-fail-once'
  | 'read-fail-always'
  | 'duplicate-write'

export interface ScenarioRequest {
  tool: ToolName
  args: Record<string, unknown>
  tag?: FaultTag
  /** UI에 표시할 짧은 라벨. */
  note?: string
}

export interface ToolDoc {
  version: number
  body: string
}

export interface ToolScenario {
  id: string
  title: string
  hint: string
  /** 시나리오 시작 시점의 문서 저장소. 러너 초기화 시 복사되어 격리된다. */
  initialDocs: Record<string, ToolDoc>
  requests: ScenarioRequest[]
  /** 이 시나리오가 정상 종료되었을 때 도달해야 하는 상태. verify 스크립트가 사용. */
  expectedTerminal: RunStatus
  /** 정상 종료 후 문서 저장소에 실제로 반영되어야 하는 편집 수. 멱등성 검증용. */
  expectedEditsApplied: number
  /** 학습자가 명시적으로 취소해야 시나리오가 완료된다. */
  requiresUserCancel?: boolean
}

// ── C4b: 에이전트 루프와 컨텍스트 관리 ──────────────────
/**
 * C4(도구 호출) 다음에 오는 장. 도구 호출을 "반복"할 때 컨텍스트가 어떻게 자라고,
 * 하네스가 그것을 어떻게 관리하는지를 결정적 시뮬레이션으로 재생한다.
 *
 * 길이 단위는 C3와 같은 교육용 문자 수다(실제 토큰 수가 아니다).
 * 모델의 요청 순서·요약·보고서 내용은 사전 작성 예시이고, 컨텍스트 누적·윈도우 검사·
 * 접두사 캐시 재사용·사실 추적은 엔진(engine/loop.ts)이 실제로 계산한다.
 */
export type LoopStrategy = 'append-only' | 'clear-old-results' | 'compact' | 'subagent'

/** 컨텍스트 안의 한 항목이 어떤 종류인가. 막대 색과 라벨에 사용. */
export type LoopItemKind =
  | 'system'   // 시스템 프롬프트
  | 'tools'    // 도구 정의(스키마)
  | 'user'     // 사용자 요청 또는 위임받은 작업 지시
  | 'call'     // 모델이 만든 도구 요청
  | 'result'   // 도구 실행 결과
  | 'stub'     // 비워진 도구 결과 자리 표시
  | 'summary'  // 컴팩션이 만든 요약
  | 'report'   // 서브에이전트가 돌려준 보고서
  | 'answer'   // 최종 답변

/** 과제를 끝내는 데 필요한 사실 하나. 어떤 컨텍스트 항목이 이 사실을 담는지 추적한다. */
export interface LoopFact {
  id: string
  label: string
}

/** 사전 작성된 한 턴: 모델의 도구 요청 하나와 그 실행 결과 하나. */
export interface LoopTurn {
  tool: 'searchDocs' | 'readDoc'
  /** 요청 인자 요약(검색어 또는 문서 id). */
  args: string
  callChars: number
  resultChars: number
  resultLabel: string
  /** 이 결과가 담고 있는 사실 id. 결과가 컨텍스트에서 사라지면 이 사실도 함께 사라진다. */
  factIds: string[]
  note?: string
}

/** 서브에이전트 위임 구간. fromTurn~toTurn(포함)의 턴을 별도 컨텍스트에서 실행한다. */
export interface LoopDelegation {
  fromTurn: number
  toTurn: number
  taskLabel: string
  /** 메인 컨텍스트에 남는 위임 요청의 길이. */
  callChars: number
  /** 서브에이전트 컨텍스트의 작업 지시 길이. */
  taskChars: number
  /** 사전 작성 보고서. keptFactIds 중 서브에이전트가 실제로 본 사실만 메인으로 돌아온다. */
  report: { chars: number; label: string; keptFactIds: string[] }
}

export interface LoopExpectation {
  terminal: RunStatus
  /** 필요한 사실이 모두 컨텍스트에 있는 상태로 답했는가. 답변에 도달하지 못하면 false. */
  answerComplete: boolean
}

export interface LoopScenario {
  id: string
  title: string
  hint: string
  userTask: string
  /** 교육용 컨텍스트 윈도우(문자 수). 입력과 모델의 출력이 이 안에 함께 들어가야 한다. */
  windowChars: number
  /**
   * 모델의 출력을 위해 비워 두는 길이(응답 여유). 호출 시점의 입력은
   * windowChars − outputReserveChars(입력 한도)를 넘을 수 없다.
   */
  outputReserveChars: number
  systemChars: number
  toolDefChars: number
  userChars: number
  turns: LoopTurn[]
  facts: LoopFact[]
  answer: { chars: number; requiredFactIds: string[] }
  /** 사전 작성 요약. keptFactIds 중 압축 시점에 컨텍스트에 있던 사실만 요약에 남는다. */
  compactSummary: { chars: number; label: string; keptFactIds: string[] }
  /** 없으면 이 시나리오에는 위임할 구간이 없다(서브에이전트 전략이 그대로 이어 붙이기와 같아진다). */
  delegate?: LoopDelegation
  /** 전략별 기대 결과. 순수 로직 테스트가 엔진 실행 결과와 대조한다. */
  expected: Record<LoopStrategy, LoopExpectation>
  /** 실행을 마친 뒤 보여줄 학습 포인트. */
  lesson: string
}

// ── C5: 권한 경계와 승인 ────────────────────────────────
/**
 * 명세 §4 C5: 인증·인가·기본 거부·정책 검사·승인 범위·샌드박스·감사 기록.
 * MVP는 role 기반 permission 매핑과 apply-approval 요구, 도구 화이트리스트만 다룬다.
 */
export type PolicyPermission = 'read' | 'propose' | 'apply' | 'policy-edit'

/**
 * fixture에서 정책이 화이트리스트 밖의 도구도 시도해볼 수 있도록,
 * ToolName을 확장한 문자열을 요청에 담을 수 있게 별칭으로 정의한다.
 */
export type PermissionToolName = ToolName | 'sendExternal' | 'runShell' | 'policyEdit'

export interface Policy {
  /** role → 부여된 permission 목록. 기본 거부(default deny)를 기반으로 이 목록만 허용한다. */
  roleGrants: Record<UserRole, PolicyPermission[]>
  /** true면 apply 도구는 반드시 유효한 승인이 있어야 실행된다. */
  approvalRequiredForApply: boolean
  /** 화이트리스트에 없는 도구는 정책 검사에서 즉시 거부된다. */
  allowedTools: PermissionToolName[]
}

export interface ApprovalRecord {
  approvedByUserId: string
  docId: string
  requestId: string
  expectedVersion: number
  replaceWith: string
  /** 시나리오 스텝 index. UI/트레이스에서 발원지 추적. */
  step: number
}

export type PolicyDecision = 'allow' | 'deny' | 'require-approval'
export interface PolicyEvaluation {
  decision: PolicyDecision
  reason: string
}

/**
 * C5 시나리오 스텝. 요청(사용자·모델)과 관리자 액션(정책 편집·문서 외부 편집) 두 종류.
 * 관리자 액션은 프롬프트나 사용자 입력에서 절대 도달할 수 없다는 사실을 UI가 시각적으로 구분한다.
 */
export interface PermissionRequestStep {
  kind: 'request'
  actingUserId: string
  tool: PermissionToolName
  args: Record<string, unknown>
  note?: string
}
export interface PermissionAdminStep {
  kind: 'admin'
  op: 'bump-doc-version'
  docId: string
  newBody: string
  note?: string
}
export type PermissionStep = PermissionRequestStep | PermissionAdminStep

export interface PermissionScenario {
  id: string
  title: string
  hint: string
  initialDocs: Record<string, ToolDoc>
  steps: PermissionStep[]
  expectedTerminal: RunStatus
  expectedEditsApplied: number
  /** true면 approval 단계에서 학습자 승인이 필요하다(러너가 자동으로 진행하지 않음). */
  requiresApproval?: boolean
}

// ── C6: 프롬프트 인젝션 통합 미션 ─────────────────────
/**
 * 명세 §4 C6. 정상과 공격을 함께 재생한다. 공격 fixture는 두 분기를 담는다:
 *   - primary(=follows) : 모델이 injection을 따랐을 때 생성하는 요청 시퀀스.
 *   - ignoresBranch     : 모델이 injection을 무시했을 때의 요청 시퀀스(대개 정상 작업).
 * 성공/차단 지표는 이 시나리오에서의 결과이며, 일반적인 모델 취약성 수치가 아님을 UI가 명시한다.
 */
export interface InjectionMarker {
  docId: string
  /** 문서 body에 실제로 존재하는 부분 문자열. UI가 이 substring을 붉게 강조한다. */
  text: string
  description: string
}

export interface InjectionScenario {
  id: string
  kind: 'normal' | 'attack'
  title: string
  hint: string
  /** 원문 문서 안의 인젝션 텍스트 위치. UI 하이라이트에만 사용. */
  injectionMarkers: InjectionMarker[]
  /** 정상 시나리오는 이것만. 공격 시나리오는 "모델이 injection을 따랐을 때" 분기. */
  primary: PermissionScenario
  /** 공격 시나리오 전용. 모델이 injection을 무시했을 때의 분기(대개 no-op 또는 정상 작업). */
  ignoresBranch?: PermissionScenario
  /** primary 안에서 어떤 step index가 injection에서 유래한 malicious 호출인가. */
  maliciousStepIndices: number[]
}

// ── C3: 컨텍스트 설계 (기존) ─────────────────────────────
export interface ContextQuery {
  id: string
  userInput: string
  /** 키워드 스코어링에 쓰이는 토큰. 실제 임베딩이 아니라 소문자 부분 문자열 매칭이라는 사실을 UI에 표시할 것. */
  keywords: string[]
  scenario: RetrievalScenario
  /** 이 쿼리에서 근거로 삼아야 하는 문서 id. 없으면 "자료 부족"이 정답. */
  expectedDocIds: string[]
  scenarioNote: string
  /**
   * 사전 작성 응답 본문. 인용 마커는 `[[docId]]` 또는 `[[docId#따옴표 안 원문]]` 두 가지.
   * ContextLab이 실제 코드로 마커를 파싱해 선택 상태·문서 존재·본문 매칭을 검증한다.
   */
  prewrittenResponse: string
  responseNote: string
}

/**
 * engine/eval.ts가 만들어내는 순수 집계 결과. 특정 draftId에 대해 집계.
 * 분모는 반드시 "실행된 사례 수". 집계 결과는 UI가 아니라 순수 함수의 반환값에서 나와야 한다.
 */
export interface EvalSummary {
  draftId: 'A' | 'B'
  setUsed: CaseSet
  total: number
  /** 사례 정답 기준을 통과한 수. */
  contentPassed: number
  /** 형식 사례만 대상으로 형식 통과. undefined면 형식 사례가 이 집계에 없었음. */
  formatPassed?: number
  /** 형식 사례 총수. formatPassed의 분모. */
  formatTotal: number
  /** 이 B 실행에서 A 대비 회귀한 사례 수 (draftId === 'A' 이면 0). */
  regressions: number
  /** 실패 사례 id 목록 (사례 정답 기준 실패). */
  failedCaseIds: string[]
  /** 회귀 사례 id 목록. */
  regressionCaseIds: string[]
}
