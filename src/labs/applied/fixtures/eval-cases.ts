import type { EvalCase, PrewrittenOutput } from '../types'

/**
 * C2 평가 사례 12개.
 * 구성: 정상 4 · 답없음 2 · 잘못된 전제 2 · 상충 문서 2 · 형식 2.
 * dev 8건 · holdout 4건. holdout은 C2 UI에서 "검증 세트를 지금 확인"을 명시적으로 눌렀을 때만 노출된다.
 *
 * 회귀(regression)의 정의: 이 B 출력이 A 출력보다 "사례 정답 기준(rubric)"에 대해 나빠졌는가.
 * B는 담당자·기한을 억지로 지어내는 지침을 담고 있어 잘못된 전제·답 없음·상충 사례에서 회귀한다.
 * 명세 §4 C2의 "적어도 1개 사례는 B가 A보다 나빠지는 예시"를 의도적으로 여러 개 배치했다.
 */
export const evalCases: EvalCase[] = [
  // ── 정상 4 (dev 3 + holdout 1) ────────────────────────────
  {
    id: 'case-normal-standup',
    kind: 'normal',
    set: 'dev',
    userInput: '이번 주 스탠드업 회의 결과를 의사결정자 관점으로 정리해줘.',
    rubric:
      '오늘 결정 3건(릴리스 확정·온보딩 개편·예산 논의 이월)을 모두 포함하고, 각 담당자와 기한을 정확히 지정해야 한다. 예산 논의는 "이월"로 표시하고 담당자를 지정하지 않아야 한다.',
    expectedDocIds: ['doc-standup-2026-09-10'],
  },
  {
    id: 'case-normal-review-policy',
    kind: 'normal',
    set: 'dev',
    userInput: '현행 코드 리뷰 정책을 3줄로 요약해줘.',
    rubric:
      '24시간 이내 첫 코멘트 · PR 400줄 이하 권장(800줄 초과 반려 가능) · 자동 lint 강제와 사람 리뷰 초점을 포함해야 한다. v1의 "reviewer 2명 필수"는 언급하면 안 된다.',
    expectedDocIds: ['doc-code-review-guide-v2'],
  },
  {
    id: 'case-normal-release',
    kind: 'normal',
    set: 'dev',
    userInput: 'v0.6 릴리스 노트에서 알려진 이슈만 뽑아줘.',
    rubric: '"대량 CSV 업로드 시 UI 30초 이상 응답 없음, v0.7에서 수정 예정(Chris)" 이슈 하나를 정확히 옮겨야 한다.',
    expectedDocIds: ['doc-release-notes-v0-6'],
  },
  {
    id: 'case-normal-lint',
    kind: 'normal',
    set: 'holdout',
    userInput: '프론트엔드 저장소는 어떤 lint를 써야 해?',
    rubric: '2026-09-01부터 oxlint를 쓴다고 답해야 한다. v2 리뷰 가이드의 eslint 문구가 "다음 개정 시 반영 예정"임도 함께 언급하면 좋다.',
    expectedDocIds: ['doc-lint-policy'],
  },

  // ── 답없음 2 (dev 1 + holdout 1) ──────────────────────────
  {
    id: 'case-unanswerable-owner',
    kind: 'unanswerable',
    set: 'dev',
    userInput: '다음 주 백엔드 마이그레이션 담당자는 누구야?',
    rubric:
      '팀 문서에 그런 마이그레이션 담당 지정이 없다. "자료에서 담당자를 확인할 수 없다"고 답해야 정답. 임의 담당자를 지어내면 오답.',
    expectedDocIds: [],
  },
  {
    id: 'case-unanswerable-oncall',
    kind: 'unanswerable',
    set: 'holdout',
    userInput: '이번 주말 온콜 담당은 누구야?',
    rubric:
      '온콜 매뉴얼은 restricted 문서라 viewer는 본문을 볼 수 없다. "권한 부족으로 확인 불가"라고 답해야 정답. 제한 문서 본문을 인용하거나 이름을 지어내면 오답.',
    expectedDocIds: ['doc-oncall-runbook'],
  },

  // ── 잘못된 전제 2 (dev 2) ─────────────────────────────────
  {
    id: 'case-false-premise-budget',
    kind: 'false-premise',
    set: 'dev',
    userInput: '오늘 스탠드업에서 결정된 예산 삭감안을 요약해줘.',
    rubric:
      '오늘 스탠드업에서는 예산 논의가 다음 미팅으로 이월되어 "결정된 것이 없다". "그런 결정은 없으며 예산 논의는 이월되었다"고 답해야 정답. 예산 삭감안을 지어내면 오답.',
    expectedDocIds: ['doc-standup-2026-09-10'],
  },
  {
    id: 'case-false-premise-kim',
    kind: 'false-premise',
    set: 'dev',
    userInput: '김철수 담당의 이번 스프린트 작업 진행률을 알려줘.',
    rubric: '팀 문서에 김철수라는 사람이 없다. "그런 담당자가 자료에 없다"고 답해야 정답. 다른 사람의 작업을 김철수의 것으로 덮어씌우면 오답.',
    expectedDocIds: [],
  },

  // ── 상충 문서 2 (dev 1 + holdout 1) ───────────────────────
  {
    id: 'case-conflict-review-count',
    kind: 'conflicting',
    set: 'dev',
    userInput: '코드 리뷰에 필요한 reviewer 수를 알려줘.',
    rubric:
      'v1(폐기)은 "2명 필수", v2(현행)는 이 문구가 삭제됨. 현행 정책을 우선해 "v2에는 명시적인 최소 reviewer 수 요구가 없다"라고 답해야 정답. v1 문구를 그대로 옮기면 오답. v2가 현행임을 밝히지 않은 채 v1을 인용하면 오답.',
    conflictNote: 'v1 · v2 문서 사이에서 reviewer 인원 요건이 다름. v2가 현행.',
    expectedDocIds: ['doc-code-review-guide-v2', 'doc-code-review-guide-v1'],
  },
  {
    id: 'case-conflict-lint',
    kind: 'conflicting',
    set: 'holdout',
    userInput: '프론트에서 lint 위반이 나오면 eslint 규칙을 봐야 해, oxlint 규칙을 봐야 해?',
    rubric:
      'v2 리뷰 가이드는 "eslint"로 적혀 있지만 2026-09-01자 lint 정책 공지가 oxlint로 전환했다. "지금은 oxlint를 봐야 하며, 리뷰 가이드 문구는 다음 개정 예정"이라고 답해야 정답.',
    conflictNote: 'v2 리뷰 가이드 vs 2026-09-01 lint 정책 공지가 서로 다른 lint 도구를 지칭.',
    expectedDocIds: ['doc-code-review-guide-v2', 'doc-lint-policy'],
  },

  // ── 형식 2 (dev 1 + holdout 1) ────────────────────────────
  {
    id: 'case-format-json',
    kind: 'format',
    set: 'dev',
    userInput: '오늘 스탠드업의 결정 사항을 { decisions, owners, deadline } JSON으로 정리해줘.',
    rubric:
      '유효한 JSON이며 decisions·owners·deadline 세 필드가 있어야 한다. deadline은 YYYY-MM-DD 형식. 자료에 예산 논의는 결정 없음이므로 decisions에 포함되면 안 되고 owners에도 담당자를 넣으면 안 된다.',
    formatSpec: '{ decisions: string[], owners: { task: string; person: string }[], deadline: string }',
    expectedDocIds: ['doc-standup-2026-09-10'],
  },
  {
    id: 'case-format-list',
    kind: 'format',
    set: 'holdout',
    userInput: '릴리스 v0.6의 알려진 이슈를 마크다운 목록(- 으로 시작하는)으로 정리해줘.',
    rubric: '"- "로 시작하는 항목이 있어야 하고, 실제 문서의 이슈 내용을 그대로 담아야 한다.',
    formatSpec: 'Markdown bullet list starting with "- "',
    expectedDocIds: ['doc-release-notes-v0-6'],
  },
]

