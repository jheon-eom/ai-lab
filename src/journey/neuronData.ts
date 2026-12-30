import type { LessonFile } from './SourceFile'

export const initial = { day: 1, apple: 1, timeWeight: 2, historyWeight: -1, bias: -1 }
export type Settings = typeof initial

export function predict({ day, apple, timeWeight, historyWeight, bias }: Settings) {
  const time = day * timeWeight
  const history = apple * historyWeight
  const score = time + history + bias
  const result = score > 0 ? '바나나를' : score < 0 ? '사과를' : '사과를 · 바나나를'
  return {
    time,
    history,
    score,
    result,
    prompt: day ? '오늘 나는' : '어제 나는',
    previous: apple ? '사과' : '바나나',
  }
}

// Product requirements for a toy rule, not observations from history.txt.
export const cases = [
  { day: 1, apple: 1, expected: '사과를' },
  { day: 1, apple: 0, expected: '바나나를' },
  { day: 0, apple: 1, expected: '사과를' },
  { day: 0, apple: 0, expected: '사과를' },
]

export function neuronFile(settings: Settings): LessonFile {
  const { day, apple, timeWeight, historyWeight, bias } = settings
  const { time, history, score, result, prompt, previous } = predict(settings)
  const lines = [
    [`today = ${day}`, '메모 첫 단어가 오늘이면 1, 어제면 0으로 표시합니다.', `${prompt} → ${day}`],
    [
      `last_apple = ${apple}`,
      '고객이 직전에 사과를 골랐으면 1, 바나나를 골랐으면 0입니다.',
      `직전 선택 ${previous} → ${apple}`,
    ],
    [`w_time = ${timeWeight}`, '오늘이라는 단서에 줄 가중치입니다.', `${day} × ${timeWeight} = ${time}`],
    [
      `w_last = ${historyWeight}`,
      '직전 사과 선택에 줄 가중치입니다.',
      `${apple} × ${historyWeight} = ${history}`,
    ],
    [`bias = ${bias}`, '입력과 관계없이 더하는 기본 점수입니다.', `두 입력이 0이면 점수는 ${bias}`],
    [
      'score = today * w_time + last_apple * w_last + bias',
      '두 단서의 기여도와 편향을 더해 뉴런의 출력을 구합니다.',
      `${time} + (${history}) + (${bias}) = ${score}`,
    ],
    ['if score > 0:', '점수가 양수인지 검사합니다.', `${score} > 0 → ${score > 0 ? '참' : '거짓'}`],
    [
      '    print("바나나를")',
      '양수일 때 바나나를 추천합니다.',
      score > 0 ? '실행 → 바나나를' : `점수 ${score} → 건너뜀`,
    ],
    [
      'elif score < 0:',
      '양수가 아니면 음수인지 검사합니다.',
      score > 0 ? '앞 조건이 참이므로 건너뜁니다.' : `${score} < 0 → ${score < 0 ? '참' : '거짓'}`,
    ],
    [
      '    print("사과를")',
      '음수일 때 사과를 추천합니다.',
      score < 0 ? '실행 → 사과를' : `점수 ${score} → 건너뜀`,
    ],
    [
      'else:',
      '양수와 음수에 속하지 않는 0을 처리합니다.',
      `점수 ${score} → ${score === 0 ? '동점 처리' : '단독 추천으로 이미 결정 · 건너뜀'}`,
    ],
    [
      '    print("사과를 · 바나나를")',
      '동점이면 두 후보를 모두 보여 줍니다.',
      score === 0 ? '실행 → ' + result : '건너뜀 · 단독 추천 → ' + result,
    ],
  ]
  return {
    name: 'neuron.py',
    role: '추천 점수 계산',
    description:
      '메모와 직전 선택을 숫자로 받아 메모장에 보낼 추천어를 출력합니다. 이전 history.txt의 확률표 대신 직접 정한 가중치를 사용합니다.',
    lines: lines.map(([text, meaning, example]) => ({ text, meaning, example })),
  }
}

const tickets = [
  { name: 'A · 전체 접속 불가, 두 번째 신고', outage: 1, repeat: 0, reported: 1, urgent: true },
  { name: 'B · 전체 접속 불가, 첫 신고', outage: 1, repeat: 0, reported: 0, urgent: false },
  { name: 'C · 전체 저장 불가, 반복 신고', outage: 1, repeat: 1, reported: 1, urgent: true },
  { name: 'D · 개인 설정 문의, 반복 신고', outage: 0, repeat: 1, reported: 1, urgent: false },
]
export function evaluateTriage({ strategy }: {strategy: number}) {
  const threshold = strategy === 1 ? 2 : 3
  const rows = tickets.map((t) => {
    const repeat = strategy === 2 ? t.reported : t.repeat
    const score = 2 * t.outage + repeat
    const result = strategy === 3 ? '인계' : score >= threshold ? '긴급' : '일반'
    return {
      ...t,
      score,
      repeat,
      result,
      verdict:
        result === '인계'
          ? '대기'
          : result === (t.urgent ? '긴급' : '일반')
            ? '일치'
            : t.urgent
              ? '누락'
              : '오탐',
    }
  })
  const count = (label: string) => rows.filter((r) => r.verdict === label).length
  const errors = count('누락') + count('오탐')
  const summary =
    strategy === 3 ? '4건 인계 · 채점 보류' : `긴급 누락 ${count('누락')}건 · 일반 오탐 ${count('오탐')}건`
  return { rows, summary, errors, outcome: strategy === 3 ? 2 : errors ? 1 : 0 }
}
