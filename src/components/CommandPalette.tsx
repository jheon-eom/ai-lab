import { useCallback, useEffect, useMemo, useRef, useState, useId } from 'react'
import { chapters } from '../chapters'
import type { Chapter } from '../chapters'
import { CATEGORY_LABEL, type GlossaryTerm } from '../glossary/data'
import { searchGlossary } from '../glossary/search'

type Props = {
  onClose: () => void
  /** hash 경로를 받는다. 예: 'memory', 'glossary/weight' */
  onSelect: (hash: string) => void
}

type Result =
  | { kind: 'chapter'; chapter: Chapter; matchedOn: 'chapter' | 'keyword'; matchedText?: string; score: number }
  | { kind: 'glossary'; term: GlossaryTerm; hitOn: 'name' | 'alias' | 'definition'; hitText?: string; score: number }

// 챕터: title/subtitle/group/id 부분 일치, keywords 부분 일치
function matchChapter(c: Chapter, query: string): Result | null {
  const base = `${c.title} ${c.subtitle} ${c.group} ${c.id}`.toLowerCase()
  if (base.includes(query)) {
    const titleHit = c.title.toLowerCase().includes(query)
    return { kind: 'chapter', chapter: c, matchedOn: 'chapter', score: titleHit ? 4 : 3 }
  }
  const kw = c.keywords?.find((k) => k.toLowerCase().includes(query))
  if (kw) return { kind: 'chapter', chapter: c, matchedOn: 'keyword', matchedText: kw, score: 2.2 }
  return null
}

