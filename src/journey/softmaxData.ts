import { embed, vocab } from './embeddingData'
import { recent } from './evaluationData'
import type { LessonFile } from './SourceFile'

export const words = [...vocab[1], '바나나를', '사과를']
export const targets = recent.map((text) => words.indexOf(text.split(' ')[2]))
const memo = embed(0, 1)
export const baseScores = [-4, -3, -2, -2, ...memo.scores]
export const pct = (p: number) => {
  if (p > 0 && p < 0.00005) return '<0.01%'
  if (p > 0.99995 && p < 1) return '>99.99%'
  return (p * 100).toFixed(2) + '%'
}
export const list = (xs: number[]) => '[' + xs.map((x) => Number(x.toFixed(4))).join(', ') + ']'

export function softmax(logits: number[]) {
  const max = Math.max(...logits)
  const shifted = logits.map((z) => z - max)
  const weights = shifted.map((z) => Math.exp(z))
  const total = weights.reduce((a, b) => a + b, 0)
  const probabilities = weights.map((w) => w / total)
  const winners = logits.flatMap((v, i) => (v === max ? [i] : []))
  return { logits, max, shifted, weights, total, probabilities, winners }
}
export function distribution(apple = baseScores[5], offset = false) {
  const logits = baseScores.map((z, i) => (i === 5 ? apple : z) + (offset ? 1000 : 0))
  const result = softmax(logits)
  const losses = targets.map((i) => -Math.log2(result.probabilities[i]))
  const mean = losses.reduce((a, b) => a + b, 0) / losses.length
  const top = result.winners.map((i) => words[i]).join(' · ')
  return { ...result, losses, mean, ppl: 2 ** mean, top }
}
export type Distribution = ReturnType<typeof distribution>

export function sample(p: number[], roll: number) {
  let end = 0
  return p.map((value, i) => {
    const start = end
    end = i === p.length - 1 ? 1 : end + value
    return { start, end, chosen: start <= roll && roll < end }
  })
}

export function softmaxFile(d: Distribution, index: number): LessonFile {
  const { logits, max, shifted, weights, total, probabilities: p, top, losses } = d
  const target = targets[index]
  const rows = [
    ['import numpy as np', '사용할 배열 연산을 준비합니다.', `후보 ${p.length}개 → 길이 ${p.length}인 배열`],
    [
      `words = ${JSON.stringify(words)}`,
      '출력 행과 토큰을 같은 순서로 둡니다. 기존 v2 어휘 뒤에 두 과일을 붙였습니다.',
      words.map((w, i) => i + ' ' + w).join(' · '),
    ],
    [
      `z = np.array(${list(logits)}, dtype=float)`,
      '현재 선택한 로짓입니다. 지수 계산 전의 점수라 음수도 가능합니다.',
      `바나나 ${logits[4]} · 사과 ${logits[5]}`,
    ],
    [
      'shifted = z - z.max()',
      '가장 큰 값을 모두에게서 뺍니다. 점수 차이는 유지되고 가장 큰 지수는 1이 됩니다.',
      `최댓값 ${max} → ${list(shifted)}`,
    ],
    ['weights = np.exp(shifted)', '각 값에 지수 함수를 적용해 양수 가중치를 만듭니다.', list(weights)],
    ['total = weights.sum()', '여섯 가중치를 모두 더합니다.', total.toFixed(6)],
    ['p = weights / total', '모든 가중치를 같은 합으로 나눕니다.', list(p)],
    [
      'assert np.isclose(p.sum(), 1)',
      '부동소수점 오차를 허용해 합이 1인지 검사합니다.',
      `반올림 전 합 ≈ ${p.reduce((a, b) => a + b, 0).toFixed(8)}`,
    ],
    [
      'best = [w for w, v in zip(words, p) if v == p.max()]',
      '최고 확률인 토큰을 동점까지 모두 고릅니다.',
      top,
    ],
    [
      `target = words.index("${words[target]}")`,
      '검증 메모의 세 번째 단어를 정답으로 사용합니다.',
      recent[index] + ' → ID ' + target,
    ],
    [
      'loss = -np.log2(p[target])',
      '정답 확률에 밑이 2인 음의 로그를 적용합니다.',
      `${pct(p[target])} → ${losses[index].toFixed(3)}비트`,
    ],
    [
      'print(best, loss)',
      '1위 목록과 선택한 한 건의 손실을 출력합니다.',
      top + ' · ' + losses[index].toFixed(3) + '비트',
    ],
  ]
  return {
    name: 'softmax.py',
    role: '확률 변환과 정답 채점',
    description:
      'embedding.py의 두 과일 점수를 포함한 로짓 여섯 개를 받습니다. 확률은 샘플링에 쓰고, evaluate.py의 검증 메모에서 정답 손실을 계산합니다.',
    lines: rows.map(([text, meaning, example]) => ({ text, meaning, example })),
  }
}

export const policies = [
  '모두 1위 부서로 전송',
  '1위 확률 90% 이상만 전송',
  '환불은 검토하고 나머지는 80% 이상만 전송',
  '자동 전송 중단 · 전부 인계',
]
export const requests = [
  { name: '비밀번호 변경', scores: [3, 0], target: 0 },
  { name: '영수증 발급', scores: [0, 1.5], target: 1 },
  { name: '구독 계정 변경', scores: [0.5, 0], target: 0 },
  { name: '탈퇴 후 환불', scores: [4, 0], target: 1, refund: true },
  { name: '카드 교체', scores: [0, 3], target: 1 },
]
export function assess(policy: number, scale = 1) {
  const rows = requests.map((r) => {
    const { probabilities, winners } = softmax(r.scores.map((z) => z * scale))
    const winner = winners[0],
      p = probabilities[winner]
    const held = policy === 3 || (policy === 1 && p < 0.9) || (policy === 2 && (!!r.refund || p < 0.8))
    return { ...r, winner, p, held, wrong: !held && winner !== r.target }
  })
  const errors = rows.filter((r) => r.wrong).length
  const reviews = rows.filter((r) => r.held).length
  return { rows, errors, reviews, pass: errors === 0 && reviews <= 2 }
}
