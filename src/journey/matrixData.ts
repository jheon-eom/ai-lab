import { initial, type Settings } from './neuronData'
import type { LessonFile } from './SourceFile'

export const words = ['사과를', '바나나를', '귤을']
export const examples = [
  [1, 1],
  [1, 0],
  [0, 1],
  [0, 0],
] as const
export const vector = (values: readonly number[]) => '[' + values.join(', ') + ']'

export const devices = [
  { name: 'CPU', lanes: 2, setup: 1 },
  { name: 'GPU', lanes: 16, setup: 8 },
]

export function duration(size: number, device: (typeof devices)[number]) {
  return device.setup + Math.ceil((size * words.length) / device.lanes)
}

export function calculate(
  index: number,
  citrusWeight: number,
  settings: Settings = initial,
  swapped = false,
) {
  const [day, apple] = examples[index]
  const x = swapped ? [apple, day] : [day, apple]
  const { timeWeight, historyWeight } = settings
  const weights = [
    [-timeWeight, -historyWeight],
    [timeWeight, historyWeight],
    [1, citrusWeight],
  ]
  const bias = [-settings.bias, settings.bias, -1]
  const scores = weights.map(([a, b], i) => a * x[0] + b * x[1] + bias[i])
  const winners = words.filter((_, i) => scores[i] === Math.max(...scores)).join(' · ')
  const prompt = day ? '오늘 나는' : '어제 나는'
  const last = apple ? '사과' : '바나나'
  const formulas = weights.map(
    ([a, b], i) => `${a} × ${x[0]} + (${b} × ${x[1]}) + (${bias[i]}) = ${scores[i]}`,
  )
  return { swapped, x, weights, bias, scores, winners, prompt, last, formulas }
}

export type Model = ReturnType<typeof calculate>

export function matrixFile(m: Model): LessonFile {
  const { x, weights, bias, scores, winners, prompt, last, formulas } = m
  const lines = [
    [
      'import numpy as np',
      '배열과 행렬 곱을 제공하는 NumPy를 불러옵니다.',
      'np.array로 숫자 목록을 배열로 바꿉니다.',
    ],
    [
      'words = ["사과를", "바나나를", "귤을"]',
      '단어 순서를 가중치 행, 편향, 출력 순서와 맞춥니다.',
      `세 번째 점수 ${scores[2]}는 귤의 점수입니다.`,
    ],
    [
      `x = np.array(${vector(x)})`,
      m.swapped
        ? '입력 오류입니다. 직전 사과 여부가 오늘 여부보다 먼저 들어와 가중치의 열 순서와 다릅니다.'
        : '메모의 오늘 여부와 직전 사과 여부를 차례로 담습니다.',
      `${prompt} · 직전 ${last} → ${vector(x)}`,
    ],
    ['W = np.array([', '뉴런 세 개의 가중치를 한 행씩 쌓습니다.', '3행 × 2열 · 후보 3개와 입력 2개'],
    ...weights.map((row, i) => [
      `    ${vector(row)},`,
      `${words[i]} 후보의 가중치입니다. 첫 열은 오늘, 둘째 열은 직전 사과에 대응합니다.`,
      `편향까지 더하면 ${formulas[i]}`,
    ]),
    [
      '])',
      '행렬을 완성합니다. 모든 행의 열 수가 입력 길이와 같아야 합니다.',
      `W.shape = (3, 2) · x.shape = (${x.length},)`,
    ],
    [
      `b = np.array(${vector(bias)})`,
      '후보별 기본 점수인 편향을 같은 순서로 담습니다.',
      `사과 ${bias[0]} · 바나나 ${bias[1]} · 귤 ${bias[2]}`,
    ],
    [
      'scores = W @ x + b',
      '각 행과 입력의 내적에 해당 편향을 더합니다.',
      `${vector(scores.map((n, i) => n - bias[i]))} + ${vector(bias)} → ${vector(scores)}`,
    ],
    ['best = scores.max()', '출력 중 가장 큰 점수를 찾습니다.', `${vector(scores)} → ${Math.max(...scores)}`],
    [
      'for word, score in zip(words, scores):',
      '후보와 점수를 같은 위치끼리 짝짓습니다.',
      words.map((word, i) => word + ' ' + scores[i]).join(' · '),
    ],
    [
      '    if score == best:',
      '공동 1위를 포함해 최고점인 후보를 모두 찾습니다.',
      `통과하는 후보 → ${winners}`,
    ],
    ['        print(word)', '통과한 후보를 한 줄에 하나씩 출력합니다.', winners.split(' · ').join(' / ')],
  ]
  return {
    name: 'matrix.py',
    role: '세 후보 점수 계산',
    description:
      'neuron.py의 계산을 후보별로 묶습니다. 입력 두 개와 가중치·편향을 받아 메모장에 표시할 1위 단어를 출력합니다.',
    lines: lines.map(([text, meaning, example]) => ({ text, meaning, example })),
  }
}

const sizes = [1, 8, 32]
export function runBatch(plan: number, count = 32) {
  const size = sizes[plan]
  if (!size) return null
  const first = duration(size, devices[1])
  const groups = count / size
  const total = first * groups
  const outcome = first > 10 ? 2 : total > 45 ? 1 : 0
  return { size, first, total, groups, outcome, tokens: count * (2 + 1) }
}
