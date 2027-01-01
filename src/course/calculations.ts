// Numeric thought experiments. No scores or model outputs are inferred from these controls.
type Calculation = {
  label: string
  unit: string
  min: number
  max: number
  step: number
  initial: number
  explain: (n: number) => string
}
const fmt = (n: number) => n.toLocaleString('ko-KR', { maximumFractionDigits: 2 })
export const calculations: Record<string, Calculation> = {
  request: {
    label: '검색 결과 길이',
    unit: '토큰',
    min: 0,
    max: 3000,
    initial: 360,
    step: 20,
    explain: (n) =>
      `둘째 입력은 600 + 40 + ${fmt(n)} = ${fmt(640 + n)}토큰입니다. 두 호출을 합하면 600 + 40 + ${fmt(640 + n)} + 80 = ${fmt(1360 + n)}토큰입니다. 출력 길이는 고정했습니다. ${n === 0 ? '결과가 비어 있으면 파일 근거도 없습니다.' : '결과를 줄일 때는 조건과 위치가 남는지 확인하세요.'}`,
  },
  sampling: {
    label: '샘플링 온도',
    unit: '',
    min: 0.1,
    max: 2,
    step: 0.1,
    initial: 1,
    explain: (n) => {
      const a = 100 / (1 + Math.pow(2 / 3, 1 / n))
      return `두 후보의 점수를 ${n}으로 나눠 정규화하면 인증 ${fmt(a)}%, 화면 ${fmt(100 - a)}%입니다. 같은 난수 0.72라면 ‘${a > 72 ? '인증' : '화면'}’이 나옵니다. 분포가 더 뾰족해져도 올바른 분류 기준은 따로 필요합니다.`
    },
  },
  attention: {
    label: '첫 키와 둘째 키의 점수 차',
    unit: '',
    min: -3,
    max: 3,
    initial: 1.4,
    step: 0.1,
    explain: (n) => {
      const w = 1 / (1 + Math.exp(-n))
      return `첫 위치의 가중치는 1 / (1 + exp(−Δ))입니다. 두 값 벡터의 가중합은 [${fmt(w)}, ${fmt(1 - w)}]입니다. 차이가 0이면 두 위치의 정보가 절반씩 섞입니다.`
    },
  },
  window: {
    label: '가져올 도구 결과',
    unit: '토큰',
    min: 0,
    max: 8000,
    initial: 6500,
    step: 100,
    explain: (n) =>
      `10,000 − 기본 3,000 − 결과 ${fmt(n)} − 출력 예약 2,000 = ${fmt(5000 - n)}토큰. ${n > 5000 ? '관련 기록만 남기거나 출력을 나눠야 합니다.' : '계획한 출력 공간을 확보할 수 있습니다.'}`,
  },
  tokens: {
    label: '마지막 답변 길이',
    unit: '토큰',
    min: 0,
    max: 500,
    step: 10,
    initial: 80,
    explain: (n) =>
      `누적 입력 6,100 + 도구 지시 120 + 답변 ${n} = ${fmt(6220 + n)}토큰입니다. 답변을 없애도 앞의 6,220토큰은 이미 처리했습니다.`,
  },
  prefix: {
    label: '만료 전에 같은 접두사를 쓰는 요청',
    unit: '회',
    min: 1,
    max: 12,
    step: 1,
    initial: 3,
    explain: (n) =>
      `일반 처리는 ${n} × 10 = ${n * 10}점, 캐시는 15 + ${n - 1} × 2 = ${13 + n * 2}점입니다. ${n === 1 ? '한 번만 쓰면 쓰기 비용 때문에 5점 더 듭니다.' : '캐시로 ' + (n * 8 - 13) + '점을 절약합니다.'} 공통 블록 외의 비용은 제외한 가정입니다.`,
  },
  models: {
    label: '업무 중 번역의 비중',
    unit: '%',
    min: 0,
    max: 100,
    step: 5,
    initial: 90,
    explain: (n) => {
      const a = 50 + 0.4 * n
      return `번역과 버그 점수에 각각 ${n}%와 ${100 - n}%를 반영하면 A는 ${fmt(a)}%, B는 80%입니다. ${a === 80 ? '동점입니다.' : (a > 80 ? 'A' : 'B') + '가 높습니다.'} 단, 중대한 오류를 허용할 수 없다면 평균보다 별도의 탈락 기준을 먼저 봅니다.`
    },
  },
  routing: {
    label: '100건 중 B로 전환',
    unit: '건',
    min: 0,
    max: 100,
    initial: 20,
    step: 1,
    explain: (n) => {
      const mixed = 100 + 4 * n
      return `A의 100점에 B 재시도 ${4 * n}점을 더하면 ${mixed}점입니다. B 직행 400점과 비교해 ${mixed === 400 ? '비용이 같습니다.' : Math.abs(mixed - 400) + '점 ' + (mixed < 400 ? '저렴합니다.' : '더 비쌉니다.')} 모든 실패를 검출한다는 가정입니다.`
    },
  },
  parallel: {
    label: '병합 충돌을 해결하는 추가 시간',
    unit: '초',
    min: 0,
    max: 80,
    step: 1,
    initial: 0,
    explain: (n) =>
      `선행 8 + 가장 긴 작업 20 + 검증 10 + 충돌 ${n} = ${38 + n}초입니다. ${n === 42 ? '직렬과 같습니다.' : '직렬 80초보다 ' + Math.abs(42 - n) + '초 ' + (n < 42 ? '빠릅니다.' : '느립니다.')}`,
  },
  loop: {
    label: '상태를 확인하는 간격',
    unit: '분',
    min: 1,
    max: 10,
    initial: 5,
    step: 1,
    explain: (n) => {
      const polls = Math.min(3, Math.ceil(7 / n))
      return `CI가 7분에 끝나고 첫 확인은 ${n}분 뒤라고 가정합니다. ${polls}번 확인하고 ${polls * n}분에 ${polls * n < 7 ? '상한에 도달해 담당자에게 넘깁니다.' : '완료를 감지합니다. 완료 뒤 대기는 ' + (polls * n - 7) + '분입니다.'}`
    },
  },
  automation: {
    label: '중단 직전 완료한 팀',
    unit: '팀',
    min: 0,
    max: 4,
    initial: 3,
    step: 1,
    explain: (n) =>
      `처음부터 다시 돌리면 ${5 + n}번 호출해 ${fmt(2000 * (5 + n))}토큰과 ${(5 + n) * 10}초가 듭니다. 완료 기록을 조회하면 10,000토큰과 53초입니다. ${n === 0 ? '시작 전 실패라면 조회 비용만 생깁니다.' : '중복 생성 ' + n + '건을 막았습니다.'}`,
  },
}
