import { useRef, useId, type ReactNode } from 'react'
import { chapterAt } from './routes'
type Props = {
  scene: number
  label: '원리 참고서' | '실무 활용' | '이론 학습'
  title: string
  onOpen?: () => void
  children: ReactNode
}
export function GuideDrawer({ scene, label, title, onOpen, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const id = useId()
  const shortcuts =
    label === '이론 학습'
      ? [['이해 확인', '.study-check h3']]
      : label === '원리 참고서'
        ? [
            ['계산 예시', '.study-calculator summary'],
            ['핵심 용어', '.study-terms h3'],
          ]
        : [['요청서', '.field-template summary']]
  if (label === '실무 활용' && chapterAt(scene).end === scene + 1)
    shortcuts.push(['비용 비교', '.field-cost h3'])

  function showSection(selector: string) {
    const target = dialog.current?.querySelector<HTMLElement>(selector)
    if (!target) return
    if (target.parentElement instanceof HTMLDetailsElement) target.parentElement.open = true
    if (target.tagName !== 'SUMMARY') target.tabIndex = -1
    target.focus({ preventScroll: true })
    target.scrollIntoView({ block: 'start' })
  }
  return (
    <>
      <button
        className="j-book"
        aria-haspopup="dialog"
        onClick={(event) => {
          // Let the native dialog restore this exact opener, including on touch.
          event.currentTarget.focus({ preventScroll: true })
          dialog.current?.showModal()
          onOpen?.()
        }}
      >
        <svg
          width="17"
          height="17"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          {label === '실무 활용' ? (
            <path d="M2 6h16v11H2zM7 6V3h6v3M2 10h16M9 10v2h2v-2" />
          ) : label === '이론 학습' ? (
            <path d="M1 7l9-4 9 4-9 4zM5 9v5q5 4 10 0V9M18 8v6" />
          ) : (
            <path d="M10 5Q6 2 2 4V16Q6 14 10 17Q14 14 18 16V4Q14 2 10 5V17" />
          )}
        </svg>
        {label}
      </button>
      <dialog
        ref={dialog}
        className="j-guide"
        aria-labelledby={id}
        onClick={(event) => {
          if (event.target !== event.currentTarget) return
          const box = event.currentTarget.getBoundingClientRect()
          if (event.clientX < box.left || event.clientX > box.right) event.currentTarget.close()
        }}
      >
        <div className="j-row">
          <small>
            {label}　 /　 {chapterAt(scene).label}
          </small>
          <button
            aria-label={label === '원리 참고서' ? '참고서 닫기' : label + ' 닫기'}
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
        </div>
        <div className="j-guide-body">
          <h2 id={id}>{title}</h2>
          <div className="j-book-jumps" role="group" aria-label="패널 안에서 이동">
            {shortcuts.map(([name, selector]) => (
              <button key={name} type="button" onClick={() => showSection(selector)}>
                {name} <span aria-hidden="true">↓</span>
              </button>
            ))}
          </div>
          {children}
          <button onClick={() => dialog.current?.close()}>실습으로 돌아가기</button>
        </div>
      </dialog>
    </>
  )
}
