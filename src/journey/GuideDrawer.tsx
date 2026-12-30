import { useRef, useId, type ReactNode } from 'react'
import { GuideIcon, type GuideLabel } from './GuideIcon'
import { chapterAt } from './routes'
type Props = {
  scene: number
  label: GuideLabel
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
        <GuideIcon label={label} />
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
