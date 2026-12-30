export const commuteStrategies = [
  '질문 그대로 보내기',
  '예보와 조건부 조언을 구분해 달라고 요청하기',
  'AI를 쓰지 않고 담당자에게 인계하기',
]
export const weatherSources = [
  '자료 없음',
  '어제 서울 08시 · 예보센터',
  '오늘 서울 08시 · 출처 불명',
  '오늘 서울 08시 · 예보센터',
]
export const supportInputs = [
  '문의만 보내기 · 접속이 안 돼요',
  '오류 로그 보내기 · 인증서만료 접속 실패',
  '오류 코드만 보내기 · 인증서만료',
  'AI를 쓰지 않고 담당자에게 인계',
]
export const supportResults = [
  {
    key: '돼요',
    other: '돼요',
    text: '미등록 단어 · 오류 코드를 요청하세요.',
    otherText: '추천 없음',
    input: 3,
    output: 0,
  },
  { key: '실패', other: '실패', text: '일반 점검', otherText: '일반 점검', input: 3, output: 1 },
  {
    key: '인증서만료',
    other: '이름해석실패',
    text: '인증서 점검',
    otherText: 'DNS 점검',
    input: 1,
    output: 1,
  },
  { key: '—', other: '—', text: '담당자 확인 대기', otherText: '담당자 확인 대기', input: 0, output: 0 },
]
export const timingPrompts = [
  '증상만 · 접속실패',
  '시간대와 증상 · 새벽 접속실패',
  '배포 기준 시점과 증상 · 배포후 접속실패',
  '고객에게 발생 시각을 다시 질문',
  'AI를 사용하지 않고 담당자에게 인계',
]
export const releasePlans = [
  '한 번만 요청',
  '두 번 요청',
  '세 번 요청',
  '네 번 요청',
  '최대 네 번 · 첫 중복에서 중단',
  'AI를 쓰지 않고 작성자에게 인계',
]
export const triageStrategies = [
  '현재 기준 3점 유지',
  '모든 문의의 기준을 2점으로 낮추기',
  '접수 기록에서 반복 여부를 다시 읽고 3점 유지',
  '자동 분류를 끄고 네 건 모두 담당자에게 인계',
]
export const batchPlans = [
  '한 건씩 바로 처리',
  '8건씩 묶어서 처리',
  '32건을 한 번에 처리',
  '자동 추천을 끄고 직접 입력',
]
export const trainingPlans = ['기존 버전 A 사용', '수정 버전 B 사용', '전송을 보류하고 담당자에게 인계']
export const timingOutcomes = [
  ['접속실패', '일반 점검 · 시점 구분 불가', 1, 1],
  ['새벽 접속실패 → 접속실패', '일반 점검 · 두 토큰 기록이 없어 한 토큰으로 복귀', 2, 1],
  ['배포후 접속실패', '배포 변경점 점검 · 배포 전과 구분', 2, 1],
  ['조회 없음', '발생 시각 확인 대기 · 추가 질문 1회', 0, 0],
  ['조회 없음', '담당자 확인 대기', 0, 0],
] as const
