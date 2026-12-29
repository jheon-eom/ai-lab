import { apple, feature, fmt, forward, initialWeight } from './backpropData'
import type { LessonFile } from './SourceFile'

export const methods = ['경사하강법', 'Adam']
export const configs = [0.2, 1].flatMap((rate) =>
  methods.map((name, i) => ({
    name,
    rate,
    adam: i === 1,
    label: name + ' · 학습률 ' + rate,
  })),
)
export const budget = 4

// The same two examples and trainable path as train.py. Each run starts from scratch.
export function simulate(plan: number) {
  const { rate, adam } = configs[plan]
  let before = forward(initialWeight, 2)
  let m = 0,
    v = 0
  return Array.from({ length: budget }, (_, index) => {
    const t = index + 1
    const g = before.u > 0 ? (2 * feature * (before.probabilities[apple] - 0.5)) / Math.LN2 : 0
    const oldM = m,
      oldV = v
    m = 0.9 * m + 0.1 * g
    v = 0.999 * v + 0.001 * g ** 2
    const mean = m / (1 - 0.9 ** t)
    const square = v / (1 - 0.999 ** t)
    const direction = adam ? mean / (Math.sqrt(square) + 1e-8) : g
    const change = -rate * direction
    const after = forward(before.weight + change, 2)
    const row = { before, after, g, oldM, oldV, m, v, mean, square, direction, change, t, rate, adam }
    before = after
    return row
  })
}
export const trials = configs.map((config, index) => {
  const rows = simulate(index)
  const last = rows[budget - 1].after.valid
  const jump = Math.max(0, ...rows.map((r) => r.after.valid - r.before.valid))
  return { ...config, rows, last, jump, pass: last <= 1.1 && jump <= 0.3 }
})
export function optimizerFile(row: ReturnType<typeof simulate>[number]): LessonFile {
  const { before, after, g, oldM, oldV, m, v, mean, square, direction, t, rate, adam } = row
  const lines = [
    [
      `w, g = ${before.weight}, ${g}`,
      '현재 가중치와 두 메모의 평균 손실을 미분한 값입니다.',
      `w = ${fmt(before.weight)} · g = ${fmt(g)}`,
    ],
    [
      `t, lr = ${t}, ${rate}`,
      '첫 갱신은 1회입니다. 학습률은 네 번 모두 같습니다.',
      `${t}회 · 학습률 ${rate}`,
    ],
    [
      `m, v = ${oldM}, ${oldV}`,
      '두 규칙을 비교하려고 같은 경로의 지난 기울기 통계를 준비합니다. 경사하강법에서는 쓰지 않습니다.',
      `이전 m = ${fmt(oldM)} · v = ${oldV.toFixed(7)}`,
    ],
    [
      'm = 0.9*m + 0.1*g',
      '기울기의 부호를 살려 최근 방향을 기억합니다.',
      `0.9 × (${fmt(oldM)}) + 0.1 × (${fmt(g)}) ≈ ${fmt(m)}`,
    ],
    [
      'v = 0.999*v + 0.001*g**2',
      '기울기를 제곱해 방향이 달라도 크기가 상쇄되지 않게 합니다.',
      `g² ≈ ${fmt(g * g)} → v ≈ ${v.toFixed(7)}`,
    ],
    [
      'mh = m / (1 - 0.9**t)',
      '0에서 시작한 평균이 초기에 작게 잡히는 효과를 보정합니다.',
      `m ÷ (1 − 0.9^${t}) ≈ ${fmt(mean)}`,
    ],
    [
      'vh = v / (1 - 0.999**t)',
      '제곱 평균도 자체 감쇠율로 보정합니다.',
      `v ÷ (1 − 0.999^${t}) ≈ ${fmt(square)}`,
    ],
    [
      adam ? 'd = mh / (vh**0.5 + 1e-8)' : 'd = g',
      adam
        ? '보정한 평균을 제곱 평균의 제곱근으로 나눕니다. 작은 수로 0 나눗셈을 막습니다.'
        : '지금의 기울기를 그대로 씁니다. 위의 통계 계산을 생략해도 같습니다.',
      `d ≈ ${fmt(direction)}`,
    ],
    [
      'w = w - lr*d',
      '다음 train.py 순전파에 넣을 가중치입니다.',
      `${fmt(before.weight)} − ${rate} × (${fmt(direction)}) ≈ ${fmt(after.weight)}`,
    ],
    ['print(round(w, 4))', '표시할 때만 소수 넷째 자리까지 반올림합니다.', String(Number(fmt(after.weight)))],
  ]
  return {
    name: 'optimizer.py',
    role: '가중치 한 번 갱신',
    description:
      'train.py가 계산한 현재 가중치와 기울기, 직전 통계를 받아 새 가중치를 출력합니다. 회차를 바꾸면 해당 시점의 입력을 불러옵니다.',
    lines: lines.map(([text, meaning, example]) => ({ text, meaning, example })),
  }
}
