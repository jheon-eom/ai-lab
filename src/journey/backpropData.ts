import { baseScores, softmax, words, targets } from './softmaxData'
import { today, recent, score } from './evaluationData'
import type { LessonFile } from './SourceFile'

export const batches = [[today[0]], [today[1]], today.slice(0, 2)]
export const batchNames = ['사과 한 건', '바나나 한 건', '두 건 함께']
export const rates = [0.05, 0.2, 1]
export const initialWeight = 0.5
export const feature = baseScores[4]
export const fmt = (n: number) => n.toFixed(4)
export const targetName = (text: string) => text.split(' ')[2]
export const apple = words.indexOf('사과를')
export const trainingIds = (batch: number) => batches[batch].map((text) => words.indexOf(targetName(text)))
export const average = (values: number[]) => values.reduce((sum, x) => sum + x, 0) / values.length

// One trainable path, initialized to reproduce the previous lesson's six logits.
export function forward(weight: number, batch: number) {
  const u = feature * weight
  const h = Math.max(0, u)
  const z = 2 * h - 1.5
  const logits = baseScores.map((v, i) => (i === apple ? z : v))
  const { probabilities, winners } = softmax(logits)
  const losses = probabilities.map((p) => -Math.log2(p))
  const ids = trainingIds(batch)
  const loss = average(ids.map((i) => losses[i]))
  const valid = average(targets.map((i) => losses[i]))
  const top = winners.map((i) => words[i]).join(' · ')
  return {
    weight,
    u,
    h,
    z,
    logits,
    probabilities,
    losses,
    ids,
    loss,
    valid,
    top,
    hits: targets.filter((i) => words[i] === top).length,
  }
}
export function step(batch = 0, rate = 0.2, blocked = false) {
  const before = forward(initialWeight, batch)
  const gradients = before.ids.map((id) => (before.probabilities[apple] - Number(id === apple)) / Math.LN2)
  const dz = average(gradients)
  const dh = blocked ? 0 : 2 * dz
  const du = before.u > 0 ? dh : 0
  const dw = feature * du
  const change = -rate * dw
  const after = forward(initialWeight + change, batch)
  return { before, after, gradients, dz, dh, du, dw, change, blocked, batch, rate }
}
export type Run = ReturnType<typeof step>
export const trigram = score(recent, 1)
const arr = (xs: number[]) => '[' + xs.map((x) => Number(fmt(x))).join(', ') + ']'

