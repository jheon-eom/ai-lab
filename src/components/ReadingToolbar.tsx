export function ReadingToolbar({ group, large, onToggle, onHome }: {
  group: string
  large: boolean
  onToggle: () => void
  onHome: () => void
}) {
  return <div className="reading-toolbar">
    <nav aria-label="현재 학습 위치" className="reading-breadcrumb">
      <button type="button" onClick={onHome}>학습 홈</button>
      <span aria-hidden="true">/</span>
      <span>{group}</span>
    </nav>
    <button type="button" className="reading-size" aria-pressed={large} onClick={onToggle}>
      <span aria-hidden="true">가<span className="reading-size-symbol">+</span></span>
      본문 크게
    </button>
  </div>
}
