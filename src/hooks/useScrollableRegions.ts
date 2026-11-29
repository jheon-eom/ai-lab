import { useEffect, type RefObject } from 'react'

/** Add keyboard access only to regions that actually overflow, including lazy-loaded diagrams. */
export function useScrollableRegions(rootRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const managed = new Map<HTMLElement, { role: string | null; label: string | null }>()
    let frame = 0
    const restore = (el: HTMLElement) => {
      const original = managed.get(el)
      if (!original) return
      el.removeAttribute('tabindex')
      el.removeAttribute('data-scroll-region')
      if (original.role === null) el.removeAttribute('role')
      else el.setAttribute('role', original.role)
      if (original.label === null) el.removeAttribute('aria-label')
      else el.setAttribute('aria-label', original.label)
      managed.delete(el)
    }
    const measure = () => {
      frame = 0
      for (const el of managed.keys()) if (!root.contains(el)) restore(el)
      root
        .querySelectorAll<HTMLElement>('pre, .hscroll-inner, .mha-scroll, [style*="overflow"]')
        .forEach((el, index) => {
          const style = getComputedStyle(el)
          const overflows =
            el.getClientRects().length > 0 &&
            ((['auto', 'scroll'].includes(style.overflowX) &&
              el.scrollWidth > el.clientWidth + 1) ||
              (['auto', 'scroll'].includes(style.overflowY) &&
                el.scrollHeight > el.clientHeight + 1))
          if (!overflows) {
            restore(el)
            return
          }
          if (el.hasAttribute('tabindex') && !managed.has(el)) return
          if (!managed.has(el)) {
            managed.set(el, { role: el.getAttribute('role'), label: el.getAttribute('aria-label') })
            el.tabIndex = 0
            el.dataset.scrollRegion = 'true'
            if (!el.hasAttribute('role')) el.setAttribute('role', 'region')
          }
          if (managed.get(el)?.label === null) {
            const title = el.closest('section')?.querySelector('h2, h3')?.textContent?.trim()
            el.setAttribute(
              'aria-label',
              `${title || (el.tagName === 'PRE' ? '코드와 수식' : '도표')} · 스크롤 영역 ${index + 1}`,
            )
          }
        })
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    const mutations = new MutationObserver(schedule)
    mutations.observe(root, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['open'],
    })
    const resize = new ResizeObserver(schedule)
    resize.observe(root)
    window.addEventListener('resize', schedule)
    schedule()
    return () => {
      mutations.disconnect()
      resize.disconnect()
      window.removeEventListener('resize', schedule)
      cancelAnimationFrame(frame)
      for (const el of managed.keys()) restore(el)
    }
  }, [rootRef])
}
