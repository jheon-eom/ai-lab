import { CATEGORY_LABEL, glossaryById } from '../glossary/data'
import { Term } from './Term'

type Props = {
  /** 이 챕터에서 미리 알아두면 좋은 3~5개 용어의 id 목록. */
  ids: string[]
}

/**
 * 챕터 상단에 배치하는 "이 장에서 사용할 용어" 카드.
 * 각 용어는 <Term>과 동일한 팝오버로 열리므로, 사용자가 본문에 들어가기 전에 낯선 용어를
 * 미리 훑어볼 수 있다. 상세는 모두 접혀 있어 본문 진입을 느리게 만들지 않는다.
 */
export function ChapterTerms({ ids }: Props) {
  const items = ids.map((id) => glossaryById[id]).filter(Boolean)
  if (items.length === 0) return null

  return (
    <aside className="chapter-terms" aria-label="이 장에서 사용할 용어">
      <div className="chapter-terms-head">
        <span className="mono chapter-terms-eyebrow">이 장에서 사용할 용어</span>
        <span className="dim chapter-terms-hint">이름을 눌러 짧은 설명을 확인하세요.</span>
      </div>
      <div className="hstack chapter-terms-list">
        {items.map((t) => (
          <span key={t.id} className="chapter-terms-item">
            <Term id={t.id}>{t.ko}</Term>
            <span className="mono mute chapter-terms-cat">{CATEGORY_LABEL[t.category]}</span>
          </span>
        ))}
      </div>
    </aside>
  )
}
