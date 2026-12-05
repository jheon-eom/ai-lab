import { chapters, quizChapterIds } from '../chapters'
import { learningPaths, pathProgress } from '../learning/paths'
import { useLearningPath } from '../learning/useLearningPath'

const noProgress: ReadonlySet<string> = new Set()

export function LearningStart({ onNavigate, understood = noProgress }: {
  onNavigate: (hash: string) => void
  understood?: ReadonlySet<string>
}) {
  const { path, selectPath } = useLearningPath()
  const goal = path ?? learningPaths[0]
  const progress = pathProgress(goal, understood, quizChapterIds)
  const navigate = (id: string) => { selectPath(goal.id); onNavigate(id) }
  return (
    <section className="learning-start" aria-labelledby="learning-start-title">
      <div>
        <span className="eyebrow-label">나에게 맞는 시작점</span>
        <h2 id="learning-start-title">배우고 싶은 것부터 골라보세요.</h2>
        <p className="dim">시작할 세 장부터 안내할게요. 각 장의 끝에서 선택한 경로로 이어갈 수 있어요.</p>
      </div>
      <div className="learning-goals" role="group" aria-label="학습 목적">
        {learningPaths.map(item => <button type="button" key={item.id} aria-pressed={goal.id === item.id} onClick={() => selectPath(item.id)}>{item.label}</button>)}
      </div>
      <div className="learning-recommendation" aria-live="polite" aria-atomic="true">
        <p><strong>{goal.outcome}</strong><br /><span className="dim">{goal.note}</span></p>
        <ol className="learning-steps">
          {goal.chapters.slice(0, 3).map((id, index) => {
            const chapter = chapters.find(c => c.id === id)!
            return <li key={id}><button type="button" onClick={() => navigate(id)}><span className="learning-step-number" aria-hidden="true">{index + 1}</span><span>{chapter.title}{understood.has(id) && <small className="learning-step-status">확인 문제 통과</small>}</span><span aria-hidden="true">→</span></button></li>
          })}
        </ol>
      </div>
      <details className="learning-path-outline" key={goal.id}>
        <summary>전체 추천 경로 <span>{goal.chapters.length}장 · 확인 문제 {progress.passed}/{progress.total}장 통과</span></summary>
        <ol>
          {goal.chapters.map(id => {
            const chapter = chapters.find(c => c.id === id)!
            return <li key={id}><button type="button" onClick={() => navigate(id)}><span>{chapter.title}</span><span className="learning-path-status">{understood.has(id) ? '통과' : chapter.hasQuiz ? '학습하기 →' : '안내 읽기 →'}</span></button></li>
          })}
        </ol>
      </details>
      <p className="learning-method">한 장의 학습 순서: <strong>핵심 설명 읽기 → 실습에서 바꿔보기 → 확인 문제 풀기 → 내 말로 설명하기</strong><br />심화는 선택이에요. 경로 밖의 장도 언제든 볼 수 있어요. 고른 경로는 이 탭을 닫기 전까지 기억해요.</p>
    </section>
  )
}
