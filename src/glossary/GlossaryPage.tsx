import { useEffect, useMemo, useState } from 'react'
import { chapters } from '../chapters'
import { ChapterHeader } from '../components/ChapterHeader'
import { FlowDiagram } from '../viz/FlowDiagram'
import {
  CATEGORY_LABEL,
  glossary,
  glossaryById,
  resolveLearnRef,
  type GlossaryCategory,
  type GlossaryTerm,
} from './data'
import { matchGlossaryTerm, normalize } from './search'

// 흐름 그림을 상세 페이지 상단에 노출할 용어 id.
const TERMS_WITH_FLOW = new Set(['weight', 'activation', 'training', 'inference'])

type Props = {
  /** '#glossary/<id>' 라우트일 때 상세 표시할 용어 id. */
  activeTermId?: string
}

const CATEGORY_ORDER: GlossaryCategory[] = ['math', 'nn', 'llm', 'applied', 'hw']

/**
 * 독립 용어 사전 페이지. 사이드바의 "용어 사전" 진입점에서 열린다.
 * URL 형식:
 *   #glossary          — 전체 목록
 *   #glossary/<termId> — 특정 용어 상세 (새로고침·직접 링크로 열어도 동작)
 */
export function GlossaryPage({ activeTermId }: Props) {
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<GlossaryCategory | 'all'>('all')

  const active = activeTermId ? glossaryById[activeTermId] : undefined

  // 상세 뷰가 열리면 페이지 상단으로 스크롤. 목록으로 돌아올 때는 이전 스크롤 위치 복원.
  const activeIdKey = active?.id
  useEffect(() => {
    if (!activeIdKey) return
    const main = document.querySelector<HTMLElement>('.content')
    main?.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [activeIdKey])

  const results = useMemo(() => {
    const query = normalize(q)
    const filtered = glossary.filter((t) => (cat === 'all' ? true : t.category === cat))
    if (!query) return filtered.slice().sort((a, b) => a.ko.localeCompare(b.ko, 'ko'))
    return filtered
      .map((t) => ({ t, m: matchGlossaryTerm(t, query) }))
      .filter((x) => x.m !== null)
      .sort((a, b) => (b.m!.score - a.m!.score) || a.t.ko.localeCompare(b.t.ko, 'ko'))
      .map((x) => x.t)
  }, [q, cat])

  if (active) return <TermDetail term={active} />

  return (
    <>
      <ChapterHeader
        eyebrow="사전"
        title="용어 사전"
        lead="본문에서 만나는 전문용어를 한 곳에 모았습니다. 검색이나 분류 필터로 찾아보고, 각 항목의 상세 페이지에서 관련 용어·학습 챕터 링크로 이어질 수 있어요."
      />

      <section className="section">
        <div className="glossary-controls">
          <input
            type="search"
            className="glossary-search"
            placeholder="용어 검색  (예: 가중치, weight, KV 캐시, softmax)"
            aria-label="용어 검색"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <div className="hstack">
            <button
              type="button"
              className={cat === 'all' ? 'primary' : ''}
              onClick={() => setCat('all')}
            >
              전체
            </button>
            {CATEGORY_ORDER.map((c) => (
              <button
                key={c}
                type="button"
                className={cat === c ? 'primary' : ''}
                onClick={() => setCat(c)}
              >
                {CATEGORY_LABEL[c]}
              </button>
            ))}
          </div>
        </div>

        <div className="glossary-meta mono mute">
          결과 {results.length}개
          {(q || cat !== 'all') && (
            <button
              type="button"
              className="ghost glossary-reset"
              onClick={() => { setQ(''); setCat('all') }}
            >
              필터 초기화
            </button>
          )}
        </div>

        {results.length === 0 ? (
          <div className="card padded glossary-empty">
            <div className="dim">일치하는 용어가 없습니다.</div>
            <div className="dim" style={{ fontSize: 12, marginTop: 6 }}>
              검색어의 오타나 다른 표기(예: "웨이트" → "가중치", "kv cache")를 시도해 보세요.
            </div>
          </div>
        ) : (
          <ul className="glossary-list" role="list">
            {results.map((t) => (
              <li key={t.id} className="glossary-item">
                <a href={`#glossary/${t.id}`} className="glossary-item-link">
                  <div className="glossary-item-head">
                    <span className="glossary-item-ko">{t.ko}</span>
                    {t.en && <span className="glossary-item-en mono">{t.en}</span>}
                    <span className="chip glossary-item-cat">{CATEGORY_LABEL[t.category]}</span>
                  </div>
                  <div className="glossary-item-short dim">{t.short}</div>
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}

function TermDetail({ term }: { term: GlossaryTerm }) {
  const [showFormula, setShowFormula] = useState(false)

  return (
    <>
      <ChapterHeader
        eyebrow={`사전 · ${CATEGORY_LABEL[term.category]}`}
        title={term.ko}
        lead={term.role ?? term.short}
      />

      <div className="hstack" style={{ marginBottom: 20 }}>
        <a href="#glossary" className="chip glossary-back">← 용어 목록</a>
        {term.en && <span className="chip mono">{term.en}</span>}
        {term.aliases?.map((a) => (
          <span key={a} className="chip">별칭: {a}</span>
        ))}
      </div>

      {term.role && (
        <section className="section">
          <h2>왜 필요한가 · 무엇을 하는가</h2>
          <p>{term.role}</p>
          {term.usedInLLM && (
            <p className="dim" style={{ marginTop: 4 }}>
              <b>LLM에서의 위치.</b> {term.usedInLLM}
            </p>
          )}
        </section>
      )}

      {TERMS_WITH_FLOW.has(term.id) && (
        <section className="section">
          <h2>문장에서 확률까지 · 전체 흐름</h2>
          <FlowDiagram />
        </section>
      )}

      {term.analogy && (
        <section className="section">
          <h2>비유와 한계</h2>
          <div className="card padded">
            <div className="mono mute term-eyebrow">비유</div>
            <p style={{ marginTop: 6 }}>{term.analogy.text}</p>
            <div className="mono mute term-eyebrow" style={{ marginTop: 12 }}>비유의 한계</div>
            <p style={{ marginTop: 6, color: 'var(--warn)' }}>{term.analogy.limits}</p>
          </div>
        </section>
      )}

      {term.learnIn && term.learnIn.length > 0 && (
        <section className="section">
          <h2>바꾸면 무엇이 달라지는가 · 실습</h2>
          <ul className="glossary-learnin">
            {term.learnIn.map((ref) => {
              const r = resolveLearnRef(ref)
              const c = chapters.find((c) => c.id === r.chapterId)
              if (!c) return null
              const href = `#${r.chapterId}${r.anchor ? '::' + r.anchor : ''}`
              return (
                <li key={`${r.chapterId}-${r.anchor ?? ''}`}>
                  <a href={href}>
                    {c.title}
                    {r.anchor && <span className="mono mute" style={{ marginLeft: 6 }}>· {r.label ?? r.anchor}</span>}
                  </a>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <section className="section">
        <h2>정확한 정의</h2>
        <p style={{ maxWidth: 780, color: 'var(--text)' }}>{term.short}</p>
        {term.example && (
          <pre className="glossary-example" style={{ marginTop: 12 }}>{term.example}</pre>
        )}
        {term.long && (
          <div
            className="glossary-long"
            style={{ marginTop: 12 }}
            dangerouslySetInnerHTML={{ __html: paragraphs(term.long) }}
          />
        )}
      </section>

      {term.misconceptions && term.misconceptions.length > 0 && (
        <section className="section">
          <h2>자주 하는 오해</h2>
          <ul className="glossary-misconceptions">
            {term.misconceptions.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
        </section>
      )}

      {term.formula && (
        <section className="section">
          <h2>수식 · 심화</h2>
          <button
            type="button"
            className="ghost"
            aria-expanded={showFormula}
            onClick={() => setShowFormula((v) => !v)}
          >
            {showFormula ? '접기' : '펼치기'} ▾
          </button>
          {showFormula && (
            <pre className="glossary-formula">{term.formula}</pre>
          )}
        </section>
      )}

      {term.related && term.related.length > 0 && (
        <section className="section">
          <h2>관련 용어</h2>
          <div className="hstack">
            {term.related.map((rid) => {
              const rt = glossaryById[rid]
              if (!rt) return null
              return (
                <a key={rid} className="chip glossary-related" href={`#glossary/${rid}`}>
                  {rt.ko}
                  {rt.en && <span className="mono mute" style={{ marginLeft: 6 }}>{rt.en}</span>}
                </a>
              )
            })}
          </div>
        </section>
      )}
    </>
  )
}

// long 텍스트의 줄바꿈을 문단으로 변환. 아주 얕은 렌더러 — html 특수문자는 이미 안전한 값들.
function paragraphs(text: string): string {
  return text
    .split(/\n{2,}/)
    .map((p) => `<p>${p.replace(/\n/g, '<br/>')}</p>`)
    .join('')
}
