import { glossary, type GlossaryTerm } from './data'

/**
 * 검색어와 인덱싱 문자열을 같은 규칙으로 정규화한다.
 * - 소문자화
 * - 앞뒤 공백 제거
 * - 연속 공백을 한 칸으로
 * - ASCII/한글 사이의 공백을 유지하되 "kv cache" ↔ "kvcache" ↔ "kv-cache"를 같게 취급하기 위해
 *   하이픈/언더스코어/모든 공백을 제거한 형태와, 하이픈만 공백으로 바꾼 두 가지를 모두 저장한다.
 */
export function normalize(s: string): string {
  return s.toLowerCase().trim().replace(/\s+/g, ' ')
}

function squash(s: string): string {
  return s.toLowerCase().replace(/[\s\-_]/g, '')
}

type Match = {
  /** 3 = 이름·별칭 정확 일치, 2 = 이름·별칭 부분 일치, 1 = 정의(long/short) 부분 일치 */
  score: number
  /** 매칭이 실제로 어디에서 났는지 (UI badge용) */
  hitOn: 'name' | 'alias' | 'definition'
  hitText?: string
}

export function matchGlossaryTerm(t: GlossaryTerm, queryRaw: string): Match | null {
  const query = normalize(queryRaw)
  if (!query) return { score: 0, hitOn: 'name' }
  const qs = squash(query)

  const names = [t.ko, ...(t.en ? [t.en] : [])]
  const aliases = t.aliases ?? []

  // 정확 일치 (squash 포함)
  for (const n of names) {
    const ns = squash(n)
    if (normalize(n) === query || ns === qs) {
      return { score: 3, hitOn: 'name', hitText: n }
    }
  }
  for (const a of aliases) {
    const as = squash(a)
    if (normalize(a) === query || as === qs) {
      return { score: 3, hitOn: 'alias', hitText: a }
    }
  }

  // 부분 일치 (앞부분 매칭이 조금 더 우선)
  for (const n of names) {
    const nn = normalize(n)
    const ns = squash(n)
    if (nn.includes(query) || ns.includes(qs)) {
      const startsWith = nn.startsWith(query) || ns.startsWith(qs)
      return { score: startsWith ? 2.5 : 2, hitOn: 'name', hitText: n }
    }
  }
  for (const a of aliases) {
    const an = normalize(a)
    const as = squash(a)
    if (an.includes(query) || as.includes(qs)) {
      const startsWith = an.startsWith(query) || as.startsWith(qs)
      return { score: startsWith ? 2.3 : 1.8, hitOn: 'alias', hitText: a }
    }
  }

  // 정의 본문 매칭 (가장 낮은 우선순위)
  const body = [t.short, t.long, t.example].filter(Boolean).join(' ').toLowerCase()
  if (body.includes(query)) {
    return { score: 1, hitOn: 'definition' }
  }

  return null
}

/**
 * 팔레트·사전이 공통으로 쓰는 용어 검색.
 * 결과는 score 내림차순 → ko 오름차순으로 정렬.
 */
export function searchGlossary(queryRaw: string): Array<{ term: GlossaryTerm; match: Match }> {
  const query = normalize(queryRaw)
  if (!query) return []
  const out: Array<{ term: GlossaryTerm; match: Match }> = []
  for (const t of glossary) {
    const m = matchGlossaryTerm(t, query)
    if (m) out.push({ term: t, match: m })
  }
  out.sort((a, b) => (b.match.score - a.match.score) || a.term.ko.localeCompare(b.term.ko, 'ko'))
  return out
}
