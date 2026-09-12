/**
 * 모바일에서 학습 목표·용어 카드가 첫 화면 대부분을 차지하는 챕터에서,
 * 본문 실습으로 곧장 뛰어내려갈 수 있게 해주는 얇은 버튼.
 *
 * - 데스크톱(>720px)에서는 자동으로 숨겨진다 (CSS `display: none`).
 * - 라우터 해시를 건드리지 않고 자체 스크롤한다 (앵커 라우팅과 무관하게 동작).
 */
type Props = {
  /** 이동할 섹션 id (# 없이). */
  anchor: string
  /** 버튼에 보일 라벨. 기본은 "핵심 실습으로 바로가기". */
  label?: string
}

export function LabShortcut({ anchor, label = '핵심 실습으로 바로가기' }: Props) {
  const onClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault()
    const target = document.getElementById(anchor)
    if (!target) return
    target.scrollIntoView({ behavior: 'smooth', block: 'start' })
    // 실습 섹션이 어디에 있는지 시각적으로 잠깐 보여준다.
    target.classList.add('review-target-flash')
    window.setTimeout(() => target.classList.remove('review-target-flash'), 1400)
  }

  return (
    <button type="button" className="lab-shortcut" onClick={onClick} aria-label={`${label} #${anchor}`}>
      <span className="lab-shortcut-icon" aria-hidden="true">↓</span>
      <span>{label}</span>
      <span className="mono lab-shortcut-anchor">#{anchor}</span>
    </button>
  )
}
