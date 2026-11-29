import { useState } from 'react'

const STORAGE_KEY = 'ai-lab-reading-size'

export function useReadingSize() {
  const [large, setLarge] = useState(() => {
    try { return localStorage.getItem(STORAGE_KEY) === 'large' } catch { return false }
  })
  const toggle = () => {
    const next = !large
    setLarge(next)
    try { localStorage.setItem(STORAGE_KEY, next ? 'large' : 'normal') } catch { /* Works for this session when storage is unavailable. */ }
  }
  return { large, toggle }
}
