/**
 * 학습 페이지에서 설명을 읽기 전에 직접 살펴볼 수 있도록,
 * 본문 실습으로 곧장 뛰어내려갈 수 있게 해주는 얇은 버튼.
 *
 * - 모든 화면 크기에서 머리말 다음에 표시한다.
 * - 라우터 해시를 건드리지 않고 자체 스크롤한다 (앵커 라우팅과 무관하게 동작).
 */
import { focusLearningTarget } from './learningNavigation'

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
    focusLearningTarget(target)
    // 실습 섹션이 어디에 있는지 시각적으로 잠깐 보여준다.
    target.classList.add('review-target-flash')
    window.setTimeout(() => target.classList.remove('review-target-flash'), 1400)
  }

  return (
    <button type="button" className="lab-shortcut" onClick={onClick}>
      <span className="lab-shortcut-icon" aria-hidden="true">↓</span>
      <span>{label}</span>

    </button>
  )
}
