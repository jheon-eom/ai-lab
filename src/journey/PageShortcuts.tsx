import { useLayoutEffect, useRef, useState } from 'react'

const targets = {
  top: '맨 위',
  question: '남은 질문',
  choice: '선택하기',
  code: '코드',
  output: '실행 결과',
  trace: '실행 기록',
  compare: '비교',
  decide: '판정',
  end: '맨 아래',
} as const
type Spot = keyof typeof targets

// Only offer destinations that exist in the current render. This also covers
// optional editors, lazy-loaded lessons and controls revealed after a choice.
function sections(main: HTMLElement) {
  const find = (selector: string) =>
    Array.from(main.querySelectorAll<HTMLElement>(selector)).find((el) => el.getClientRects().length > 0)
  const spots: Partial<Record<Spot, HTMLElement>> = {}
  if (main.classList.contains('j-workspace')) spots.top = find('h1')
  const question = find('form fieldset:has(input:invalid)')
  const trace = find('.tr-matrix')
  const code = find('.j-source-lines')
  const output = find('.j-shell')
  const comparison = find('.wr-compare, .bp-compare, .mission-pair')
  const decision = find('[data-judgment]')
  const choice = find('.j-choices:not(:has([aria-pressed=true]))')
  if (question) spots.question = question
  if (trace) spots.trace = trace
  if (code) spots.code = code
  if (output) spots.output = output
  else if (comparison) spots.compare = comparison
  if (decision) spots.decide = decision
  else if (!question && !trace && !code && choice) spots.choice = choice
  if (!output && !comparison && !trace && !choice && !question && !decision) {
    spots.output = find('.j-preview, .j-shell, .j-output[role=status], .j-output[aria-live], .j-paper')
  }
  spots.end = find('nav[aria-label="실습 이동"]') ?? find('form .mission-next, .mission .j-action')
  return spots
}
function jump(main: HTMLElement, key: Spot) {
  // A just-mounted shortcut row can be taller than the last ResizeObserver measurement.
  const height = main.querySelector<HTMLElement>('.j-task-heading')?.offsetHeight ?? 0
  main.style.setProperty('--heading-height', height + 'px')
  const target = sections(main)[key]
  if (!target) return
  if (key === 'top') {
    target.focus({ preventScroll: true })
    window.scrollTo(0, 0)
    return
  }
  const destination =
    key === 'code'
      ? (target.querySelector<HTMLElement>('.j-source-line[aria-expanded=true]') ??
        target.querySelector<HTMLElement>('.j-on') ??
        target)
      : target
  const focusable = 'button:enabled, input:enabled, a[href], summary'
  const focus = destination.matches(focusable)
    ? destination
    : key === 'end'
      ? (destination.querySelector<HTMLElement>('.j-finish a,.j-action,button:enabled') ?? destination)
      : key === 'question' || key === 'choice' || key === 'code'
        ? (destination.querySelector<HTMLElement>(focusable) ?? destination)
        : destination
  if (!focus.matches(focusable)) focus.tabIndex = -1
  focus.focus({ preventScroll: true })
  destination.scrollIntoView({ block: key === 'end' ? 'end' : 'start' })
}

export function PageShortcuts() {
  const ref = useRef<HTMLDivElement>(null)
  const [items, setItems] = useState<Spot[]>([])
  useLayoutEffect(() => {
    const bar = ref.current!
    const main = bar.closest('main')!
    const heading = bar.closest<HTMLElement>('.j-task-heading')
    function update() {
      const sticky = heading?.offsetHeight ?? 0
      main.style.setProperty('--heading-height', sticky + 'px')
      const long =
        main.offsetHeight - bar.offsetHeight > window.innerHeight + 150 &&
        (heading || !!main.querySelector('.j-source-lines'))
      const spots = long ? sections(main) : {}
      const visible = (Object.keys(spots) as Spot[]).filter((key) => spots[key])
      if (visible.length === 1 && visible[0] === 'top') visible.pop()
      setItems((old) => (old.join() === visible.join() ? old : visible))
    }
    const observer = new ResizeObserver(update)
    observer.observe(main)
    if (heading) observer.observe(heading)
    const content = new MutationObserver((records) => {
      if (records.some((r) => !bar.contains(r.target))) update()
    })
    content.observe(main, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['open', 'aria-pressed', 'disabled'],
    })
    main.addEventListener('change', update)
    window.addEventListener('resize', update)
    update()
    return () => {
      observer.disconnect()
      content.disconnect()
      main.removeEventListener('change', update)
      window.removeEventListener('resize', update)
      main.style.removeProperty('--heading-height')
    }
  }, [])
  return (
    <div ref={ref} className="j-jumps" role="group" aria-label="화면 안에서 이동" hidden={!items.length}>
      {items.map((key) => (
        <button
          type="button"
          key={key}
          data-spot={key}
          onClick={(e) => jump(e.currentTarget.closest('main')!, key)}
        >
          {key === 'top' && <span aria-hidden="true">↑ </span>}
          {targets[key]}
          {key === 'end' && <span aria-hidden="true"> ↓</span>}
        </button>
      ))}
    </div>
  )
}
