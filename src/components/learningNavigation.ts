/** Move the reading position and keyboard focus together. */
export function focusLearningTarget(target: HTMLElement | null) {
  if (!target) return
  const control = target.matches('button, summary, input, a[href]')
    ? target
    : target.querySelector<HTMLElement>(':scope > summary, :scope > h2, :scope > h3') ?? target
  if (!control.hasAttribute('tabindex') && !control.matches('button, summary, input, a[href]')) {
    control.tabIndex = -1
  }
  control.focus({ preventScroll: true })
  target.scrollIntoView({
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    block: 'start',
  })
}
