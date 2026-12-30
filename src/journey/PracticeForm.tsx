import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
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
      <legend>
        {title}
        <span className="mission-required">선택 필요</span>
      </legend>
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
  const [attempted, setAttempted] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  const [progress, setProgress] = useState('')
  function countAnswers() {
    const questions = form.current?.querySelectorAll('fieldset:has(input[type=radio][required])')
    if (!questions) return
    const done = Array.from(questions).filter((el) => !el.querySelector('input:invalid')).length
    setProgress(questions.length > 1 ? done + ' / ' + questions.length + '개 응답' : '')
  }
  useLayoutEffect(countAnswers, [children])
  return (
    <form
      ref={form}
      onChange={countAnswers}
      className={attempted ? 'mission-attempted' : undefined}
      onInvalid={(event) => {
        // A radio group fires one invalid event per input. Move only once.
        const first = event.currentTarget.querySelector('input[type=radio]:invalid')
        if (!first || !(event.target instanceof HTMLInputElement) || event.target.type !== 'radio') return
        event.preventDefault()
        if (event.target !== first) return
        setAttempted(true)
        event.target.focus({ preventScroll: true })
        event.target.closest('fieldset')?.scrollIntoView({ block: 'center' })
      }}
      onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        submit((key) => Number(data.get(key)))
      }}
    >
      {children}
      <p className="mission-missing" role="alert">
        선택하지 않은 질문이 남아 있습니다.
      </p>
      <div className="j-submit">
        <button className="mission-next">{label} →</button>
        {progress && <small aria-live="polite">{progress}</small>}
      </div>
    </form>
  )
}
