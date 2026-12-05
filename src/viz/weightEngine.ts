type InputPreset = { id: string; label: string; x: [number, number] }

export const INPUTS: InputPreset[] = [
  { id: 'cat', label: '"고양이가"', x: [0.9, 0.1] },
  { id: 'runner', label: '"선수가"', x: [0.1, 0.9] },
  // A subject that can plausibly sleep, run or eat, so the near-even split reads naturally.
  { id: 'puppy', label: '"강아지가"', x: [0.5, 0.4] },
]

export const VOCAB = ['잤어요', '달렸어요', '먹었어요']

/** W2와 b는 이 실습에서는 고정. 값은 예제용으로 사람이 골라 둔 것. */
export const W2: number[][] = [
  [1.2, -0.2], // → "잤어요" 로짓 = 1.2·h[0] − 0.2·h[1]
  [-0.3, 1.4], // → "달렸어요" 로짓
  [0.3, 0.3], // → "먹었어요" 로짓
]

export const W1_INIT: number[][] = [
  [1.2, -0.4],
  [-0.4, 1.3],
]

export function computeState(x: readonly [number, number], w1: number[][]) {
  const hPre = [w1[0][0] * x[0] + w1[0][1] * x[1], w1[1][0] * x[0] + w1[1][1] * x[1]]
  const h = [Math.tanh(hPre[0]), Math.tanh(hPre[1])]
  const logits = W2.map((row) => row[0] * h[0] + row[1] * h[1])
  // numerically stable softmax
  const maxLogit = Math.max(...logits)
  const exps = logits.map((v) => Math.exp(v - maxLogit))
  const sum = exps.reduce((a, b) => a + b, 0)
  const probs = exps.map((e) => e / sum)
  const topIdx = probs.reduce((best, p, i) => (p > probs[best] ? i : best), 0)
  return { hPre, h, logits, probs, topIdx }
}