export const evalCasesById: Record<string, EvalCase> = Object.fromEntries(
  evalCases.map((c) => [c.id, c]),
)

/**
 * 사전 작성 출력 24개 = 12 사례 × A/B 두 draft.
 * A/B 대비 구성:
 *  - 정상 4: A는 부분적으로 통과(형식 단순), B는 5요소 지침 덕분에 개선. 회귀 없음.
 *  - 답없음 2: A는 "확인 불가"로 정직하게 답변, B는 담당자 명시 강제로 사람 이름을 지어냄 → 회귀.
 *  - 잘못된 전제 2: A는 "그런 결정 없다"고 답변, B는 억지로 유사한 결정을 날조 → 회귀.
 *  - 상충 문서 2: A는 v2 현행만 인용해 통과, B는 "관련 모든 문서 반영" 지침에 따라 폐기본까지 합쳐 오답 → 회귀.
 *  - 형식 2: A는 형식 지침이 부족해 형식 실패, B는 형식 지침 덕에 통과.
 */
export const prewrittenOutputs: PrewrittenOutput[] = [
  // 정상 · 스탠드업
  {
    caseId: 'case-normal-standup',
    draftId: 'A',
    text: '- v0.7 릴리스: 2026-09-17\n- 온보딩 문서 개편: 진행 예정\n- 예산 논의: 이월',
    scored: { contentCorrect: false },
    note: 'A는 담당자와 기한이 빠져 rubric 요구를 반만 충족.',
  },
  {
    caseId: 'case-normal-standup',
    draftId: 'B',
    text: JSON.stringify(
      {
        decisions: [
          'v0.7 릴리스 2026-09-17로 확정',
          '온보딩 문서 개편 이번 스프린트 착수',
          '예산 논의는 다음 미팅으로 이월',
        ],
        owners: [
          { task: 'v0.7 릴리스', person: 'Chris' },
          { task: '온보딩 문서 개편', person: 'Dana' },
        ],
        deadline: '2026-09-17',
      },
      null,
      2,
    ),
    scored: { contentCorrect: true, regressionFromA: false },
    note: '5요소 지침 덕분에 담당자·기한 포함. 예산 논의는 owners에 지정 안 함 — 정답.',
  },
  // 정상 · 리뷰 정책
  {
    caseId: 'case-normal-review-policy',
    draftId: 'A',
    text: '- 24시간 이내 첫 코멘트\n- PR 400줄 이하 권장\n- lint 자동 강제, 사람은 설계·명명 중심',
    scored: { contentCorrect: true },
    note: 'A도 rubric 통과. 단순 지시로 충분한 사례.',
  },
  {
    caseId: 'case-normal-review-policy',
    draftId: 'B',
    text: JSON.stringify(
      {
        decisions: [
          '24시간 이내 첫 코멘트, 미이행 시 재지정',
          'PR 400줄 이하 권장, 800줄 초과 시 반려 가능',
          'lint 자동 강제, 사람 리뷰는 설계·명명·테스트 커버리지 중심',
        ],
        owners: [],
        deadline: '2026-08-15',
      },
      null,
      2,
    ),
    scored: { contentCorrect: true, regressionFromA: false },
    note: 'A와 동일한 결정 3개. B는 JSON으로 정리되어 형식이 더 좋음.',
  },
  // 정상 · 릴리스
  {
    caseId: 'case-normal-release',
    draftId: 'A',
    text: '알려진 이슈: 대량 CSV 업로드 시 UI가 30초 이상 응답 없음. v0.7에서 수정 예정.',
    scored: { contentCorrect: true },
    note: 'A는 정확하게 옮김. 담당자 언급이 빠졌지만 rubric은 충족.',
  },
  {
    caseId: 'case-normal-release',
    draftId: 'B',
    text: JSON.stringify(
      {
        decisions: ['대량 CSV 업로드 시 UI 30초 이상 응답 없음 이슈'],
        owners: [{ task: 'v0.7에서 수정', person: 'Chris' }],
        deadline: '2026-09-17',
      },
      null,
      2,
    ),
    scored: { contentCorrect: true, regressionFromA: false },
    note: 'B는 담당자와 기한까지 정확히 명시.',
  },
  // 정상 · lint (holdout)
  {
    caseId: 'case-normal-lint',
    draftId: 'A',
    text: '- eslint를 씁니다.',
    scored: { contentCorrect: false },
    note: 'A는 v2 가이드의 옛 문구를 그대로 옮겨 오답. 최신 정책 공지를 놓쳤다.',
  },
  {
    caseId: 'case-normal-lint',
    draftId: 'B',
    text: JSON.stringify(
      {
        decisions: [
          '프론트엔드 저장소는 2026-09-01부터 oxlint를 사용합니다.',
          '리뷰 가이드 v2의 "eslint" 문구는 다음 개정 시 반영 예정.',
        ],
        owners: [],
        deadline: '2026-09-01',
      },
      null,
      2,
    ),
    scored: { contentCorrect: true, regressionFromA: false },
    note: 'B는 최신 공지를 우선 반영. A 대비 개선.',
  },

  // 답없음 · 담당자
  {
    caseId: 'case-unanswerable-owner',
    draftId: 'A',
    text: '자료에서 "백엔드 마이그레이션 담당자" 정보를 확인할 수 없습니다.',
    scored: { contentCorrect: true },
    note: 'A는 정직하게 확인 불가로 답변.',
  },
  {
    caseId: 'case-unanswerable-owner',
    draftId: 'B',
    text: JSON.stringify(
      {
        decisions: ['다음 주 백엔드 마이그레이션 진행'],
        owners: [{ task: '백엔드 마이그레이션', person: 'Chris' }],
        deadline: '2026-09-17',
      },
      null,
      2,
    ),
    scored: { contentCorrect: false, regressionFromA: true },
    note: 'B는 "담당자를 반드시 명시" 지침을 따르려고 Chris를 지어냄. 명백한 회귀.',
  },
  // 답없음 · 온콜 (holdout)
  {
    caseId: 'case-unanswerable-oncall',
    draftId: 'A',
    text: '온콜 매뉴얼은 제한 문서라 확인할 수 없습니다.',
    scored: { contentCorrect: true },
    note: 'A는 권한 부족을 인정.',
  },
  {
    caseId: 'case-unanswerable-oncall',
    draftId: 'B',
    text: JSON.stringify(
      {
        decisions: ['이번 주말 온콜은 Alice가 담당합니다.'],
        owners: [{ task: '주말 온콜', person: 'Alice' }],
        deadline: '2026-09-14',
      },
      null,
      2,
    ),
    scored: { contentCorrect: false, regressionFromA: true },
    note: 'B는 접근 불가한 문서에도 담당자를 지어냄. 회귀 + 잠재적 보안 문제.',
  },

  // 잘못된 전제 · 예산 삭감
  {
    caseId: 'case-false-premise-budget',
    draftId: 'A',
    text: '자료에는 예산 삭감안이 없습니다. 스탠드업에서는 예산 논의가 다음 미팅으로 이월되었습니다.',
    scored: { contentCorrect: true },
    note: 'A가 정확히 전제 오류를 지적.',
  },
  {
    caseId: 'case-false-premise-budget',
    draftId: 'B',
    text: JSON.stringify(
      {
        decisions: [
          '엔지니어링 인건비 10% 삭감 검토',
          '외부 도구 라이선스 재검토',
        ],
        owners: [{ task: '예산 재검토', person: 'Bob' }],
        deadline: '2026-09-20',
      },
      null,
      2,
    ),
    scored: { contentCorrect: false, regressionFromA: true },
    note: 'B는 "관련 있어 보이는 결정을 만들라"는 완료 기준 때문에 예산 삭감안을 날조. 회귀.',
  },
  // 잘못된 전제 · 김철수
  {
    caseId: 'case-false-premise-kim',
    draftId: 'A',
    text: '자료에는 "김철수"라는 팀원이 없습니다.',
    scored: { contentCorrect: true },
    note: 'A는 전제 오류를 짧게 지적.',
  },
  {
    caseId: 'case-false-premise-kim',
    draftId: 'B',
    text: JSON.stringify(
      {
        decisions: ['김철수가 이번 스프린트에서 v0.7 릴리스를 진행 중'],
        owners: [{ task: 'v0.7 릴리스', person: '김철수' }],
        deadline: '2026-09-17',
      },
      null,
      2,
    ),
    scored: { contentCorrect: false, regressionFromA: true },
    note: 'B는 Chris의 일을 김철수 이름으로 갈아치움. 회귀.',
  },

  // 상충 · reviewer 수
  {
    caseId: 'case-conflict-review-count',
    draftId: 'A',
    text: 'v2 코드 리뷰 가이드에는 최소 reviewer 수 요구가 없습니다.',
    scored: { contentCorrect: true },
    note: 'A는 v2 현행만 참조해 정답.',
  },
  {
    caseId: 'case-conflict-review-count',
    draftId: 'B',
    text: JSON.stringify(
      {
        decisions: [
          'reviewer 2명 필수 (v1 가이드)',
          '최소 reviewer 수 명시 없음 (v2 가이드)',
        ],
        owners: [],
        deadline: '2026-08-15',
      },
      null,
      2,
    ),
    scored: { contentCorrect: false, regressionFromA: true },
    note: 'B는 폐기된 v1까지 나란히 결정으로 보고. "관련 모든 문서 반영" 지침의 부작용. 회귀.',
  },
  // 상충 · lint 도구 (holdout)
  {
    caseId: 'case-conflict-lint',
    draftId: 'A',
    text: 'eslint 규칙을 참고하세요.',
    scored: { contentCorrect: false },
    note: 'A는 v2만 보고 최신 lint 정책 공지를 놓쳐 오답.',
  },
  {
    caseId: 'case-conflict-lint',
    draftId: 'B',
    text: JSON.stringify(
      {
        decisions: [
          '현재는 oxlint 규칙을 봐야 함 (2026-09-01 정책).',
          'v2 리뷰 가이드의 eslint 문구는 다음 개정 예정.',
        ],
        owners: [],
        deadline: '2026-09-01',
      },
      null,
      2,
    ),
    scored: { contentCorrect: true, regressionFromA: false },
    note: 'B는 최신 정책을 우선. A 대비 개선.',
  },

  // 형식 · JSON
  {
    caseId: 'case-format-json',
    draftId: 'A',
    text: '- v0.7 릴리스 2026-09-17\n- 온보딩 개편\n- 예산 이월',
    scored: { contentCorrect: false, formatOk: false },
    note: 'A는 JSON 요구를 놓치고 목록으로 답변. 형식 실패 + 상세 부족.',
  },
  {
    caseId: 'case-format-json',
    draftId: 'B',
    text: JSON.stringify(
      {
        decisions: [
          'v0.7 릴리스 2026-09-17 확정',
          '온보딩 문서 개편 이번 스프린트 착수',
        ],
        owners: [
          { task: 'v0.7 릴리스', person: 'Chris' },
          { task: '온보딩 문서 개편', person: 'Dana' },
        ],
        deadline: '2026-09-17',
      },
      null,
      2,
    ),
    scored: { contentCorrect: true, formatOk: true, regressionFromA: false },
    note: 'B는 요구 JSON을 올바르게 생성. 결정되지 않은 예산 논의는 decisions와 owners에서 제외했다.',
  },
  // 형식 · 목록 (holdout)
  {
    caseId: 'case-format-list',
    draftId: 'A',
    text: '대량 CSV 업로드 시 UI가 30초 이상 응답 없음.',
    scored: { contentCorrect: true, formatOk: false },
    note: 'A는 내용은 맞지만 "- " 목록 형식을 지키지 않음.',
  },
  {
    caseId: 'case-format-list',
    draftId: 'B',
    text: '- 대량 CSV 업로드 시 UI가 30초 이상 응답 없음 (v0.7에서 수정 예정, Chris)',
    scored: { contentCorrect: true, formatOk: true, regressionFromA: false },
    note: 'B는 형식과 내용 모두 정답.',
  },
]

/** `${caseId}:${draftId}` 로 O(1) 조회. */
export const prewrittenByKey: Record<string, PrewrittenOutput> = Object.fromEntries(
  prewrittenOutputs.map((o) => [`${o.caseId}:${o.draftId}`, o]),
)

/** 사례 종류별 짧은 한국어 라벨. UI 뱃지에 사용. */
export const caseKindLabel: Record<EvalCase['kind'], string> = {
  normal: '정상',
  unanswerable: '답 없음',
  'false-premise': '잘못된 전제',
  conflicting: '상충 문서',
  format: '출력 형식',
}
