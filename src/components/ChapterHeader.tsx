import { chapters } from '../chapters'
import { useChapterId } from '../glossary/ChapterContext'

type Props = {
  /** "NN · 그룹 이름" 형태. 맨 앞 번호는 표시할 때 레지스트리 순서(사이드바 번호)로 바뀐다. */
  eyebrow: string
  title: string
  lead: string
}

/**
 * 챕터 머리말. 번호는 챕터 파일에 적힌 값이 아니라 레지스트리 순서에서 가져온다.
 * 챕터를 중간에 끼워 넣어도 사이드바 번호와 머리말 번호가 어긋나지 않게 하기 위함이다.
 */
export function ChapterHeader({ eyebrow, title, lead }: Props) {
  const chapterId = useChapterId()
  const index = chapterId ? chapters.findIndex((c) => c.id === chapterId) : -1
  const label =
    index >= 0 ? eyebrow.replace(/^[^·]*·/, `${String(index).padStart(2, '0')} ·`) : eyebrow
  return (
    <header className="chapter-header">
      <div className="eyebrow">{label}</div>
      <h1 id="page-title">{title}</h1>
      <p className="lead">{lead}</p>
    </header>
  )
}
