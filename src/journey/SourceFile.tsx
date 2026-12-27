import { useEffect, useRef } from 'react'

export type LessonFile = {
  name: string
  role: string
  description: string
  lines: { text: string; meaning: string; example: string }[]
}

type Props = {
  file: LessonFile
  highlighted: number[]
  selected: number | null
  inspect: (line: number | null) => void
}

export function SourceFile({ file, highlighted, selected, inspect }: Props) {
  const current = useRef<HTMLButtonElement>(null)
  const explanation = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (selected !== null) explanation.current?.scrollIntoView({ block: 'nearest' })
  }, [selected])
  function close() {
    current.current?.focus()
    inspect(null)
  }
  return (
    <>
      <div className="j-row">
        <code>{file.name}</code>
        <small>읽기 전용</small>
      </div>
      <div className="j-file-note">
        <strong>{file.role}</strong>　{file.description}
        <small>줄을 선택하면 설명과 예시가 열립니다.</small>
      </div>
      <div
        className="j-source-lines"
        role="group"
        aria-label={file.name + ' 줄별 해설'}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && selected !== null) close()
        }}
      >
        {file.lines.map(({ text, meaning, example }, i) => {
          const number = i + 1
          const expanded = selected === number
          return (
            <div key={number}>
              <button
                type="button"
                className={'j-source-line' + (highlighted.includes(number) ? ' j-on' : '')}
                aria-expanded={expanded}
                aria-label={number + '행 ' + text.trim()}
                ref={expanded ? current : null}
                onClick={() => inspect(expanded ? null : number)}
              >
                <span>{number}</span>
                <code>{text}</code>
                <span aria-hidden="true">{expanded ? '−' : '+'}</span>
              </button>
              {expanded && (
                <div className="j-line-note" ref={explanation}>
                  <div role="status">
                    <strong>{number}행</strong>　{meaning}
                    <code>{example}</code>
                  </div>
                  <button onClick={close} aria-label="줄 설명 닫기">
                    ×
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </>
  )
}
