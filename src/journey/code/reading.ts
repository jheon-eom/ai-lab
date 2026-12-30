import type { LessonFile } from '../SourceFile'
import { foundations, type Reading } from './foundations'
import { networks } from './networks'
import { transformers } from './transformers'
import { datasets } from './datasets'
import { traces } from './traces'

const readings: Record<string, Reading> = {
  ...foundations,
  'vocab.py:4': {
    path: foundations['vocab.py'].path.slice(0, 3),
    links: foundations['vocab.py'].links.slice(0, 4),
  },
  ...networks,
  ...transformers,
  ...datasets,
  ...traces,
}
export function readingFor(file: LessonFile) {
  if (file.independent) return undefined
  return readings[file.name + ':' + file.lines.length] ?? readings[file.name]
}

export function dataNote(file: LessonFile, index: number) {
  const { name, lines } = file
  const line = lines[index]
  if (name === 'corpus.txt') {
    const word = line.text.split(' ')[1]
    const count = lines.filter((l) => l.text.split(' ')[1] === word).length
    return (
      '이 문장을 빼면 ‘나는’ 뒤에서 ' +
      word +
      ' 비율은 ' +
      count +
      '/' +
      lines.length +
      '에서 ' +
      (count - 1) +
      '/' +
      (lines.length - 1) +
      '로 바뀝니다. 분모에서도 한 건을 빼세요.'
    )
  }
  if (name === 'history.txt') {
    const [day, , word, last] = line.text.split(' ')
    const group = lines.filter((l) => l.text.startsWith(day + ' 나는 '))
    const n = group.filter((l) => l.text.split(' ')[2] === word).length
    return (
      day +
      ' 나는 → ' +
      word +
      ' · 같은 문맥에서 ' +
      n +
      '/' +
      group.length +
      '건입니다. sample.py는 다음 창인 ‘나는 ' +
      word +
      ' → ' +
      last +
      '’도 후보 목록에 추가합니다.'
    )
  }
  if (name === 'notes.jsonl') {
    const doc = JSON.parse(line.text) as { id: string; original: string }
    const others = lines
      .filter((_, i) => i !== index)
      .map((l) => JSON.parse(l.text))
      .filter((d) => d.original === doc.original)
    return (
      (others.length
        ? '같은 원본을 공유하는 행 · ' + others.map((d) => d.id).join(', ') + '입니다.'
        : '대장에 같은 원본이 더 없습니다.') +
      ' clean.py에서 출처 검사 뒤 original을 대조합니다. 정답 file은 추천 입력에서 제외합니다.'
    )
  }
}
