import { ChapterRef } from '../../../components/ChapterRef'
import type { DemoDoc } from '../types'

/**
 * C3에서 광범위하게 쓸 문서 카드. C1/C2에서는 "이 사례가 참고하는 문서" 표시에 사용.
 * 본문(body) 전체를 항상 보여주지는 않는다. 학습자가 클릭해 펼치도록 하고 "제한 문서" 상태는 요약만 노출.
 */
type Props = {
  doc: DemoDoc
  /** true면 항상 펼침. false면 사용자가 disclosure 버튼을 눌러야 본문이 나옴. */
  expanded?: boolean
  /** 원문 대신 짧은 이유를 대신 표시할 때(예: "권한 부족으로 본문 제공 안 함"). */
  bodyOverride?: string
  onToggle?: () => void
  /** 본문 안에서 강조할 부분 문자열. 첫 번째 등장 위치에 <mark>. C3 인용 이동 하이라이트용. */
  highlightSpan?: string
  /** 스크롤 타겟 id. 지정 시 카드 wrapper에 부여. C3에서 인용 클릭 → scrollIntoView 대상. */
  anchorId?: string
}

const statusLabel: Record<DemoDoc['status'], string> = {
  current: '현행',
  draft: '초안',
  deprecated: '폐기',
  unrelated: '범위 밖',
}

export function EvidenceCard({
  doc,
  expanded = false,
  bodyOverride,
  onToggle,
  highlightSpan,
  anchorId,
}: Props) {
  const restricted = doc.accessGroup === 'restricted'
  const bodyText = bodyOverride ?? doc.body
  const highlightIdx = highlightSpan ? bodyText.indexOf(highlightSpan) : -1
  return (
    <article
      id={anchorId}
      className={`evidence-card evidence-status-${doc.status}${restricted ? ' evidence-restricted' : ''}`}
    >
      <header className="evidence-head">
        <div className="evidence-title">
          <span className="mono mute evidence-id">{doc.id}</span>
          <span className="evidence-title-text">{doc.title}</span>
        </div>
        <div className="evidence-meta">
          <span className={`chip evidence-status-chip evidence-status-chip-${doc.status}`}>
            {statusLabel[doc.status]}
          </span>
          <span className="chip mono evidence-version-chip">v{doc.version}</span>
          <span className="mono mute evidence-updated">{doc.updatedAt}</span>
        </div>
      </header>
      <div className="mono mute evidence-source">{doc.source}</div>
      {onToggle ? (
        <button
          type="button"
          className="evidence-toggle"
          aria-expanded={expanded}
          onClick={onToggle}
        >
          {expanded ? '본문 접기' : '본문 펼치기'} ▾
        </button>
      ) : null}
      {expanded ? (
        <pre className="evidence-body">
          {highlightSpan && highlightIdx >= 0 ? (
            <>
              {bodyText.slice(0, highlightIdx)}
              <mark className="evidence-highlight">{highlightSpan}</mark>
              {bodyText.slice(highlightIdx + highlightSpan.length)}
            </>
          ) : (
            bodyText
          )}
        </pre>
      ) : null}
      {restricted ? (
        <div className="evidence-restricted-hint dim">
          제한 문서 · viewer는 본문에 접근할 수 없습니다. <ChapterRef id="harness-permissions" />에서 권한 정책이 이 규칙을 강제합니다.
        </div>
      ) : null}
      <div className="mono mute evidence-budget">
        교육용 길이 단위 = {doc.charBudget}자 (실제 토큰 수와는 다름)
      </div>
    </article>
  )
}
