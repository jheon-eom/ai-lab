import type { LessonFile } from './SourceFile'
import { project } from './qkvData'
import { inspectLog } from './rnnData'

export const fmt = (x: number) => x.toFixed(4)
const vector = (xs: number[]) => '[' + xs.map(fmt).join(', ') + ']'
function normalize(scores: number[]) {
  const max = Math.max(...scores)
  const exp = scores.map((x) => Math.exp(x - max))
  const sum = exp.reduce((a, b) => a + b, 0)
  return exp.map((x) => x / sum)
}
export function attention(noise: boolean, negative: boolean, mode: number) {
  const base = project(0, negative, 0)
  const x = noise ? [...base.x, [0, 0, 0, 0, 1], [0, 0, 0, 0, 1]] : base.x
  const names = noise ? [...base.names, '알림 발송', '백업 완료'] : base.names
  const q = x.map((row) => row.slice(0, 2)),
    k = x.map((row) => row.slice(2, 4)),
    v = x.map((row) => row[4])
  const raw = k.map((key) => key.reduce((sum, n, j) => sum + n * q[0][j], 0))
  const scores = raw.map((n) => (mode === 1 ? n : n / Math.sqrt(q[0].length)))
  const weights = mode === 2 ? scores : normalize(scores)
  const parts = weights.map((a, i) => a * v[i])
  const out = parts.reduce((a, b) => a + b, 0)
  const total = weights.reduce((a, b) => a + b, 0)
  return { x, names, q, k, v, raw, scores, weights, parts, out, total, mode, negative }
}
export function attentionFile(r: ReturnType<typeof attention>): LessonFile {
  const { x, q, k, v, raw, scores, weights, parts, out, total, mode } = r
  const lines = [
    [
      'import numpy as np',
      '벡터와 행렬을 계산할 NumPy를 불러옵니다.',
      '현재 입력은 ' + x.length + '행입니다.',
    ],
    [
      'X = np.array(' + JSON.stringify(x) + ')',
      '질문 두 행과 메모를 쌓습니다. 마지막 열은 전달할 값입니다.',
      r.names.map((n, i) => n + ' ' + x[i]).join(' / '),
    ],
    ['Q = X[:, :2]', 'qkv.py의 정상 투영처럼 앞 두 열을 질문으로 씁니다.', JSON.stringify(q)],
    ['K = X[:, 2:4]', '다음 두 열은 각 행의 검색 표지입니다.', JSON.stringify(k)],
    ['V = X[:, 4]', '마지막 열에서 읽을 값을 하나씩 꺼냅니다.', JSON.stringify(v)],
    [
      'dots = Q @ K.T',
      '모든 질문과 모든 키를 내적합니다. 아래 해설은 첫 질문을 따라갑니다.',
      '증빙은? → ' + vector(raw),
    ],
    [
      mode === 1 ? 'S = dots' : 'S = dots / np.sqrt(K.shape[1])',
      mode === 1
        ? '내적을 그대로 전달합니다. 정상 버전보다 점수 간격이 커져 같은 키에 더 많이 집중할 수 있습니다.'
        : 'K의 열 수 2에 제곱근을 취해 내적을 나눕니다. 이때 순위는 그대로이고 점수 차이만 작아집니다.',
      (mode === 1 ? '나눗셈 생략' : '√2로 나눔') + ' → ' + vector(scores),
    ],
    [
      'E = np.exp(S - S.max(axis=1, keepdims=True))',
      '각 행의 최댓값을 뺀 뒤 지수화해 큰 수의 오버플로를 줄입니다.',
      vector(scores.map((n) => Math.exp(n - Math.max(...scores)))),
    ],
    [
      mode === 2 ? 'A = S' : 'A = E / E.sum(axis=1, keepdims=True)',
      mode === 2
        ? '8행의 지수값 E를 버리고 S를 직접 계수로 사용합니다. 합이 1인 확률 분포가 아닐 수 있습니다.'
        : '각 질문 행의 지수값을 그 행의 합으로 나눕니다. 다른 질문 행의 합은 섞지 않습니다.',
      (mode === 2 ? '점수 사용' : 'Softmax') + ' → ' + vector(weights) + ' · 합 ' + fmt(total),
    ],
    ['Y = A @ V', '각 값에 계수를 곱하고 행별로 더합니다.', vector(parts) + ' → ' + fmt(out)],
    [
      'print(f"{Y[0]:.4f}")',
      '증빙 질문에 해당하는 첫 출력을 표시합니다. 양수면 있음, 음수면 없음으로 읽는 예제입니다.',
      fmt(out),
    ],
  ]
  return {
    name: 'attention.py',
    role: '행별 가중치와 가중합',
    description:
      'qkv.py의 정상 투영을 열 선택으로 줄였습니다. 같은 X에서 Q·K·V를 만들고 각 행에 대한 가중합을 메모장에 돌려줍니다. 출력 예시는 첫 질문만 표시합니다.',
    lines: lines.map(([text, meaning, example]) => ({ text, meaning, example })),
  }
}

// A separate reporting rule for the two log queries, with only supplied lines as candidates.
export function report(ids: number[]) {
  const { rows, tokens } = inspectLog(ids)
  const targets = [0, 5].map((id) => {
    const weights = normalize(rows.map((i) => Number(i === id) / Math.SQRT2))
    const present = rows.includes(id)
    const mass = present ? weights[rows.indexOf(id)] : 0
    return { present, mass, quoted: mass >= 0.5 }
  })
  const hits = targets.filter((t) => t.quoted).length
  return { targets, hits, tokens, pass: hits === 2 && tokens <= 12 }
}
