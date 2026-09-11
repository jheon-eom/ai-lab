import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { chapters } from './chapters'
import { CommandPalette } from './components/CommandPalette'
import { ErrorBoundary } from './components/ErrorBoundary'
import { useProgress } from './hooks/useProgress'

const readHash = () => {
  const h = window.location.hash.replace('#', '')
  return chapters.find((c) => c.id === h)?.id ?? chapters[0].id
}

export default function App() {
  const [activeId, setActiveId] = useState<string>(readHash)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const contentRef = useRef<HTMLElement | null>(null)
  const sidebarScrollRef = useRef<HTMLElement | null>(null)
  const { visited, understood, markVisited, reset: resetProgress } = useProgress()

  useEffect(() => {
    const onNav = () => setActiveId(readHash())
    window.addEventListener('hashchange', onNav)
    window.addEventListener('popstate', onNav)
    return () => {
      window.removeEventListener('hashchange', onNav)
      window.removeEventListener('popstate', onNav)
    }
  }, [])

  const activeIndex = chapters.findIndex((c) => c.id === activeId)
  const active = chapters[activeIndex]
  const prev = chapters[activeIndex - 1]
  const next = chapters[activeIndex + 1]

  useEffect(() => {
    contentRef.current?.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [active])

  useEffect(() => {
    if (!active) return
    const el = contentRef.current
    if (!el) return

    const onScroll = () => {
      if (el.scrollHeight <= el.clientHeight) return
      if (el.scrollHeight - el.scrollTop - el.clientHeight < 8) {
        markVisited(active.id)
      }
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [active, markVisited])

  const groups = useMemo(() => {
    const out: { name: string; items: typeof chapters }[] = []
    for (const c of chapters) {
      const g = out.find((x) => x.name === c.group)
      if (g) g.items.push(c)
      else out.push({ name: c.group, items: [c] })
    }
    return out
  }, [])

  const goto = useCallback((id: string) => {
    if (window.location.hash.replace('#', '') !== id) {
      window.history.pushState(null, '', `#${id}`)
    }
    setActiveId(id)
    setSidebarOpen(false)
    contentRef.current?.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [])

  // keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const isMod = e.metaKey || e.ctrlKey
      if (isMod && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((v) => !v)
        return
      }
      if (paletteOpen) return
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase()
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return
      if (e.key === 'ArrowRight' && next) {
        e.preventDefault()
        goto(next.id)
      } else if (e.key === 'ArrowLeft' && prev) {
        e.preventDefault()
        goto(prev.id)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [goto, next, prev, paletteOpen])

  // preserve sidebar scroll position across renders
  useEffect(() => {
    const el = sidebarScrollRef.current
    if (!el) return
    try {
      const saved = Number(sessionStorage.getItem('ai-lab.sidebarScroll') ?? '0')
      if (!Number.isNaN(saved)) el.scrollTop = saved
    } catch {
      /* ignore */
    }
    const onScroll = () => {
      try {
        sessionStorage.setItem('ai-lab.sidebarScroll', String(el.scrollTop))
      } catch {
        /* ignore */
      }
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [])

  const progressPct = Math.round((visited.size / chapters.length) * 100)
  const understoodPct = Math.round((understood.size / chapters.length) * 100)

  if (!active) return null

  return (
    <div className={`app ${sidebarOpen ? 'sidebar-open' : ''}`}>
      <header className="top-bar" role="banner">
        <button
          type="button"
          className="hamburger"
          aria-label="사이드바 열기"
          aria-expanded={sidebarOpen}
          onClick={() => setSidebarOpen((v) => !v)}
        >
          <span />
          <span />
          <span />
        </button>
        <div className="top-title">
          <span className="dot" aria-hidden="true" />
          AI Lab
        </div>
        <button
          type="button"
          className="ghost search-btn"
          aria-label="챕터 검색"
          onClick={() => setPaletteOpen(true)}
        >
          <span aria-hidden="true">⌘K</span>
        </button>
      </header>

      {sidebarOpen && (
        <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} aria-hidden="true" />
      )}

      <aside
        className={`sidebar ${sidebarOpen ? 'open' : ''}`}
        ref={sidebarScrollRef as React.RefObject<HTMLElement>}
        aria-label="챕터 목록"
      >
        <div className="sidebar-head">
          <h1>
            <span className="dot" aria-hidden="true" />
            AI Lab
            <span className="sub">v0.1</span>
          </h1>
          <div className="dim sidebar-intro">
            전자에서 토큰까지, LLM을 하드웨어부터 이해하기.
          </div>

          <button
            type="button"
            className="ghost palette-open-btn"
            onClick={() => setPaletteOpen(true)}
            aria-label="챕터 검색 열기"
          >
            <span>챕터 검색</span>
            <span className="mono mute" style={{ fontSize: 11 }}>⌘K</span>
          </button>

          <div className="progress" aria-label={`방문 ${progressPct}% · 이해 ${understoodPct}%`}>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${progressPct}%` }} />
              <div className="progress-fill-understood" style={{ width: `${understoodPct}%` }} />
            </div>
            <div className="progress-meta">
              <span className="mono">
                방문 {visited.size} · ★ {understood.size} / {chapters.length}
              </span>
              <button
                type="button"
                className="ghost progress-reset"
                onClick={resetProgress}
                aria-label="진행 초기화"
                title="진행 초기화"
              >
                reset
              </button>
            </div>
          </div>
        </div>

        <nav aria-label="챕터">
          {groups.map((g) => (
            <div className="group" key={g.name}>
              <div className="group-title">{g.name}</div>
              {g.items.map((c) => {
                const idx = chapters.indexOf(c)
                const isActive = activeId === c.id
                const isVisited = visited.has(c.id)
                const isUnderstood = understood.has(c.id)
                const mark = isUnderstood ? '★' : isVisited ? '✓' : ''
                const markLabel = isUnderstood ? '이해 완료' : isVisited ? '방문함' : ''
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={`nav-item ${isActive ? 'active' : ''}`}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => goto(c.id)}
                  >
                    <span className="idx" aria-hidden="true">{String(idx).padStart(2, '0')}</span>
                    <span className="nav-body">
                      <span className="nav-title">{c.title}</span>
                      <span className="mute nav-sub">{c.subtitle}</span>
                    </span>
                    <span
                      className={`nav-check ${mark ? 'on' : ''} ${isUnderstood ? 'understood' : ''}`}
                      aria-label={markLabel}
                      aria-hidden={!mark}
                    >
                      {mark}
                    </span>
                  </button>
                )
              })}
            </div>
          ))}
        </nav>
      </aside>

      <main
        className="content"
        ref={contentRef as React.RefObject<HTMLElement>}
        id="main"
        tabIndex={-1}
      >
        <div className="content-inner">
          <ErrorBoundary key={active.id}>
            <Suspense
              fallback={
                <div className="card padded" aria-busy="true" aria-live="polite">
                  <div className="dim">챕터 로딩 중…</div>
                </div>
              }
            >
              <active.Component />
            </Suspense>
          </ErrorBoundary>

          <nav className="footer-nav" aria-label="이전/다음 챕터">
            <button
              type="button"
              className={`fn-btn ${prev ? '' : 'hidden'}`}
              onClick={() => prev && goto(prev.id)}
              aria-label={prev ? `이전: ${prev.title}` : ''}
              disabled={!prev}
            >
              <span className="dir">← 이전</span>
              <span className="name">{prev?.title ?? ''}</span>
            </button>
            <button
              type="button"
              className={`fn-btn ${next ? '' : 'hidden'}`}
              onClick={() => next && goto(next.id)}
              style={{ textAlign: 'right' }}
              aria-label={next ? `다음: ${next.title}` : ''}
              disabled={!next}
            >
              <span className="dir">다음 →</span>
              <span className="name">{next?.title ?? ''}</span>
            </button>
          </nav>

          <footer className="site-footer">
            <span className="mute mono" style={{ fontSize: 11 }}>
              AI Lab · 하드웨어부터 이해하는 AI · 오픈소스 학습 자료
            </span>
          </footer>
        </div>
      </main>

      {paletteOpen && <CommandPalette onClose={() => setPaletteOpen(false)} onSelect={goto} />}
    </div>
  )
}
