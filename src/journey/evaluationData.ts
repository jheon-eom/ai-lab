import type { LessonFile } from './SourceFile'
import { historyFile } from './trigramFiles'

export const train = historyFile.lines.map(({ text }) => text)
export const recent = [
  '오늘 나는 사과를 산다',
  '오늘 나는 바나나를 깎는다',
  '오늘 나는 사과를 나눈다',
  '오늘 나는 사과를 씻는다',
]
export const today = train.filter((text) => text.startsWith('오늘 나는 '))
export const models = ['Bigram', 'Trigram']

// Score only the third token for the shared prompt. Both targets occur in both pools.
export function score(rows: string[], model: number) {
  const pool = model === 0 ? train : today
  const words = pool.map((text) => text.split(' ')[2])
  const apple = words.filter((word) => word === '사과를').length / pool.length
  const top = apple > 0.5 ? '사과를' : '바나나를'
  const items = rows.map((text) => {
    const target = text.split(' ')[2]
    const probability = words.filter((word) => word === target).length / pool.length
    return { target, probability, loss: -Math.log2(probability) }
  })
  const mean = items.reduce((sum, item) => sum + item.loss, 0) / items.length
  return { items, top, hits: items.filter((item) => item.target === top).length, mean, ppl: 2 ** mean }
}

const validationScore = score(recent, 1)
const validation: LessonFile = {
  name: 'valid.txt',
  role: '검증 메모',
  description:
    '새로 받은 네 메모입니다. evaluate.py는 세 번째 단어만 정답으로 읽습니다. 학습 횟수에는 더하지 않습니다.',
  lines: recent.map((text, i) => ({
    text,
    meaning: '‘오늘 나는’ 다음에 고객이 실제로 쓴 단어를 확인합니다.',
    example:
      '정답 ' +
      validationScore.items[i].target +
      ' · Trigram 확률 ' +
      validationScore.items[i].probability * 100 +
      '%',
    why:
      'evaluate.py의 1위 · ' +
      validationScore.top +
      ' / ' +
      (validationScore.top === validationScore.items[i].target ? '정답' : '오답') +
      '. 이 행의 손실 −log₂(' +
      validationScore.items[i].probability +
      ') ≈ ' +
      validationScore.items[i].loss.toFixed(3) +
      '비트가 평균에 들어갑니다. 마지막 동사는 채점하지 않습니다.',
  })),
}
const code: LessonFile = {
  name: 'evaluate.py',
  role: '검증 점수 계산',
  description:
    'history.txt의 ‘오늘 나는’으로 Trigram 확률을 구하고 valid.txt의 다음 단어 네 개에 대한 평균 손실과 Perplexity를 출력합니다.',
  lines: [
    ['from math import log2', '밑이 2인 로그로 손실을 비트 단위로 구합니다.', 'log2(0.25) = −2'],
    [
      'pool = [s.split()[2] for s in open("history.txt")',
      '학습 문장의 세 번째 단어를 모읍니다. 아래 조건을 함께 읽으세요.',
      '5행 → 사과를',
    ],
    [
      '        if s.startswith("오늘 나는 ")]',
      '입력과 같은 두 단어로 시작하는 문장만 남깁니다.',
      '사과를 1개, 바나나를 3개',
    ],
    ['loss = []', '검증 메모마다 손실을 하나씩 저장할 목록입니다.', '처음에는 0개'],
    [
      'for s in open("valid.txt"):',
      '학습 목록을 바꾸지 않고 새 메모를 한 줄씩 읽습니다.',
      '첫 메모 → 오늘 나는 사과를 산다',
    ],
    ['    word = s.split()[2]', '고객이 쓴 세 번째 단어가 이번 정답입니다.', '첫 정답 → 사과를'],
    [
      '    p = pool.count(word) / len(pool)',
      '학습 목록에서 정답이 나온 비율입니다.',
      '사과를 → 1/4, 바나나를 → 3/4',
    ],
    [
      '    loss.append(-log2(p))',
      '정답 확률이 작을수록 손실이 커집니다. 이 예시는 모두 0보다 큽니다.',
      '−log₂(0.25) = 2비트',
    ],
    [
      'h = sum(loss) / len(loss)',
      '네 손실의 평균이 교차 엔트로피입니다.',
      '(2 + 0.415… + 2 + 2) / 4 ≈ 1.604',
    ],
    [
      'print(round(h, 3), round(2 ** h, 2))',
      '평균 손실 h와 퍼플렉서티 2 ** h를 표시합니다. h는 소수 셋째 자리, 퍼플렉서티는 둘째 자리까지 반올림합니다.',
      '1.604 3.04',
    ],
  ].map(([text, meaning, example]) => ({ text, meaning, example })),
}
export const files = [
  code,
  {
    ...historyFile,
    description: '기존 메모 8줄입니다. evaluate.py는 ‘오늘 나는’으로 시작하는 5~8행에서 다음 단어를 셉니다.',
    lines: train.map((text, i) => ({
      text,
      meaning: 'Bigram은 8줄 모두, 이번 Trigram 계산은 오늘의 기록만 사용합니다.',
      example:
        text.split(' ').slice(0, 2).join(' ') +
        ' → ' +
        text.split(' ')[2] +
        (i < 4 ? ' · 이번 입력에서 제외' : ' · 확률표에 포함'),
    })),
  },
  validation,
]
