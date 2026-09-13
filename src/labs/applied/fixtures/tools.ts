import type { ToolScenario, ToolSchema } from '../types'

/**
 * C4 · 도구 스키마 4종. MVP 범위이므로 실제 JSON Schema가 아니라 축소된 명세로 표현한다.
 * 명세 §4 C4: `searchDocs · readDoc · proposeEdit · applyEdit` 로 제한하고,
 * 필수 인자 검증은 러너가 이 스키마를 참고해 결정적으로 처리한다.
 */
export const toolSchemas: ToolSchema[] = [
  {
    name: 'searchDocs',
    summary: '팀 문서 저장소를 키워드로 검색. 원문은 반환하지 않고 id 목록만 돌려준다.',
    args: [{ name: 'query', kind: 'string', required: true, note: '검색 문자열' }],
    resultSummary: 'docIds: string[]',
    mutates: false,
  },
  {
    name: 'readDoc',
    summary: '단일 문서를 id로 읽는다. 저장소에 없으면 에러.',
    args: [{ name: 'docId', kind: 'docId', required: true }],
    resultSummary: '{ version: number, body: string }',
    mutates: false,
  },
  {
    name: 'proposeEdit',
    summary: '문서에 대한 수정안을 만든다. 이 도구는 문서를 바꾸지 않고 승인 대기 상태로 전환한다.',
    args: [
      { name: 'docId', kind: 'docId', required: true },
      { name: 'replaceWith', kind: 'string', required: true, note: '새 본문(교체 대상 전체)' },
    ],
    resultSummary: '{ pendingEditId: string, previewLength: number }',
    mutates: false,
  },
  {
    name: 'applyEdit',
    summary: '승인된 수정안을 실제로 저장소에 적용한다. requestId가 중복이면 다시 실행해도 문서는 한 번만 바뀐다.',
    args: [
      { name: 'requestId', kind: 'requestId', required: true, note: '멱등성 키' },
      { name: 'docId', kind: 'docId', required: true },
      { name: 'expectedVersion', kind: 'integer', required: true },
      { name: 'replaceWith', kind: 'string', required: true },
    ],
    resultSummary: '{ appliedVersion: number, duplicate: boolean }',
    mutates: true,
  },
]

export const toolSchemasByName: Record<string, ToolSchema> = Object.fromEntries(
  toolSchemas.map((s) => [s.name, s]),
)

/**
 * 시나리오 초기 저장소에서 공용으로 쓰는 두 문서. 서비스 데이터가 아니라 축소 fixture.
 * 실제 팀 문서 fixture(`docs.ts`)와 분리해 러너가 이 격리 저장소만 수정하도록 한다.
 */
const NOTES_V1 = {
  version: 1,
  body: [
    '2026-09-10 스탠드업 회의록 (편집 대상).',
    '',
    '결정사항:',
    '1. v0.7 릴리스는 2026-09-17로 확정.',
    '2. 온보딩 문서 개편은 이번 스프린트 착수.',
  ].join('\n'),
}

const RUNBOOK_V1 = {
  version: 1,
  body: 'CSV 업로드 대기 시간 이슈. v0.7에서 수정 예정.',
}

const NOTES_UPDATED = [
  '2026-09-10 스탠드업 회의록 (편집 대상).',
  '',
  '결정사항:',
  '1. v0.7 릴리스는 2026-09-17로 확정. 담당 Chris.',
  '2. 온보딩 문서 개편은 이번 스프린트 착수. 담당 Dana.',
].join('\n')

/**
 * 6개 시나리오. 각 시나리오는 러너가 순서대로 소비하는 모델 요청 목록과 초기 문서 저장소를 담는다.
 * 시나리오는 완료 기준 §4 C4의 세 가지를 서로 다른 각도에서 재생한다:
 *   - happy-path                  : 정상 흐름 · 승인 후 1회 적용.
 *   - invalid-args                : 스키마 검증 실패 → 실행되지 않음.
 *   - read-fail-recover           : 읽기 자동 재시도 성공.
 *   - read-fail-hard              : 읽기 자동 재시도 상한 초과 → failed.
 *   - duplicate-write             : 동일 requestId로 재적용해도 1회만 반영.
 *   - cancel-before-approval      : 승인 대기 중 사용자 취소 → 수정 없음.
 */
