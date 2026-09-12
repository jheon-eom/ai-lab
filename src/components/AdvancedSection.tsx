import { useEffect, useState, type ReactNode } from 'react'

type Props = {
  /** 앵커 링크 대상용 DOM id (예: 'memory-decode'). 사전에서 이 섹션으로 직접 이동할 때 사용. */
  id?: string
  title: string
  summary?: string
  prereq?: string
  defaultOpen?: boolean
  children: ReactNode
}

/**
 * 챕터의 심화 내용을 접어두는 섹션. 기본 개념만 알아도 챕터 완료가 가능하고,
 * 심화 부분은 필요할 때 펼치도록 한다. 특정 다른 챕터를 먼저 읽어야 이해되는
 * 경우 `prereq` 문구로 안내한다.
 *
 * `id`가 주어졌고 페이지 URL(hash)이 이 섹션을 대상 앵커로 지정했다면 자동으로 펼친다.
 * (사전 → "이 개념을 배우는 챕터" 링크가 심화 안 앵커를 가리키는 경우를 위한 처리.)
 */
export function AdvancedSection({ id, title, summary, prereq, defaultOpen = false, children }: Props) {
  const [open, setOpen] = useState(defaultOpen)

  // 앵커가 이 섹션을 직접 지정하면 자동으로 펼친다. hash 형식: `#chapterId::anchor`
  useEffect(() => {
    if (!id) return
    const check = () => {
      const h = window.location.hash
      const sep = h.indexOf('::')
      if (sep < 0) return
      const anchor = h.slice(sep + 2)
      if (anchor === id) setOpen(true)
    }
    check()
    window.addEventListener('hashchange', check)
    return () => window.removeEventListener('hashchange', check)
  }, [id])

  return (
    <section id={id} className="section advanced">
      <div className={`advanced-head ${open ? 'open' : ''}`}>
        <button
          type="button"
          className="advanced-toggle"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <span className="chip" style={{ borderColor: '#7c5cff55', color: '#a08bff' }}>심화</span>
          <span className="advanced-title">{title}</span>
          <span className="advanced-caret" aria-hidden="true">{open ? '▾' : '▸'}</span>
        </button>
        {summary && <div className="advanced-summary dim">{summary}</div>}
        {prereq && (
          <div className="advanced-prereq mono">
            <span className="mute">선행:</span> {prereq}
          </div>
        )}
      </div>
      {open && <div className="advanced-body">{children}</div>}
    </section>
  )
}
