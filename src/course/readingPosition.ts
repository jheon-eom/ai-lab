import { useLayoutEffect, useRef, useState } from 'react'
import { chapters } from './catalog'
import { jump, sections } from './navigation'

type Position = { section: number; block: number; offset: number }
const prefix = 'ai-lab.course.v1.reading.'
const positions = new Map<string, Position>()
let recent: string | undefined
export function lastRead() {
  try {
    recent ??= localStorage.getItem(prefix + 'latest') ?? undefined
  } catch {
    /* optional */
  }
  const id = recent ?? 'delegation'
  const position = readPosition(id)
  const chapter = chapters.find((c) => c.id === id)
  return position && chapter ? { ...position, chapter } : undefined
}
export function readPosition(id: string): Position | undefined {
  const memory = positions.get(id)
  if (memory) return memory
  try {
    const saved = JSON.parse(localStorage.getItem(prefix + id) ?? 'null')
    if (
      saved &&
      Number.isInteger(saved.section) &&
      sections[saved.section] &&
      Number.isInteger(saved.block) &&
      Number.isFinite(saved.offset)
    )
      return saved
  } catch {
    /* Browser storage is optional. */
  }
}
export function useReadingPosition(reading: boolean, section: number, id = 'delegation') {
  const returnTo = useRef<{ y: number; target: HTMLElement; from: number } | null>(null)
  function savePosition(e: React.MouseEvent<HTMLAnchorElement>) {
    if (!e.metaKey && !e.ctrlKey && !e.shiftKey)
      returnTo.current = { y: window.scrollY, target: e.currentTarget, from: section }
  }
  const [active, setActive] = useState(0)
  useLayoutEffect(() => {
    if (!reading) {
      window.scrollTo(0, 0)
      document.getElementById('dg-main')?.focus({ preventScroll: true })
      return
    }
    const groups = sections.map((_, i) => document.getElementById('dg-' + i)!.parentElement!)
    const saved = readPosition(id)
    const origin = returnTo.current
    returnTo.current = null
    const getMargin = () => parseFloat(getComputedStyle(groups[0].querySelector('h2')!).scrollMarginTop)
    const margin = getMargin()
    if (origin && (section < 0 || section === origin.from)) {
      window.scrollTo(0, origin.y)
      origin.target?.focus({ preventScroll: true })
    } else if (section >= 0) jump('dg-' + section)
    else if (section === -1 && saved && saved.block >= 0) {
      const group = groups[saved.section]
      const block = group.children[saved.block] ?? group
      const height = block.getBoundingClientRect().height
      window.scrollBy(0, block.getBoundingClientRect().top + Math.min(height, saved.offset) - margin)
      group.querySelector('h2')?.focus({ preventScroll: true })
    } else {
      window.scrollTo(0, 0)
      document.getElementById('dg-main')?.focus({ preventScroll: true })
    }
    let frame = 0
    function update() {
      const margin = getMargin()
      let index = 0
      groups.forEach((g, i) => {
        if (g.getBoundingClientRect().top <= margin + 8) index = i
      })
      const group = groups[index]
      let block = -1
      Array.from(group.children).forEach((el, i) => {
        if (el.getBoundingClientRect().top <= margin + 8) block = i
      })
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 3)
        setActive(groups.length - 1)
      else setActive(index)
      const offset = block < 0 ? 0 : margin - group.children[block].getBoundingClientRect().top
      recent = id
      positions.set(id, { section: index, block, offset })
    }
    function persist() {
      try {
        const memory = positions.get(id)
        if (memory) {
          localStorage.setItem(prefix + id, JSON.stringify(memory))
          localStorage.setItem(prefix + 'latest', id)
        }
      } catch {
        /* keep the in-memory position */
      }
    }
    function onScroll() {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll)
    window.addEventListener('pagehide', persist)
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('pagehide', persist)
      window.removeEventListener('resize', onScroll)
      persist()
    }
  }, [reading, section, id])
  return { active, savePosition }
}
