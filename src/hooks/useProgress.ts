import { useCallback, useEffect, useState } from 'react'

const KEY = 'ai-lab.visited.v1'
const KEY_UND = 'ai-lab.understood.v1'
const EVT_UND = 'ai-lab.understood.changed'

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

export function useProgress() {
  const [visited, setVisited] = useState<Set<string>>(() => loadSet(KEY))
  const [understood, setUnderstood] = useState<Set<string>>(() => loadSet(KEY_UND))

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

  const reset = useCallback(() => {
    setVisited(new Set())
    setUnderstood(new Set())
  }, [])

  return { visited, understood, markVisited, markUnderstood, reset }
}

// external helper for Quiz component to persist immediately (localStorage) and notify
export function persistUnderstood(id: string) {
  try {
    const cur = loadSet(KEY_UND)
    if (cur.has(id)) return
    cur.add(id)
    localStorage.setItem(KEY_UND, JSON.stringify([...cur]))
    window.dispatchEvent(new Event(EVT_UND))
  } catch {
    /* ignore */
  }
}