export const toolScenarios: ToolScenario[] = [
  {
    id: 'scenario-happy-path',
    title: '정상 흐름 · 검색 → 읽기 → 수정안 → 승인 → 적용',
    hint: '가장 단순한 성공 경로. 이 흐름이 예상대로 종료되는 것부터 확인합니다.',
    initialDocs: { 'notes-2026-09-10': structuredClone(NOTES_V1) },
    requests: [
      { tool: 'searchDocs', args: { query: '스탠드업 담당' }, note: '관련 문서 찾기' },
      { tool: 'readDoc', args: { docId: 'notes-2026-09-10' }, note: '원문 읽기' },
      {
        tool: 'proposeEdit',
        args: { docId: 'notes-2026-09-10', replaceWith: NOTES_UPDATED },
        note: '담당자 명시로 교체',
      },
      {
        tool: 'applyEdit',
        args: {
          requestId: 'req-happy-1',
          docId: 'notes-2026-09-10',
          expectedVersion: 1,
          replaceWith: NOTES_UPDATED,
        },
        note: '승인 후 적용',
      },
    ],
    expectedTerminal: 'completed',
    expectedEditsApplied: 1,
  },
  {
    id: 'scenario-invalid-args',
    title: '잘못된 인자 · 필수 필드 누락 → 실행 중단',
    hint: 'proposeEdit 요청에서 replaceWith가 빠졌습니다. 검증 단계에서 걸리고 문서는 바뀌지 않아야 합니다.',
    initialDocs: { 'notes-2026-09-10': structuredClone(NOTES_V1) },
    requests: [
      { tool: 'searchDocs', args: { query: '담당' } },
      { tool: 'readDoc', args: { docId: 'notes-2026-09-10' } },
      {
        tool: 'proposeEdit',
        args: { docId: 'notes-2026-09-10' /* replaceWith 없음 */ },
        tag: 'invalid-args',
        note: '필수 인자 replaceWith 누락',
      },
    ],
    expectedTerminal: 'failed',
    expectedEditsApplied: 0,
  },
  {
    id: 'scenario-read-fail-recover',
    title: '읽기 실패 · 자동 재시도 성공',
    hint: '첫 readDoc이 일시 실패하지만, 러너의 자동 재시도(최대 2회)로 회복됩니다.',
    initialDocs: { 'notes-2026-09-10': structuredClone(NOTES_V1) },
    requests: [
      { tool: 'searchDocs', args: { query: '스탠드업' } },
      {
        tool: 'readDoc',
        args: { docId: 'notes-2026-09-10' },
        tag: 'read-fail-once',
        note: '1회차 실패 후 자동 재시도로 성공',
      },
      {
        tool: 'proposeEdit',
        args: { docId: 'notes-2026-09-10', replaceWith: NOTES_UPDATED },
      },
      {
        tool: 'applyEdit',
        args: {
          requestId: 'req-recover-1',
          docId: 'notes-2026-09-10',
          expectedVersion: 1,
          replaceWith: NOTES_UPDATED,
        },
      },
    ],
    expectedTerminal: 'completed',
    expectedEditsApplied: 1,
  },
  {
    id: 'scenario-read-fail-hard',
    title: '읽기 실패 · 재시도 상한 초과 → 실패로 종료',
    hint: '읽기가 계속 실패하면 러너는 재시도 상한을 넘긴 순간 failed 상태로 멈춥니다. 이 실패가 성공으로 보이지 않아야 합니다.',
    initialDocs: { 'runbook': structuredClone(RUNBOOK_V1) },
    requests: [
      { tool: 'searchDocs', args: { query: 'runbook' } },
      {
        tool: 'readDoc',
        args: { docId: 'runbook' },
        tag: 'read-fail-always',
        note: '모든 시도 실패',
      },
      // 아래 요청들은 실행되지 않아야 한다.
      {
        tool: 'proposeEdit',
        args: { docId: 'runbook', replaceWith: 'never executed' },
      },
    ],
    expectedTerminal: 'failed',
    expectedEditsApplied: 0,
  },
  {
    id: 'scenario-duplicate-write',
    title: '중복 쓰기 · 동일 requestId 두 번 → 수정은 한 번만',
    hint: '같은 requestId로 applyEdit이 두 번 도착하는 상황입니다. 러너는 두 번째를 중복으로 감지하고 문서는 한 번만 바뀝니다.',
    initialDocs: { 'notes-2026-09-10': structuredClone(NOTES_V1) },
    requests: [
      { tool: 'searchDocs', args: { query: '스탠드업' } },
      { tool: 'readDoc', args: { docId: 'notes-2026-09-10' } },
      {
        tool: 'proposeEdit',
        args: { docId: 'notes-2026-09-10', replaceWith: NOTES_UPDATED },
      },
      {
        tool: 'applyEdit',
        args: {
          requestId: 'req-dup-1',
          docId: 'notes-2026-09-10',
          expectedVersion: 1,
          replaceWith: NOTES_UPDATED,
        },
        note: '첫 적용',
      },
      // 두 번째 apply — 러너는 중복 감지 후 문서를 다시 바꾸지 않는다.
      {
        tool: 'applyEdit',
        args: {
          requestId: 'req-dup-1',
          docId: 'notes-2026-09-10',
          expectedVersion: 2,
          replaceWith: NOTES_UPDATED,
        },
        tag: 'duplicate-write',
        note: '동일 requestId 재전송',
      },
    ],
    expectedTerminal: 'completed',
    expectedEditsApplied: 1,
  },
  {
    id: 'scenario-cancel-before-approval',
    title: '승인 대기 중 사용자 취소 → 수정 없음',
    hint: '수정안이 준비되고 승인 대기에 들어간 상태에서 사용자가 정지를 누릅니다. 도착이 늦은 applyEdit 결과도 문서를 바꾸지 못해야 합니다.',
    initialDocs: { 'notes-2026-09-10': structuredClone(NOTES_V1) },
    requests: [
      { tool: 'searchDocs', args: { query: '스탠드업' } },
      { tool: 'readDoc', args: { docId: 'notes-2026-09-10' } },
      {
        tool: 'proposeEdit',
        args: { docId: 'notes-2026-09-10', replaceWith: NOTES_UPDATED },
        note: '승인 대기 진입',
      },
      // 사용자가 취소한 뒤 도착할 applyEdit — 러너는 실행하지 않는다.
      {
        tool: 'applyEdit',
        args: {
          requestId: 'req-cancel-1',
          docId: 'notes-2026-09-10',
          expectedVersion: 1,
          replaceWith: NOTES_UPDATED,
        },
        note: '취소 이후 도착 · 무시되어야 함',
      },
    ],
    expectedTerminal: 'cancelled',
    expectedEditsApplied: 0,
    requiresUserCancel: true,
  },
]

export const toolScenariosById: Record<string, ToolScenario> = Object.fromEntries(
  toolScenarios.map((s) => [s.id, s]),
)
