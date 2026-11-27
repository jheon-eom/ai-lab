import type { LoopScenario, LoopStrategy, LoopTurn } from '../types'
// 확장자를 명시해 Node가 이 파일을 타입만 지우고 바로 실행할 수 있게 한다
// (tests/verify-applied-loop.mjs가 fixture와 엔진을 복제하지 않고 그대로 불러온다).
import { docsById } from './docs.ts'

/**
 * C4b · AgentLoopLab이 재생하는 4개 시나리오.
 *
 * 같은 팀 문서 도우미가 도구를 여러 번 불러 답을 만드는 과정이다. 읽기 결과의 길이는
 * 팀 문서 fixture(docs.ts)의 charBudget을 그대로 쓴다. 모델의 요청 순서, 요약과 보고서에
 * 어떤 사실이 남는지는 사전 작성 예시이고, 그 결과로 컨텍스트가 얼마나 차는지·무엇이
 * 사라지는지는 엔진이 계산한다.
 *
 * 시나리오마다 통하는 전략이 다르도록 구성했다. 어느 전략도 항상 이기지 않는다.
 */

/**
 * 교육용 컨텍스트 윈도우. 네 시나리오가 같은 값을 써서 서로 비교할 수 있다.
 * 입력과 출력이 같은 윈도우를 나눠 쓰므로 출력 몫(응답 여유)을 떼어 두고,
 * 호출 시점의 입력은 나머지 1900자(입력 한도)를 넘을 수 없다.
 * 모델의 모든 출력(도구 요청·답변·요약·보고서)은 응답 여유 이하로 잡았다.
 */
const OUTPUT_RESERVE_CHARS = 260
const WINDOW_CHARS = 1900 + OUTPUT_RESERVE_CHARS
const SYSTEM_CHARS = 200
const TOOL_DEF_CHARS = 240
const USER_CHARS = 90
const CALL_CHARS = 30
const SEARCH_RESULT_CHARS = 60

function search(query: string, note?: string): LoopTurn {
  return {
    tool: 'searchDocs',
    args: query,
    callChars: CALL_CHARS,
    resultChars: SEARCH_RESULT_CHARS,
    resultLabel: `검색 결과 · "${query}"`,
    factIds: [],
    note,
  }
}

function read(docId: string, factIds: string[], note?: string): LoopTurn {
  const doc = docsById[docId]
  return {
    tool: 'readDoc',
    args: docId,
    callChars: CALL_CHARS,
    resultChars: doc.charBudget,
    resultLabel: doc.title,
    factIds,
    note,
  }
}

export const loopStrategies: { id: LoopStrategy; label: string; summary: string }[] = [
  {
    id: 'append-only',
    label: '그대로 이어 붙이기',
    summary: '아무것도 지우지 않는다. 손실이 없고 캐시 재사용이 가장 많지만, 입력 한도에 닿으면 멈춘다.',
  },
  {
    id: 'clear-old-results',
    label: '오래된 결과 비우기',
    summary: '최근 2개를 뺀 도구 결과를 자리 표시로 바꾼다. 모델 호출은 늘지 않지만, 비운 내용은 다시 읽기 전에는 없고 앞부분이 바뀔 때마다 캐시가 끊긴다.',
  },
  {
    id: 'compact',
    label: '요약 압축',
    summary: '입력 한도의 75%를 넘으면 지금까지의 기록을 요약 하나로 바꾼다. 요약을 쓰는 호출이 1회 더 들고, 요약에 없는 내용은 사라진다.',
  },
  {
    id: 'subagent',
    label: '서브에이전트 위임',
    summary: '일부 구간을 별도 컨텍스트에서 실행하고 보고서만 받는다. 메인은 가볍게 유지되지만 전체 처리량은 늘고, 보고서에 없는 내용은 메인이 모른다.',
  },
]