export function trainingFile(run: Run): LessonFile {
  const { before: b, after, gradients, dz, dh, du, dw, rate, blocked } = run
  const rows = [
    [
      'import numpy as np',
      '벡터 계산과 밑이 2인 로그를 준비합니다.',
      `출력 후보 ${words.length}개 · 학습 메모 ${b.ids.length}건`,
    ],
    [
      `memos = ${JSON.stringify(batches[run.batch])}`,
      'history.txt에서 같은 두 단어로 시작하는 메모를 가져옵니다.',
      batches[run.batch].join(' / '),
    ],
    [
      `words = ${JSON.stringify(words)}`,
      'softmax.py의 여섯 출력 위치를 유지합니다.',
      words.map((w, i) => i + ' ' + w).join(' · '),
    ],
    [
      'ids = [words.index(m.split()[2]) for m in memos]',
      '입력은 앞의 두 토큰이고 바로 다음 세 번째 토큰이 정답입니다.',
      b.ids.map((i) => words[i] + ' → ' + i).join(' / '),
    ],
    [
      `x, w = ${feature}, ${initialWeight}`,
      '이전 추천기에서 얻은 고정 입력 x와 학습할 가중치 w입니다. 모든 실험을 같은 값에서 시작합니다.',
      `x = ${feature}, w = ${b.weight}`,
    ],
    [
      'u = x * w',
      '입력에 가중치를 곱합니다. 역전파에서 x를 다시 사용합니다.',
      `${feature} × ${b.weight} = ${b.u}`,
    ],
    ['h = max(0.0, u)', 'ReLU로 음수를 0으로 바꿉니다. 입력 u를 저장합니다.', `max(0, ${b.u}) = ${b.h}`],
    [
      `z = np.array([${baseScores.slice(0, 5).join(', ')}, 2*h - 1.5])`,
      '마지막 사과 점수만 h에 연결합니다. 나머지 다섯 점수는 고정합니다.',
      arr(b.logits),
    ],
    [
      'p = np.exp(z - z.max())',
      '수치가 너무 커지지 않도록 최댓값을 빼고 지수를 구합니다.',
      arr(b.logits.map((x) => Math.exp(x - Math.max(...b.logits)))),
    ],
    ['p /= p.sum()', '가중치 합으로 나눠 Softmax 확률을 완성합니다.', arr(b.probabilities)],
    [
      'loss = -np.log2(p[ids]).mean()',
      '정답별 손실의 평균을 구합니다. 같은 입력이어서 한 분포로 모든 정답을 채점합니다.',
      arr(b.ids.map((i) => b.losses[i])) + ' → ' + fmt(b.loss) + '비트',
    ],
    [
      'y = (np.array(ids) == 5).astype(float)',
      '정답이 사과인 메모만 1로 둡니다.',
      arr(b.ids.map((i) => Number(i === apple))),
    ],
    [
      'dz = ((p[5] - y) / np.log(2)).mean()',
      '사과 로짓에 대한 손실 기울기입니다. 손실 단위가 비트라서 자연로그 2로 나눕니다.',
      arr(gradients) + ' → ' + fmt(dz),
    ],
    [
      blocked ? 'dh = 0.0' : 'dh = 2 * dz',
      blocked
        ? '전달 누락을 재현합니다. 실제 미분값 대신 0을 보냅니다.'
        : '사과 점수 2h − 1.5를 h로 미분한 2를 곱합니다.',
      blocked ? `정상 ${fmt(2 * dz)} → 전달 0` : `2 × ${fmt(dz)} ≈ ${fmt(dh)}`,
    ],
    [
      'du = dh if u > 0 else 0.0',
      'ReLU 입력이 양수면 기울기를 통과시킵니다. 0에서는 기울기를 0으로 정합니다.',
      `u = ${b.u} → ${fmt(du)}`,
    ],
    [
      'dw = x * du',
      'u를 w로 미분한 x를 곱해 가중치까지 기울기를 전달합니다.',
      `${feature} × ${fmt(du)} ≈ ${fmt(dw)}`,
    ],
    [
      `w = w - ${rate} * dw`,
      '기울기의 반대 방향으로 한 번 움직입니다. 미분 계산과 갱신은 별도 단계입니다.',
      `${b.weight} − ${rate} × (${fmt(dw)}) ≈ ${fmt(after.weight)}`,
    ],
    [
      'print(round(w, 4))',
      '갱신한 가중치만 출력합니다. 다음 화면에서 이 값으로 순전파를 다시 합니다.',
      String(Number(fmt(after.weight))),
    ],
  ]
  return {
    name: 'train.py',
    role: '손실 역전파와 한 번의 갱신',
    description:
      'history.txt의 입력과 정답을 받아 softmax.py의 손실에서 가중치까지 거슬러 올라갑니다. 출력한 새 가중치는 검증 화면의 추천기에 들어갑니다.',
    lines: rows.map(([text, meaning, example]) => ({ text, meaning, example })),
  }
}

const cases = [
  { name: '비밀번호 변경', target: '계정', a: '계정', b: '계정' },
  { name: '영수증 발급', target: '결제', a: '결제', b: '결제' },
  { name: '구독 계정 변경', target: '계정', a: '계정', b: '결제' },
  { name: '신규 · 탈퇴 뒤 이중 청구 환불', target: '결제', a: '계정', b: '결제' },
  { name: '신규 · 해지 후 잔액 환불', target: '결제', a: '계정', b: '결제' },
]
export function gradeTraining(plan: number) {
  const rows = cases.map((row) => {
    const prediction = plan === 2 ? '검토' : plan === 0 ? row.a : row.b
    return { ...row, prediction, hit: prediction === row.target }
  })
  const old = rows.slice(0, 3).filter((r) => r.hit).length
  const fresh = rows.slice(3).filter((r) => r.hit).length
  return { rows, old, fresh, total: old + fresh, pass: old === 3 && fresh === 2 }
}
