import { CATEGORY_LABEL, glossaryById } from '../glossary/data'
import { Term } from './Term'

type Props = {
  /** 이 챕터에서 미리 알아두면 좋은 3~5개 용어의 id 목록. */
  ids: string[]
}

/**
 * 챕터 상단에 배치하는 "이 장에서 사용할 용어" 카드.
 * 각 용어는 <Term>과 동일한 팝오버로 열리므로, 사용자가 본문에 들어가기 전에 낯선 용어를
 * 필요할 때 목록을 펼칠 수 있다. 기본으로 접어 본문 진입을 방해하지 않는다.
 */
export function ChapterTerms({ ids }: Props) {
  const items = ids.map((id) => glossaryById[id]).filter(Boolean)
  if (items.length === 0) return null

  return (
    <details className="chapter-terms">
      <summary className="chapter-terms-head">
        <span className="mono chapter-terms-eyebrow">낯선 용어 미리 보기 · {items.length}개</span>
        <span className="dim chapter-terms-hint">필요할 때 펼쳐보세요.</span>
      </summary>
      <div className="hstack chapter-terms-list">
        {items.map((t) => (
          <span key={t.id} className="chapter-terms-item">
            <Term id={t.id}>{t.ko}</Term>
            <span className="mono mute chapter-terms-cat">{CATEGORY_LABEL[t.category]}</span>
          </span>
        ))}
      </div>
    </details>
  )
}
