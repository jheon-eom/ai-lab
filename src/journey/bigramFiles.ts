import type { LessonFile } from './SourceFile'

const sentences = [
  '나는 사과를 좋아한다',
  '나는 바나나를 좋아한다',
  '나는 사과를 먹는다',
  '나는 사과를 좋아한다',
  '나는 바나나를 먹는다',
  '나는 바나나를 좋아한다',
]

export function bigramFiles(extra: boolean): LessonFile[] {
  const data = sentences.slice(0, extra ? 6 : 4)
  const bananas = extra ? 3 : 1
  const results = extra ? '사과를 3/6 = 50% · 바나나를 3/6 = 50%' : '사과를 3/4 = 75% · 바나나를 1/4 = 25%'
  return [
    {
      name: 'corpus.txt',
      role: '학습 데이터',
      description:
        '모델이 읽을 예문 모음(말뭉치)입니다. 한 줄이 한 문장이고, bigram.py는 같은 문장도 나올 때마다 한 번씩 셉니다.',
      lines: data.map((text, i) => {
        const [, word, last] = text.split(' ')
        const count = data.slice(0, i + 1).filter((line) => line.split(' ')[1] === word).length
        return {
          text,
          meaning:
            '‘나는’ 뒤에 ‘' +
            word +
            '’가 나와서 한 번 더 셉니다. ‘' +
            last +
            '’는 바로 뒤에 있지 않아 세지 않습니다.',
          example: '이 줄까지 누적　나는 → ' + word + '　' + count + '회',
        }
      }),
    },
    {
      name: 'bigram.py',
      role: '언어 모델 학습 코드',
      description:
        'corpus.txt에서 이웃한 두 토큰(Bigram)을 찾고, ‘나는’ 다음에 올 말의 확률을 계산합니다. 메모장에서는 ‘나는’을 방금 입력한 단어로 바꿔 같은 계산을 반복합니다.',
      lines: [
        {
          text: 'from collections import Counter',
          meaning: '항목별 등장 횟수를 세는 파이썬 도구 Counter를 불러옵니다.',
          example: '예를 들어 ‘사과를’과 ‘바나나를’의 횟수를 따로 기록할 수 있어요.',
        },
        {
          text: 'counts = Counter()',
          meaning: '빈 집계표를 만들어 counts라는 이름을 붙입니다. 처음 보는 단어의 횟수는 0입니다.',
          example: 'counts["사과를"] → 0',
        },
        {
          text: 'for line in open("corpus.txt", encoding="utf-8"):',
          meaning: '학습 파일을 UTF-8로 열고 한 줄씩 line에 담습니다. 들여쓴 4~7행을 문장마다 반복합니다.',
          example: '첫 번째 문장 → 나는 사과를 좋아한다　(총 ' + data.length + '줄)',
        },
        {
          text: '    tokens = line.split()',
          meaning: 'split()으로 문장을 공백에서 나눕니다. 이 실습에서는 나눈 조각 하나가 토큰 하나입니다.',
          example: 'tokens → ["나는", "사과를", "좋아한다"]',
        },
        {
          text: '    for prev, word in zip(tokens, tokens[1:]):',
          meaning:
            '원래 목록과 첫 토큰을 뺀 목록을 zip으로 나란히 묶습니다. 앞 토큰은 prev, 바로 뒤는 word에 담습니다.',
          example: '(나는, 사과를) → (사과를, 좋아한다)',
        },
        {
          text: '        if prev == "나는":',
          meaning: '앞 토큰이 ‘나는’인 쌍만 골라서 7행을 실행합니다. ==는 두 값이 같은지 확인합니다.',
          example: '(나는, 사과를) 통과 · (사과를, 좋아한다) 제외',
        },
        {
          text: '            counts[word] += 1',
          meaning: '뒤 토큰에 해당하는 칸의 값을 1 늘립니다. 같은 단어를 다시 만나면 이전 횟수에 더합니다.',
          example: '첫 문장 처리 후　counts["사과를"]　0 → 1',
        },
        {
          text: 'total = sum(counts.values())',
          meaning:
            '모든 문장을 읽은 뒤 각 후보의 횟수를 더합니다. 이 합계가 다음 단어의 확률을 구할 때 분모가 됩니다.',
          example: '사과를 3회 + 바나나를 ' + bananas + '회 → total = ' + data.length,
        },
        {
          text: 'for word, n in counts.items():',
          meaning:
            '집계표에서 후보 단어와 횟수를 한 쌍씩 꺼냅니다. word에는 단어가, n에는 횟수가 들어갑니다.',
          example: '("사과를", 3) → ("바나나를", ' + bananas + ')',
        },
        {
          text: '    print(word, f"{n / total:.0%}")',
          meaning:
            '후보의 횟수 n을 전체 횟수 total로 나눕니다. :.0%는 결과를 소수점 없는 백분율로 표시합니다.',
          example: results,
        },
      ],
    },
  ]
}
