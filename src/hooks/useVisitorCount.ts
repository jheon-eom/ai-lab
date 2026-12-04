import { useEffect, useState } from 'react'

// Abacus (abacus.jasoncameron.dev) is a free counter API that needs no account.
// To switch services, only this file changes: keep the { today, total } shape.
const API = 'https://abacus.jasoncameron.dev'
const NAMESPACE = 'al-576c03a00e96'
const STORAGE_KEY = 'ai-lab-visit-day'

export type VisitorCount = { today: number; total: number }
export type VisitorState =
  | { status: 'loading' }
  | { status: 'local' }
  | { status: 'ready'; count: VisitorCount }
  | { status: 'error' }

const isLocalHost = () => /^(localhost|127\.0\.0\.1|\[::1\]|)$/.test(window.location.hostname)

// "Today" follows Korean time for every visitor, so the daily number turns over once.
const seoulDay = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date())

async function call(action: 'hit' | 'get', key: string): Promise<number> {
  const res = await fetch(`${API}/${action}/${NAMESPACE}/${key}`)
  if (!res.ok) throw new Error(`visitor counter responded ${res.status}`)
  const body: unknown = await res.json()
  const value = (body as { value?: unknown }).value
  if (typeof value !== 'number') throw new Error('visitor counter returned no value')
  return value
}

async function load(): Promise<VisitorCount> {
  const day = seoulDay()
  let counted = false
  try { counted = localStorage.getItem(STORAGE_KEY) === day } catch { /* Counts again when storage is unavailable. */ }
  // One browser adds one visit per day; later loads that day only read.
  const action = counted ? 'get' : 'hit'
  const [total, today] = await Promise.all([call(action, 'total'), call(action, `day-${day}`)])
  if (!counted) {
    try { localStorage.setItem(STORAGE_KEY, day) } catch { /* Same as above. */ }
  }
  return { today, total }
}

// Shared so a remount (or StrictMode's double effect) never counts twice.
let pending: Promise<VisitorCount> | null = null

export function useVisitorCount(): VisitorState {
  const [state, setState] = useState<VisitorState>(() => (isLocalHost() ? { status: 'local' } : { status: 'loading' }))
  useEffect(() => {
    if (isLocalHost()) return
    let alive = true
    pending ??= load()
    pending.then(
      (count) => { if (alive) setState({ status: 'ready', count }) },
      () => { if (alive) setState({ status: 'error' }) },
    )
    return () => { alive = false }
  }, [])
  return state
}
