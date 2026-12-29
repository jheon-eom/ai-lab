import type { LessonFile } from './SourceFile'
import { cases } from './maskData'

export const incident = cases[4]
export const labels = ['응답 시간', '대기열', '질문', '사후 보고']
export const fmtHead = (n: number) => n.toFixed(4)
export const pair = (xs: number[]) => '[' + xs.map(fmtHead).join(', ') + ']'
export function headsRun(low: boolean, mode: number) {
  // The third token queries two projected channels. Future data is masked in both.
  const q = [1, 1],
    k = [
      [3, 0],
      [0, 3],
      [0, 0],
      [5, 5],
    ]
  const v = [
    [-1, 0],
    [0, low ? -1 : 1],
    [0, 0],
    [1, 1],
  ]
  const columns = mode === 1 ? [0, 0] : [0, 1]
  const heads = columns.map((col) => {
    const scores = k.map((key, j) => (j > 2 ? -Infinity : key[col] * q[col]))
    const exp = scores.map((s) => Math.exp(s - Math.max(...scores)))
    const total = exp.reduce((a, b) => a + b, 0)
    const weights = exp.map((n) => n / total)
    const values = v.map((row) => row[col])
    const out = weights.reduce((s, w, i) => s + w * values[i], 0)
    return { col, scores, weights, values, out }
  })
  const joined = heads.map((h) => h.out)
  const wo =
    mode === 2
      ? [
          [1, 0],
          [0, 0],
        ]
      : [
          [1, 0.25],
          [0.25, 1],
        ]
  const result = wo[0].map((_, j) => joined.reduce((s, x, i) => s + x * wo[i][j], 0))
  return { q, k, v, columns, heads, joined, wo, result, low, mode }
}
export function headsFile(r: ReturnType<typeof headsRun>, index: number): LessonFile {
  const { q, k, v, columns, heads, joined, wo, result } = r
  const h = heads[index]
  const arr = JSON.stringify
  const lines = [
    ['import numpy as np', '배열과 행렬 계산에 NumPy를 사용합니다.', '입력 K와 V는 각각 4행 2열입니다.'],
    [
      'q = np.array(' + arr(q) + ')',
      '입력 투영을 마친 세 번째 토큰의 질문입니다. 각 헤드는 한 좌표를 사용합니다.',
      '질문 → ' + arr(q),
    ],
    [
      'K = np.array(' + arr(k) + ')',
      '열마다 서로 다른 표지를 읽습니다. 마지막 행의 큰 점수는 마스크 검사에 씁니다.',
      labels.map((l, i) => l + ' ' + k[i][h.col]).join(' / '),
    ],
    [
      'V = np.array(' + arr(v) + ')',
      '각 근거가 나타내는 상태를 값으로 읽습니다. 기준 미만은 −1, 이상은 +1, 무관한 항목은 0입니다.',
      labels.map((l, i) => l + ' ' + v[i][h.col]).join(' / '),
    ],
    [
      'cols = ' + arr(columns),
      '헤드별로 읽을 열을 고릅니다. 같은 열을 두 번 지정하면 같은 근거만 읽습니다.',
      '헤드 1 → ' + labels[columns[0]] + ' / 헤드 2 → ' + labels[columns[1]],
    ],
    [
      'def attend(c):',
      '한 헤드의 가중합을 구하는 함수입니다. 선택한 헤드의 값을 따라갑니다.',
      '헤드 ' + (index + 1) + ' · c = ' + h.col,
    ],
    [
      '    s = q[c] * K[:, c] / np.sqrt(1)',
      '각 헤드의 키가 한 차원이므로 √1로 나눕니다.',
      arr(k.map((row) => row[h.col] * q[h.col])),
    ],
    [
      '    s[3:] = -np.inf',
      'mask.py의 규칙으로 질문 뒤의 사후 보고를 차단합니다.',
      h.scores.join(', ').replace('-Infinity', '−∞'),
    ],
    [
      '    e = np.exp(s - s.max())',
      '헤드 안에서 가장 큰 점수를 빼고 지수화합니다.',
      pair(h.scores.map((s) => Math.exp(s - Math.max(...h.scores)))),
    ],
    ['    a = e / e.sum()', '두 헤드의 가중치를 서로 독립적으로 정규화합니다.', pair(h.weights)],
    [
      '    return a @ V[:, c]',
      '이 헤드에 연결된 값만 가중합으로 모읍니다.',
      pair(h.weights.map((w, i) => w * h.values[i])) + ' → ' + fmtHead(h.out),
    ],
    [
      'H = np.array([attend(c) for c in cols])',
      '헤드 순서를 지켜 두 결과를 한 벡터로 이어 붙입니다.',
      pair(joined),
    ],
    [
      'Wo = np.array(' + arr(wo) + ')',
      '출력 투영 행렬입니다. 두 번째 행이 0이면 두 번째 헤드의 기여가 사라집니다.',
      '헤드 2의 기여 → ' + pair(wo[1].map((n) => n * joined[1])),
    ],
    [
      'Y = H @ Wo',
      '이어 붙인 벡터에 출력 행렬을 곱합니다. 열마다 한 개의 출력이 생깁니다.',
      pair(joined) + ' → ' + pair(result),
    ],
    [
      'print(f"[{Y[0]:.4f}, {Y[1]:.4f}]")',
      '두 신호를 소수점 넷째 자리까지 반올림합니다. 예제에서는 0을 판단 보류로 둡니다.',
      pair(result),
    ],
  ]
  return {
    name: 'heads.py',
    role: '헤드 분리와 출력 결합',
    description:
      '투영을 마친 질문 q, 키 K, 값 V를 두 열로 받습니다. mask.py처럼 질문 뒤의 행을 차단한 뒤 헤드별 결과를 모아 메모장에 두 신호를 돌려줍니다. 6~11행 해설은 선택한 헤드를 따라갑니다.',
    lines: lines.map(([text, meaning, example]) => ({ text, meaning, example })),
  }
}
export const prompts = [
  '응답 시간만 요약',
  '응답과 대기열을 각각 인용',
  '응답과 사후 보고를 인용',
  '두 지표를 출처 없이 요약',
]
export const evidence = [
  { answer: '응답 190ms로 기준 미만 [A]', hits: 1, tokens: 4, reason: '대기열을 요청하지 않았습니다.' },
  {
    answer: '응답 190ms로 기준 미만 [A] · 대기열 92%로 기준 이상 [B]',
    hits: 2,
    tokens: 8,
    reason: '예측 시점의 두 수치와 출처가 일치합니다.',
  },
  {
    answer: '응답 190ms로 기준 미만 [A] · 지연 발생 [C]',
    hits: 1,
    tokens: 9,
    reason: 'C는 사후 자료이고 대기열 수치도 없습니다.',
  },
  {
    answer: '응답 190ms · 대기열 29%',
    hits: 0,
    tokens: 8,
    reason: '행 번호가 없고 대기열 수치도 원문과 다릅니다.',
  },
]
