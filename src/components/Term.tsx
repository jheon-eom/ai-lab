import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { CATEGORY_LABEL, glossaryById, getChapterContext, resolveLearnRef, type GlossaryTerm } from '../glossary/data'
import { chapters } from '../chapters'
import { useChapterId } from '../glossary/ChapterContext'
import { TermMiniDiagram } from '../viz/TermMiniDiagram'

// 팝오버에 미니 흐름 그림을 노출할 용어 id 집합. 나머지 용어는 그림 없이 텍스트만 노출한다.
const TERMS_WITH_MINI_DIAGRAM = new Set(['weight', 'activation', 'training', 'inference'])

type Props = {
  id: string
  /** 본문에 표시할 텍스트(예: "가중치", "Query · Key · Value"). 생략하면 term.ko를 사용. */
  children?: ReactNode
  /** 팝오버가 아니라 인라인 밑줄만 그리고 클릭 시 사전 페이지로 이동시키고 싶을 때. */
  inlineOnly?: boolean
}

/**
 * 본문 안에서 전문용어를 감싸는 재사용 컴포넌트.
 *
 *   <Term id="weight">가중치</Term>
 *
 * 클릭/Enter/Space로 팝오버를 열고 정의·예시·챕터 맥락·자세히 보기 링크를 보여준다.
 * hover 전용 아님. 팝오버는 Escape·바깥 클릭·닫기 버튼으로 닫히고, 트리거 버튼으로 포커스가 복귀한다.
 * 팝오버가 열려 있는 동안 App의 좌우 챕터 단축키(⇐⇒)는 발동하지 않는다.
 */
export function Term({ id, children, inlineOnly = false }: Props) {
  const term = glossaryById[id]
  const chapterId = useChapterId()
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const [open, setOpen] = useState(false)
  const labelId = useId()

  const label = children ?? term?.ko ?? id

  const goToGlossary = useCallback((termId: string) => {
    window.location.hash = `glossary/${termId}`
  }, [])

  if (!term) {
    // 데이터에 없는 id — 빌드 실패로 잡히도록 개발 환경에서 눈에 띄게 표시
    return <span style={{ color: 'var(--danger)' }}>?{id}?{label}</span>
  }

  if (inlineOnly) {
    return (
      <button
        type="button"
        className="term-inline"
        onClick={() => goToGlossary(id)}
        title={term.short}
      >
        {label}
      </button>
    )
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={`term-trigger${open ? ' open' : ''}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation()
          setOpen((v) => !v)
        }}
      >
        {label}
        <span className="term-trigger-icon" aria-hidden="true">?</span>
      </button>
      {/* 트리거가 <p> 안에 있으므로 팝오버(<div>)는 body로 portal 해야 HTML 중첩 규칙을 지킨다. */}
      {open && createPortal(
        <TermPopover
          term={term}
          chapterId={chapterId}
          labelId={labelId}
          onClose={() => {
            setOpen(false)
            // 마이크로태스크 뒤에 포커스 복귀 (React가 리렌더 후)
            queueMicrotask(() => triggerRef.current?.focus())
          }}
          onOpenTerm={(nextId) => {
            setOpen(false)
            queueMicrotask(() => triggerRef.current?.focus())
            goToGlossary(nextId)
          }}
        />,
        document.body,
      )}
    </>
  )
}

type PopoverProps = {
  term: GlossaryTerm
  chapterId?: string
  labelId: string
  onClose: () => void
  onOpenTerm: (id: string) => void
}

function TermPopover({ term, chapterId, labelId, onClose, onOpenTerm }: PopoverProps) {
  const backdropRef = useRef<HTMLDivElement | null>(null)
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const chapterCtx = getChapterContext(chapterId, term.id)

  // focus trap + Escape + arrow-key 차단
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    // 첫 focusable 요소로 포커스
    const focusables = () =>
      Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])',
        ),
      )
    const first = focusables()[0]
    first?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        onClose()
        return
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        e.stopPropagation()
        return
      }
      // 챕터 좌우 단축키·⌘K 등이 팝오버 위에서 동작하지 않도록
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.stopPropagation()
        return
      }
      if (e.key === 'Tab') {
        const list = focusables()
        if (list.length === 0) return
        const idx = list.indexOf(document.activeElement as HTMLElement)
        if (e.shiftKey) {
          if (idx <= 0) {
            e.preventDefault()
            list[list.length - 1].focus()
          }
        } else {
          if (idx === list.length - 1) {
            e.preventDefault()
            list[0].focus()
          }
        }
      }
    }
    dialog.addEventListener('keydown', onKey)
    return () => dialog.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      ref={backdropRef}
      className="term-backdrop"
      onClick={(e) => {
        if (e.target === backdropRef.current) onClose()
      }}
    >
      <div
        ref={dialogRef}
        className="term-popover"
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelId}
      >
        <div className="term-head">
          <div>
            <div id={labelId} className="term-title">
              {term.ko}
              {term.en && <span className="term-en">{term.en}</span>}
            </div>
            <div className="term-cat mono">{CATEGORY_LABEL[term.category]}</div>
          </div>
          <button
            type="button"
            className="ghost term-close"
            aria-label="닫기"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        {term.role ? (
          <>
            <div className="term-role">
              <span className="mono mute term-eyebrow">역할</span>
              <div>{term.role}</div>
            </div>
            <div className="term-short term-short-secondary">
              <span className="mono mute term-eyebrow">한 줄 정의</span>
              <div>{term.short}</div>
            </div>
          </>
        ) : (
          <div className="term-short">{term.short}</div>
        )}

        {TERMS_WITH_MINI_DIAGRAM.has(term.id) && (
          <div className="term-mini-wrap">
            <TermMiniDiagram termId={term.id} />
          </div>
        )}

        {chapterCtx && (
          <div className="term-chapter-ctx">
            <span className="mono mute term-eyebrow">이 장에서는</span>
            <div>{chapterCtx}</div>
          </div>
        )}

        {term.related && term.related.length > 0 && (
          <div className="term-related">
            <span className="mono mute term-eyebrow">관련 용어</span>
            <div className="hstack" style={{ marginTop: 4 }}>
              {term.related.map((rid) => {
                const rt = glossaryById[rid]
                if (!rt) return null
                return (
                  <button
                    key={rid}
                    type="button"
                    className="chip term-related-chip"
                    onClick={() => onOpenTerm(rid)}
                  >
                    {rt.ko}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        <div className="term-actions">
          <button
            type="button"
            className="primary"
            onClick={() => onOpenTerm(term.id)}
          >
            자세히 보기 →
          </button>
          {term.learnIn && term.learnIn.length > 0 && (
            <span className="term-learnin dim">
              배우는 챕터:{' '}
              {term.learnIn.map((ref, i) => {
                const r = resolveLearnRef(ref)
                const c = chapters.find((c) => c.id === r.chapterId)
                if (!c) return null
                return (
                  <span key={`${r.chapterId}-${r.anchor ?? ''}`}>
                    {i > 0 && ', '}
                    <a
                      href={`#${r.chapterId}${r.anchor ? '::' + r.anchor : ''}`}
                      onClick={onClose}
                    >
                      {r.label ?? c.title}
                    </a>
                  </span>
                )
              })}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
