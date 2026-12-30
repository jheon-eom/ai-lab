import type { LessonFile } from './SourceFile'

export const observations = [
  { id: 'A', time: '08:58', arrival: 2, value: 42 },
  { id: 'B', time: '09:00', arrival: 1, value: 92 },
]
export const methods = ['위치 없음', '절대 위치 더하기', 'RoPE 회전', 'Q만 회전']
export const formats = ['도착 순서 B → A', '측정 순서 A → B', '측정 시각 없이 B → A', '최신 행 B만']
export const attempts = [
  {
    order: [1, 0],
    tokens: 8,
    stamped: true,
    reason: '늦게 도착한 A를 마지막에 두어 과거 값을 현재로 읽었습니다.',
  },
  { order: [0, 1], tokens: 8, stamped: true, reason: '측정 시각을 보존하고 오래된 값부터 전달했습니다.' },
  { order: [1, 0], tokens: 6, stamped: false, reason: '시각을 빼서 어느 값이 최신인지 확인할 수 없습니다.' },
  {
    order: [1],
    tokens: 4,
    stamped: true,
    reason: '최신 값은 맞지만 이전 값이 없어 변화 방향을 알 수 없습니다.',
  },
]
export function assess(i: number) {
  const a = attempts[i]
  const rows = a.order.map((j) => observations[j])
  const latest = rows[rows.length - 1]
  const direction = rows.length < 2 ? '판단 보류' : latest.value > rows[0].value ? '상승' : '하락'
  const hits = a.stamped ? Number(latest.id === 'B') + Number(direction === '상승') : 0
  return { ...a, rows, latest, direction, hits, pass: hits === 2 && a.tokens <= 8 }
}
export const fmtPos = (n: number) => (Math.abs(n) < 0.00005 ? 0 : n).toFixed(4)
export const vector = (v: number[]) => '[' + v.map(fmtPos).join(', ') + ']'
export function positionRun(mode: number, shifted: boolean, reversed: boolean) {
  const start = shifted ? 2 : 0
  const pos = [start, start + 1, start + 2]
  const rows = reversed ? [observations[1], observations[0]] : observations
  const values = rows.map((r) => (r.value >= 80 ? 1 : -1))
  const vecs = pos.map((p, i) => {
    if (mode === 1) return [1 + p / 4, 0]
    if (mode === 2 || (mode === 3 && i === 2))
      return [Math.cos((p * Math.PI) / 3), Math.sin((p * Math.PI) / 3)]
    return [1, 0]
  })
  const q = vecs[2]
  const dots = vecs.slice(0, 2).map((k) => q[0] * k[0] + q[1] * k[1])
  const exp = dots.map((n) => Math.exp(n / Math.SQRT2))
  const weights = exp.map((n) => n / (exp[0] + exp[1]))
  const result = weights[0] * values[0] + weights[1] * values[1]
  return { mode, pos, rows, values, vecs, q, dots, weights, result }
}

export function positionFile(r: ReturnType<typeof positionRun>): LessonFile {
  const { mode, pos, rows, values, vecs, q, dots, weights, result } = r
  const lines = [
    ['import numpy as np', '두 좌표의 회전과 내적을 계산합니다.', methods[mode] + ' · 두 측정값과 질문 하나'],
    [
      'p = np.arange(3) + ' + pos[0],
      '두 기록과 질문에 연속 번호를 줍니다. 원래 시각과는 별개입니다.',
      pos.join(' → '),
    ],
    [
      'x = np.array([1., 0.])',
      '내용에 따른 차이를 없애고 위치 효과만 보려고 동일한 Q·K 기본 벡터를 씁니다.',
      vector([1, 0]),
    ],
    [
      'V = np.array(' + JSON.stringify(values) + ')',
      '대기열 80% 이상은 +1, 미만은 −1입니다. V는 회전하지 않습니다.',
      rows.map((row, i) => row.id + ' ' + row.value + '% → ' + values[i]).join(' / '),
    ],
    [
      'def add(i):',
      '위치 번호로 정한 신호를 더하는 교육용 함수입니다.',
      mode === 1 ? '세 위치 모두에 적용' : '이번 버전에서는 사용하지 않습니다.',
    ],
    [
      '    return x + np.array([i / 4, 0.])',
      '첫 좌표에 위치 번호의 1/4을 더합니다. 투영은 항등행렬로 둡니다.',
      (mode === 1 ? '첫 위치 ' : '호출 안 함 · 가정한 첫 위치 ') +
        pos[0] +
        ' → ' +
        vector([1 + pos[0] / 4, 0]),
    ],
    [
      'def rotate(i):',
      '두 좌표를 한 쌍으로 묶어 같은 각도 규칙을 적용합니다.',
      mode === 2 ? 'Q와 K에 적용' : mode === 3 ? 'Q에만 적용' : '이번 버전에서는 회전하지 않습니다.',
    ],
    [
      '    t = i * np.pi / 3',
      '한 칸에 60도씩 돌리는 예제입니다.',
      mode === 2
        ? pos.map((n) => n * 60 + '°').join(' · ')
        : mode === 3
          ? '질문만 ' + pos[2] * 60 + '°'
          : '회전 함수를 호출하지 않습니다.',
    ],
    [
      '    c, s = np.cos(t), np.sin(t)',
      '각도의 코사인과 사인을 계산합니다.',
      (mode < 2 ? '호출 안 함 · 가정한 질문 위치 → ' : '질문 위치 → ') +
        vector([Math.cos((pos[2] * Math.PI) / 3), Math.sin((pos[2] * Math.PI) / 3)]),
    ],
    [
      '    return np.array([[c,-s],[s,c]]) @ x',
      '회전 행렬은 벡터의 길이를 유지하고 방향을 바꿉니다.',
      mode < 2
        ? '현재 설정은 회전하지 않습니다.'
        : mode === 3
          ? '질문만 회전 → ' + vector(q)
          : '첫 위치 회전 예시 → ' + vector(vecs[0]),
    ],
    [
      'K = np.stack([' + ['x', 'add(i)', 'rotate(i)', 'x'][mode] + ' for i in p[:2]])',
      '질문보다 먼저 나온 두 행만 키로 쌓습니다.',
      rows.map((row, i) => row.id + ' ' + vector(vecs[i])).join(' / '),
    ],
    [
      'q = ' + ['x', 'add(p[2])', 'rotate(p[2])', 'rotate(p[2])'][mode],
      '마지막 위치에서 최신 상태를 묻습니다. 키와 같은 위치 규칙인지 확인하세요.',
      vector(q),
    ],
    ['dots = K @ q', '각 키와 질문의 내적을 구합니다.', vector(dots)],
    [
      'e = np.exp(dots / np.sqrt(2))',
      '두 차원이므로 √2로 나눈 뒤 지수화합니다. 이 예제는 점수가 작습니다.',
      vector(dots.map((n) => Math.exp(n / Math.SQRT2))),
    ],
    ['a = e / e.sum()', '두 기록에 가중치를 나눕니다.', vector(weights)],
    ['print(f"{a @ V:.4f}")', '양수면 기준 이상, 음수면 미만, 0이면 판정을 보류합니다.', fmtPos(result)],
  ]
  return {
    name: 'position.py',
    role: '위치 신호와 회전',
    description:
      'heads.py의 대기열 헤드를 두 좌표로 확장한 독립 예제입니다. 측정 순서와 위치 번호로 Q·K를 바꾸고 메모장에 최신 상태 신호를 반환합니다. 정의한 두 함수 중 11·12행에서 호출한 것만 사용합니다.',
    lines: lines.map(([text, meaning, example]) => ({ text, meaning, example })),
  }
}
