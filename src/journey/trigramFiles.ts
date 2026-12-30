import type { LessonFile } from './SourceFile'

// The same eight examples are used on both sides of the comparison.
const records = [
  '어제 나는 사과를 먹었다',
  '어제 나는 사과를 샀다',
  '어제 나는 사과를 깎았다',
  '어제 나는 사과를 나눴다',
  '오늘 나는 사과를 먹는다',
  '오늘 나는 바나나를 산다',
  '오늘 나는 바나나를 먹는다',
  '오늘 나는 바나나를 나눈다',
]

export const historyFile: LessonFile = {
  name: 'history.txt',
  role: '시간별 학습 데이터',
  description:
    '이전 corpus.txt는 보존하고 이번 비교에는 시간 표현을 붙인 새 예문을 씁니다. 두 모델 모두 이 파일을 읽습니다.',
  lines: records.map((text, i) => {
    const [day, , word] = text.split(' ')
    const key = day + ' 나는 ' + word
    const count = records.slice(0, i + 1).filter((row) => row.startsWith(key)).length
    return {
      text,
      meaning: '앞 두 토큰이 ‘' + day + ' 나는’인 묶음에서 ‘' + word + '’의 횟수를 1 늘립니다.',
      example: '이 줄까지 누적　' + day + ' 나는 → ' + word + '　' + count + '회',
    }
  }),
}

export const trigramFile: LessonFile = {
  name: 'trigram.py',
  role: '두 토큰별 확률 계산',
  description:
    'history.txt에서 ‘나는’ 앞의 말까지 묶어 후보를 셉니다. 여기서는 첫 추천만 계산하고, 메모장은 이 방법을 최근 두 토큰에 반복 적용합니다.',
  lines: [
    {
      text: 'from collections import Counter, defaultdict',
      meaning: '횟수를 셀 Counter와 새 문맥마다 집계표를 만들 defaultdict를 가져옵니다.',
      example: '어제와 오늘에 각각 별도의 표가 필요합니다.',
    },
    {
      text: 'counts = defaultdict(Counter)',
      meaning: '처음 보는 키를 읽으면 빈 Counter를 만들어 주는 사전입니다.',
      example: 'counts[("어제", "나는")] → Counter()',
    },
    {
      text: 'for line in open("history.txt", encoding="utf-8"):',
      meaning: '새 학습 파일의 문장을 한 줄씩 읽습니다. 문장 경계를 넘어 단어를 연결하지 않습니다.',
      example: '첫 줄 → 어제 나는 사과를 먹었다',
    },
    {
      text: '    t = line.split()',
      meaning: '문장을 공백 기준으로 나누어 토큰 목록 t에 담습니다.',
      example: '["어제", "나는", "사과를", "먹었다"]',
    },
    {
      text: '    for a, b, c in zip(t, t[1:], t[2:]):',
      meaning: '한 칸, 두 칸씩 밀어 놓은 목록을 원래 목록과 묶어 이웃한 세 토큰을 꺼냅니다.',
      example: '(어제, 나는, 사과를) → (나는, 사과를, 먹었다)',
    },
    {
      text: '        if b == "나는":',
      meaning: '이번 과제는 ‘나는’ 뒤에 올 말만 다룹니다. 가운데 토큰 b가 ‘나는’일 때만 셉니다.',
      example: '(어제, 나는, 사과를) 통과 · (나는, 사과를, 먹었다) 제외',
    },
    {
      text: '            counts[a, b][c] += 1',
      meaning: '앞의 두 토큰을 하나의 키로 사용해 세 번째 토큰의 횟수를 늘립니다.',
      example: '첫 줄 처리 후　counts["어제", "나는"]["사과를"] = 1',
    },
    {
      text: 'for key, words in counts.items():',
      meaning: '문맥과 그 문맥에서 집계한 후보별 횟수를 꺼냅니다.',
      example: '("오늘", "나는") → 사과를 1회 · 바나나를 3회',
    },
    {
      text: '    total = sum(words.values())',
      meaning: '해당 문맥에서 관찰한 후보의 횟수만 더합니다. 전체 문장 수로 나누지 않습니다.',
      example: '오늘 나는 → 1 + 3 = 4회',
    },
    {
      text: '    for word, n in words.items():',
      meaning: '각 후보와 그 후보가 등장한 횟수를 한 쌍씩 꺼냅니다.',
      example: 'word = "바나나를" · n = 3',
    },
    {
      text: '        print(key, word, f"{n / total:.0%}")',
      meaning: '문맥 안에서의 비율을 백분율로 출력합니다. 관찰되지 않은 문맥은 표에 없습니다.',
      example: '오늘 나는 → 바나나를　3 ÷ 4 = 75%',
    },
  ],
}

export function backupFile(enabled: boolean): LessonFile {
  return {
    name: 'backoff.py',
    role: '빈 문맥 재조회',
    description:
      'trigram.py가 history.txt에서 만든 counts를 읽습니다. 현재 입력에 맞는 후보별 횟수를 메모장에 보냅니다.',
    lines: [
      {
        text: 'key = ("내일", "나는")',
        meaning: '입력 끝 두 토큰을 순서대로 묶습니다.',
        example: '내일 나는 → ("내일", "나는")',
      },
      {
        text: 'words = counts.get(key, Counter())',
        meaning: '이 조합이 없으면 빈 집계표로 시작합니다.',
        example: '내일 나는 → 관측 0건',
      },
      ...(enabled
        ? [
            {
              text: 'if not words:',
              meaning: '기존 집계가 비어 있을 때만 한 토큰으로 줄입니다.',
              example: '내일 나는 → 비어 있음 → 재조회',
            },
            {
              text: '    for (_, last), row in counts.items():',
              meaning: '각 문맥에서 첫 토큰을 무시하고 마지막 토큰과 후보 횟수를 꺼냅니다.',
              example: '어제 나는 → 나는 · 사과를 4회',
            },
            {
              text: '        if last == key[-1]:',
              meaning: '현재 입력의 마지막 토큰과 같은 표만 모읍니다.',
              example: '어제 나는, 오늘 나는 → 둘 다 나는',
            },
            {
              text: '            words.update(row)',
              meaning: 'Counter에 후보별 횟수를 더합니다. 시간은 구분할 수 없게 됩니다.',
              example: '사과를 4 + 1 = 5회 · 바나나를 3회',
            },
          ]
        : []),
      {
        text: 'print(words.most_common(1))',
        meaning: '가장 자주 나온 후보 하나와 횟수를 표시합니다. 근거가 없으면 빈 목록을 돌려줍니다.',
        example: enabled ? "[('사과를', 5)] · 전체 8회 중 62.5%" : '[] · 추천 없음',
      },
    ],
  }
}
