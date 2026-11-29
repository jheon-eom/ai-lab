import { chapters } from '../chapters'
import { nextInPath } from '../learning/paths'
import { recallPrompts } from '../learning/recall'
import { useLearningPath } from '../learning/useLearningPath'
import { focusLearningTarget } from './learningNavigation'

export function ChapterCheckpoint({ passed, chapterId, onNavigate }: {
  passed: boolean
  chapterId?: string
  onNavigate?: (hash: string) => void
}) {
  const { path } = useLearningPath()
  const recall = chapterId ? recallPrompts[chapterId] : undefined
  const pathPosition = chapterId && path ? path.chapters.indexOf(chapterId) : -1
  const nextId = chapterId && path ? nextInPath(path, chapterId) : undefined
  const nextChapter = chapters.find(chapter => chapter.id === nextId)
  const reviewGoals = () => {
    const goals = document.querySelector<HTMLDetailsElement>('.learning-objectives')
    if (goals) goals.open = true
    focusLearningTarget(goals)
  }
  const navigate = (id: string) => {
    if (onNavigate) onNavigate(id)
    else window.location.assign(`#${id}`)
  }
  return (
    <aside className={`chapter-checkpoint${passed ? ' passed' : ''}`} aria-labelledby="checkpoint-title">
      <div>
        <span className="eyebrow-label">다음 장으로 가기 전에</span>
        <h2 id="checkpoint-title">{passed ? '배운 내용을 내 말로 설명해 볼까요?' : '읽은 내용을 한 번 확인해 보세요.'}</h2>
        <p>{passed ? '이 장의 확인 문제 통과 기록이 있어요. 이번에는 선택지 없이 떠올려 보세요.' : '스크롤 끝에 도착하는 것과 개념을 이해하는 것은 달라요. 확인 문제로 놓친 부분을 찾고, 해설에서 다시 살펴볼 수 있어요.'}</p>
      </div>
      <div className="checkpoint-actions">
        <button type="button" className={passed ? '' : 'primary'} onClick={() => focusLearningTarget(document.querySelector('.quiz-section'))}>{passed ? '확인 문제 다시 살펴보기' : '확인 문제 풀러 가기'}</button>
        <button type="button" onClick={reviewGoals}>학습 목표 다시 보기</button>
      </div>
      {recall && <div className="recall-practice" key={chapterId}>
        <span className="eyebrow-label">선택 과제 · 내 말로 설명하기</span>
        <p className="recall-question">{recall.question}</p>
        <p className="recall-instruction">먼저 소리 내어 답하거나 메모해 보세요. 그다음 아래 기준과 비교하세요.</p>
        <details className="recall-criteria">
          <summary>설명을 마쳤다면 확인할 기준</summary>
          <ul>{recall.criteria.map(criterion => <li key={criterion}>{criterion}</li>)}</ul>
          <nav className="recall-related" aria-label="연결해서 복습하기">
            <span>막혔다면 연결해서 복습하기</span>
            {recall.related.map(id => <button type="button" key={id} onClick={() => navigate(id)}>{chapters.find(chapter => chapter.id === id)?.title ?? id} →</button>)}
          </nav>
          <p className="recall-note">스스로 비교하는 활동이에요. 확인 문제 통과 기록은 바뀌지 않아요.</p>
        </details>
      </div>}
      {path && pathPosition >= 0 && <nav className="checkpoint-path" aria-label="선택한 학습 경로">
        <div><span className="eyebrow-label">{path.title}</span><p>추천 순서 {pathPosition + 1} / {path.chapters.length}장</p></div>
        {nextChapter ? <button type="button" onClick={() => navigate(nextChapter.id)}><span>이 경로의 다음 장</span><strong>{nextChapter.title} →</strong></button> : <button type="button" onClick={() => navigate('home')}><span>추천 경로의 마지막 장이에요</span><strong>홈에서 학습 기록 살펴보기 →</strong></button>}
      </nav>}
      <p className="checkpoint-note">다음 장은 언제든 볼 수 있어요. 심화 내용은 필요할 때 선택해서 읽으세요.</p>
    </aside>
  )
}