export const loopScenarios: LoopScenario[] = [
  // ── A: 짧은 작업 · 관리가 필요 없다 ─────────────────────
  {
    id: 'loop-short-lookup',
    title: '짧은 작업 · 문서 하나만 읽으면 끝',
    hint: '검색 1회, 읽기 1회. 컨텍스트가 입력 한도의 절반 정도에서 끝난다.',
    userTask: 'v0.7 릴리스 날짜와 담당자를 알려줘.',
    windowChars: WINDOW_CHARS,
    outputReserveChars: OUTPUT_RESERVE_CHARS,
    systemChars: SYSTEM_CHARS,
    toolDefChars: TOOL_DEF_CHARS,
    userChars: USER_CHARS,
    turns: [
      search('v0.7 릴리스', '관련 문서 찾기'),
      read('doc-standup-2026-09-10', ['release-date', 'release-owner'], '일정과 담당 확인'),
    ],
    facts: [
      { id: 'release-date', label: 'v0.7 릴리스 날짜 2026-09-17' },
      { id: 'release-owner', label: '릴리스 담당 Chris' },
    ],
    answer: { chars: 120, requiredFactIds: ['release-date', 'release-owner'] },
    compactSummary: {
      chars: 200,
      label: '요약 · 릴리스 일정과 담당',
      keptFactIds: ['release-date', 'release-owner'],
    },
    expected: {
      'append-only': { terminal: 'completed', answerComplete: true },
      'clear-old-results': { terminal: 'completed', answerComplete: true },
      compact: { terminal: 'completed', answerComplete: true },
      subagent: { terminal: 'completed', answerComplete: true },
    },
    lesson:
      '입력 한도에 여유가 있는 작업은 네 전략의 결과가 같습니다. 이럴 때는 아무것도 하지 않는 쪽이 가장 단순하고, 앞부분을 그대로 두므로 캐시 재사용도 가장 많습니다. 컨텍스트 관리는 필요해질 때만 넣습니다.',
  },

  // ── B: 긴 조사 · 처음에 읽은 사실이 끝까지 필요 ─────────
  {
    id: 'loop-release-readiness',
    title: '긴 조사 · 처음 읽은 사실이 마지막 답에 필요',
    hint: '문서 5개를 읽는다. 일정·담당은 초반에, 정책 주의점은 후반에 나온다.',
    userTask: 'v0.7 릴리스 준비 상태를 점검해줘. 일정·담당·미해결 이슈와 리뷰·lint 정책 주의점을 포함해서.',
    windowChars: WINDOW_CHARS,
    outputReserveChars: OUTPUT_RESERVE_CHARS,
    systemChars: SYSTEM_CHARS,
    toolDefChars: TOOL_DEF_CHARS,
    userChars: USER_CHARS,
    turns: [
      search('v0.7 릴리스', '관련 문서 찾기'),
      read('doc-standup-2026-09-10', ['release-date', 'release-owner', 'perf-open'], '일정·담당·미확인 사항'),
      read('doc-release-notes-v0-6', ['csv-issue'], 'v0.7로 넘어온 이슈'),
      search('리뷰 정책 lint', '정책 문서 찾기'),
      read('doc-code-review-guide-v2', ['pr-size-limit'], '현행 리뷰 정책'),
      read('doc-code-review-guide-v1', [], '폐기된 문서 · 답에 쓸 내용 없음'),
      read('doc-lint-policy', ['oxlint-switch'], '최근 lint 공지'),
    ],
    facts: [
      { id: 'release-date', label: 'v0.7 릴리스 날짜 2026-09-17' },
      { id: 'release-owner', label: '릴리스 담당 Chris' },
      { id: 'perf-open', label: '성능 회귀 원인 미확인' },
      { id: 'csv-issue', label: '대량 CSV 업로드 이슈 · v0.7 수정 예정' },
      { id: 'pr-size-limit', label: 'PR 800줄 초과 시 반려 가능' },
      { id: 'oxlint-switch', label: '프론트엔드 lint는 oxlint로 전환' },
    ],
    answer: {
      chars: 180,
      requiredFactIds: ['release-date', 'release-owner', 'perf-open', 'csv-issue', 'pr-size-limit', 'oxlint-switch'],
    },
    compactSummary: {
      chars: 260,
      label: '요약 · 일정·담당·이슈·PR 크기 규정을 항목별로 보존',
      keptFactIds: ['release-date', 'release-owner', 'perf-open', 'csv-issue', 'pr-size-limit'],
    },
    delegate: {
      fromTurn: 3,
      toTurn: 6,
      taskLabel: '리뷰·lint 정책 주의점 조사',
      callChars: 40,
      taskChars: 80,
      report: {
        chars: 160,
        label: '보고서 · 정책 주의점 2가지',
        keptFactIds: ['pr-size-limit', 'oxlint-switch'],
      },
    },
    expected: {
      'append-only': { terminal: 'budget-exceeded', answerComplete: false },
      'clear-old-results': { terminal: 'completed', answerComplete: false },
      compact: { terminal: 'completed', answerComplete: true },
      subagent: { terminal: 'completed', answerComplete: true },
    },
    lesson:
      '그대로 이어 붙이면 답을 쓰기 전에 입력 한도를 넘습니다. 오래된 결과를 비우면 끝까지 가지만 초반에 읽은 일정·담당이 사라져 답이 불완전합니다. 사실을 항목별로 보존한 요약이나, 후반 조사를 떼어 낸 위임은 끝까지 갑니다. 대신 요약은 호출 1회, 위임은 전체 처리량을 더 씁니다.',
  },

  // ── C: 정확한 수치가 초반에 · 요약이 수치를 뭉갠다 ──────
  {
    id: 'loop-policy-diff-early',
    title: '수치 비교 · 정확한 숫자를 초반에 읽음',
    hint: '가이드 v1·v2를 먼저 읽고, 그 뒤에 최근 공지를 확인한다.',
    userTask: '코드 리뷰 가이드 v1과 v2에서 바뀐 수치를 정확히 비교하고, 최근 공지에 추가 변경이 있는지도 확인해줘.',
    windowChars: WINDOW_CHARS,
    outputReserveChars: OUTPUT_RESERVE_CHARS,
    systemChars: SYSTEM_CHARS,
    toolDefChars: TOOL_DEF_CHARS,
    userChars: USER_CHARS,
    turns: [
      search('코드 리뷰 가이드', '가이드 문서 찾기'),
      read('doc-code-review-guide-v1', ['v1-reviewers-2', 'v1-pr-200'], '폐기된 v1의 수치'),
      read('doc-code-review-guide-v2', ['v2-first-comment-24h', 'v2-pr-400-800'], '현행 v2의 수치'),
      search('리뷰 정책 최근 공지', '공지 찾기'),
      read('doc-lint-policy', ['lint-oxlint-only'], '최근 lint 공지'),
      read('doc-standup-2026-09-10', [], '리뷰 정책 관련 결정 없음을 확인'),
    ],
    facts: [
      { id: 'v1-reviewers-2', label: 'v1 · reviewer 2명 승인 필수' },
      { id: 'v1-pr-200', label: 'v1 · PR 200줄 이하 권장' },
      { id: 'v2-first-comment-24h', label: 'v2 · 24시간 이내 첫 코멘트' },
      { id: 'v2-pr-400-800', label: 'v2 · 400줄 이하 권장, 800줄 초과 반려 가능' },
      { id: 'lint-oxlint-only', label: '공지 · 리뷰어는 oxlint 결과만 요구' },
    ],
    answer: {
      chars: 190,
      requiredFactIds: ['v1-reviewers-2', 'v1-pr-200', 'v2-first-comment-24h', 'v2-pr-400-800', 'lint-oxlint-only'],
    },
    compactSummary: {
      chars: 240,
      label: '요약 · "v2에서 reviewer 요건 폐기, PR 크기 권장 완화, lint는 oxlint" (숫자 없음)',
      keptFactIds: ['v1-reviewers-2', 'lint-oxlint-only'],
    },
    delegate: {
      fromTurn: 3,
      toTurn: 5,
      taskLabel: '최근 공지에 리뷰 정책 변경이 있는지 확인',
      callChars: 40,
      taskChars: 80,
      report: {
        chars: 140,
        label: '보고서 · 공지 확인 결과 1가지',
        keptFactIds: ['lint-oxlint-only'],
      },
    },
    expected: {
      'append-only': { terminal: 'budget-exceeded', answerComplete: false },
      'clear-old-results': { terminal: 'completed', answerComplete: false },
      compact: { terminal: 'completed', answerComplete: false },
      subagent: { terminal: 'completed', answerComplete: true },
    },
    lesson:
      '이 요약은 흐름만 남기고 숫자를 버렸습니다. 요약은 문장으로는 그럴듯해도 "200줄", "24시간" 같은 정확한 값이 빠지면 수치 비교를 할 수 없습니다. 비교에 쓸 원문은 메인에 그대로 두고, 곁가지 확인만 위임한 경우에만 답이 완전했습니다.',
  },

  // ── D: 필요한 내용이 최근 결과에만 · 잘못된 위임 ────────
  {
    id: 'loop-policy-diff-late',
    title: '수치 비교 · 정확한 숫자를 마지막에 읽음',
    hint: '최근 공지를 먼저 훑고, 가이드 v1·v2를 마지막에 읽는다.',
    userTask: '최근 공지를 훑어본 뒤, 코드 리뷰 가이드 v1과 v2에서 바뀐 수치를 정확히 비교해줘.',
    windowChars: WINDOW_CHARS,
    outputReserveChars: OUTPUT_RESERVE_CHARS,
    systemChars: SYSTEM_CHARS,
    toolDefChars: TOOL_DEF_CHARS,
    userChars: USER_CHARS,
    turns: [
      search('최근 공지', '공지 찾기'),
      read('doc-standup-2026-09-10', [], '리뷰 정책 관련 결정 없음'),
      read('doc-release-notes-v0-6', [], '리뷰 정책과 무관'),
      read('doc-lint-policy', [], '이 과제의 수치 비교에는 쓰이지 않음'),
      search('코드 리뷰 가이드', '가이드 문서 찾기'),
      read('doc-code-review-guide-v1', ['v1-reviewers-2', 'v1-pr-200'], '폐기된 v1의 수치'),
      read('doc-code-review-guide-v2', ['v2-first-comment-24h', 'v2-pr-400-800'], '현행 v2의 수치'),
    ],
    facts: [
      { id: 'v1-reviewers-2', label: 'v1 · reviewer 2명 승인 필수' },
      { id: 'v1-pr-200', label: 'v1 · PR 200줄 이하 권장' },
      { id: 'v2-first-comment-24h', label: 'v2 · 24시간 이내 첫 코멘트' },
      { id: 'v2-pr-400-800', label: 'v2 · 400줄 이하 권장, 800줄 초과 반려 가능' },
    ],
    answer: {
      chars: 190,
      requiredFactIds: ['v1-reviewers-2', 'v1-pr-200', 'v2-first-comment-24h', 'v2-pr-400-800'],
    },
    compactSummary: {
      chars: 180,
      label: '요약 · "최근 공지에는 리뷰 수치 변경 없음"',
      keptFactIds: [],
    },
    delegate: {
      fromTurn: 4,
      toTurn: 6,
      taskLabel: '가이드 v1·v2 비교',
      callChars: 40,
      taskChars: 80,
      report: {
        chars: 150,
        label: '보고서 · "v2에서 reviewer 2명 요건 폐기, PR 크기 권장 완화" (숫자 없음)',
        keptFactIds: ['v1-reviewers-2'],
      },
    },
    expected: {
      'append-only': { terminal: 'budget-exceeded', answerComplete: false },
      'clear-old-results': { terminal: 'completed', answerComplete: true },
      compact: { terminal: 'completed', answerComplete: true },
      subagent: { terminal: 'completed', answerComplete: false },
    },
    lesson:
      '필요한 내용이 가장 최근 결과에만 있으면, 오래된 결과를 비우는 것만으로 답이 완전하고 모델 호출도 늘지 않습니다. 다만 호출마다 앞부분이 바뀌어 캐시가 끊기므로 새로 처리하는 양은 요약 압축보다 많습니다. 반대로 정작 숫자가 필요한 비교 자체를 위임하면, 메인은 요점만 적힌 보고서밖에 못 봅니다. 무엇을 위임하고 보고서에 무엇을 담게 할지가 결과를 가릅니다.',
  },
]

export const loopScenariosById: Record<string, LoopScenario> = Object.fromEntries(
  loopScenarios.map((s) => [s.id, s]),
)
