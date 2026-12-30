import type { LessonFile } from './SourceFile'

export const pairs = [
  [0, 0],
  [1, 0],
  [0, 1],
  [1, 1],
] as const
export const variants = ['뉴런 하나', '두 층 · 활성화 없음', '두 층 · ReLU']
export const fruit = (positive: boolean) => (positive ? '귤을' : '사과를')
export const vector = (xs: readonly number[]) => '[' + xs.join(', ') + ']'
export const defaults = [1, 1, -0.5]

export function forward(index: number, mode: number, weights = defaults) {
  const [a, b] = pairs[index]
  const raw = [a - b, b - a]
  const hidden = mode === 2 ? raw.map((v) => Math.max(0, v)) : raw
  const score = mode === 0 ? a * weights[0] + b * weights[1] + weights[2] : hidden[0] + hidden[1] - 0.5
  const output = fruit(score > 0)
  const expected = fruit(a !== b)
  return {
    a,
    b,
    raw,
    hidden,
    score,
    output,
    expected,
    pass: output === expected,
    memo: (a ? '오늘' : '어제') + ' · 직전 ' + (b ? '사과' : '바나나'),
  }
}

export function mlpFile(index: number, active: boolean): LessonFile {
  const { a, b, raw, hidden, score, output, memo } = forward(index, active ? 2 : 1)
  const rows = [
    ['import numpy as np', 'matrix.py에서 사용한 배열 연산을 준비합니다.', '입력 배열 → ' + vector([a, b])],
    [
      `x = np.array([${a}, ${b}])`,
      '오늘 여부와 직전 사과 여부를 순서대로 넣습니다.',
      memo + ' → ' + vector([a, b]),
    ],
    [
      'W = np.array([[1, -1], [-1, 1]])',
      '첫 행은 첫째 값에서 둘째 값을, 둘째 행은 반대로 뺍니다.',
      `${a} − ${b} = ${raw[0]} · ${b} − ${a} = ${raw[1]}`,
    ],
    [
      'z = W @ x',
      '첫 층에서 두 방향의 차이를 계산합니다. 편향은 모두 0입니다.',
      vector([a, b]) + ' → ' + vector(raw),
    ],
    [
      active ? 'h = np.maximum(0, z)' : 'h = z',
      active ? 'ReLU가 각 음수를 0으로 바꿉니다.' : '활성화 함수를 생략해 음수도 그대로 전달합니다.',
      vector(raw) + ' → ' + vector(hidden),
    ],
    [
      'score = h.sum() - 0.5',
      '출력층의 두 가중치는 1이고 편향은 −0.5입니다.',
      `${hidden[0]} + (${hidden[1]}) − 0.5 = ${score}`,
    ],
    [
      'word = "귤을" if score > 0 else "사과를"',
      '양수면 귤을, 나머지는 사과를 선택합니다.',
      score + ' → ' + output,
    ],
    [
      'print(word)',
      '선택한 단어 하나를 출력합니다. 메모장에서는 기존 문맥 뒤에 붙여 보여 줍니다.',
      '출력 · ' + output + ' / 메모 · ' + (a ? '오늘' : '어제') + ' 나는 ' + output,
    ],
  ]
  return {
    name: 'mlp.py',
    role: '두 층으로 과일 추천',
    description:
      'matrix.py와 같은 두 입력을 받아 은닉층을 거친 뒤 메모장에 다음 단어 하나를 보냅니다. 두 버전은 5행만 다릅니다.',
    lines: rows.map(([text, meaning, example]) => ({ text, meaning, example })),
  }
}

export const policies = [
  '모두 자동 배정',
  '두 표시가 모두 있으면 사람 검토',
  '두 값이 다른지 규칙으로 직접 검사',
  '자동 배정 중단 · 모두 사람 검토',
]
export const tickets = ['기타 문의', '계정만', '결제만', '계정과 결제']
export function routeTickets(policy: number, mode: number) {
  const rows = pairs.map(([a, b], i) => {
    const hold = policy === 3 || (policy === 1 && a + b === 2)
    const team = policy === 2 ? a !== b : forward(i, mode).score > 0
    const expected = a !== b ? '전담' : '종합'
    const result = hold ? '검토' : team ? '전담' : '종합'
    return { name: tickets[i], expected, result, hold, wrong: !hold && result !== expected }
  })
  const errors = rows.filter((r) => r.wrong).length
  const reviews = rows.filter((r) => r.hold).length
  return { rows, errors, reviews, pass: errors === 0 && reviews <= 1 }
}
