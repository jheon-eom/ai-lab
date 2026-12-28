import type { ReactNode } from 'react'
import './mission.css'

export function Options({
  name,
  title,
  items,
  initial,
  change,
}: {
  name: string
  title: string
  items: string[]
  initial?: number
  change?: (i: number) => void
}) {
  return (
    <fieldset>
      <legend>{title}</legend>
      {items.map((text, i) => (
        <label key={text}>
          <input
            type="radio"
            required
            name={name}
            value={i}
            defaultChecked={initial === i}
            onChange={() => change?.(i)}
          />
          {text}
        </label>
      ))}
    </fieldset>
  )
}
export function Form({
  children,
  submit,
  label,
}: {
  children: ReactNode
  submit: (value: (key: string) => number) => void
  label: string
}) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        submit((key) => Number(data.get(key)))
      }}
    >
      {children}
      <button className="mission-next">{label} →</button>
    </form>
  )
}
