import { useEffect, useMemo, useRef, useState } from 'react'
import { chapters } from '../chapters'
import type { Chapter } from '../chapters'

type Props = {
  onClose: () => void
  onSelect: (id: string) => void
}

// Parent should conditionally mount this component (e.g. `{open && <CommandPalette .../>}`),
// so state is fresh each time it opens.
export function CommandPalette({ onClose, onSelect }: Props) {
  const [q, setQ] = useState('')
  const [idx, setIdx] = useState(0)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const listRef = useRef<HTMLDivElement | null>(null)

  const results = useMemo<Chapter[]>(() => {
    const query = q.trim().toLowerCase()
    if (!query) return chapters
    return chapters.filter((c) => {
      const hay = `${c.title} ${c.subtitle} ${c.group} ${c.id}`.toLowerCase()
      return hay.includes(query)
    })
  }, [q])

  useEffect(() => {
    const raf = requestAnimationFrame(() => inputRef.current?.focus())
    return () => cancelAnimationFrame(raf)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        setIdx((i) => (results.length ? (i + 1) % results.length : 0))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setIdx((i) => (results.length ? (i - 1 + results.length) % results.length : 0))
      } else if (e.key === 'Enter') {
        e.preventDefault()
        const c = results[idx]
        if (c) {
          onSelect(c.id)
          onClose()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [results, idx, onSelect, onClose])

  useEffect(() => {
    if (!listRef.current) return
    const active = listRef.current.querySelector<HTMLElement>('.palette-item.active')
    active?.scrollIntoView({ block: 'nearest' })
  }, [idx])

  return (
    <div className="palette-backdrop" onClick={onClose}>
      <div
        className="palette"
        role="dialog"
        aria-modal="true"
        aria-label="챕터 검색"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          ref={inputRef}
          className="palette-input"
          placeholder="챕터 검색…  (title, group, id)"
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setIdx(0)
          }}
          aria-label="검색어"
        />
        <div className="palette-list" ref={listRef}>
          {results.map((c, i) => {
            const originalIndex = chapters.indexOf(c)
            const active = i === idx
            return (
              <button
                key={c.id}
                type="button"
                className={`palette-item ${active ? 'active' : ''}`}
                onMouseEnter={() => setIdx(i)}
                onClick={() => {
                  onSelect(c.id)
                  onClose()
                }}
              >
                <span className="mono mute palette-idx">{String(originalIndex).padStart(2, '0')}</span>
                <span className="palette-body">
                  <span className="palette-title">{c.title}</span>
                  <span className="palette-sub">
                    {c.group} · {c.subtitle}
                  </span>
                </span>
              </button>
            )
          })}
          {results.length === 0 && <div className="palette-empty">일치하는 챕터가 없어요</div>}
        </div>
        <div className="palette-hint">
          <span className="chip">↑↓ 이동</span>
          <span className="chip">Enter 선택</span>
          <span className="chip">Esc 닫기</span>
        </div>
      </div>
    </div>
  )
}
