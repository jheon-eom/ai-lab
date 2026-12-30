import type { LessonFile } from './SourceFile'
export const variants = [
  'A · 첫 잔차 제거',
  'B · MLP 제거',
  'C · 전체 연결',
  'D · 첫 정규화 생략',
  'E · 둘째 잔차 제거',
]
export const tasks = ['응답 190ms', '대기열 92%', '대기열만 기준 이상']
export const fmtBlock = (n: number) => n.toFixed(4)
export const vec = (xs: number[]) => '[' + xs.map(fmtBlock).join(', ') + ']'
function norm(x: number[]) {
  const mean = x.reduce((a, b) => a + b, 0) / x.length
  const centered = x.map((n) => n - mean)
  const variance = centered.reduce((s, n) => s + n * n, 0) / x.length
  return centered.map((n) => n / Math.sqrt(variance + 1e-5))
}
export function blockRun(mode: number) {
  return lastBlock(
    [
      [0, 1, 0],
      [1, 0, 0],
    ],
    mode,
  )
}

export function lastBlock(x: number[][], mode = 2) {
  const last = x.length - 1
  const z = mode === 3 ? x : x.map(norm)
  const scores = z.map((row) => z[last][0] * row[1])
  const e = scores.map((n) => Math.exp(n - Math.max(...scores)))
  const sum = e.reduce((s, n) => s + n, 0)
  const a = e.map((n) => n / sum)
  const ctx = [0, 0.75 * a.reduce((s, w, i) => s + w * z[i][1], 0), 0]
  const h = ctx.map((n, i) => n + (mode === 0 ? 0 : x[last][i]))
  const u = norm(h)
  const hidden = Math.max(0, u[0] + u[1] - 1)
  const m = [0, 0, mode === 1 ? 0 : hidden]
  const y = m.map((n, i) => n + (mode === 4 ? 0 : h[i]))
  const thresholds = [0.6, 0.6, 0.3]
  const included = y.map((n, i) => n >= thresholds[i])
  const hits = included.filter(Boolean).length
  return { mode, x, z, scores, e, a, ctx, h, u, hidden, m, y, thresholds, included, hits }
}
export function blockFile(run: ReturnType<typeof blockRun>): LessonFile {
  const { mode, x, z, scores, e, a, ctx, h, u, hidden, m, y } = run
  const lines = [
    ['import numpy as np', '행렬과 벡터를 계산할 NumPy를 불러옵니다.', variants[mode]],
    [
      'X = np.array([[0., 1., 0.], [1., 0., 0.]])',
      '첫 행은 대기열, 마지막 행은 응답 근거입니다. 세 번째 칸은 조건을 결합한 결과에 씁니다.',
      x.map(vec).join(' / '),
    ],
    [
      'def ln(t):',
      '각 토큰의 세 좌표를 따로 정규화합니다. 학습 가능한 배율과 편향은 1과 0으로 둡니다.',
      mode === 3 ? 'MLP 앞에서만 호출' : '어텐션과 MLP 앞에서 호출',
    ],
    [
      '    c = t - t.mean(axis=-1, keepdims=True)',
      '마지막 축의 평균을 빼서 중심을 0으로 옮깁니다.',
      'MLP 입력을 중심화하면 ' + vec(h.map((n) => n - h.reduce((a, b) => a + b, 0) / 3)),
    ],
    [
      '    return c / np.sqrt((c*c).mean(axis=-1, keepdims=True) + 1e-5)',
      '분산에 작은 상수를 더하고 제곱근으로 나눕니다.',
      'MLP 앞 정규화 → ' + vec(u),
    ],
    [
      mode === 3 ? 'Z = X.copy()' : 'Z = ln(X)',
      mode === 3
        ? '첫 정규화를 생략하고 X를 그대로 복사합니다. MLP 앞의 정규화는 유지합니다.'
        : '두 토큰을 각각 정규화해 Z에 넣고 원래 입력 X는 그대로 둡니다.',
      z.map(vec).join(' / '),
    ],
    [
      's = Z[-1, 0] * Z[:, 1]',
      '마지막 행의 첫 좌표를 질문으로, 각 행의 둘째 좌표를 키로 씁니다. 키 차원은 1입니다.',
      vec(scores),
    ],
    ['e = np.exp(s - s.max())', '가장 큰 점수를 빼고 지수화합니다.', vec(e)],
    ['a = e / e.sum()', '두 근거에 배분할 어텐션 가중치의 합을 1로 만듭니다.', vec(a)],
    [
      'attn = np.array([0., 0.75 * (a @ Z[:, 1]), 0.])',
      '둘째 좌표를 값으로 읽고 가중합에 0.75를 곱해 둘째 칸에 넣습니다.',
      vec(ctx),
    ],
    [
      mode === 0 ? 'h = attn.copy()' : 'h = X[-1] + attn',
      mode === 0
        ? '첫 잔차를 끊고 어텐션 결과만 복사합니다. 응답 근거를 담은 원본 벡터가 빠집니다.'
        : '마지막 입력 행을 어텐션 결과에 더해 응답 근거를 보존합니다.',
      (mode === 0 ? '원본 경로 제거' : '응답 원본 더함') + ' → ' + vec(h),
    ],
    ['u = ln(h)', 'MLP 입력을 정규화합니다. h 자체는 둘째 잔차 경로로 남깁니다.', vec(u)],
    [
      'r = max(0., u[0] + u[1] - 1.)',
      '두 좌표의 합에 편향 −1을 적용하고 ReLU로 음수를 0으로 만듭니다.',
      fmtBlock(u[0]) + ' + ' + fmtBlock(u[1]) + ' − 1 → ' + fmtBlock(hidden),
    ],
    [
      mode === 1 ? 'm = np.zeros(3)' : 'm = np.array([0., 0., r])',
      mode === 1
        ? '13행에서 구한 r을 사용하지 않고 0 세 개로 대체합니다. 관계 신호가 전달되지 않습니다.'
        : '세 번째 좌표에 r을 넣고 나머지는 0으로 둡니다.',
      vec(m),
    ],
    [
      mode === 4 ? 'y = m.copy()' : 'y = h + m',
      mode === 4
        ? '둘째 잔차를 끊어 h를 더하지 않습니다. MLP가 만든 세 번째 신호만 남을 수 있습니다.'
        : '중간 상태 h와 MLP 출력 m을 같은 위치끼리 더합니다.',
      (mode === 4 ? '중간 상태 제거' : '중간 상태 유지') + ' → ' + vec(y),
    ],
    [
      'print(", ".join(f"{n:.4f}" for n in y))',
      '세 신호를 요약기에 넘깁니다. 화면에서는 기준을 넘은 항목만 원문에서 가져옵니다.',
      y.map(fmtBlock).join(', '),
    ],
  ]
  return {
    name: 'block.py',
    role: '정규화와 두 잔차 경로',
    description:
      'heads.py와 position.py에서 살펴본 흐름을 한 헤드로 줄여 마지막 토큰만 계산합니다. 입력은 사건 E에서 추출한 두 근거이며 출력은 응답·대기열·두 조건의 관계를 나타내는 세 신호입니다.',
    lines: lines.map(([text, meaning, example]) => ({ text, meaning, example })),
  }
}
