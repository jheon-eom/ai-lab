import { useCallback, useEffect, useState } from 'react'

const KEY = 'ai-lab.visited.v1'

function load(): Set<string> {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return new Set()
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return new Set()
    return new Set(parsed.filter((x): x is string => typeof x === 'string'))
  } catch {
    return new Set()
  }
}

export function useProgress() {
  const [visited, setVisited] = useState<Set<string>>(() => load())

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify([...visited]))
    } catch {
      /* quota or private mode: ignore */
    }
  }, [visited])

  const markVisited = useCallback((id: string) => {
    setVisited((prev) => {
      if (prev.has(id)) return prev
      const next = new Set(prev)
      next.add(id)
      return next
    })
  }, [])

  const reset = useCallback(() => setVisited(new Set()), [])

  return { visited, markVisited, reset }
}
