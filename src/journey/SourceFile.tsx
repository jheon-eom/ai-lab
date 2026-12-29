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
        <small>줄을 선택하면 설명과 예시가 열립니다. ↑ ↓로 이동하고 Esc로 닫습니다.</small>
      </div>
      <div
        className="j-source-lines"
        role="group"
        aria-label={file.name + ' 줄별 해설'}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && selected !== null) return close()
          if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
          if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return
          const rows = e.currentTarget.querySelectorAll<HTMLButtonElement>('.j-source-line')
          const index = Array.from(rows).findIndex((row) => row === e.target)
          if (index < 0) return
          e.preventDefault()
          const last = rows.length - 1
          const next =
            e.key === 'Home'
              ? 0
              : e.key === 'End'
                ? last
                : Math.min(last, Math.max(0, index + (e.key === 'ArrowUp' ? -1 : 1)))
          rows[next].focus()
          if (selected !== null && next !== index) inspect(next + 1)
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
