export const evidenceCases = [
  {
    id: 'supported',
    title: '조건까지 확인하기',
    source: '가상 팀 출장 안내 v2: 사전 승인된 출장의 교통비는 영수증 제출 시 정산한다.',
    claim: '사전 승인과 영수증이 있으면 출장 교통비를 정산할 수 있다.',
    answer: 'supported',
    why: '대상·사전 승인·영수증이라는 조건이 원문과 일치합니다. 이 가상 문서 안에서 확인된다는 뜻이지, 모든 조직에 적용되는 사실은 아닙니다.',
  },
  {
    id: 'missing',
    title: '그럴듯한 숫자',
    source:
      '가상 팀 출장 안내 v2: 사전 승인된 출장의 교통비는 영수증 제출 시 정산한다. 한도 금액은 이 문서에 없다.',
    claim: '교통비는 하루 최대 5만 원까지 정산된다.',
    answer: 'unknown',
    why: '5만 원이라는 숫자를 뒷받침하는 자료가 없습니다. “한도는 이 자료에서 확인할 수 없다”고 답하고 담당 부서에 확인해야 합니다.',
  },
  {
    id: 'conflict',
    title: '출처가 두 개라면',
    source:
      '가상 공지 A(2026-10-01): 점검은 금요일 20시. 가상 공지 B(2026-10-01): 점검은 토요일 20시. 어느 문서가 최종 승인본인지 알 수 없다.',
    claim: '점검은 금요일 20시에 시작한다.',
    answer: 'conflict',
    why: '작성일이 같고 승인 상태도 불명확합니다. 편한 문서 하나를 고르지 말고 충돌을 알린 뒤 최종 일정 확인을 요청하세요.',
  },
  {
    id: 'scope',
    title: '일부를 전체로 넓히지 않기',
    source:
      '가상 시범사업 보고서: 수도권 지점 3곳에서 대기 시간이 평균 12% 줄었다. 다른 지점은 조사하지 않았다.',
    claim: '전국 모든 지점에서 대기 시간이 12% 줄었다.',
    answer: 'contradicted',
    why: '시범 지점의 결과를 전국으로 확장했습니다. 근거가 지지하는 범위는 수도권 3개 지점의 평균 변화뿐입니다.',
  },
] as const
export const evidenceOptions = [
  ['supported', '근거가 뒷받침함'],
  ['unknown', '자료만으로 알 수 없음'],
  ['conflict', '출처끼리 충돌함'],
  ['contradicted', '조건·범위를 잘못 바꿈'],
] as const
export const searchDocs = [
  {
    id: 'a',
    title: '재택근무 식비 안내',
    text: '가상 회사의 현행 재택근무 식비 대상과 신청 기준.',
    relevant: true,
    current: true,
    allowed: true,
  },
  {
    id: 'b',
    title: '2023 재택 식대 공지',
    text: '폐기된 옛 기준. 단어는 잘 맞지만 지금 적용하면 안 된다.',
    relevant: false,
    current: false,
    allowed: true,
  },
  {
    id: 'c',
    title: '원격근무 증빙 제출 절차',
    text: '같은 제도의 식비 증빙 제출 방법. “재택” 대신 “원격”을 사용.',
    relevant: true,
    current: true,
    allowed: true,
  },
  {
    id: 'd',
    title: '근무 장소 변경 FAQ',
    text: '재택근무일의 식비 신청을 설명하는 현행 FAQ.',
    relevant: true,
    current: true,
    allowed: true,
  },
  {
    id: 'e',
    title: '행사 케이터링 주문',
    text: '회사 행사 식사 주문 안내. 재택근무 신청과는 무관.',
    relevant: false,
    current: true,
    allowed: true,
  },
  {
    id: 'f',
    title: '임원 전용 식비 문서',
    text: '현재 사용자가 열람할 수 없는 문서. 검색 후보에서 제외.',
    relevant: false,
    current: true,
    allowed: false,
  },
] as const
// These are authored rankings, not scores produced by a real embedding model.
export const keywordRanking = ['f', 'a', 'b', 'e', 'c', 'd']
export const semanticRanking = ['c', 'f', 'd', 'b', 'e', 'a']
export const strategyOptions = [
  '프롬프트 개선',
  'RAG',
  '파인튜닝 검토',
  '일반 코드·계산기',
] as const
export const strategyCases = [
  {
    title: '문서 한 장을 요약하고 싶어요',
    detail:
      '필요한 공지 원문은 이미 입력에 들어 있습니다. 출력 길이와 항목 순서만 자꾸 어긋납니다.',
    best: '프롬프트 개선',
    reason:
      '목표·출력 형식·예시를 명확히 한 작은 기준안부터 평가하세요. 이미 자료가 있으므로 검색 인프라부터 추가할 이유는 없습니다.',
  },
  {
    title: '오늘 바뀐 사내 규정에 답해야 해요',
    detail: '문서가 매일 바뀌고, 사용자별 열람 권한이 다릅니다. 답변마다 근거도 보여줘야 합니다.',
    best: 'RAG',
    reason:
      '현행 문서를 권한에 맞게 검색해 근거와 함께 전달하는 문제입니다. 학습된 가중치를 최신 문서 저장소처럼 취급하지 않습니다.',
  },
  {
    title: '일관된 문의 분류가 필요해요',
    detail:
      '품질을 검토한 분류 예시 2만 건과 분리된 검증·최종 시험 세트가 있습니다. 프롬프트 개선 후에도 반복적인 분류 오류가 목표치를 넘습니다.',
    best: '파인튜닝 검토',
    reason:
      '반복되는 행동을 학습시킬 후보입니다. 기존 기준안과 비용·품질을 비교한 뒤 결정합니다. 예시 수가 많다는 이유만으로 성공이 보장되지는 않습니다.',
  },
  {
    title: '재고 수량을 정확히 합산해야 해요',
    detail: '정리된 숫자 목록이 있고 합산 규칙이 명확합니다. 같은 입력에는 같은 결과가 필요합니다.',
    best: '일반 코드·계산기',
    reason:
      '합산은 결정적인 코드가 처리하고, 모델은 질문 해석이나 결과 설명을 맡기면 됩니다. 모든 계산을 생성 모델에게 맡길 필요는 없습니다.',
  },
] as const
