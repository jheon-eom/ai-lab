import { useState } from 'react'
import { bigramFiles } from './bigramFiles'
import { SourceFile, type LessonFile } from './SourceFile'

const samples = ['나는 사과를 좋아한다', '나는 사과 좋아한다', '나는 바나나를 좋아한다']
const corpus = bigramFiles(false)[0].lines.map((line) => line.text.split(' '))
const words = ['<UNK>', ...new Set(corpus.flat())]

export function Vocabulary() {
  const [input, select] = useState(samples[0])
  const [line, inspect] = useState<number | null>(null)
  const [applied, apply] = useState(false)
  const ids = input.split(' ').map((word) => Math.max(0, words.indexOf(word)))
  const decoded = ids.map((id) => words[id]).join(' ')
  const file: LessonFile = {
    name: 'vocab.py',
    role: '어휘와 ID 변환',
    description:
      'corpus.txt 네 줄에서 어휘를 만들고 메모를 숫자로 바꿨다가 복원합니다. bigram.py는 같은 쌍을 읽기 쉽게 문자열로 셉니다.',
    lines: [
      {
        text: 'words = ["<UNK>"] + list(dict.fromkeys(corpus.split()))',
        meaning: '공백으로 나눈 말을 처음 등장한 순서대로 한 번씩 모읍니다. 0번은 모르는 말 전용입니다.',
        example: words.join(' · '),
      },
      {
        text: 'ids = {w: i for i, w in enumerate(words)}',
        meaning: '각 단어에서 번호를 찾는 사전을 만듭니다.',
        example: words.map((w, i) => w + ' → ' + i).join(' / '),
      },
      {
        text: 'tokens = memo.split()',
        meaning: '입력 메모도 같은 기준으로 자릅니다.',
        example: input.split(' ').join(' / '),
      },
      ...(applied
        ? [
            {
              text: 'encoded = [ids.get(w, 0) for w in tokens]',
              meaning: '미등록 단어를 만나면 0을 넣습니다.',
              example: ids.join(' → '),
            },
            {
              text: 'restored = " ".join(words[i] for i in encoded)',
              meaning: '번호로 목록을 읽어 문장을 복원합니다. 0번으로 바뀐 원래 표기는 알 수 없습니다.',
              example: decoded,
            },
          ]
        : [
            {
              text: 'encoded = [ids[w] for w in tokens]',
              meaning: '사전에 없는 단어를 바로 찾으면 변환이 중단됩니다.',
              example: ids.includes(0) ? 'KeyError · 사과' : ids.join(' → '),
            },
          ]),
    ],
  }
  return (
    <section className="j-surface">
      <small>어휘 실험　/　원본 4줄</small>
      <h2>단어를 번호로 바꿔도 같은 메모가 돌아올까요?</h2>
      <div className="j-choices">
        {samples.map((s) => (
          <button key={s} aria-pressed={input === s} onClick={() => select(s)}>
            {s}
          </button>
        ))}
      </div>
      <p>‘사과를’에서 조사를 빼서 ‘사과’로 바꾸고 변환 결과를 비교하세요.</p>
      <SourceFile file={file} selected={line} inspect={inspect} highlighted={applied ? [4, 5] : [4]} />
      <button
        onClick={() => {
          inspect(null)
          apply(!applied)
        }}
      >
        {applied ? '기존 변환으로 돌아가기' : '미등록 처리와 복원 적용하기'}
      </button>
      <p role="status">
        {applied
          ? ids.join(' · ') +
            ' → ' +
            decoded +
            (decoded === input ? ' · 원문 일치' : ' · 원문 손실. 등록된 표기를 선택해 보세요.')
          : ids.includes(0)
            ? '변환 중단 · 사전에 ‘사과’가 없습니다.'
            : '변환 성공 · ' + ids.join(' · ')}
      </p>
    </section>
  )
}
