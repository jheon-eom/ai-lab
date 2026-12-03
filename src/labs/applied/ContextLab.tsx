import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  contextQueries,
  contextQueriesById,
  docs,
  docsById,
  scenarioLabel,
  usersById,
} from './fixtures'
import {
  packWithinBudget,
  resolveCitations,
  runKeywordSearch,
  tokenizeResponse,
} from './engine'
import { ComputedBadge, EvidenceCard, PrewrittenBadge } from './components'
import type { CitationStatus } from './engine'
import type { DemoUser } from './types'

/**
 * C3 · ContextLab
 *
 * 6 시나리오(success · miss · conflict · wrong-claim · permission-block · budget-overflow)를
 * 학습자가 눌러 다음 흐름을 재생한다:
 *   1) 키워드 검색 (실제 계산) — restricted 문서는 사전 필터로 제외 배너.
 *   2) 문서 선택 · 문자 예산 조정 (실제 계산) — 예산 초과는 excluded로 명시.
 *   3) 사전 작성 응답 렌더 (사전 작성 예시) — 인용 마커를 클릭 가능한 chip으로 렌더.
 *   4) 인용 grounding 판정 (실제 계산) — grounded · not-selected · missing-span · permission-blocked.
 *   5) 인용 클릭 시 해당 EvidenceCard로 스크롤 & 스팬 하이라이트.
 *
 * 자유 편집 프롬프트는 다루지 않는다(명세 §4 C3). 검색은 키워드 부분 문자열 매칭이며 임베딩 유사도가 아니다.
 */

const DEFAULT_BUDGET = 800
const BUDGET_MIN = 200
const BUDGET_MAX = 1400
const BUDGET_STEP = 100
const HIGHLIGHT_MS = 1600

const DOC_COLORS = ['#00ffb0', '#b8b2fc', '#f2af55', '#fda581', '#88c1fe', '#bbaffd', '#ff9fa9']
function docColor(docId: string): string {
  let hash = 0
  for (let i = 0; i < docId.length; i++) hash = (hash * 31 + docId.charCodeAt(i)) >>> 0
  return DOC_COLORS[hash % DOC_COLORS.length]
}

type UserId = keyof typeof usersById

function anchorIdFor(docId: string) {
  return `context-evidence-${docId}`
}

function citationStatusLabel(status: CitationStatus): { text: string; tone: 'ok' | 'warn' | 'fail' | 'mute' } {
  switch (status) {
    case 'grounded':
      return { text: '인용 연결 확인', tone: 'ok' }
    case 'not-selected':
      return { text: '선택 안 됨', tone: 'warn' }
    case 'missing-span':
      return { text: '원문에 없음', tone: 'fail' }
    case 'permission-blocked':
      return { text: '권한 차단', tone: 'fail' }
    case 'unknown-doc':
      return { text: '알 수 없는 문서', tone: 'fail' }
    default:
      return { text: '알 수 없음', tone: 'mute' }
  }
}

