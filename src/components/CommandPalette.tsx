import { useEffect, useMemo, useRef, useState } from 'react'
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
  const [q, setQ] = useState('')
  const [idx, setIdx] = useState(0)
  const [composing, setComposing] = useState(false)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const listRef = useRef<HTMLDivElement | null>(null)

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
        // 한국어 IME 조합 중에는 Enter를 선택으로 처리하지 않는다 (composition end 이벤트가 먼저 와야 함).
        // React 이벤트의 nativeEvent.isComposing도 대비.
        if (composing || (e as unknown as { isComposing?: boolean }).isComposing) return
        e.preventDefault()
        const r = results[idx]
        if (!r) return
        onSelect(r.kind === 'chapter' ? r.chapter.id : `glossary/${r.term.id}`)
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [results, idx, onSelect, onClose, composing])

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
        onClick={(e) => e.stopPropagation()}
      >
        <input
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
          <div className="palette-summary mono mute">
            챕터 {chapterCount}개 · 용어 {termCount}개
            {chapterCount + termCount === 0 && ' — 일치 없음'}
          </div>
        )}

        <div className="palette-list" ref={listRef}>
          {results.map((r, i) => {
            const active = i === idx
            if (r.kind === 'chapter') {
              const c = r.chapter
              const originalIndex = chapters.indexOf(c)
              return (
                <button
                  key={`ch-${c.id}`}
                  type="button"
                  className={`palette-item ${active ? 'active' : ''}`}
                  onMouseEnter={() => setIdx(i)}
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
                className={`palette-item ${active ? 'active' : ''}`}
                onMouseEnter={() => setIdx(i)}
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
          {results.length === 0 && (
            <div className="palette-empty">
              일치하는 챕터·용어가 없어요. "가중치"·"weight"·"KV cache" 등 다른 표기를 시도해 보세요.
            </div>
          )}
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
