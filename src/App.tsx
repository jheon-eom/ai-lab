import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { chapters, quizChapterIds } from './chapters'
import { CommandPalette } from './components/CommandPalette'
import { ErrorBoundary } from './components/ErrorBoundary'
import { useProgress } from './hooks/useProgress'
import { ChapterIdContext } from './glossary/ChapterContext'
import { GlossaryPage } from './glossary/GlossaryPage'

type Route =
  | { kind: 'chapter'; id: string; anchor?: string }
  | { kind: 'glossary'; termId?: string }

function parseHash(): Route {
  const h = window.location.hash.replace(/^#/, '')
  if (h === 'glossary') return { kind: 'glossary' }
  if (h.startsWith('glossary/')) return { kind: 'glossary', termId: h.slice('glossary/'.length) || undefined }
  // 챕터::anchor 형식 지원
  const [chapterId, anchor] = h.split('::')
  const found = chapters.find((c) => c.id === chapterId)
  return { kind: 'chapter', id: found?.id ?? chapters[0].id, anchor }
}

export default function App() {
  const [route, setRoute] = useState<Route>(parseHash)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const contentRef = useRef<HTMLElement | null>(null)
  const sidebarScrollRef = useRef<HTMLElement | null>(null)
  const { visited, understood, markVisited, reset: resetProgress } = useProgress()
  // 챕터별로 마지막 스크롤 위치를 기억. 사전 → 챕터로 돌아왔을 때 읽던 위치 복원용.
  const scrollMemory = useRef<Record<string, number>>({})

  useEffect(() => {
    const onNav = () => setRoute(parseHash())
    window.addEventListener('hashchange', onNav)
    window.addEventListener('popstate', onNav)
    return () => {
      window.removeEventListener('hashchange', onNav)
      window.removeEventListener('popstate', onNav)
    }
  }, [])

  const activeIndex = route.kind === 'chapter' ? chapters.findIndex((c) => c.id === route.id) : -1
  const active = route.kind === 'chapter' ? chapters[activeIndex] : undefined
  const prev = active ? chapters[activeIndex - 1] : undefined
  const next = active ? chapters[activeIndex + 1] : undefined

  // 스크롤: 앵커가 있으면 앵커로, 아니면 저장된 위치 or 맨 위
  useEffect(() => {
    const el = contentRef.current
    if (!el) return
    if (route.kind === 'chapter') {
      const anchor = route.anchor
      if (anchor) {
        // Suspense 로딩이 끝난 뒤 앵커로 스크롤. 앵커가 심화 섹션 내부면 그 섹션이 자체적으로 펼침.
        const tryScroll = (attempt: number) => {
          const target = document.getElementById(anchor)
          if (target) {
            target.scrollIntoView({ block: 'start', behavior: 'instant' as ScrollBehavior })
            target.classList.add('review-target-flash')
            window.setTimeout(() => target.classList.remove('review-target-flash'), 1400)
            return
          }
          if (attempt < 20) window.setTimeout(() => tryScroll(attempt + 1), 60)
        }
        window.setTimeout(() => tryScroll(0), 40)
      } else {
        const saved = scrollMemory.current[route.id]
        el.scrollTo({ top: saved ?? 0, behavior: 'instant' as ScrollBehavior })
      }
    } else {
      // 사전 페이지는 항상 맨 위에서 시작
      el.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.kind, route.kind === 'chapter' ? route.id : route.termId, route.kind === 'chapter' ? route.anchor : undefined])

  // 방문 마킹 + 챕터별 스크롤 위치 기억
  useEffect(() => {
    if (route.kind !== 'chapter') return
    const el = contentRef.current
    if (!el) return
    const chapterId = route.id

    const onScroll = () => {
      scrollMemory.current[chapterId] = el.scrollTop
      if (el.scrollHeight <= el.clientHeight) return
      if (el.scrollHeight - el.scrollTop - el.clientHeight < 8) {
        markVisited(chapterId)
      }
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [route, markVisited])

  const groups = useMemo(() => {
    const out: { name: string; items: typeof chapters }[] = []
    for (const c of chapters) {
      const g = out.find((x) => x.name === c.group)
      if (g) g.items.push(c)
      else out.push({ name: c.group, items: [c] })
    }
    return out
  }, [])

  const goto = useCallback((hash: string) => {
    const target = hash.startsWith('#') ? hash.slice(1) : hash
    if (window.location.hash.replace(/^#/, '') !== target) {
      window.history.pushState(null, '', `#${target}`)
    }
    setRoute(parseHash())
    setSidebarOpen(false)
  }, [])

  // keyboard shortcuts — 팔레트가 열려있으면 아무 것도 안 함.
  // Term 팝오버는 자체적으로 화살표/Escape 이벤트를 stopPropagation 한다.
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
      // 화살표는 챕터 뷰에서만 이전/다음
      if (route.kind !== 'chapter') return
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
  }, [goto, next, prev, paletteOpen, route.kind])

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
  // 이해도(★)의 분모는 "확인 문제가 있는 챕터"만. 저장된 id 중 진짜 quiz 챕터 것만 세서
  // legacy localStorage와 호환되면서도 quiz가 없는 챕터를 잘못 100%로 만들지 않는다.
  const understoodQuizCount = useMemo(() => {
    let n = 0
    for (const id of understood) if (quizChapterIds.has(id)) n += 1
    return n
  }, [understood])
  const understoodPct = quizChapterIds.size === 0
    ? 0
    : Math.round((understoodQuizCount / quizChapterIds.size) * 100)

  const isGlossary = route.kind === 'glossary'
  const activeId = route.kind === 'chapter' ? route.id : undefined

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
          aria-label="챕터 · 용어 검색"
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
            aria-label="챕터 · 용어 검색 열기"
          >
            <span>챕터 · 용어 검색</span>
            <span className="mono mute" style={{ fontSize: 11 }}>⌘K</span>
          </button>

          <div className="progress" aria-label={`방문 ${progressPct}% · 이해 ${understoodPct}%`}>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${progressPct}%` }} />
              <div className="progress-fill-understood" style={{ width: `${understoodPct}%` }} />
            </div>
            <div className="progress-meta">
              <span className="mono">
                방문 {visited.size} / {chapters.length} · ★ {understoodQuizCount} / {quizChapterIds.size}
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

          {/* 사전은 진행률·챕터 그룹과 분리해서 별도 진입점으로 노출 */}
          <div className="group">
            <div className="group-title">참고 자료</div>
            <button
              type="button"
              className={`nav-item ${isGlossary ? 'active' : ''}`}
              aria-current={isGlossary ? 'page' : undefined}
              onClick={() => goto('glossary')}
            >
              <span className="idx" aria-hidden="true">🕮</span>
              <span className="nav-body">
                <span className="nav-title">용어 사전</span>
                <span className="mute nav-sub">전문용어 한 곳에서 찾아보기</span>
              </span>
            </button>
          </div>
        </nav>
      </aside>

      <main
        className="content"
        ref={contentRef as React.RefObject<HTMLElement>}
        id="main"
        tabIndex={-1}
      >
        <div className="content-inner">
          <ErrorBoundary key={route.kind === 'chapter' ? route.id : `glossary-${route.termId ?? 'list'}`}>
            <Suspense
              fallback={
                <div className="card padded" aria-busy="true" aria-live="polite">
                  <div className="dim">로딩 중…</div>
                </div>
              }
            >
              {route.kind === 'chapter' && active ? (
                <ChapterIdContext.Provider value={active.id}>
                  <active.Component />
                </ChapterIdContext.Provider>
              ) : (
                <GlossaryPage activeTermId={route.kind === 'glossary' ? route.termId : undefined} />
              )}
            </Suspense>
          </ErrorBoundary>

          {route.kind === 'chapter' && (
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
          )}

          <footer className="site-footer">
            <span className="mute mono" style={{ fontSize: 11 }}>
              AI Lab · 하드웨어부터 이해하는 AI · 오픈소스 학습 자료
            </span>
          </footer>
        </div>
      </main>

      {paletteOpen && <CommandPalette onClose={() => setPaletteOpen(false)} onSelect={(hash) => goto(hash)} />}
    </div>
  )
}
