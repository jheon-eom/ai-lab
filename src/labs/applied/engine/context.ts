import type { DemoDoc, DemoUser } from '../types'

/**
 * C3 · ContextLab 순수 엔진.
 *
 * 명세 §4 C3 · §10 순수 로직 테스트 요구:
 *   - 검색 단계는 키워드 기반. 임베딩이 아니라는 사실을 UI가 명시.
 *   - 제한 문서는 검색 결과에 요약도 노출하지 않는다(사전 필터).
 *   - 예산 초과 시 자동으로 조용히 잘라내지 않고 제외 대상을 표시.
 *   - 인용은 실제 근거 구절과 연결. 원문에 없는 인용은 grounding 실패로 노출.
 *
 * 모든 함수는 순수하며, DOM/네트워크에 의존하지 않는다.
 */

// ── 검색 ─────────────────────────────────────────────────
export interface RetrievalHit {
  docId: string
  score: number
  matchedKeywords: string[]
  /** 매칭된 키워드가 처음 등장하는 곳 주변 ~80자. 매칭이 없으면 문서 시작부. */
  snippet: string
}

export interface RetrievalResult {
  /** score > 0 인 문서만, 내림차순. score 동률이면 문서 순서 유지. */
  hits: RetrievalHit[]
  /** 검색 전에 권한으로 제외된 문서 목록. UI가 "권한 필터로 제외됨" 배너에 사용. */
  blockedByPermission: { docId: string; title: string }[]
  /** unrelated 등 검색은 되지만 사용자에게 낮은 신호로 보여줄 문서. */
  unrelatedIncluded: string[]
}

/**
 * 키워드 부분 문자열 매칭 (대소문자 무시, 유니코드 원문 그대로).
 * 각 키워드가 문서 제목/본문에 등장하면 +1점. 여러 번 등장해도 1점(개념 노이즈 방지).
 * restricted 문서는 사용자 groups에 없으면 아예 hits/unrelated에 넣지 않고 blockedByPermission으로만 반환.
 */
export function runKeywordSearch(
  keywords: string[],
  docs: DemoDoc[],
  user: DemoUser,
): RetrievalResult {
  const normalizedKeywords = keywords
    .map((k) => k.trim().toLowerCase())
    .filter((k) => k.length > 0)

  const hits: RetrievalHit[] = []
  const blockedByPermission: { docId: string; title: string }[] = []
  const unrelatedIncluded: string[] = []

  for (const doc of docs) {
    const hasPermission = user.groups.includes(doc.accessGroup)
    if (!hasPermission) {
      blockedByPermission.push({ docId: doc.id, title: doc.title })
      continue
    }

    const haystack = `${doc.title}\n${doc.body}`.toLowerCase()
    const matchedKeywords: string[] = []
    let firstMatchAt = -1
    for (const kw of normalizedKeywords) {
      const idx = haystack.indexOf(kw)
      if (idx >= 0) {
        matchedKeywords.push(kw)
        if (firstMatchAt < 0 || idx < firstMatchAt) firstMatchAt = idx
      }
    }
    if (matchedKeywords.length === 0) continue

    const anchor = firstMatchAt < doc.title.length + 1 ? 0 : firstMatchAt - doc.title.length - 1
    const rawBody = doc.body
    const start = Math.max(0, anchor - 20)
    const end = Math.min(rawBody.length, start + 100)
    const snippet =
      (start > 0 ? '… ' : '') +
      rawBody.slice(start, end).replace(/\s+/g, ' ').trim() +
      (end < rawBody.length ? ' …' : '')

    hits.push({
      docId: doc.id,
      score: matchedKeywords.length,
      matchedKeywords,
      snippet: snippet || rawBody.slice(0, 80),
    })

    if (doc.status === 'unrelated') unrelatedIncluded.push(doc.id)
  }

  hits.sort((a, b) => b.score - a.score)
  return { hits, blockedByPermission, unrelatedIncluded }
}

// ── 예산 패킹 ────────────────────────────────────────────
export interface BudgetInclusion {
  docId: string
  chars: number
}

export interface BudgetExclusion {
  docId: string
  chars: number
  reason: 'over-budget'
}

export interface BudgetPack {
  included: BudgetInclusion[]
  excluded: BudgetExclusion[]
  usedChars: number
  budgetChars: number
  /** 초과 여부. 하나라도 excluded가 있으면 true. */
  overBudget: boolean
}