export function ContextLab() {
  const [queryId, setQueryId] = useState<string>(contextQueries[0].id)
  const [userId, setUserId] = useState<UserId>('alice-viewer')
  const [selectedDocIds, setSelectedDocIds] = useState<Set<string>>(new Set())
  const [budget, setBudget] = useState<number>(DEFAULT_BUDGET)
  const [highlight, setHighlight] = useState<{ docId: string; span?: string } | null>(null)
  const [focusedDocId, setFocusedDocId] = useState<string | null>(null)

  const query = contextQueriesById[queryId]
  const user: DemoUser = usersById[userId]

  // 시나리오/사용자 전환은 파생 상태가 아니라 이벤트 핸들러에서 명시적으로 초기화한다.
  const changeQuery = useCallback((id: string) => {
    setQueryId(id)
    setSelectedDocIds(new Set())
    setBudget(DEFAULT_BUDGET)
    setHighlight(null)
    setFocusedDocId(null)
  }, [])
  const changeUser = useCallback((id: UserId) => {
    setUserId(id)
    setSelectedDocIds(new Set())
    setBudget(DEFAULT_BUDGET)
    setHighlight(null)
    setFocusedDocId(null)
  }, [])

  // 하이라이트는 잠깐 남았다가 자동 해제(색은 CSS 트랜지션).
  useEffect(() => {
    if (!highlight) return
    const t = window.setTimeout(() => setHighlight(null), HIGHLIGHT_MS)
    return () => window.clearTimeout(t)
  }, [highlight])

  const search = useMemo(
    () => runKeywordSearch(query.keywords, docs, user),
    [query, user],
  )

  const selectedDocIdList = useMemo(
    () => search.hits.map((h) => h.docId).filter((id) => selectedDocIds.has(id)),
    [search, selectedDocIds],
  )

  const pack = useMemo(
    () => packWithinBudget(selectedDocIdList, budget, docsById),
    [selectedDocIdList, budget],
  )

  const packedIncludedIds = useMemo(() => pack.included.map((i) => i.docId), [pack])

  const citations = useMemo(
    () =>
      resolveCitations(
        query.prewrittenResponse,
        packedIncludedIds,
        docsById,
        search.blockedByPermission,
      ),
    [query, packedIncludedIds, search],
  )

  const responseTokens = useMemo(() => tokenizeResponse(query.prewrittenResponse), [query])

  const toggleDoc = useCallback((docId: string) => {
    setSelectedDocIds((prev) => {
      const next = new Set(prev)
      if (next.has(docId)) next.delete(docId)
      else next.add(docId)
      return next
    })
  }, [])

  const selectAllHits = useCallback(() => {
    setSelectedDocIds(new Set(search.hits.map((h) => h.docId)))
  }, [search])

  const clearSelection = useCallback(() => {
    setSelectedDocIds(new Set())
  }, [])

  const jumpToCitation = useCallback((docId: string, span?: string) => {
    const el = document.getElementById(anchorIdFor(docId))
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    setHighlight({ docId, span })
    setFocusedDocId(docId)
  }, [])

  const focusDoc = useCallback((docId: string, opts: { scroll?: boolean } = {}) => {
    setFocusedDocId((prev) => (prev === docId ? null : docId))
    setHighlight({ docId })
    if (opts.scroll) {
      const el = document.getElementById(anchorIdFor(docId))
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  }, [])

  const clearFocus = useCallback(() => {
    setFocusedDocId(null)
    setHighlight(null)
  }, [])

  // UI 렌더 순서: 시나리오 → 사용자·예산 → 3열(검색·선택·응답) → EvidenceCard 목록
  const budgetPct = Math.min(100, Math.round((pack.usedChars / Math.max(1, budget)) * 100))
  const budgetBarTone = pack.overBudget ? 'over' : budgetPct > 80 ? 'warn' : 'ok'

  return (
    <div className="context-lab">
      {/* 1 · 시나리오 선택 */}
      <div className="context-scenario-row" role="radiogroup" aria-label="검색 시나리오">
        {contextQueries.map((q) => {
          const active = q.id === queryId
          return (
            <button
              key={q.id}
              type="button"
              role="radio"
              aria-checked={active}
              className={`context-scenario-chip${active ? ' active' : ''}`}
              onClick={() => changeQuery(q.id)}
            >
              <span className="context-scenario-chip-kind">{scenarioLabel[q.scenario]}</span>
              <span className="context-scenario-chip-text">{q.userInput}</span>
            </button>
          )
        })}
      </div>

      {/* 2 · 사용자 & 예산 · 시나리오 노트 */}
      <div className="context-meta-row">
        <div className="context-meta-controls">
          <label className="hstack" style={{ gap: 8 }}>
            <span className="mono mute" style={{ fontSize: 11 }}>가상 사용자</span>
            <select
              aria-label="가상 사용자 선택"
              value={userId}
              onChange={(e) => changeUser(e.target.value as UserId)}
            >
              {Object.values(usersById).map((u) => (
                <option key={u.id} value={u.id}>
                  {u.displayName} · {u.role}
                </option>
              ))}
            </select>
          </label>
          <label className="hstack" style={{ gap: 8 }}>
            <span className="mono mute" style={{ fontSize: 11 }}>문자 예산</span>
            <input
              type="range"
              min={BUDGET_MIN}
              max={BUDGET_MAX}
              step={BUDGET_STEP}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              aria-label="입력 문자 예산"
            />
            <span className="mono" style={{ fontSize: 11 }}>{budget}자</span>
          </label>
          <button type="button" className="ghost" onClick={clearSelection}>
            선택 초기화
          </button>
        </div>
        <div className="context-scenario-note dim">
          <b>이 시나리오:</b> {query.scenarioNote}
        </div>
      </div>

      {/* 3 · 3열 그리드 */}
      <div className="context-grid">
        {/* 3a · 검색 결과 */}
        <section className="context-panel" aria-labelledby="context-search-title">
          <div className="context-panel-head">
            <div className="context-panel-title" id="context-search-title">
              키워드 검색 결과
            </div>
            <ComputedBadge ariaLabel="검색 스코어는 실제 코드로 계산" />
          </div>
          <div className="context-panel-hint">
            부분 문자열 매칭 · 키워드 {query.keywords.length}개 · 임베딩 유사도가 아닙니다.
          </div>

          {search.blockedByPermission.length > 0 ? (
            <div className="context-blocked-banner" role="note">
              <b>학습용 관찰 화면</b> · 권한 필터로 제외된 문서 {search.blockedByPermission.length}개.
              차단 과정을 설명하려고 아래에 가상 문서의 제목과 ID를 표시합니다. 실제 서비스에서는 문서의 존재·제목·개수도 공개 권한을 확인해야 합니다.
              <ul className="context-blocked-list">
                {search.blockedByPermission.map((b) => (
                  <li key={b.docId}>
                    <span className="mono mute">{b.docId}</span> — {b.title}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {search.hits.length === 0 ? (
            <div className="context-empty-hits dim">
              키워드에 매칭되는 문서가 없습니다. 이 상태에서 응답이 자료 없이 답을 지어내면 잘못된 grounding으로 이어집니다.
            </div>
          ) : (
            <ul className="context-hit-list">
              {search.hits.map((hit) => {
                const doc = docsById[hit.docId]
                const isSelected = selectedDocIds.has(hit.docId)
                return (
                  <li
                    key={hit.docId}
                    className={`context-hit${isSelected ? ' selected' : ''} context-hit-status-${doc.status}`}
                  >
                    <label className="context-hit-check">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleDoc(hit.docId)}
                        aria-label={`${doc.title} 선택`}
                      />
                    </label>
                    <div className="context-hit-body">
                      <div className="context-hit-title">
                        <span className="mono mute">{hit.docId}</span>
                        <span>{doc.title}</span>
                      </div>
                      <div className="context-hit-meta mono mute">
                        점수 {hit.score} · v{doc.version} · {doc.updatedAt} · {doc.charBudget}자
                      </div>
                      <div className="context-hit-snippet">{hit.snippet}</div>
                      <div className="context-hit-keywords mono mute">
                        매칭 키워드: {hit.matchedKeywords.join(', ')}
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}

          {search.hits.length > 0 ? (
            <div className="hstack">
              <button type="button" className="ghost" onClick={selectAllHits}>
                검색된 문서 전부 선택
              </button>
              <span className="dim" style={{ fontSize: 11 }}>
                unrelated 뱃지가 붙은 문서는 검색 점수와 무관하게 근거로 부적합할 수 있습니다.
              </span>
            </div>
          ) : null}
        </section>

        {/* 3b · 예산 & 선택 */}
        <section className="context-panel" aria-labelledby="context-budget-title">
          <div className="context-panel-head">
            <div className="context-panel-title" id="context-budget-title">
              선택 · 문자 예산
            </div>
            <ComputedBadge ariaLabel="예산 계산과 제외 결정은 실제 코드" />
          </div>
          <div className="context-panel-hint">
            학습자가 선택한 순서대로 문자 수를 누적합니다. 예산 초과분은 자동으로 잘라내지 않고 아래 excluded 목록으로 표시합니다.
          </div>

          {/* 예산 막대: 문서별 블록 (안쪽) + 예산 밖 대기 영역 */}
          <div className={`context-budget-lane context-budget-${budgetBarTone}`}>
            <div className="context-budget-inside" role="group" aria-label="예산 안 문서 블록">
              {pack.included.map((seg) => {
                const w = Math.max(2, (seg.chars / Math.max(1, budget)) * 100)
                const doc = docsById[seg.docId]
                const color = docColor(seg.docId)
                const isFocus = focusedDocId === seg.docId
                return (
                  <button
                    key={seg.docId}
                    type="button"
                    className={`context-budget-seg${isFocus ? ' focus' : ''}`}
                    style={{ width: `${w}%`, backgroundColor: color }}
                    onClick={() => focusDoc(seg.docId, { scroll: true })}
                    aria-label={`${doc?.title ?? seg.docId} · ${seg.chars}자 · 클릭 시 근거 카드로`}
                    title={`${doc?.title ?? seg.docId} · ${seg.chars}자`}
                  />
                )
              })}
              {pack.usedChars < budget && pack.included.length > 0 && (
                <div className="context-budget-empty" aria-hidden="true">
                  <span>여유 {budget - pack.usedChars}자</span>
                </div>
              )}
              {pack.included.length === 0 && (
                <div className="context-budget-empty" aria-hidden="true">
                  <span>문서를 선택해 예산을 채우세요</span>
                </div>
              )}
            </div>
            {pack.excluded.length > 0 && (
              <div className="context-budget-outside" role="group" aria-label="예산 밖 대기 문서">
                <span className="mono mute context-budget-outside-tag">예산 밖</span>
                {pack.excluded.map((seg) => {
                  const color = docColor(seg.docId)
                  const doc = docsById[seg.docId]
                  const isFocus = focusedDocId === seg.docId
                  const w = Math.min(48, Math.max(18, Math.round((seg.chars / Math.max(1, budget)) * 60)))
                  return (
                    <button
                      key={seg.docId}
                      type="button"
                        className={`context-budget-seg outside${isFocus ? ' focus' : ''}`}
                      style={{ width: w, borderColor: color, backgroundColor: color + '22' }}
                      onClick={() => focusDoc(seg.docId, { scroll: true })}
                      aria-label={`${doc?.title ?? seg.docId} · ${seg.chars}자 · 예산 초과로 대기`}
                      title={`${doc?.title ?? seg.docId} · ${seg.chars}자 (예산 밖)`}
                    />
                  )
                })}
              </div>
            )}
          </div>
          <div className="mono context-budget-numbers">
            {pack.usedChars} / {budget}자 사용 ({budgetPct}%)
            {pack.overBudget ? ' · 초과' : ''}
            {focusedDocId && (
              <button
                type="button"
                className="ghost"
                style={{ marginLeft: 8, fontSize: 11, padding: '1px 6px' }}
                onClick={clearFocus}
              >
                포커스 해제
              </button>
            )}
          </div>

          <div className="context-select-block">
            <div className="mono mute" style={{ fontSize: 11 }}>포함된 문서 (클릭 = 근거로 이동)</div>
            {pack.included.length === 0 ? (
              <div className="dim" style={{ fontSize: 12 }}>선택된 문서가 없습니다.</div>
            ) : (
              <ul className="context-included-list">
                {pack.included.map((i) => {
                  const isFocus = focusedDocId === i.docId
                  const color = docColor(i.docId)
                  return (
                    <li key={i.docId}>
                      <button
                        type="button"
                        className={`context-doc-row${isFocus ? ' focus' : ''}`}
                        onClick={() => focusDoc(i.docId, { scroll: true })}
                      >
                        <span
                          className="context-doc-swatch"
                          style={{ backgroundColor: color }}
                          aria-hidden="true"
                        />
                        <span className="mono mute">{i.docId}</span>
                        <span className="mono" style={{ marginLeft: 'auto' }}>{i.chars}자</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          {pack.excluded.length > 0 ? (
            <div className="context-excluded-block" role="note">
              <div className="mono" style={{ fontSize: 11 }}>예산 초과로 밀려남 · {pack.excluded.length}개</div>
              <ul className="context-excluded-list">
                {pack.excluded.map((e) => {
                  const isFocus = focusedDocId === e.docId
                  const color = docColor(e.docId)
                  return (
                    <li key={e.docId}>
                      <button
                        type="button"
                        className={`context-doc-row${isFocus ? ' focus' : ''}`}
                        onClick={() => focusDoc(e.docId, { scroll: true })}
                      >
                        <span
                          className="context-doc-swatch"
                          style={{ backgroundColor: color, opacity: 0.4 }}
                          aria-hidden="true"
                        />
                        <span className="mono mute">{e.docId}</span>
                        <span className="mono" style={{ marginLeft: 'auto' }}>{e.chars}자</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
              <div className="dim" style={{ fontSize: 11 }}>
                예산을 늘리거나 우선순위 낮은 다른 문서를 빼면 이 문서가 예산 안으로 들어옵니다.
                답변에서 이 문서를 인용하는 마커는 <b>선택 안 됨</b>으로 뜹니다.
              </div>
            </div>
          ) : null}
        </section>

        {/* 3c · 사전 작성 응답 + grounding */}
        <section className="context-panel" aria-labelledby="context-response-title">
          <div className="context-panel-head">
            <div className="context-panel-title" id="context-response-title">
              사전 작성 응답 · 인용 연결 검사
            </div>
            <div className="hstack">
              <PrewrittenBadge ariaLabel="응답 본문은 사전 작성 예시" />
              <ComputedBadge ariaLabel="인용 연결 검사는 실제 코드" />
            </div>
          </div>
          <div className="context-panel-hint">
            응답은 사전 작성 예시입니다. 코드는 문서 포함 여부와 인용 구절의 존재만 확인합니다.
            구절 없는 문서 인용은 연결만 확인하며, 주장을 실제로 뒷받침하는지와 최신성은 별도로 읽고 판단해야 합니다.
          </div>

          <div className="context-response-body">
            {responseTokens.map((tok, i) => {
              if (tok.kind === 'text') {
                return (
                  <span key={i} className="context-response-text">
                    {tok.text}
                  </span>
                )
              }
              const cite = citations.find((c) => c.raw === tok.raw && c.docId === tok.docId && c.span === tok.span)
              const status = cite?.status ?? 'unknown-doc'
              const { text, tone } = citationStatusLabel(status)
              const doc = docsById[tok.docId]
              const shortSpan = tok.span ? `#${tok.span.length > 14 ? tok.span.slice(0, 14) + '…' : tok.span}` : ''
              const isFocused = focusedDocId === tok.docId
              const isDimmed = focusedDocId !== null && !isFocused
              return (
                <button
                  key={i}
                  type="button"
                  className={`context-citation context-citation-${tone}${isFocused ? ' focused' : ''}${isDimmed ? ' dimmed' : ''}`}
                  onClick={() => jumpToCitation(tok.docId, tok.span)}
                  aria-label={`인용 ${doc?.title ?? tok.docId} · ${text}`}
                  title={`${doc?.title ?? tok.docId} · ${text}`}
                  style={{ ['--doc-color' as string]: docColor(tok.docId) }}
                >
                  <span className="mono">{tok.docId}{shortSpan}</span>
                  <span className="context-citation-status">{text}</span>
                </button>
              )
            })}
          </div>

          <div className="dim" style={{ fontSize: 12 }}>
            <b>학습 포인트.</b> {query.responseNote}
          </div>
        </section>
      </div>

      {/* 4 · 문서 카드 목록 (인용 스크롤 타겟) */}
      <div className="context-evidence-strip">
        <div className="mono mute" style={{ fontSize: 11 }}>
          학습용 문서 카드 · 인용을 누르면 해당 카드로 이동하고 원문 구절이 잠깐 강조됩니다.
          제한 문서의 제목·출처·버전은 차단 과정을 관찰하기 위한 가상 정보이며, 실제 사용자에게 보여줄 범위를 뜻하지 않습니다.
        </div>
        <div className="context-evidence-grid">
          {docs.map((doc) => {
            const isSelected = selectedDocIds.has(doc.id)
            const isIncluded = packedIncludedIds.includes(doc.id)
            const isBlocked = search.blockedByPermission.some((b) => b.docId === doc.id)
            const isHit = search.hits.some((h) => h.docId === doc.id)
            const highlightSpan = highlight?.docId === doc.id ? highlight.span : undefined
            const highlighted = highlight?.docId === doc.id
            const isFocused = focusedDocId === doc.id
            const isFadedByFocus = focusedDocId !== null && !isFocused
            return (
              <div
                key={doc.id}
                className={`context-evidence-slot${highlighted ? ' highlighted' : ''}${isBlocked ? ' blocked' : ''}${!isHit && !isBlocked ? ' inert' : ''}${isSelected && !isIncluded ? ' selected-but-over' : ''}${isFocused ? ' focused' : ''}${isFadedByFocus ? ' faded' : ''}`}
                style={{ ['--doc-color' as string]: docColor(doc.id) }}
              >
                <div className="context-evidence-tags mono mute">
                  {isBlocked ? '권한 차단' : null}
                  {!isBlocked && !isHit ? '검색 미매칭' : null}
                  {isIncluded ? '예산에 포함' : null}
                  {isSelected && !isIncluded ? '선택했지만 예산 초과' : null}
                </div>
                <EvidenceCard
                  doc={doc}
                  expanded={!isBlocked}
                  bodyOverride={isBlocked ? '권한 필터로 본문 노출 불가 (viewer 그룹 밖).' : undefined}
                  highlightSpan={highlightSpan}
                  anchorId={anchorIdFor(doc.id)}
                />
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
