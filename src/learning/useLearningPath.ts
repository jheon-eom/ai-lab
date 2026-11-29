import { useEffect, useState } from 'react'
import { learningPaths } from './paths'

const KEY = 'ai-lab.learning-path.v1'
const EVENT = 'ai-lab.learning-path.changed'
let memoryChoice: string | undefined

function readChoice() {
  if (memoryChoice) return memoryChoice
  try {
    const stored = sessionStorage.getItem(KEY)
    if (learningPaths.some(path => path.id === stored)) return stored!
  } catch { /* A blocked store must not prevent navigation. */ }
  return memoryChoice
}

export function useLearningPath() {
  const [pathId, setPathId] = useState(readChoice)
  useEffect(() => {
    const update = () => setPathId(readChoice())
    window.addEventListener(EVENT, update)
    return () => window.removeEventListener(EVENT, update)
  }, [])
  const selectPath = (id: string) => {
    if (!learningPaths.some(path => path.id === id)) return
    memoryChoice = id
    try { sessionStorage.setItem(KEY, id) } catch { /* Retain the choice in this page's memory. */ }
    setPathId(id)
    window.dispatchEvent(new Event(EVENT))
  }
  return { path: learningPaths.find(item => item.id === pathId), selectPath }
}