/**
 * 학습자가 선택한 문서 id 순서대로 charBudget을 누적하고, 예산을 넘기는 순간부터 excluded로 표시한다.
 * "자동으로 조용히 잘라내지 말라"는 명세 요구에 따라, 후보를 재정렬하지 않고 순서를 그대로 존중한다.
 */
export function packWithinBudget(
  candidateDocIds: string[],
  budgetChars: number,
  docsById: Record<string, DemoDoc>,
): BudgetPack {
  const included: BudgetInclusion[] = []
  const excluded: BudgetExclusion[] = []
  let usedChars = 0

  for (const id of candidateDocIds) {
    const doc = docsById[id]
    if (!doc) continue
    if (usedChars + doc.charBudget <= budgetChars) {
      included.push({ docId: id, chars: doc.charBudget })
      usedChars += doc.charBudget
    } else {
      excluded.push({ docId: id, chars: doc.charBudget, reason: 'over-budget' })
    }
  }

  return {
    included,
    excluded,
    usedChars,
    budgetChars,
    overBudget: excluded.length > 0,
  }
}

// ── 인용 해석 ────────────────────────────────────────────
export type CitationStatus =
  | 'grounded'          // 문서 존재 + 선택됨 + (스팬 없거나) 스팬이 본문에 있음
  | 'missing-span'      // 문서는 선택됐지만 스팬이 본문에 없음
  | 'not-selected'      // 문서는 있지만 학습자가 선택 안 함
  | 'unknown-doc'       // fixtures에 없는 문서 id
  | 'permission-blocked'// 문서가 restricted라 사용자에게 노출 불가

export interface CitationRef {
  /** 원본 마커 문자열. 예: "[[doc-id#span text]]". */
  raw: string
  docId: string
  span?: string
  status: CitationStatus
}

const CITATION_RE = /\[\[([^\]#]+)(?:#([^\]]+))?\]\]/g

/**
 * 사전 작성 응답 텍스트에서 인용 마커를 모두 추출해 상태를 판정한다.
 * `blockedByPermission`을 넘겨주면 restricted 문서 인용을 별도 상태로 표시한다.
 */
export function resolveCitations(
  text: string,
  selectedDocIds: string[],
  docsById: Record<string, DemoDoc>,
  blockedByPermission: { docId: string }[] = [],
): CitationRef[] {
  const selectedSet = new Set(selectedDocIds)
  const blockedSet = new Set(blockedByPermission.map((b) => b.docId))
  const refs: CitationRef[] = []
  const matches = text.matchAll(CITATION_RE)
  for (const m of matches) {
    const [raw, docId, span] = m
    const doc = docsById[docId]
    if (!doc) {
      refs.push({ raw, docId, span, status: 'unknown-doc' })
      continue
    }
    if (blockedSet.has(docId)) {
      refs.push({ raw, docId, span, status: 'permission-blocked' })
      continue
    }
    if (!selectedSet.has(docId)) {
      refs.push({ raw, docId, span, status: 'not-selected' })
      continue
    }
    if (span && doc.body.indexOf(span) < 0) {
      refs.push({ raw, docId, span, status: 'missing-span' })
      continue
    }
    refs.push({ raw, docId, span, status: 'grounded' })
  }
  return refs
}

/**
 * 응답 텍스트를 인용 마커와 일반 텍스트 토큰으로 분해. UI 렌더링에 사용.
 * 반환 순서는 원문 순서를 그대로 유지한다.
 */
export type ResponseToken =
  | { kind: 'text'; text: string }
  | { kind: 'citation'; raw: string; docId: string; span?: string }

export function tokenizeResponse(text: string): ResponseToken[] {
  const tokens: ResponseToken[] = []
  let cursor = 0
  const re = new RegExp(CITATION_RE.source, 'g')
  let m: RegExpExecArray | null
  while ((m = re.exec(text)) !== null) {
    if (m.index > cursor) {
      tokens.push({ kind: 'text', text: text.slice(cursor, m.index) })
    }
    tokens.push({ kind: 'citation', raw: m[0], docId: m[1], span: m[2] })
    cursor = m.index + m[0].length
  }
  if (cursor < text.length) tokens.push({ kind: 'text', text: text.slice(cursor) })
  return tokens
}
