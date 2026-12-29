import type { LessonFile } from './SourceFile'

export const questions = ['최초 원인은?', '최종 증상은?']

// Two query features, two evidence features and a signed payload.
export function project(topic: number, negative: boolean, fault: number) {
  const x = [
    [1, 0, 0, 0, 0],
    [0, 1, 0, 0, 0],
    [0, 0, 1, 0, negative ? -1 : 1],
    [0, 0, 0, 1, 1],
  ]
  const column = (i: number) => Array.from({ length: 5 }, (_, j) => Number(i === j))
  const wq = [column(0), column(1)]
  const wk = fault === 1 ? [column(3), column(2)] : [column(2), column(3)]
  const wv = [column(fault === 2 ? -1 : 4)]
  const dot = (a: number[], b: number[]) => a.reduce((sum, v, i) => sum + v * b[i], 0)
  const multiply = (w: number[][]) => x.map((row) => w.map((col) => dot(row, col)))
  const q = multiply(wq),
    k = multiply(wk),
    v = multiply(wv)
  const scores = k.slice(2).map((key) => dot(q[topic], key))
  const best = 2 + scores.indexOf(Math.max(...scores))
  const names = ['증빙은?', '저장은?', negative ? '증빙 없음' : '증빙 있음', '저장 완료']
  const value = v[best][0]
  const result =
    best !== topic + 2 ? '다른 항목을 참조했습니다' : !value ? '값이 없어 보류합니다' : '원문과 일치합니다'
  return { x, wq, wk, wv, q, k, v, scores, best, names, value, result }
}
export function qkvFile(run: ReturnType<typeof project>, topic: number): LessonFile {
  const { x, wq, wk, wv, q, k, v, scores, best, names, value } = run
  const fmt = (data: number[][]) => JSON.stringify(data)
  const lines = [
    ['import numpy as np', '행렬 곱과 내적에 NumPy를 사용합니다.', '@ 연산자로 두 행렬을 곱합니다.'],
    [
      'X = np.array(' + fmt(x) + ')',
      '질문 두 개와 근거 두 개를 행으로 쌓습니다. 마지막 열은 읽어 올 값입니다.',
      names.map((n, i) => n + ' ' + x[i]).join(' / '),
    ],
    [
      'Wq = np.array(' + fmt(wq) + ').T',
      '두 열을 전치해 5×2 행렬로 만듭니다. 질문 종류를 뽑습니다.',
      names[topic] + ' → ' + q[topic],
    ],
    [
      'Wk = np.array(' + fmt(wk) + ').T',
      '근거의 주제를 두 좌표로 옮깁니다. 열을 바꾸면 항목이 뒤집힙니다.',
      names[2] + ' → ' + k[2] + ' / 저장 완료 → ' + k[3],
    ],
    [
      'Wv = np.array(' + fmt(wv) + ').T',
      '마지막 열을 읽거나 연결을 끊습니다.',
      names[2] + ' → ' + v[2] + ' / 저장 완료 → ' + v[3],
    ],
    ['Q = X @ Wq', '각 행이 무엇을 찾는지 나타냅니다.', fmt(q)],
    ['K = X @ Wk', '각 행이 어떤 질문에 대응하는지 나타냅니다.', fmt(k)],
    ['V = X @ Wv', '참조할 때 읽을 값을 따로 만듭니다.', fmt(v)],
    [
      'scores = K[2:] @ Q[' + topic + ']',
      '근거 두 행만 질문과 내적합니다. 질문 자체는 후보에서 뺍니다.',
      names[topic] + ' → ' + scores,
    ],
    [
      'i = 2 + int(scores.argmax())',
      '최대 점수의 위치를 원래 행 번호로 복원합니다. 인덱스는 0부터입니다.',
      'i = ' + best + ' · ' + names[best],
    ],
    ['print(i, V[i, 0])', '선택한 행과 값을 출력합니다. 원문 항목도 함께 검증하세요.', best + ' ' + value],
  ]
  return {
    name: 'qkv.py',
    role: '질문과 근거의 투영',
    description:
      'rnn.py에서 읽던 메모를 질문 두 개와 근거 두 개로 요약한 독립 예제입니다. X의 열은 증빙 질문, 저장 질문, 증빙 근거, 저장 근거, 값 순서입니다. 메모장에 후보 인덱스와 값을 반환합니다.',
    lines: lines.map(([text, meaning, example]) => ({ text, meaning, example })),
  }
}
