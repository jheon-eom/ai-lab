import type { LessonFile } from './SourceFile'

// The two vocabularies belong to this small memo model, independent of the support classifier.
export const vocab = [
  ['<UNK>', '나는', '오늘', '어제'],
  ['<UNK>', '나는', '어제', '오늘'],
]
export const table = [
  [0, 0],
  [0, 1],
  [-1, 0.5],
  [1, 0.5],
]
export const memos = ['오늘 나는', '어제 나는', '나는 오늘', '내일 나는', '모레 나는']
export function embed(sample: number, encoder: number) {
  const memo = memos[sample]
  const tokens = memo.split(' ')
  const ids = tokens.map((t) => Math.max(0, vocab[encoder].indexOf(t)))
  const restored = ids.map((i) => vocab[encoder][i])
  const read = ids.map((i) => vocab[1][i])
  const x = ids.flatMap((i) => table[i])
  const [a, b, c, d] = x
  const scores = [Math.max(0, a + b - c + d - 1), Math.max(0, -a + b + c + d - 1)]
  const unknown = ids.includes(0)
  const mismatch = read.some((word, i) => word !== restored[i])
  const result = unknown || scores[0] === scores[1] ? '보류' : scores[0] > scores[1] ? '바나나를' : '사과를'
  return { memo, tokens, ids, restored, read, x, scores, unknown, mismatch, result }
}
export const fmt = (v: readonly number[]) => '[' + v.join(', ') + ']'
export function embeddingFile(sample: number, encoder: number): LessonFile {
  const { memo, tokens, ids, read, x, scores, result } = embed(sample, encoder)
  const rows = [
    ['import numpy as np', '배열을 만들고 행 번호로 벡터를 찾아옵니다.', '임베딩 표 4행 × 2열'],
    [
      `words = ${JSON.stringify(vocab[encoder])}`,
      'vocab.py처럼 목록의 위치를 ID로 씁니다. 메모용으로 줄인 어휘입니다.',
      tokens.map((t, i) => t + ' → ' + ids[i]).join(' · '),
    ],
    [
      `tokens = "${memo}".split()`,
      '입력 메모를 공백으로 나눕니다. 여기서는 두 토큰만 받습니다.',
      tokens.join(' / '),
    ],
    [
      'ids = [words.index(t) if t in words else 0 for t in tokens]',
      '어휘에 없으면 0번으로 대체합니다. 같은 번호가 두 버전에서 다른 말일 수 있습니다.',
      fmt(ids),
    ],
    [
      'E = np.array([',
      '모델에 고정된 v2 임베딩 표를 엽니다. 각 행이 토큰 하나의 벡터입니다.',
      '선택된 행 ' + ids.join(' → '),
    ],
    ...table.map((row, i) => [
      '    ' + fmt(row) + ',',
      `v2의 ${i}번은 ${vocab[1][i]}입니다. 이 두 값은 교육용으로 정했습니다.`,
      ids.includes(i)
        ? `입력 ${tokens[ids.indexOf(i)]} → ${i}번 → ${fmt(row)}`
        : `현재 ID ${fmt(ids)}에는 ${i}번이 없어 이 행을 읽지 않습니다.`,
    ]),
    ['])', '모든 행의 길이가 2인 배열을 완성합니다.', 'E.shape = (4, 2)'],
    [
      'rows = E[ids]',
      '각 ID를 행 번호로 써서 두 벡터를 입력 순서대로 가져옵니다.',
      read.map((w, i) => w + ' ' + fmt(table[ids[i]])).join(' → '),
    ],
    [
      'x = rows.flatten()',
      '첫 벡터 뒤에 둘째 벡터를 붙입니다. 앞 실습의 두 표시 대신 네 숫자를 입력합니다.',
      fmt(x),
    ],
    [
      'W = np.array([[1, 1, -1, 1], [-1, 1, 1, 1]])',
      '입력 네 칸에 맞춰 출력 후보별 가중치를 네 개씩 둡니다. 첫 행은 바나나, 둘째 행은 사과입니다.',
      `W.shape = (2, 4) · x = ${fmt(x)}`,
    ],
    [
      'scores = np.maximum(0, W @ x - 1)',
      '두 내적에 편향 −1을 더하고 앞에서 배운 ReLU를 적용합니다.',
      '바나나 · 사과 점수 ' + fmt(scores),
    ],
    [
      'if 0 in ids or scores[0] == scores[1]:',
      '미등록 입력 또는 동점이면 추천을 멈춥니다. ID가 유효한 버전 오류는 잡지 못합니다.',
      fmt(ids) + ' · ' + fmt(scores) + ' → ' + (result === '보류' ? '보류' : '추천 진행'),
    ],
    [
      '    print("보류")',
      '입력이 불충분할 때는 추측하지 않습니다.',
      result === '보류' ? '출력 → 보류' : '이번에는 실행하지 않습니다.',
    ],
    [
      'else:',
      '등록된 두 단어로 단독 최고점이 나왔을 때만 추천합니다.',
      result === '보류' ? '이 분기를 건너뜁니다.' : '이 분기로 이동합니다.',
    ],
    [
      '    print(["바나나를", "사과를"][scores.argmax()])',
      '가장 큰 점수의 위치로 추천 단어를 찾습니다.',
      result === '보류' ? '출력 생략 · 보류 상태' : memo + ' → ' + result,
    ],
  ]
  return {
    name: 'embedding.py',
    role: '토큰별 벡터 조회와 추천',
    description:
      'vocab.py의 ID 변환 방식을 사용하고 mlp.py의 입력을 두 토큰의 벡터로 교체합니다. 단어 두 개를 받아 추천 하나 또는 보류를 출력합니다.',
    lines: rows.map(([text, meaning, example]) => ({ text, meaning, example })),
  }
}

// ID zero is the unknown token. The classifier reads the two flags with the reviewed XOR rule.
export const labels = [
  ['<UNK>', '계정', '결제', '복합', '기타'],
  ['<UNK>', '복합', '계정', '결제', '기타'],
]
const features: Record<string, number[]> = {
  '<UNK>': [0, 0],
  계정: [1, 0],
  결제: [0, 1],
  복합: [1, 1],
  기타: [0, 0],
}
export const plans = [
  '기존 v1 변환기 유지',
  'v2 변환기로 교체',
  'v2로 바꾸고 미등록만 사람 검토',
  '자동 배정 중단 · 전부 인계',
]
export function evaluate(plan: number, model = 1) {
  const rows = ['계정', '결제', '복합', '기타', '환불'].map((word) => {
    const id = Math.max(0, labels[plan === 0 ? 0 : 1].indexOf(word))
    const read = labels[model][id]
    const x = features[read]
    const hold = plan === 3 || (plan === 2 && id === 0)
    const expected = word === '복합' || word === '기타' ? '종합' : '전담'
    const result = hold ? '검토' : x[0] !== x[1] ? '전담' : '종합'
    return { word, id, read, x, expected, result, hold, error: !hold && result !== expected }
  })
  const errors = rows.filter((r) => r.error).length
  const reviews = rows.filter((r) => r.hold).length
  return { rows, errors, reviews, pass: !errors && reviews <= 1 }
}
