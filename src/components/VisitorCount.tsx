import { useVisitorCount } from '../hooks/useVisitorCount'

const fmt = (n: number) => n.toLocaleString('ko-KR')

export default function VisitorCount() {
  const state = useVisitorCount()
  // A counter that cannot load stays out of the way instead of showing an error.
  if (state.status === 'error') return null
  const today = state.status === 'ready' ? fmt(state.count.today) : '--'
  const total = state.status === 'ready' ? fmt(state.count.total) : '--'
  return (
    <p className="visitor-count mono" data-status={state.status} aria-busy={state.status === 'loading'}>
      <span className="visitor-label">방문</span>
      <span>오늘 <strong>{today}</strong></span>
      <span aria-hidden="true">·</span>
      <span>전체 <strong>{total}</strong></span>
    </p>
  )
}
