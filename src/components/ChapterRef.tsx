import { chapters } from '../chapters'

/**
 * A chapter number written in body text, computed from the registry so it always matches the
 * sidebar. Hand-typed numbers drifted every time a chapter was inserted (7b, 14b, 18b, …).
 */
export function ChapterRef({ id, withTitle = false }: { id: string; withTitle?: boolean }) {
  const index = chapters.findIndex((c) => c.id === id)
  if (index < 0) return null
  const label = `${String(index).padStart(2, '0')}장`
  return <a href={`#${id}`}>{withTitle ? `${label} ${chapters[index].title}` : label}</a>
}
