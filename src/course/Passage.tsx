import type { ReactNode } from 'react'

export function Passage({ text, prefix }: { text: string; prefix?: ReactNode }) {
  return <p className="rd-passage">{prefix}{text}</p>
}
