import type { LessonFile } from './SourceFile'
import { historyFile } from './trigramFiles'

// Fixed draws keep the lesson reproducible. Preserve duplicate observations and file order.
export const trials = [
  [0.16, 0.92],
  [0.64, 0.48],
  [0.91, 0.85],
  [0.33, 0.05],
]
export const prompt = ['오늘', '나는']

export function draw(tokens: string[], roll: number, greedy = false) {
  const pool: string[] = []
  for (const { text } of historyFile.lines) {
    const parts = text.split(' ')
    for (let i = 2; i < parts.length; i++) {
      if (parts[i - 2] === tokens.at(-2) && parts[i - 1] === tokens.at(-1)) pool.push(parts[i])
    }
  }
  const counts = new Map<string, number>()
  for (const word of pool) counts.set(word, (counts.get(word) ?? 0) + 1)
  const rows = Array.from(counts, ([word, count]) => ({ word, count }))
  const index = Math.floor(roll * pool.length)
  const picked = greedy ? rows.reduce((a, b) => (a.count >= b.count ? a : b)).word : pool[index]
  return { pool, rows, index, picked }
}

export function draft(rolls: number[], greedy = false) {
  const tokens = [...prompt]
  return rolls.map((roll) => {
    const context = tokens.slice(-2)
    const result = draw(tokens, roll, greedy)
    tokens.push(result.picked)
    return { ...result, roll, context }
  })
}

export const sampleFile: LessonFile = {
  name: 'sample.py',
  role: '초안 생성 코드',
  description:
    'history.txt에서 다음 토큰을 뽑고 메모에 붙입니다. 실행 과정을 따라갈 수 있도록 난수 두 개를 미리 정했습니다.',
  lines: [
    {
      text: 'from collections import defaultdict',
      meaning: '새 문맥마다 빈 후보 목록을 만들 수 있는 사전을 불러옵니다.',
      example: '같은 문맥에서 나온 토큰을 한곳에 모읍니다.',
    },
    {
      text: 'pool = defaultdict(list)',
      meaning: '앞의 두 토큰을 키로, 뒤에 나온 단어 목록을 값으로 저장합니다.',
      example: '처음에는 비어 있습니다.',
    },
    {
      text: 'for line in open("history.txt", encoding="utf-8"):',
      meaning: '시간 표현이 있는 여덟 문장을 차례대로 읽습니다.',
      example: '5행 → 오늘 나는 사과를 먹는다',
    },
    {
      text: '    t = line.split()',
      meaning: '공백을 기준으로 한 줄을 토큰 목록으로 나눕니다.',
      example: '["오늘", "나는", "사과를", "먹는다"]',
    },
    {
      text: '    for a, b, c in zip(t, t[1:], t[2:]):',
      meaning: '연속된 세 토큰을 꺼냅니다. 이번에는 첫 추천 이후의 문맥도 모두 셉니다.',
      example: '(오늘, 나는, 사과를) → (나는, 사과를, 먹는다)',
    },
    {
      text: '        pool[a, b].append(c)',
      meaning: '뒤에 나온 토큰을 매번 추가합니다. 많이 나온 단어는 더 많은 자리를 차지합니다.',
      example: '오늘 나는 → [사과를, 바나나를, 바나나를, 바나나를]',
    },
    {
      text: 'memo = ["오늘", "나는"]',
      meaning: '고객이 이미 입력한 두 토큰으로 시작합니다.',
      example: '입력 2토큰 · 생성 0토큰',
    },
    {
      text: 'for r in [0.16, 0.92]:',
      meaning: '0 이상 1 미만의 균등 난수를 대신할 예시입니다. 두 값으로 두 번만 뽑습니다.',
      example: '첫 번째 0.16 → 두 번째 0.92',
    },
    {
      text: '    key = tuple(memo[-2:])',
      meaning:
        '현재 메모에서 마지막 두 토큰을 꺼내 키로 씁니다. 두 번째 반복에는 방금 생성한 단어가 포함됩니다.',
      example: '(오늘, 나는) → (나는, 사과를)',
    },
    {
      text: '    words = pool[key]',
      meaning: '키에 맞는 후보 목록을 가져옵니다. 이 예시의 두 문맥은 모두 학습 자료에 있습니다.',
      example: '첫 목록은 4칸, 두 번째 목록은 5칸입니다.',
    },
    {
      text: '    i = int(r * len(words))',
      meaning: '난수에 목록 길이를 곱하고 소수점 아래를 버립니다. 인덱스는 0부터 시작합니다.',
      example: '0.16 × 4 → 0번 · 0.92 × 5 → 4번',
    },
    {
      text: '    memo.append(words[i])',
      meaning: '선택한 단어를 메모 끝에 붙입니다. 다음 반복은 이 메모를 입력으로 사용합니다.',
      example: '오늘 나는 사과를 → 오늘 나는 사과를 먹는다',
    },
    {
      text: 'print(" ".join(memo))',
      meaning: '두 번의 반복을 마치고 공백으로 토큰을 연결합니다.',
      example: '오늘 나는 사과를 먹는다',
    },
  ],
}

export function sampleAt(turn: number): LessonFile {
  const draws = draft(trials[0])
  const { roll, pool, index, picked, context } = draws[turn]
  const position = turn + 1 + '번째 추첨 · '
  const examples = [
    context.join(' ') + ' → ' + JSON.stringify(context),
    JSON.stringify(pool) + ' · ' + pool.length + '칸',
    roll + ' × ' + pool.length + ' = ' + Number((roll * pool.length).toFixed(2)) + ' → ' + index + '번',
    'words[' +
      index +
      '] = ' +
      picked +
      ' → ' +
      [...prompt, ...draws.slice(0, turn + 1).map((d) => d.picked)].join(' '),
  ]
  return {
    ...sampleFile,
    lines: sampleFile.lines.map((line, i) =>
      i >= 8 && i <= 11 ? { ...line, example: position + examples[i - 8] } : line,
    ),
  }
}