// Parent should conditionally mount this component (e.g. `{open && <CommandPalette .../>}`),
// so state is fresh each time it opens.
export function CommandPalette({ onClose, onSelect }: Props) {
  const listId = useId()
  const [q, setQ] = useState('')
  const [idx, setIdx] = useState(0)
  const [composing, setComposing] = useState(false)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const listRef = useRef<HTMLDivElement | null>(null)
  const paletteRef = useRef<HTMLDivElement | null>(null)
  // 팔레트가 열릴 때의 포커스 소유자. Esc/선택/외부 닫기 뒤 여기로 복귀시킨다.
  const openerRef = useRef<HTMLElement | null>(null)

  const { results, chapterCount, termCount } = useMemo(() => {
    const query = q.trim().toLowerCase()
    if (!query) {
      // 빈 검색: 모든 챕터 목록 (기본 브라우징 UX 유지)
      const chapterResults = chapters.map<Result>((c) => ({
        kind: 'chapter', chapter: c, matchedOn: 'chapter', score: 0,
      }))
      return { results: chapterResults, chapterCount: chapterResults.length, termCount: 0 }
    }

    const chapterOut: Result[] = []
    for (const c of chapters) {
      const m = matchChapter(c, query)
      if (m) chapterOut.push(m)
    }

    const termHits = searchGlossary(q)
    const termOut: Result[] = termHits.map(({ term, match }) => ({
      kind: 'glossary',
      term,
      hitOn: match.hitOn,
      hitText: match.hitText,
      score: match.score + 0.1, // 약간 높여 이름 정확 일치가 챕터 title 일치보다 앞으로 오도록 (3.1 > 3)
    }))

    // score 내림차순, 동점이면 챕터가 앞
    const combined = [...chapterOut, ...termOut]
      .sort((a, b) =>
        b.score - a.score
        || (a.kind === 'chapter' ? -1 : 1) - (b.kind === 'chapter' ? -1 : 1),
      )

    return {
      results: combined,
      chapterCount: chapterOut.length,
      termCount: termOut.length,
    }
  }, [q])

  useEffect(() => {
    openerRef.current = (document.activeElement as HTMLElement | null) ?? null
    const raf = requestAnimationFrame(() => inputRef.current?.focus())
    return () => {
      cancelAnimationFrame(raf)
      // 언마운트 시 열기 이전 요소로 포커스 복원. 다른 곳으로 이동한 경우엔 그대로 둔다.
      const opener = openerRef.current
      const active = document.activeElement as HTMLElement | null
      if (opener && (active === document.body || active?.closest('.palette'))) {
        try { opener.focus() } catch { /* ignore */ }
      }
    }
  }, [])

  const activate = useCallback(
    (target: Result | undefined) => {
      if (!target) return
      onSelect(target.kind === 'chapter' ? target.chapter.id : `glossary/${target.term.id}`)
      onClose()
    },
    [onSelect, onClose],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        inputRef.current?.focus()
        setIdx((i) => (results.length ? (i + 1) % results.length : 0))
        return
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        inputRef.current?.focus()
        setIdx((i) => (results.length ? (i - 1 + results.length) % results.length : 0))
        return
      }
      if (e.key === 'Enter') {
        // 한국어 IME 조합 중에는 Enter를 선택으로 처리하지 않는다.
        if (composing || (e as unknown as { isComposing?: boolean }).isComposing) return
        // 결과 버튼에 이미 포커스가 있으면 브라우저 기본 activation(button click)에 위임한다.
        // 그래야 Tab으로 이동한 결과와 Enter로 선택되는 결과가 일치한다.
        const active = document.activeElement as HTMLElement | null
        if (active?.tagName === 'BUTTON') return
        // 입력창 또는 팔레트 바깥 요소에 포커스가 있으면 idx로 선택.
        e.preventDefault()
        activate(results[idx])
        return
      }
      if (e.key === 'Tab') {
        // 포커스가 팔레트 바깥으로 새어 나가지 않게 트랩.
        const root = paletteRef.current
        if (!root) return
        const focusable = root.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        )
        if (focusable.length === 0) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        const active = document.activeElement as HTMLElement | null
        if (e.shiftKey && (active === first || !root.contains(active))) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && active === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [results, idx, onClose, composing, activate])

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
        aria-label="챕터 · 용어 검색"
        ref={paletteRef}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="palette-heading"><span>무엇이 궁금한가요?</span><button type="button" className="palette-close" aria-label="검색 닫기" onClick={onClose}>닫기 ×</button></div>
        <input
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={results.length > 0}
          aria-controls={listId}
          aria-activedescendant={results[idx] ? `${listId}-${idx}` : undefined}
          ref={inputRef}
          className="palette-input"
          placeholder="챕터·용어 검색…  (예: 가중치, KV 캐시, RoPE, softmax)"
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setIdx(0)
          }}
          onCompositionStart={() => setComposing(true)}
          onCompositionEnd={() => setComposing(false)}
          onKeyDown={(e) => {
            // 입력 내부에서 IME 조합 중 Enter가 전역 핸들러까지 가지 않도록 완충
            if (e.key === 'Enter' && (composing || e.nativeEvent.isComposing)) {
              e.stopPropagation()
            }
          }}
          aria-label="검색어"
        />

        {q.trim() && (
          <div className="palette-summary mono mute" role="status">
            챕터 {chapterCount}개 · 용어 {termCount}개
            {chapterCount + termCount === 0 && ' — 일치 없음'}
          </div>
        )}

        <div className="palette-list" hidden={results.length === 0} ref={listRef} id={listId} role="listbox" aria-label="검색 결과">
          {results.map((r, i) => {
            const active = i === idx
            if (r.kind === 'chapter') {
              const c = r.chapter
              const originalIndex = chapters.indexOf(c)
              return (
                <button
                  key={`ch-${c.id}`}
                  type="button"
                  role="option"
                  id={`${listId}-${i}`}
                  aria-selected={active}
                  tabIndex={active ? 0 : -1}
                  className={`palette-item ${active ? 'active' : ''}`}
                  onMouseEnter={() => setIdx(i)}
                  onFocus={() => setIdx(i)}
                  onClick={() => { onSelect(c.id); onClose() }}
                >
                  <span className="mono mute palette-idx">{String(originalIndex).padStart(2, '0')}</span>
                  <span className="palette-body">
                    <span className="palette-title">
                      <span className="palette-kind chip">챕터</span>
                      {c.title}
                      {r.matchedOn === 'keyword' && r.matchedText && (
                        <span className="chip palette-hit">키워드: {r.matchedText}</span>
                      )}
                    </span>
                    <span className="palette-sub">{c.group} · {c.subtitle}</span>
                  </span>
                </button>
              )
            }
            const t = r.term
            return (
              <button
                key={`gl-${t.id}`}
                type="button"
                role="option"
                id={`${listId}-${i}`}
                aria-selected={active}
                tabIndex={active ? 0 : -1}
                className={`palette-item ${active ? 'active' : ''}`}
                onMouseEnter={() => setIdx(i)}
                onFocus={() => setIdx(i)}
                onClick={() => { onSelect(`glossary/${t.id}`); onClose() }}
              >
                <span className="mono mute palette-idx">🕮</span>
                <span className="palette-body">
                  <span className="palette-title">
                    <span className="palette-kind chip accent">용어</span>
                    {t.ko}
                    {t.en && <span className="mono mute palette-en">{t.en}</span>}
                    {r.hitOn === 'alias' && r.hitText && (
                      <span className="chip palette-hit">별칭: {r.hitText}</span>
                    )}
                    {r.hitOn === 'definition' && (
                      <span className="chip palette-hit">본문 정의 매칭</span>
                    )}
                  </span>
                  <span className="palette-sub">
                    {CATEGORY_LABEL[t.category]} · {t.short}
                  </span>
                </span>
              </button>
            )
          })}
        </div>
        {results.length === 0 && (
          <div className="palette-empty" role="status">
            일치하는 챕터·용어가 없어요. "가중치"·"weight"·"KV cache" 등 다른 표기를 시도해 보세요.
          </div>
        )}
        <div className="palette-hint">
          <span className="chip">↑↓ 이동</span>
          <span className="chip">Enter 선택</span>
          <span className="chip">Esc 닫기</span>
        </div>
      </div>
    </div>
  )
}
