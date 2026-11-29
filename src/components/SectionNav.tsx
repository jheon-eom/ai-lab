import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { focusLearningTarget } from './learningNavigation'

type Entry = { el: HTMLElement; title: string; advanced: boolean }

type Props = {
  /** 본문 스크롤 컨테이너(main). */
  scrollerRef: RefObject<HTMLElement | null>
  /** 챕터가 바뀌면 목차를 다시 모은다. */
  chapterId: string
}

/** 이 높이(px)보다 위로 올라온 제목을 "지금 읽는 섹션"으로 본다. */
const ACTIVE_OFFSET = 96
/** 섹션이 이보다 적으면 목차를 띄우지 않는다. */
const MIN_ENTRIES = 3

/**
 * 긴 챕터에서 "지금 어디를 읽고 있고, 무엇이 남았는지"를 알려 주는 얇은 고정 막대.
 * 본문의 섹션 제목(h2)과 심화 섹션 제목을 화면에서 직접 모으므로, 챕터 파일은 손대지 않아도 된다.
 * 펼치면 섹션 목록이 나오고, 항목을 누르면 그 위치로 이동한다.
 */
export function SectionNav({ scrollerRef, chapterId }: Props) {
  const [entries, setEntries] = useState<Entry[]>([])
  const [active, setActive] = useState(-1)
  const [progress, setProgress] = useState(0)
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement | null>(null)

  // 제목 모으기. 챕터는 지연 로딩되고 심화 섹션은 나중에 펼쳐지므로 DOM 변화를 지켜본다.
  useEffect(() => {
    const scroller = scrollerRef.current
    if (!scroller) return
    let frame = 0
    const collect = () => {
      frame = 0
      const found: Entry[] = []
      const nodes = scroller.querySelectorAll<HTMLElement>('.content-inner section > h2, .content-inner .advanced-title')
      nodes.forEach((el) => {
        if (el.closest('.section-nav')) return
        const advanced = el.classList.contains('advanced-title')
        // 심화 본문 안의 소제목은 목차에 넣지 않는다(심화 제목 하나로 대표).
        if (!advanced && el.closest('.advanced-body')) return
        const text = (el.textContent ?? '').trim()
        if (text) found.push({ el, title: text, advanced })
      })
      setEntries((prev) =>
        prev.length === found.length && prev.every((p, i) => p.el === found[i].el && p.title === found[i].title) ? prev : found,
      )
    }
    const schedule = () => {
      if (frame) return
      frame = window.requestAnimationFrame(collect)
    }
    schedule()
    const observer = new MutationObserver(schedule)
    observer.observe(scroller, { childList: true, subtree: true })
    return () => {
      observer.disconnect()
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [scrollerRef, chapterId])

  // 스크롤 위치에서 현재 섹션과 진행률 계산.
  useEffect(() => {
    const scroller = scrollerRef.current
    if (!scroller) return
    let frame = 0
    const measure = () => {
      frame = 0
      const top = scroller.getBoundingClientRect().top
      let current = -1
      for (let i = 0; i < entries.length; i++) {
        if (entries[i].el.getBoundingClientRect().top - top <= ACTIVE_OFFSET) current = i
        else break
      }
      setActive(current)
      const max = scroller.scrollHeight - scroller.clientHeight
      setProgress(max > 0 ? Math.min(1, Math.max(0, scroller.scrollTop / max)) : 0)
    }
    const schedule = () => {
      if (frame) return
      frame = window.requestAnimationFrame(measure)
    }
    schedule()
    scroller.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      scroller.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [scrollerRef, entries])

  // 펼친 목록은 바깥을 누르거나 Esc를 누르면 닫는다.
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        rootRef.current?.querySelector<HTMLButtonElement>('.section-nav-toggle')?.focus()
      }
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const jump = useCallback((entry: Entry) => {
    const toggle = entry.advanced ? entry.el.closest<HTMLButtonElement>('button') : null
    if (toggle?.getAttribute('aria-expanded') === 'false') toggle.click()
    focusLearningTarget(toggle ?? entry.el)
    setOpen(false)
  }, [])

  if (entries.length < MIN_ENTRIES) return null

  // 챕터가 바뀐 직후에는 active가 이전 챕터의 값일 수 있다(다음 측정 전까지). 범위를 벗어나면 "아직 시작 전"으로 본다.
  const current = active >= 0 && active < entries.length ? active : -1
  const currentTitle = current >= 0 ? entries[current].title : '이 장의 구성'
  const position = current >= 0 ? `${current + 1} / ${entries.length}` : `${entries.length}개 섹션`

  return (
    <div className="section-nav" ref={rootRef}>
      <button
        type="button"
        className="section-nav-toggle"
        aria-expanded={open}
        aria-controls="section-nav-list"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="sr-only">이 장의 구성: </span>
        <span className="mono section-nav-pos">{position}</span>
        <span className="section-nav-current">{currentTitle}</span>
        <span className="section-nav-caret" aria-hidden="true">{open ? '▴' : '▾'}</span>
      </button>
      <div className="section-nav-progress" aria-hidden="true">
        <span style={{ width: `${Math.round(progress * 100)}%` }} />
      </div>
      {open ? (
        <ol className="section-nav-list" id="section-nav-list">
          {entries.map((entry, i) => (
            <li key={i}>
              <button
                type="button"
                className={`section-nav-item${i === current ? ' active' : ''}`}
                aria-current={i === current ? 'location' : undefined}
                onClick={() => jump(entry)}
              >
                <span className="mono section-nav-item-idx">{String(i + 1).padStart(2, '0')}</span>
                {entry.advanced ? <span className="chip section-nav-item-tag">심화</span> : null}
                <span className="section-nav-item-title">{entry.title}</span>
              </button>
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  )
}
