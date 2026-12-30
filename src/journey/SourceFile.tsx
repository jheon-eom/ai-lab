import { syntaxFor } from './code/syntax'
import { useEffect, useRef } from 'react'
import { dataNote, readingFor } from './code/reading'
import './code/reading.css'

export type LessonFile = {
  name: string
  role: string
  description: string
  independent?: boolean
  lines: { text: string; meaning: string; example: string; why?: string; contrast?: string }[]
}

type Props = {
  file: LessonFile
  highlighted: number[]
  selected: number | null
  inspect: (line: number | null) => void
}

export function SourceFile({ file, highlighted, selected, inspect }: Props) {
  const reading = readingFor(file)
  const group = useRef<HTMLDivElement>(null)
  const jump = (number: number) => {
    const target = group.current?.querySelectorAll<HTMLButtonElement>('.j-source-line')[number - 1]
    if (!target) return
    target.focus()
    inspect(number)
  }
  const current = useRef<HTMLButtonElement>(null)
  const explanation = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (selected !== null) explanation.current?.scrollIntoView({ block: 'nearest' })
  }, [selected, file.name])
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
        <small>줄을 선택해 해설을 확인하세요. ↑ ↓로 이동하고 Esc로 닫습니다.</small>
      </div>
      {reading && (
        <div className="code-map" role="group" aria-label={file.name + ' 주요 행 바로가기'}>
          {reading.path
            .filter(([n]) => n <= file.lines.length)
            .map(([n, label]) => (
              <button type="button" key={n} aria-pressed={selected === n} onClick={() => jump(n)}>
                <span>{n}행</span> {label}
              </button>
            ))}
        </div>
      )}
      <div
        ref={group}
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
        {file.lines.map(({ text, meaning, example, why, contrast }, i) => {
          const number = i + 1
          const expanded = selected === number
          const link = reading?.links[i]
          const syntax = expanded && file.name.endsWith('.py') ? syntaxFor(text) : []
          const context = expanded ? (why ?? dataNote(file, i) ?? link?.[1]) : undefined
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
                  <div className="code-reading">
                    <div role="status">
                      <strong>{number}행</strong>　{meaning}
                      <small>{file.independent ? '선택한 버전의 동작' : '현재 예시'}</small>
                      <code>{example}</code>
                      {context && <p className="code-context">{context}</p>}
                      {contrast && <p className="code-contrast">{contrast}</p>}
                    </div>
                    {syntax.length > 0 && (
                      <details className="code-syntax" key={text}>
                        <summary>문법 풀이 · {syntax.map(([, term]) => term).join(' · ')}</summary>
                        {syntax.map(([, term, desc]) => (
                          <p key={term}>
                            <b>{term}</b>　{desc}
                          </p>
                        ))}
                      </details>
                    )}
                    {link && link[0] <= file.lines.length && (
                      <button className="code-jump" type="button" onClick={() => jump(link[0])}>
                        연결된 {link[0]}행 보기 <span aria-hidden="true">↗</span>
                      </button>
                    )}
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
