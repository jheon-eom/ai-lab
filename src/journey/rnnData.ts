import type { LessonFile } from './SourceFile'

export const fmtState = (n: number) => n.toFixed(4)
export const threshold = 0.2
const notes = ['접수했습니다.', '내역을', '확인했습니다.', '기록을', '저장했습니다.']
export const positions = ['단서 앞쪽', '단서 뒤쪽']
export const signs = ['증빙 있음', '증빙 없음']
export function trace(values: number[], reset = false) {
  let h = 0
  return values.map((x) => {
    const previous = h
    const carry = reset ? 0 : 0.7 * previous
    h = Math.tanh(carry + x)
    return { x, previous, carry, h }
  })
}
export function memo(negative: boolean, near: boolean, reset: boolean) {
  const clue = negative ? '증빙없음.' : '증빙있음.'
  const tokens = [...(near ? [...notes, clue] : [clue, ...notes]), '처리', '결과는']
  const values = tokens.map((t) => (t === clue ? (negative ? -1 : 1) : 0))
  const rows = trace(values, reset)
  const last = rows.at(-1)!.h
  const output = last >= threshold ? '승인' : last <= -threshold ? '거절' : '보류'
  return { negative, near, reset, tokens, values, rows, last, output, target: negative ? '거절' : '승인' }
}
export type Run = ReturnType<typeof memo>
export function rnnFile(run: Run, index: number): LessonFile {
  const { tokens, values, reset, rows: states, last, output } = run
  const { x, previous, carry, h } = states[index]
  const f = fmtState
  const lines = [
    [
      'from math import tanh',
      '입력 합을 −1과 1 사이로 압축하는 함수를 불러옵니다.',
      `tanh(${f(carry + x)}) ≈ ${f(h)}`,
    ],
    [
      `tokens = ${JSON.stringify(tokens)}`,
      '메모를 공백으로 나눈 순서입니다. 정답 단어는 넣지 않습니다.',
      `${index + 1}번째 입력 · ${tokens[index]}`,
    ],
    [
      'signal = {"증빙있음.": 1, "증빙없음.": -1}',
      '두 단서만 부호가 다른 값으로 바꿉니다. 나머지는 0입니다.',
      `${tokens[index]} → ${values[index]}`,
    ],
    [
      'h = 0.0',
      '새 메모가 시작될 때 한 번만 기억을 비웁니다.',
      `시작 0 → ${index + 1}번째 입력 직전 ${f(previous)}`,
    ],
    [
      'for token in tokens:',
      '같은 계산을 왼쪽부터 토큰마다 한 번씩 반복합니다.',
      `${index + 1} / ${tokens.length} · ${tokens[index]}`,
    ],
    [
      '    x = signal.get(token, 0)',
      '현재 토큰의 입력값을 찾습니다. 이 값에는 이전 단어의 정보가 없습니다.',
      `x = ${x}`,
    ],
    [
      reset ? '    h = tanh(x)' : '    h = tanh(0.7*h + x)',
      reset
        ? '이전 상태를 쓰지 않아 중립 토큰에서 기억이 사라집니다.'
        : '직전 상태의 70%와 지금 입력을 더한 뒤 새 상태로 덮어씁니다.',
      `이전 ${f(previous)} → tanh(${f(carry)} + (${x})) ≈ ${f(h)}`,
    ],
    [
      'if h >= 0.2:',
      '모든 입력을 읽은 뒤 최종 상태가 양의 기준에 도달했는지 봅니다.',
      `${f(last)} ≥ 0.2 · ${last >= threshold ? '충족' : '미달'}`,
    ],
    [
      '    result = "승인"',
      '양의 단서가 충분하면 승인을 제안합니다.',
      `이번 승인 분기 · ${output === '승인' ? '실행' : '건너뜀'}`,
    ],
    [
      'elif h <= -0.2:',
      '승인 조건이 아닐 때 음의 기준을 검사합니다.',
      last >= threshold
        ? '승인 조건이 참이므로 이 비교를 건너뜁니다.'
        : `최종 상태 ${f(last)} · ${last <= -threshold ? '거절 조건 충족' : '거절 조건 미충족'}`,
    ],
    [
      '    result = "거절"',
      '음의 단서가 충분하면 거절을 제안합니다.',
      `이번 거절 분기 · ${output === '거절' ? '실행' : '건너뜀'}`,
    ],
    [
      'else:',
      '어느 기준도 통과하지 않은 경우입니다.',
      `최종 상태의 절댓값 ${f(Math.abs(last))} · ${output === '보류' ? '0.2 미만' : '0.2 이상'}`,
    ],
    [
      '    result = "보류"',
      '단서가 약하면 자동 완성을 멈춥니다.',
      `이번 보류 분기 · ${output === '보류' ? '실행' : '건너뜀'}`,
    ],
    ['print(result)', '마지막 상태에 대한 제안 하나를 메모장에 전달합니다.', output],
  ]
  return {
    name: 'rnn.py',
    role: '순차 상태와 결재 제안',
    description:
      '메모 토큰을 순서대로 읽고 이전 실습의 두 토큰 입력 대신 마지막 상태로 결재 문구를 제안합니다. 5~7행은 선택한 토큰, 8행부터는 전체 입력의 결과입니다.',
    lines: lines.map(([text, meaning, example]) => ({ text, meaning, example })),
  }
}

export const logs = [
  '09:00 DB 연결 한도 초과',
  '09:01 정적 파일 응답 정상',
  '09:02 검색 서비스 응답 정상',
  '09:03 알림 큐 처리 완료',
  '09:04 배치 작업 종료',
  '09:05 결제 요청 시간 초과',
]
export const ranges = ['앞 세 행', '뒤 세 행', '전체 여섯 행', '첫 행과 마지막 행']
export const initialRows = [[0, 1, 2], [3, 4, 5], logs.map((_, i) => i), [0, 5]]
export const countTokens = (text: string) => text.split(' ').length
export function inspectLog(ids: number[]) {
  const rows = logs.flatMap((_, i) => (ids.includes(i) ? [i] : []))
  const tokens = rows.reduce((sum, i) => sum + countTokens(logs[i]), 0)
  const last = trace(rows.map((i) => Number(i === 0))).at(-1)?.h ?? 0
  const cause = last >= threshold
  const symptom = rows.includes(5)
  const evidence = Number(cause) + Number(symptom)
  const missing = [0, 5].filter((i) => !rows.includes(i))
  return {
    rows,
    tokens,
    last,
    cause,
    symptom,
    evidence,
    missing,
    extra: rows.filter((i) => i !== 0 && i !== 5),
    pass: evidence === 2 && tokens <= 12,
  }
}
