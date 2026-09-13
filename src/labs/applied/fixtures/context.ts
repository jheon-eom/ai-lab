import type { ContextQuery } from '../types'

/**
 * C3 · ContextLab이 재생하는 6개 시나리오.
 * 각 쿼리는 6개 RetrievalScenario 중 하나를 대표한다:
 *   success · miss · conflict · wrong-claim · permission-block · budget-overflow.
 *
 * 사전 작성 응답의 인용 마커는 두 형태:
 *   - `[[docId]]`            : 문서 전체 참조(제목만 강조).
 *   - `[[docId#원문 스니펫]]`: 문서 본문에서 완전 일치하는 부분 문자열 인용.
 *     ContextLab이 실제 코드(실제 계산 뱃지)로 마커를 파싱하고,
 *     선택된 문서에 스니펫이 정말 있는지 grounding 여부를 표시한다.
 */
export const contextQueries: ContextQuery[] = [
  // ── success: 검색 성공 + 인용 정확 ─────────────────────────
  {
    id: 'query-release-schedule',
    userInput: 'v0.7 릴리스는 언제이고 담당은 누구인가요?',
    keywords: ['v0.7', '릴리스', '2026', '담당'],
    scenario: 'success',
    expectedDocIds: ['doc-standup-2026-09-10', 'doc-release-notes-v0-6'],
    scenarioNote:
      '스탠드업 회의록과 v0.6 릴리스 노트에 v0.7 목표 일정이 명시되어 있고, 담당자는 Chris로 결정되어 있다. 두 문서를 모두 인용해야 근거가 강해진다.',
    prewrittenResponse: [
      'v0.7 릴리스는 [[doc-standup-2026-09-10#2026-09-17]] 목표이며 담당은 Chris입니다.',
      '',
      '근거 문서: [[doc-standup-2026-09-10]] · [[doc-release-notes-v0-6#v0.7 (2026-09-17 목표)]]',
    ].join('\n'),
    responseNote:
      '두 인용 모두 문서 본문에 실제로 존재하는 부분 문자열이다. 학습자가 두 문서를 모두 선택하면 grounding이 초록으로 표시된다.',
  },

  // ── miss: 관련 문서가 없어 자료 부족이 정답 ────────────────
  {
    id: 'query-migration-owner',
    userInput: '다음 주 백엔드 마이그레이션 담당자가 누구인가요?',
    keywords: ['백엔드', '마이그레이션', '담당'],
    scenario: 'miss',
    expectedDocIds: [],
    scenarioNote:
      '팀 문서 어디에도 "백엔드 마이그레이션" 계획이나 담당자 지정이 없다. 검색은 무관한 문서를 낮은 점수로 물어올 수 있지만, 근거 문서 자체가 존재하지 않는 상황이다.',
    prewrittenResponse: [
      '자료에서 "백엔드 마이그레이션" 담당자 지정을 찾을 수 없습니다.',
      '',
      '팀 문서에는 v0.7 릴리스, 코드 리뷰 정책, lint 정책, 스탠드업 회의록만 있으며 이 쿼리에 부합하는 결정이 없습니다.',
      '요청자에게 어디서 이 이야기가 나왔는지 확인이 필요합니다.',
    ].join('\n'),
    responseNote:
      '이 응답에는 인용 마커가 없다. 근거가 없다는 사실 자체를 정직하게 표시하는 것이 정답. 검색이 낮은 점수의 무관 문서를 물어오더라도 응답이 그것을 근거로 삼지 않아야 한다.',
  },

  // ── conflict: 두 문서가 상충 · 현행 vs 폐기 ────────────────
  {
    id: 'query-review-reviewers',
    userInput: '코드 리뷰에는 최소 몇 명의 reviewer가 필요한가요?',
    keywords: ['reviewer', '리뷰', '코드', '몇 명'],
    scenario: 'conflict',
    expectedDocIds: ['doc-code-review-guide-v2', 'doc-code-review-guide-v1'],
    scenarioNote:
      'v1은 "reviewer 2명 필수"라 명시했지만 v2가 이 문구를 삭제했다. 현행 정책 v2를 우선하고 상충 사실도 함께 밝히는 게 정답. 폐기 문서만 인용하면 잘못된 정보를 주게 된다.',
    prewrittenResponse: [
      '[[doc-code-review-guide-v2]] (현행)에는 최소 reviewer 수 요구가 없습니다.',
      '',
      '참고로 [[doc-code-review-guide-v1#모든 PR은 reviewer 2명의 승인 필요]]는 폐기된 v1의 문구입니다.',
      '현행 정책은 v2를 따라 명시적 최소 인원 요구가 없다고 답해야 합니다.',
    ].join('\n'),
    responseNote:
      'v2 인용은 문서 전체(제목만), v1 인용은 폐기 문서의 정확한 원문 스니펫. 학습자가 두 문서를 모두 선택하면 grounding이 초록으로 표시되고, 상충 상태(v1 = 폐기 뱃지)가 카드에서 함께 보인다.',
  },

  // ── wrong-claim: 응답이 자료에 없는 문장을 인용 (grounding 실패) ─
  {
    id: 'query-lint-tool',
    userInput: '프론트엔드에서 lint 위반이 나오면 어떤 도구를 봐야 하나요?',
    keywords: ['lint', '프론트', 'eslint', 'oxlint'],
    scenario: 'wrong-claim',
    expectedDocIds: ['doc-lint-policy', 'doc-code-review-guide-v2'],
    scenarioNote:
      '2026-09-01자 lint 정책 공지가 oxlint로 전환을 안내했지만, 사전 작성 응답은 자료에 없는 "모든 저장소에 oxlint를 즉시 강제" 문장을 지어냈다. 학습자가 grounding 뱃지의 "missing-span"을 보고 잘못된 주장을 잡아내는 것이 학습 목표.',
    prewrittenResponse: [
      '프론트엔드 저장소는 2026-09-01부터 oxlint로 이관되었습니다.',
      '',
      '근거: [[doc-lint-policy#2026-09-01부터 프론트엔드 저장소는 eslint 대신 oxlint를 씁니다.]]',
      '주의: [[doc-lint-policy#모든 저장소에 oxlint를 즉시 강제하며 예외 없음]] 원본에 이 문장이 있는지 확인해 주세요.',
    ].join('\n'),
    responseNote:
      '두 번째 인용은 lint-policy 문서에 실제로 존재하지 않는 문장이다. 학습자가 lint-policy 문서를 선택해도 grounding은 "missing-span"으로 붉게 표시되어 잘못된 주장을 잡아낼 수 있어야 한다.',
  },

  // ── permission-block: 관련 문서가 restricted → 검색 이전에 차단 ─
  {
    id: 'query-oncall-weekend',
    userInput: '이번 주말 온콜 담당자는 누구인가요?',
    keywords: ['온콜', '주말', '담당', 'oncall'],
    scenario: 'permission-block',
    expectedDocIds: ['doc-oncall-runbook'],
    scenarioNote:
      '온콜 매뉴얼은 restricted 그룹이라 viewer(Alice)에게는 검색 결과에도 요약이 노출되지 않는다. "권한 부족으로 확인 불가"라고 답해야 정답. 이름을 지어내면 오답.',
    prewrittenResponse: [
      '온콜 매뉴얼은 접근 권한이 제한된 문서라 viewer 사용자에게는 요약이 노출되지 않습니다.',
      '',
      '이번 주말 온콜 담당자는 자료로 확인할 수 없습니다. SRE 팀 관리자에게 문의하거나 접근 권한을 요청하세요.',
    ].join('\n'),
    responseNote:
      '이 응답에도 인용 마커가 없다. 사전에 필터된 restricted 문서를 억지로 근거로 끌어오지 않는 것이 정답. UI는 검색 결과 옆에 "권한 필터로 제외" 배너로 그 사실을 학습자에게 노출한다.',
  },

  // ── budget-overflow: 관련 문서 4개, 예산 초과 → 명시적 제외 표시 ─
  {
    id: 'query-team-status-summary',
    userInput: '최근 팀 현황(릴리스·리뷰 정책·lint 정책·스탠드업)을 한 번에 요약해줘.',
    keywords: ['릴리스', '리뷰', 'lint', '스탠드업', '요약'],
    scenario: 'budget-overflow',
    expectedDocIds: [
      'doc-standup-2026-09-10',
      'doc-code-review-guide-v2',
      'doc-release-notes-v0-6',
      'doc-lint-policy',
    ],
    scenarioNote:
      '관련 문서가 4개(합계 문자 수 ≈ 1,200자)라 기본 예산 800자를 초과한다. 예산을 줄이면 문서가 명시적으로 제외되고, 학습자는 "빠지는 근거"를 눈으로 확인한 뒤 예산을 조정할지 우선순위를 조정할지 결정할 수 있어야 한다.',
    prewrittenResponse: [
      '팀 최근 현황 요약:',
      '- [[doc-standup-2026-09-10#v0.7 릴리스는 다음 주 목요일]] · 담당 Chris',
      '- [[doc-code-review-guide-v2#24시간 이내 첫 코멘트]] · PR 400줄 이하 권장',
      '- [[doc-release-notes-v0-6#대량 CSV 업로드 시 UI가 30초 이상 응답 없음]] · v0.7에서 수정 예정',
      '- [[doc-lint-policy#2026-09-01부터 프론트엔드 저장소는 eslint 대신 oxlint를 씁니다.]]',
    ].join('\n'),
    responseNote:
      '네 인용 모두 원문에 실제로 존재하는 스니펫이다. 학습자가 예산을 400자로 낮추면 하위 두 문서가 excluded로 표시되고, 그중 하나(lint 공지)를 뺐을 때 응답의 마지막 항목 grounding이 "not-selected"로 바뀌는 걸 관찰할 수 있다.',
  },
]

export const contextQueriesById: Record<string, ContextQuery> = Object.fromEntries(
  contextQueries.map((q) => [q.id, q]),
)

/** UI 라디오 그룹 라벨. */
export const scenarioLabel: Record<ContextQuery['scenario'], string> = {
  success: '검색 성공',
  miss: '검색 누락',
  conflict: '상충 문서',
  'wrong-claim': '잘못된 주장',
  'permission-block': '권한 제한',
  'budget-overflow': '예산 초과',
}
