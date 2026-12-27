import { useRef, useState } from 'react'
import type { LessonFile } from './SourceFile'

// Read the lesson's prepared examples without crossing sentence boundaries.
function continuations(file: LessonFile, context: string[]) {
  const counts = new Map<string, number>()
  let total = 0
  for (const { text } of file.lines) {
    const sentence = text.split(' ')
    for (let i = context.length; i < sentence.length; i++) {
      if (!context.every((token, j) => sentence[i - context.length + j] === token)) continue
      const word = sentence[i]
      counts.set(word, (counts.get(word) ?? 0) + 1)
      total++
    }
  }
  const candidates = Array.from(counts, ([word, count]) => ({
    word,
    count,
    percent: Math.round((1000 * count) / total) / 10,
  }))
  return { total, candidates: candidates.sort((a, b) => b.count - a.count) }
}

type Props = {
  file: LessonFile
  prefix: string
  width: 1 | 2
  compare?: boolean
}

export function CompletionMemo({ file, prefix, width, compare = false }: Props) {
  const [added, setAdded] = useState<string[]>([])
  const memo = useRef<HTMLDivElement>(null)
  const tokens = [...prefix.split(' '), ...added]
  const context = tokens.slice(-width)
  const { total, candidates } = continuations(file, context)
  // All candidates share a denominator. Compare counts before rounding for display.
  const best = candidates.filter(({ count }) => count === candidates[0].count)
  const complete = total === 0 && added.length > 0
  function update(next: string[]) {
    setAdded(next)
    memo.current?.focus({ preventScroll: true })
  }
  return (
    <>
      {compare && (
        <>
          <div className="j-token-row">
            {tokens.map((word, i) => (
              <span key={i} className={i < tokens.length - width ? 'j-ignored' : ''}>
                {word}
              </span>
            ))}
            →{' '}
            <strong>
              {complete ? '끝' : best.length === 1 ? best[0].word : '공동 1위 ' + best.length + '개'}
            </strong>
          </div>
          {!complete && (
            <div className="j-chart" key={context.join(' ')}>
              {candidates.map(({ word, count, percent }) => (
                <div key={word}>
                  {word}
                  <div>
                    <i style={{ width: percent + '%' }} />
                  </div>
                  <b>
                    {count}/{total} · {percent}%
                  </b>
                </div>
              ))}
            </div>
          )}
        </>
      )}
      <div
        className="j-paper j-memo"
        ref={memo}
        role="group"
        tabIndex={-1}
        aria-label="고객 화면 · 내 메모"
      >
        <small>내 메모　/　{width === 1 ? 'Bigram' : 'Trigram'}</small>
        <div className="j-written" aria-live="polite">
          {prefix}
          {added.map((word, i) => (
            <span key={i}> {word}</span>
          ))}
          {complete ? '' : <i aria-hidden="true" />}
        </div>
        {complete ? (
          <p role="status">문장 완성 · 학습 예문이 여기서 끝납니다.</p>
        ) : (
          <>
            <small>
              ‘{context.join(' ')}’ 다음 추천{best.length > 1 ? ' · 공동 1위' : ''}
            </small>
            <div className="j-suggestions">
              {best.map(({ word, percent }) => (
                <button key={word} className="j-best" onClick={() => update([...added, word])}>
                  {word} <span>{percent}%</span>
                </button>
              ))}
            </div>
          </>
        )}
        {added.length > 0 && (
          <button className="j-undo" onClick={() => update(added.slice(0, -1))}>
            ↶ 한 단어 되돌리기
          </button>
        )}
      </div>
    </>
  )
}
