import { useMemo, useState } from 'react'
import { persistUnderstood } from '../hooks/useProgress'

export type QuizQuestion = {
  q: string
  options: string[]
  answer: number // index of correct option
  explain: string
  /**
   * 오답 시 다시 읽어볼 원 설명 앵커.
   * `href`는 챕터 내부 요소 id (# 없이). 필요하면 챕터 본문의 관련 섹션에 `id`를 붙여 둔다.
   */
  review?: { label: string; href: string }
}

type Props = {
  chapterId: string
  title?: string
  questions: QuizQuestion[]
}

/**
 * 챕터 하단에 두는 짧은 확인 문제 카드. 모든 문항을 맞추면 이 챕터를
 * "확인 문제 통과(understood)"로 표시하고 진행 상태를 저장한다. 스크롤에 의한
 * "방문(visited)"과는 별도의 신호로 관리한다.
 */
export function Quiz({ chapterId, title = '확인 문제', questions }: Props) {
  const [answers, setAnswers] = useState<number[]>(() => questions.map(() => -1))
  const [checked, setChecked] = useState(false)

  const allAnswered = answers.every((a) => a >= 0)
  const correctness = useMemo(() => answers.map((a, i) => a === questions[i].answer), [answers, questions])
  const allCorrect = correctness.every(Boolean)

  const check = () => {
    setChecked(true)
    if (allCorrect) persistUnderstood(chapterId)
  }

  const reset = () => {
    setAnswers(questions.map(() => -1))
    setChecked(false)
  }

  const scrollToReview = (id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    // Flash the target briefly so the user knows where they landed.
    el.classList.add('review-target-flash')
    window.setTimeout(() => el.classList.remove('review-target-flash'), 1400)
  }

  return (
    <section className="section">
      <h3>{title}</h3>
      <div className="dim" style={{ fontSize: 13, marginBottom: 10 }}>
        모두 맞히면 이 챕터가 <b>확인 문제 통과(★)</b>로 저장됩니다. 스크롤만으론 "방문(✓)"만 표시돼요.
      </div>
      <div className="card padded" style={{ borderColor: checked ? (allCorrect ? 'var(--accent-dim)' : '#ffb84d55') : 'var(--border)' }}>
        {questions.map((q, qi) => (
          <div key={qi} style={{ marginBottom: qi === questions.length - 1 ? 0 : 20 }}>
            <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 8 }}>
              <span className="mono mute" style={{ marginRight: 8 }}>Q{qi + 1}.</span>
              {q.q}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {q.options.map((opt, oi) => {
                const selected = answers[qi] === oi
                const isCorrect = q.answer === oi
                const state = checked
                  ? isCorrect
                    ? 'correct'
                    : selected
                      ? 'wrong'
                      : 'idle'
                  : selected
                    ? 'selected'
                    : 'idle'
                const color =
                  state === 'correct' ? 'var(--accent)' :
                  state === 'wrong' ? 'var(--danger)' :
                  state === 'selected' ? 'var(--accent-dim)' : 'var(--border)'
                return (
                  <label
                    key={oi}
                    className="hstack"
                    style={{
                      padding: '8px 10px',
                      background: state === 'correct' ? '#0d1512' : state === 'wrong' ? '#1a0d0f' : selected ? '#0d1512' : 'transparent',
                      border: `1px solid ${color}`,
                      borderRadius: 8,
                      cursor: checked ? 'default' : 'pointer',
                    }}
                  >
                    <input
                      type="radio"
                      name={`${chapterId}-q${qi}`}
                      checked={selected}
                      disabled={checked}
                      onChange={() => {
                        const next = answers.slice()
                        next[qi] = oi
                        setAnswers(next)
                      }}
                    />
                    <span style={{ fontSize: 13 }}>{opt}</span>
                    {checked && isCorrect && <span className="mono accent" style={{ marginLeft: 'auto', fontSize: 11 }}>정답</span>}
                    {checked && selected && !isCorrect && <span className="mono" style={{ marginLeft: 'auto', color: 'var(--danger)', fontSize: 11 }}>오답</span>}
                  </label>
                )
              })}
            </div>
            {checked && (
              <div className="dim" style={{ fontSize: 12, marginTop: 8, paddingLeft: 4 }}>
                <b style={{ color: correctness[qi] ? 'var(--accent)' : 'var(--warn)' }}>해설</b>: {q.explain}
                {!correctness[qi] && q.review && (
                  <div>
                    <button
                      type="button"
                      className="quiz-review-link"
                      onClick={() => scrollToReview(q.review!.href)}
                    >
                      ↑ 관련 설명 다시 보기 · {q.review.label}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}

        <div className="hstack" style={{ marginTop: 18 }}>
          {!checked ? (
            <button className="primary" onClick={check} disabled={!allAnswered}>정답 확인</button>
          ) : (
            <>
              {allCorrect ? (
                <span className="chip accent">★ 확인 문제 통과 (진행 상태에 저장됨)</span>
              ) : (
                <span className="chip" style={{ color: 'var(--warn)', borderColor: '#ffb84d55' }}>
                  {correctness.filter(Boolean).length} / {questions.length} 정답 · 해설을 보고 다시 시도
                </span>
              )}
              <button onClick={reset}>다시 풀기</button>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
