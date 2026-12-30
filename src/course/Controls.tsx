import { type Ref, type ReactNode } from 'react'
import { Icon } from './Icon'
export function SearchField({
  query,
  change,
  input,
}: {
  query: string
  change: (value: string) => void
  input: Ref<HTMLInputElement>
}) {
  return (
    <label className="co-field">
      <Icon name="search" />
      <input
        type="search"
        placeholder="질문, 원리, 키워드 검색"
        aria-label="질문, 원리, 키워드 검색"
        ref={input}
        value={query}
        onChange={(e) => change(e.target.value)}
      />
    </label>
  )
}
export function Choices<T extends string | number>({
  label,
  choices,
  value,
  change,
}: {
  label: string
  choices: readonly (readonly [T, string])[]
  value: T
  change: (value: T) => void
}) {
  return (
    <div className="dg-options" role="group" aria-label={label}>
      {choices.map(([key, title]) => (
        <button key={key} aria-pressed={key === value} onClick={() => change(key)}>
          {title}
        </button>
      ))}
    </div>
  )
}
export function Panel({ kind, children }: { kind: 'logs' | 'trace' | 'lab'; children: ReactNode }) {
  return <div className={'dg-panel dg-' + kind}>{children}</div>
}
