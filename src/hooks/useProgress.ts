import { useCallback, useEffect, useRef, useState } from 'react'
import { clearQuizDrafts } from './quizDraft'

const KEY = 'ai-lab.visited.v1'
const KEY_UND = 'ai-lab.understood.v1'
const KEY_LAST = 'ai-lab.lastView.v1'
const EVT_UND = 'ai-lab.understood.changed'

export type LastView = { chapterId: string; scrollTop: number; ts: number }

function loadSet(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return new Set()
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return new Set()
    return new Set(parsed.filter((x): x is string => typeof x === 'string'))
  } catch {
    return new Set()
  }
}

function loadLast(): LastView | undefined {
  try {
    const raw = localStorage.getItem(KEY_LAST)
    if (!raw) return undefined
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object') return undefined
    const p = parsed as Partial<LastView>
    if (typeof p.chapterId !== 'string' || typeof p.scrollTop !== 'number' || typeof p.ts !== 'number') {
      return undefined
    }
    return { chapterId: p.chapterId, scrollTop: Math.max(0, p.scrollTop), ts: p.ts }
  } catch {
    return undefined
  }
}

export function useProgress() {
  const [visited, setVisited] = useState<Set<string>>(() => loadSet(KEY))
  const [understood, setUnderstood] = useState<Set<string>>(() => loadSet(KEY_UND))
  const [lastView, setLastView] = useState<LastView | undefined>(() => loadLast())
  // Throttle writes so scroll-driven updates don't hit localStorage every frame.
  const lastWriteRef = useRef<{ ts: number; scrollTop: number; chapterId: string }>({
    ts: 0,
    scrollTop: -1,
    chapterId: '',
  })

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify([...visited]))
    } catch {
      /* quota or private mode: ignore */
    }
  }, [visited])

  useEffect(() => {
    try {
      localStorage.setItem(KEY_UND, JSON.stringify([...understood]))
    } catch {
      /* ignore */
    }
  }, [understood])

  // sync across components (Quiz -> App sidebar) via a lightweight event bus on window
  useEffect(() => {
    const onChange = () => setUnderstood(loadSet(KEY_UND))
    window.addEventListener(EVT_UND, onChange)
    window.addEventListener('storage', onChange)
    return () => {
      window.removeEventListener(EVT_UND, onChange)
      window.removeEventListener('storage', onChange)
    }
  }, [])

  const markVisited = useCallback((id: string) => {
    setVisited((prev) => {
      if (prev.has(id)) return prev
      const next = new Set(prev)
      next.add(id)
      return next
    })
  }, [])

  const markUnderstood = useCallback((id: string) => {
    setUnderstood((prev) => {
      if (prev.has(id)) return prev
      const next = new Set(prev)
      next.add(id)
      return next
    })
  }, [])

  /**
   * 마지막에 본 챕터와 스크롤 위치를 기록. 스크롤 이벤트에서 자주 불러도 안전하도록
   * 500ms + 24px 미만 변화는 저장을 건너뛴다. 새 챕터로 넘어갈 때는 즉시 저장한다.
   */
  const markLastView = useCallback((chapterId: string, scrollTop: number) => {
    const now = Date.now()
    const cache = lastWriteRef.current
    const chapterChanged = cache.chapterId !== chapterId
    const scrollChanged = Math.abs(scrollTop - cache.scrollTop) >= 24
    const timeElapsed = now - cache.ts >= 500
    if (!chapterChanged && !(scrollChanged && timeElapsed)) return
    const next: LastView = { chapterId, scrollTop: Math.max(0, Math.round(scrollTop)), ts: now }
    lastWriteRef.current = { ts: now, scrollTop: next.scrollTop, chapterId }
    try {
      localStorage.setItem(KEY_LAST, JSON.stringify(next))
    } catch {
      /* ignore */
    }
    setLastView(next)
  }, [])

  const reset = useCallback(() => {
    setVisited(new Set())
    setUnderstood(new Set())
    setLastView(undefined)
    lastWriteRef.current = { ts: 0, scrollTop: -1, chapterId: '' }
    try {
      localStorage.removeItem(KEY_LAST)
    } catch {
      /* ignore */
    }
    clearQuizDrafts()
  }, [])

  return { visited, understood, lastView, markVisited, markUnderstood, markLastView, reset }
}

// external helper for Quiz component to persist immediately (localStorage) and notify
export function hasUnderstoodRecord(id: string): boolean {
  return loadSet(KEY_UND).has(id)
}

export function persistUnderstood(id: string): boolean {
  try {
    const cur = loadSet(KEY_UND)
    if (cur.has(id)) return true
    cur.add(id)
    localStorage.setItem(KEY_UND, JSON.stringify([...cur]))
    window.dispatchEvent(new Event(EVT_UND))
    return true
  } catch {
    return false
  }
}
