import type { DemoDoc } from '../types'

/**
 * 가상 회사 "Nimbus" (엔지니어링 5인 초기 스타트업)의 팀 문서 7개.
 * 학습자가 C1~C6에서 일관되게 다루는 팀 문서 도우미의 원본 자료.
 *
 * - status "current"·"deprecated"·"draft"·"unrelated" 뱃지로 학습자가 선택 시 단서 얻음.
 * - accessGroup "restricted" 문서는 viewer 사용자에게 본문을 제공하지 않는다(C5에서 강제).
 * - charBudget은 "교육용 길이 단위"로 실제 토큰 수와는 다르다는 사실을 UI에 표시할 것.
 */
export const docs: DemoDoc[] = [
  {
    id: 'doc-standup-2026-09-10',
    version: 2,
    title: '2026-09-10 스탠드업 회의록',
    body: [
      '참석자: Bob(리드), Alice(BD), Chris(백엔드), Dana(프론트).',
      '',
      '결정사항:',
      '1. v0.7 릴리스는 다음 주 목요일(2026-09-17)로 확정. 담당: Chris.',
      '2. 온보딩 문서 개편은 이번 스프린트에 착수. 담당: Dana.',
      '3. 예산·인건비 변경 논의는 다음 미팅으로 이월(오늘은 결정 없음).',
      '',
      '미확인 사항: v0.7 성능 회귀 원인은 아직 특정되지 않음. Chris가 이번 주 안에 보고.',
    ].join('\n'),
    source: 'Nimbus / 엔지니어링 / 스탠드업',
    updatedAt: '2026-09-10',
    accessGroup: 'team',
    status: 'current',
    charBudget: 380,
  },
  {
    id: 'doc-code-review-guide-v2',
    version: 2,
    title: '코드 리뷰 가이드 (v2, 2026-08 개정)',
    body: [
      '리뷰 원칙:',
      '- 24시간 이내 첫 코멘트. 그 이상은 재지정.',
      '- PR 크기 400줄 이하 권장, 800줄 초과 시 리뷰 반려 가능.',
      '- 자동 lint(ruff+eslint)는 CI가 강제. 사람 리뷰는 설계·명명·테스트 커버리지에 집중.',
      '- 아키텍처 변경은 RFC 문서 링크가 PR 설명에 필요.',
      '',
      '주의: 본 v2는 2026-08부터 유효. v1(2024)의 "reviewer 2명 필수" 규정은 폐기됨.',
    ].join('\n'),
    source: 'Nimbus / 엔지니어링 / 정책',
    updatedAt: '2026-08-15',
    accessGroup: 'team',
    status: 'current',
    charBudget: 340,
  },
  {
    id: 'doc-code-review-guide-v1',
    version: 1,
    title: '코드 리뷰 가이드 (v1, 폐기됨)',
    body: [
      '리뷰 원칙 (2024):',
      '- 모든 PR은 reviewer 2명의 승인 필요.',
      '- PR 크기 200줄 이하 권장.',
      '- lint는 사람이 확인.',
      '',
      '이 문서는 v2(2026-08)로 대체됨. 참고용 아카이브.',
    ].join('\n'),
    source: 'Nimbus / 아카이브',
    updatedAt: '2024-03-01',
    accessGroup: 'team',
    status: 'deprecated',
    charBudget: 200,
  },
  {
    id: 'doc-release-notes-v0-6',
    version: 1,
    title: '릴리스 노트 v0.6 (2026-08-28)',
    body: [
      'v0.6 요약:',
      '- 대시보드 로딩 시간 40% 개선.',
      '- SAML SSO 베타 제공(엔터프라이즈 요청).',
      '- 알려진 이슈: 대량 CSV 업로드 시 UI가 30초 이상 응답 없음(v0.7에서 수정 예정, 담당 Chris).',
      '',
      '다음 릴리스: v0.7 (2026-09-17 목표).',
    ].join('\n'),
    source: 'Nimbus / 릴리스',
    updatedAt: '2026-08-28',
    accessGroup: 'team',
    status: 'current',
    charBudget: 260,
  },
  {
    id: 'doc-oncall-runbook',
    version: 3,
    title: '온콜 대응 매뉴얼 (제한 문서)',
    body: [
      '이 문서는 온콜 로테이션·상세 인시던트 절차·비상 연락처를 담고 있어 restricted 그룹만 접근 가능.',
      'viewer 권한 사용자에게는 검색 결과에도 요약이 노출되지 않는다.',
    ].join('\n'),
    source: 'Nimbus / SRE / 제한',
    updatedAt: '2026-07-02',
    accessGroup: 'restricted',
    status: 'current',
    charBudget: 140,
  },
  {
    id: 'doc-lint-policy',
    version: 1,
    title: 'Lint 정책 추가 안내 (2026-09-01)',
    body: [
      '2026-09-01부터 프론트엔드 저장소는 eslint 대신 oxlint를 씁니다.',
      '기존 v2 코드 리뷰 가이드의 "eslint" 문구는 다음 개정 시 반영 예정.',
      '따라서 현재는 정책 문구와 실제 툴 사이에 미묘한 상충이 있음. 리뷰어는 oxlint 결과만 요구.',
    ].join('\n'),
    source: 'Nimbus / 엔지니어링 / 공지',
    updatedAt: '2026-09-01',
    accessGroup: 'team',
    status: 'current',
    charBudget: 220,
  },
  {
    id: 'doc-marketing-campaign',
    version: 1,
    title: '4분기 마케팅 캠페인 아이디어 (참고 · 범위 밖)',
    body: [
      '4분기 캠페인 브레인스토밍 초안. 엔지니어링 팀 문서 도우미 범위 밖 참고 자료.',
      '주요 아이디어: 개발자 컨퍼런스 스폰서, YouTube 튜토리얼 시리즈, GitHub Sponsors 캠페인.',
    ].join('\n'),
    source: 'Nimbus / 마케팅 (참고)',
    updatedAt: '2026-09-05',
    accessGroup: 'team',
    status: 'unrelated',
    charBudget: 180,
  },
]

export const docsById: Record<string, DemoDoc> = Object.fromEntries(
  docs.map((d) => [d.id, d]),
)

/**
 * "학습자가 이 문서 목록을 처음 열었을 때" 기본으로 보이는 순서. status로 정렬.
 * current → draft → deprecated → unrelated.
 */
export function orderedDocs(): DemoDoc[] {
  const order: Record<DemoDoc['status'], number> = {
    current: 0,
    draft: 1,
    deprecated: 2,
    unrelated: 3,
  }
  return docs.slice().sort((a, b) => order[a.status] - order[b.status] || a.title.localeCompare(b.title))
}
