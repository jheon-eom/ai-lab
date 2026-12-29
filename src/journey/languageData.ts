import { average, feature, fmt, forward, initialWeight } from './backpropData'
import { recent, today } from './evaluationData'
import { trials } from './optimizerData'
import { baseScores, pct, words } from './softmaxData'
import type { LessonFile } from './SourceFile'

export const names = ['Trigram', '신경망 학습 전', '신경망 학습 후']
export const sets = [
  recent,
  [
    '오늘 나는 바나나를 얼린다',
    '오늘 나는 사과를 자른다',
    '오늘 나는 바나나를 갈아 마신다',
    '오늘 나는 바나나를 챙긴다',
  ],
]
export const periods = ['검증 메모', '다음 주 메모']
const trained = trials.find((r) => r.adam && r.rate === 0.2)!.rows.at(-1)!.after.weight
const weights = [null, initialWeight, trained]
const frequencies = words.map((w) => today.filter((s) => s.split(' ')[2] === w).length / today.length)
export function evaluate(model: number, period: number) {
  const weight = weights[model]
  const p = weight === null ? frequencies : forward(weight, 2).probabilities
  const best = p.indexOf(Math.max(...p))
  const items = sets[period].map((text) => {
    const id = words.indexOf(text.split(' ')[2])
    return { text, id, probability: p[id], loss: -Math.log2(p[id]), hit: id === best }
  })
  return {
    name: names[model],
    weight,
    p,
    best,
    top: words[best],
    confidence: p[best],
    items,
    mean: average(items.map((x) => x.loss)),
    hits: items.filter((x) => x.hit).length,
  }
}
export const policies = ['항상 1위 추천', '1위 확률 70% 이상일 때만 추천', '추천 끄고 직접 입력']
export type Attempt = { model: number; policy: number }
export function serve({ model, policy }: Attempt, period: number) {
  const r = evaluate(model, period)
  const show = policy === 0 || (policy === 1 && r.confidence >= 0.7)
  const shown = show ? r.items.length : 0
  const hits = show ? r.hits : 0
  return {
    ...r,
    shown,
    hits,
    errors: shown - hits,
    manual: r.items.length - shown,
    pass: hits >= 3 && shown - hits <= 1,
  }
}

export function generatorFile(model: number, period: number, stale: boolean): LessonFile {
  const result = evaluate(model, period)
  const { weight, p, items, mean } = result
  const generated = stale ? evaluate(1, period) : result
  const list = (xs: number[]) => JSON.stringify(xs.map((x) => Number(fmt(x))))
  const ids = items.map((x) => x.id)
  const rows = [
    [
      'from math import exp, log2',
      '점수를 확률로 바꾸고 정답 손실을 비트로 계산합니다.',
      `첫 정답 확률 ${pct(items[0].probability)} → ${fmt(items[0].loss)}비트`,
    ],
    [
      `words = ${JSON.stringify(words)}`,
      'softmax.py와 동일한 토큰 순서입니다.',
      words.map((w, i) => i + ' ' + w).join(' · '),
    ],
    [
      `targets = ${JSON.stringify(ids)}`,
      '선택한 네 메모에서 세 번째 단어의 ID만 추립니다. 예측에는 쓰지 않습니다.',
      ids.map((id) => words[id]).join(' · '),
    ],
    [
      `def predict(w):`,
      '오늘 나는 문맥의 특징을 고정하고 가중치에 따른 전체 분포를 돌려줍니다.',
      `평가용 w = ${fmt(weight!)}`,
    ],
    [
      `    h = max(0, ${feature} * w)`,
      '임베딩에서 얻은 고정 특징에 가중치를 곱해 ReLU를 적용합니다.',
      `평가 경로 h ≈ ${fmt(feature * weight!)}`,
    ],
    [
      `    z = [${baseScores.slice(0, 5).join(', ')}, 2*h - 1.5]`,
      '마지막 사과 점수만 학습한 경로에 연결됩니다.',
      `평가 경로 사과 로짓 ≈ ${fmt(2 * feature * weight! - 1.5)}`,
    ],
    [
      '    e = [exp(x - max(z)) for x in z]',
      '가장 큰 점수를 빼고 지수로 바꿉니다.',
      `평가 경로 최대 점수 ≈ ${fmt(Math.max(feature, 2 * feature * weight! - 1.5))}`,
    ],
    [
      '    return [x / sum(e) for x in e]',
      '각 값을 합으로 나눠 Softmax 확률을 만듭니다.',
      `평가 경로 ${list(p)}`,
    ],
    [
      `w = ${weight}`,
      'optimizer.py에서 저장한 학습 전 또는 후의 가중치입니다.',
      result.name + ' · ' + fmt(weight!),
    ],
    [
      stale ? 'live = predict(0.5)' : 'live = predict(w)',
      stale
        ? '생성기만 초기값에 고정했습니다. 평가용 버전을 바꿔도 추천이 그대로입니다.'
        : '생성기와 평가기에 같은 가중치를 넘깁니다.',
      `생성용 w = ${fmt(generated.weight!)} → ${generated.top}`,
    ],
    [
      'p = predict(w)',
      '평가기의 정답 확률은 선택한 버전에서 가져옵니다.',
      `평가 1위 ${result.top} · ${pct(result.confidence)}`,
    ],
    [
      'token = words[live.index(max(live))]',
      '생성기가 확률이 가장 큰 단어 하나를 붙입니다.',
      `오늘 나는 ${generated.top}`,
    ],
    [
      'loss = sum(-log2(p[i]) for i in targets) / len(targets)',
      '평가기가 실제 정답의 손실 네 개를 평균합니다.',
      list(items.map((x) => x.loss)) + ' → ' + fmt(mean) + '비트',
    ],
    [
      'print(token, round(loss, 4))',
      '생성기의 추천과 평가기의 평균 손실을 나란히 출력합니다.',
      generated.top + ' ' + Number(fmt(mean)),
    ],
  ]
  return {
    name: 'generate.py',
    role: '다음 단어 생성과 검증',
    description:
      'optimizer.py의 가중치와 메모 네 건의 정답 ID를 받아 추천 한 단어와 평균 손실을 출력합니다. 함수 내부 예시는 평가 경로 기준입니다.',
    lines: rows.map(([text, meaning, example]) => ({ text, meaning, example })),
  }
}
