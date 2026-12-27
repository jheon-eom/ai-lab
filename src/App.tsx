import { useScrollableRegions } from './hooks/useScrollableRegions'
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { chapters, quizChapterIds } from './chapters'
import { CommandPalette } from './components/CommandPalette'
import { ErrorBoundary } from './components/ErrorBoundary'
import { HomePage } from './HomePage'
import { useProgress } from './hooks/useProgress'
import { ChapterIdContext } from './glossary/ChapterContext'
import { GlossaryPage } from './glossary/GlossaryPage'
import { SectionNav } from './components/SectionNav'
import { ChapterCheckpoint } from './components/ChapterCheckpoint'
import { ProgressReset } from './components/ProgressReset'
import { ReadingToolbar } from './components/ReadingToolbar'
import { useReadingSize } from './hooks/useReadingSize'
import VisitorCount from './components/VisitorCount'

type Route =
  | { kind: 'home' }
  | { kind: 'chapter'; id: string; anchor?: string }
  | { kind: 'glossary'; termId?: string }

function parseHash(): Route {
  const h = window.location.hash.replace(/^#/, '')
  // 빈 해시·"home"은 시작 화면. 알 수 없는 해시도 시작 화면으로 안전하게 착지시킨다.
  if (h === '' || h === 'home') return { kind: 'home' }
  if (h === 'glossary') return { kind: 'glossary' }
  if (h.startsWith('glossary/')) return { kind: 'glossary', termId: h.slice('glossary/'.length) || undefined }
  // 챕터::anchor 형식 지원
  const [chapterId, anchor] = h.split('::')
  const found = chapters.find((c) => c.id === chapterId)
  if (!found) return { kind: 'home' }
  return { kind: 'chapter', id: found.id, anchor }
}

// 모바일 사이드바가 실제로 화면 밖으로 밀려 있는지 판단하는 매체 쿼리.
// desktop(>960px)에서는 사이드바가 항상 보이므로 inert 처리하면 안 된다.
const MOBILE_QUERY = '(max-width: 960px)'

export default function App() {
  const readingSize = useReadingSize()
  const [route, setRoute] = useState<Route>(parseHash)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(MOBILE_QUERY).matches : false,
  )
  const contentRef = useRef<HTMLElement | null>(null)
  useScrollableRegions(contentRef)
  const sidebarScrollRef = useRef<HTMLDivElement | null>(null)
  const hamburgerRef = useRef<HTMLButtonElement | null>(null)
  const paletteOpenerRef = useRef<HTMLElement | null>(null)
  const openPalette = useCallback(() => {
    paletteOpenerRef.current = document.activeElement as HTMLElement | null
    setPaletteOpen(true)
  }, [])
  const closePalette = useCallback(() => {
    setPaletteOpen(false)
    requestAnimationFrame(() => paletteOpenerRef.current?.focus())
  }, [])
  const { visited, understood, lastView, markVisited, markLastView, reset: resetProgress } = useProgress()
  // 챕터별로 마지막 스크롤 위치를 기억. 사전 → 챕터로 돌아왔을 때 읽던 위치 복원용.
  // 세션 내 캐시로, useProgress가 유지하는 localStorage 값과는 별도의 빠른 조회 경로.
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

  // 모바일 여부는 CSS 미디어 쿼리와 동기화한다. inert 부여/해제 판단에 사용.
  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY)
    const onChange = () => setIsMobile(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // 모바일에서 사이드바 열면 첫 포커스 대상으로 이동, 닫히면 햄버거로 복원한다.
  const prevSidebarOpen = useRef(sidebarOpen)
  useEffect(() => {
    if (!isMobile) {
      prevSidebarOpen.current = sidebarOpen
      return
    }
    if (sidebarOpen && !prevSidebarOpen.current) {
      const el = sidebarScrollRef.current
      const first = el?.querySelector<HTMLElement>('button, a, [tabindex]:not([tabindex="-1"])')
      first?.focus()
    } else if (!sidebarOpen && prevSidebarOpen.current) {
      hamburgerRef.current?.focus()
    }
    prevSidebarOpen.current = sidebarOpen
  }, [sidebarOpen, isMobile])

  const activeIndex = route.kind === 'chapter' ? chapters.findIndex((c) => c.id === route.id) : -1
  const active = route.kind === 'chapter' ? chapters[activeIndex] : undefined

  // Sidebar groups stay open until the reader closes them. Moving to a chapter in another
  // group opens that group as well, without closing the ones already open.
  const activeGroup = active?.group
  const [openGroups, setOpenGroups] = useState<ReadonlySet<string>>(() => new Set(activeGroup ? [activeGroup] : []))
  const [lastActiveGroup, setLastActiveGroup] = useState(activeGroup)
  if (activeGroup !== lastActiveGroup) {
    setLastActiveGroup(activeGroup)
    if (activeGroup && !openGroups.has(activeGroup)) setOpenGroups(new Set(openGroups).add(activeGroup))
  }
  const toggleGroup = (name: string, open: boolean) => {
    setOpenGroups((prev) => {
      if (prev.has(name) === open) return prev
      const next = new Set(prev)
      if (open) next.add(name)
      else next.delete(name)
      return next
    })
  }
  const prev = active ? chapters[activeIndex - 1] : undefined
  const next = active ? chapters[activeIndex + 1] : undefined

  // 스크롤 effect 의존성을 정적으로 잡히도록 미리 추출한다.
  const scrollKey =
    route.kind === 'chapter' ? route.id : route.kind === 'glossary' ? route.termId : undefined
  const scrollAnchor = route.kind === 'chapter' ? route.anchor : undefined

  // 스크롤: 앵커가 있으면 앵커로, 아니면 세션 캐시 → localStorage lastView → 맨 위 순으로 복원.
  useEffect(() => {
    const el = contentRef.current
    if (!el) return
    let cancelled = false
    if (route.kind === 'chapter') {
      const anchor = route.anchor
      if (anchor) {
        // Suspense 로딩이 끝난 뒤 앵커로 스크롤. 앵커가 심화 섹션 내부면 그 섹션이 자체적으로 펼침.
        const tryScroll = (attempt: number) => {
          if (cancelled) return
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
        const cached = scrollMemory.current[route.id]
        const persisted = lastView && lastView.chapterId === route.id ? lastView.scrollTop : undefined
        const target = cached ?? persisted ?? 0
        if (target <= 0) {
          el.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
        } else {
          // Suspense 로 lazy 로드된 챕터가 아직 짧을 수 있으므로, 콘텐츠 높이가 충분히 자라거나 한도까지 반복 시도.
          const tryRestore = (attempt: number) => {
            if (cancelled) return
            const maxScrollable = el.scrollHeight - el.clientHeight
            if (maxScrollable >= target - 4 || attempt >= 20) {
              el.scrollTo({ top: Math.min(target, Math.max(0, maxScrollable)), behavior: 'instant' as ScrollBehavior })
              return
            }
            window.setTimeout(() => tryRestore(attempt + 1), 60)
          }
          window.setTimeout(() => tryRestore(0), 20)
        }
      }
    } else {
      // 사전·홈 페이지는 항상 맨 위에서 시작
      el.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    }
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.kind, scrollKey, scrollAnchor])

  // 방문 마킹 + 챕터별 스크롤 위치 기억 + 실제 마지막 열람 챕터/스크롤 저장
  useEffect(() => {
    if (route.kind !== 'chapter') return
    const el = contentRef.current
    if (!el) return
    const chapterId = route.id

    // 이 챕터에 진입하는 순간 곧바로 "마지막 열람 챕터"로 기록해 둔다.
    // (스크롤이 없어도 다음 방문에서 이어서 학습 대상이 되게 하기 위함)
    markLastView(chapterId, el.scrollTop)

    const onScroll = () => {
      scrollMemory.current[chapterId] = el.scrollTop
      markLastView(chapterId, el.scrollTop)
      if (el.scrollHeight <= el.clientHeight) return
      if (el.scrollHeight - el.scrollTop - el.clientHeight < 8) {
        markVisited(chapterId)
      }
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [route, markVisited, markLastView])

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
        if (paletteOpen) closePalette()
        else openPalette()
        return
      }
      if (paletteOpen) return
      // 모바일 사이드바가 열려있고 Esc를 누르면 사이드바를 닫는다 (포커스는 햄버거로 복원).
      if (e.key === 'Escape' && sidebarOpen) {
        e.preventDefault()
        setSidebarOpen(false)
        return
      }
      if (sidebarOpen && isMobile) {
        if (e.key === 'Tab') {
          const nodes = Array.from(sidebarScrollRef.current?.querySelectorAll<HTMLElement>('button, summary, a, input') ?? []).filter(el => el.getClientRects().length && !el.hasAttribute('disabled'))
          const first = nodes[0], last = nodes[nodes.length - 1]
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus() }
          if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus() }
        }
        return
      }
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase()
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return
      if ((e.target as HTMLElement | null)?.closest('[contenteditable="true"], [role="slider"], [role="tablist"], [role="radiogroup"]')) return
      if ((e.target as HTMLElement | null)?.closest('.hscroll-inner, [data-scroll-region]')) return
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
  }, [goto, next, prev, paletteOpen, route.kind, sidebarOpen, isMobile, openPalette, closePalette])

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
  const isHome = route.kind === 'home'
  const activeId = route.kind === 'chapter' ? route.id : undefined

  return (
    <div className={`app ${isHome ? 'is-home' : 'is-learning'} ${sidebarOpen ? 'sidebar-open' : ''}`}>
      <a className="skip-link" href="#main" hidden={paletteOpen || (isMobile && sidebarOpen)} onClick={e => { e.preventDefault(); contentRef.current?.focus() }}>본문으로 바로가기</a>
      <header className="top-bar" role="banner" inert={paletteOpen || (isMobile && sidebarOpen)}>
        <button
          type="button"
          className="hamburger"
          aria-label={sidebarOpen ? '사이드바 닫기' : '사이드바 열기'}
          aria-expanded={sidebarOpen}
          aria-controls="app-sidebar"
          ref={hamburgerRef}
          onClick={() => setSidebarOpen((v) => !v)}
        >
          <span />
          <span />
          <span />
        </button>
        <button
          type="button"
          className="top-title top-title-btn"
          aria-label="AI Lab 시작 화면으로"
          onClick={() => goto('home')}
        >
          <span className="dot" aria-hidden="true" />
          AI Lab
        </button>
        <button
          type="button"
          className="ghost search-btn"
          aria-label="챕터 · 용어 검색"
          onClick={openPalette}
        >
          <span aria-hidden="true">검색</span>
        </button>
      </header>

      {sidebarOpen && (
        <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} aria-hidden="true" />
      )}

      <div
        id="app-sidebar"
        className={`sidebar ${sidebarOpen ? 'open' : ''}`}
        ref={sidebarScrollRef}
        role={isMobile && sidebarOpen && !paletteOpen ? 'dialog' : 'complementary'}
        aria-modal={isMobile && sidebarOpen && !paletteOpen ? true : undefined}
        aria-label="챕터 목록"
        aria-hidden={isMobile && !sidebarOpen ? true : undefined}
        // 모바일에서 닫힌 사이드바는 화면 밖에 있어도 여전히 tabbable하다.
        // inert 로 포커스·클릭·스크린리더 인식을 함께 차단해 숨은 항목으로 포커스가 새지 않게 한다.
        inert={paletteOpen || (isMobile && !sidebarOpen)}
      >
        <button type="button" className="sidebar-close" onClick={() => setSidebarOpen(false)} aria-label="학습 메뉴 닫기">닫기 ×</button>
        <div className="sidebar-head">
          <div className="sidebar-brand">
            <button
              type="button"
              className={`sidebar-home-btn${isHome ? ' active' : ''}`}
              aria-label="AI Lab 시작 화면으로"
              aria-current={isHome ? 'page' : undefined}
              onClick={() => goto('home')}
            >
              <span className="dot" aria-hidden="true" />
              AI Lab
            </button>
            <span className="sub">원리 참고서</span>
          </div>
          <div className="dim sidebar-intro">
            <a href="#lab/start">← AI 개발 실습실로</a>
          </div>
          <VisitorCount />

          <div className="palette-open-control">
          <button
            type="button"
            className="ghost palette-open-btn"
            onClick={openPalette}
            aria-label="챕터 · 용어 검색 열기"
          >
            <span>챕터 · 용어 검색</span>
          </button>
          <span className="palette-shortcut mono mute" aria-hidden="true">⌘K</span>
          </div>

          <div className="progress" role="group" aria-label={`방문 ${progressPct}% · 이해 ${understoodPct}%`}>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${progressPct}%` }} />
              <div className="progress-fill-understood" style={{ width: `${understoodPct}%` }} />
            </div>
            <div className="progress-meta">
              <span>읽은 장 <strong>{visited.size} / {chapters.length}</strong></span>
              <span>이해한 장 <strong>{understoodQuizCount} / {quizChapterIds.size}</strong></span>
            </div>
            <ProgressReset onReset={() => { scrollMemory.current = {}; resetProgress() }} />
          </div>
        </div>

        <nav aria-label="챕터">
          {groups.map((g) => (
            <details className="group" key={g.name} open={openGroups.has(g.name)} onToggle={(e) => toggleGroup(g.name, e.currentTarget.open)}>
              <summary className="group-title">{g.name}<span>{g.items.length}</span></summary>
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
            </details>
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
      </div>

      <main
        className={`content${readingSize.large ? ' reading-large' : ''}`}
        ref={contentRef as React.RefObject<HTMLElement>}
        inert={paletteOpen || (isMobile && sidebarOpen)}
        id="main"
        aria-labelledby={isHome ? 'home-title' : 'page-title'}
        tabIndex={-1}
      >
        <div className="content-inner">
          {route.kind === 'chapter' && active ? <SectionNav scrollerRef={contentRef} chapterId={active.id} /> : null}
          {active && <ReadingToolbar group={active.group} large={readingSize.large} onToggle={readingSize.toggle} onHome={() => goto('home')} />}
          <ErrorBoundary
            key={
              route.kind === 'home'
                ? 'home'
                : route.kind === 'chapter'
                  ? route.id
                  : `glossary-${route.termId ?? 'list'}`
            }
          >
            <Suspense
              fallback={
                <div className="card padded" aria-busy="true" aria-live="polite">
                  <div className="dim">로딩 중…</div>
                </div>
              }
            >
              {route.kind === 'home' ? (
                <HomePage lastView={lastView} onNavigate={goto} understood={understood} />
              ) : route.kind === 'chapter' && active ? (
                <ChapterIdContext.Provider value={active.id}>
                  <active.Component />
                  {active.hasQuiz && <ChapterCheckpoint passed={understood.has(active.id)} chapterId={active.id} onNavigate={goto} />}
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
              AI Lab · 하드웨어부터 이해하는 AI · 오픈소스 학습 자료 · 문의{' '}
              <a className="site-footer-mail" href="mailto:e4033jh@gmail.com">e4033jh@gmail.com</a>
            </span>
          </footer>
        </div>
      </main>

      {paletteOpen && <CommandPalette onClose={closePalette} onSelect={(hash) => { goto(hash); paletteOpenerRef.current = contentRef.current }} />}
    </div>
  )
}
