import type { LessonFile } from './SourceFile'

export const fmtMask = (n: number) => n.toFixed(4)
const format = (xs: number[]) =>
  '[' + xs.map((n) => (Number.isFinite(n) ? fmtMask(n) : '−∞')).join(', ') + ']'
export function maskRun(row: number, open: boolean, normal: boolean) {
  const tokens = ['결제', '응답', '상태', normal ? '정상' : '지연']
  const values = [-1, -1, -1, normal ? -1 : 1]
  const scores = [
    [1, 0, 0, 0],
    [0, 1, 0, 0],
    [0, 0, 1, 4],
    [0, 0, 0, 1],
  ]
  const masked = scores.map((xs, i) => xs.map((n, j) => (!open && j > i ? -Infinity : n)))
  const exp = masked.map((xs) => xs.map((n) => Math.exp(n - Math.max(...xs))))
  const weights = exp.map((xs) => xs.map((n) => n / xs.reduce((a, b) => a + b, 0)))
  const output = weights.map((xs) => xs.reduce((sum, w, j) => sum + w * values[j], 0))
  const future = weights[row].slice(row + 1).reduce((sum, n) => sum + n, 0)
  return { row, open, tokens, values, scores, masked, exp, weights, output, future }
}
export function maskFile(run: ReturnType<typeof maskRun>): LessonFile {
  const { row, open, tokens, values, scores, masked, exp, weights, output } = run
  const lines = [
    ['import numpy as np', '행렬 연산과 음의 무한대를 위해 NumPy를 사용합니다.', tokens.join(' ')],
    [
      'S = np.array(' + JSON.stringify(scores) + ', dtype=float)',
      'attention.py에서 스케일링까지 마친 점수표를 가정합니다. 행은 질문, 열은 참조 위치입니다.',
      tokens[row] + ' → ' + format(scores[row]),
    ],
    [
      'V = np.array(' + JSON.stringify(values) + ')',
      '계산을 보기 위해 각 토큰의 값을 한 숫자로 줄였습니다.',
      '마지막 토큰 ' + tokens[3] + ' → ' + values[3],
    ],
    ['i = ' + row, '출력할 질문 행을 고릅니다. 인덱스는 0부터 셉니다.', row + 1 + '행 · ' + tokens[row]],
    ['n = len(V)', '토큰 수로 정사각형 마스크의 크기를 정합니다.', values.length + ' × ' + values.length],
    [
      'future = np.triu(np.ones((n, n), bool), k=1)',
      '주대각선 바로 위부터 True입니다. 현재 위치는 남겨 둡니다.',
      masked[row].map((_, j) => (j > row ? 'True' : 'False')).join(', '),
    ],
    [
      open ? 'Z = S.copy()' : 'Z = np.where(future, -np.inf, S)',
      open
        ? '원본 점수를 복사합니다. future 표를 만들었어도 여기에 쓰지 않아 미래 위치의 점수가 남습니다.'
        : 'future가 True인 위치에 음의 무한대, 나머지 위치에 원래 S를 넣어 미래 정보를 차단합니다.',
      (open ? '마스크 해제' : '마스크 적용') + ' → ' + format(masked[row]),
    ],
    [
      'E = np.exp(Z - Z.max(axis=1, keepdims=True))',
      '행별 최댓값을 빼고 지수화합니다. 가린 칸의 지수값은 0입니다.',
      format(exp[row]),
    ],
    [
      'A = E / E.sum(axis=1, keepdims=True)',
      '남은 칸의 지수값 합으로 나눠 행별 가중치를 다시 계산합니다.',
      format(weights[row]),
    ],
    [
      'Y = A @ V',
      '각 위치의 값에 가중치를 곱해 더합니다.',
      format(weights[row].map((w, j) => w * values[j])) + ' → ' + fmtMask(output[row]),
    ],
    [
      'print(f"{Y[i]:.4f}")',
      '선택한 행의 출력을 확인합니다. 세 번째 행만 다음 단어 판정에 사용합니다.',
      fmtMask(output[row]),
    ],
  ]
  return {
    name: 'mask.py',
    role: '미래 위치 차단',
    description:
      'attention.py에서 가져온 계산 순서에 인과 마스크를 추가합니다. 입력은 예시 점수 S와 값 V입니다. 각 위치의 가중합 Y를 메모장에 전달합니다.',
    lines: lines.map(([text, meaning, example]) => ({ text, meaning, example })),
  }
}
export const bundles = ['09:00 지표만', '09:00 지표와 09:10 사후 보고', '09:00 지표와 09:03 경보']
export const decisions = ['자동 경보 배포', '배포 보류 · 운영자 인계']
export const cases = [
  { id: 'A', latency: 450, alert: true, delay: true },
  { id: 'B', latency: 160, alert: false, delay: false },
  { id: 'C', latency: 210, alert: true, delay: true },
  { id: 'D', latency: 180, alert: false, delay: false },
  { id: 'E', latency: 190, alert: false, delay: true },
]
export function evaluate(bundle: number) {
  const rows = cases.map((c) => ({
    ...c,
    prediction: bundle === 1 ? c.delay : bundle === 2 ? c.alert : c.latency >= 300,
  }))
  const hits = rows.slice(0, 4).filter((c) => c.prediction === c.delay).length
  const tokens = [4, 9, 6][bundle]
  return { rows, hits, leak: bundle !== 0, tokens, eligible: bundle === 0 && hits === 4 && tokens <= 10 }
}
