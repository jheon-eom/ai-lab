import { useEffect, useMemo, useRef, useState } from 'react'
import { hasUnderstoodRecord, persistUnderstood } from '../hooks/useProgress'
import { PROGRESS_RESET_EVENT, readQuizDraft, writeQuizDraft } from '../hooks/quizDraft'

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
  const signature = JSON.stringify(questions)
  const [draft] = useState(() => readQuizDraft(chapterId, signature, questions.map(q => q.options.length)))
  const [answers, setAnswers] = useState<number[]>(() => draft?.answers ?? questions.map(() => -1))
  const [checked, setChecked] = useState(draft?.checked ?? false)
  const [draftSaved, setDraftSaved] = useState(true)
  const [progressSaved, setProgressSaved] = useState(() => hasUnderstoodRecord(chapterId))
  const [reviewing, setReviewing] = useState<number | null>(null)
  const rootRef = useRef<HTMLElement>(null)

  const focusQuestion = (index: number) => {
    requestAnimationFrame(() => {
      const question = rootRef.current?.querySelectorAll<HTMLElement>('.quiz-question')[index]
      question?.focus({ preventScroll: true })
      question?.scrollIntoView({ block: 'start', behavior: 'instant' })
    })
  }

  const allAnswered = answers.every((a) => a >= 0)
  const correctness = useMemo(
    () => answers.map((a, i) => a === questions[i].answer),
    [answers, questions],
  )
  const allCorrect = correctness.every(Boolean)

  const updateAttempt = (nextAnswers: number[], nextChecked: boolean) => {
    setAnswers(nextAnswers)
    setChecked(nextChecked)
    setDraftSaved(writeQuizDraft(chapterId, { signature, answers: nextAnswers, checked: nextChecked }))
  }

  useEffect(() => {
    const clear = () => {
      setAnswers(questions.map(() => -1))
      setChecked(false)
      setReviewing(null)
      setProgressSaved(false)
    }
    window.addEventListener(PROGRESS_RESET_EVENT, clear)
    return () => window.removeEventListener(PROGRESS_RESET_EVENT, clear)
  }, [questions])

  const check = () => {
    updateAttempt(answers, true)
    if (allCorrect) setProgressSaved(persistUnderstood(chapterId))
  }

  const reset = () => {
    updateAttempt(questions.map(() => -1), false)
    setReviewing(null)
    focusQuestion(0)
  }

  const retryMistakes = () => {
    const firstWrong = correctness.findIndex(correct => !correct)
    updateAttempt(answers.map((answer, index) => correctness[index] ? answer : -1), false)
    setReviewing(null)
    focusQuestion(firstWrong)
  }

  const scrollToReview = (id: string, index: number) => {
    const el = document.getElementById(id)
    if (!el) return
    setReviewing(index)
    el.setAttribute('tabindex', '-1')
    el.focus({ preventScroll: true })
    el.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
      block: 'start',
    })
    // Flash the target briefly so the user knows where they landed.
    el.classList.add('review-target-flash')
    window.setTimeout(() => el.classList.remove('review-target-flash'), 1400)
  }

  return (
    <section className="section quiz-section" ref={rootRef}>
      <h2>{title}</h2>
      <div className="dim" style={{ fontSize: 13, marginBottom: 10 }}>
        배운 내용을 확인해 보세요. 모두 맞히면 이 장의 이해 기록이 저장돼요.
      </div>
      <p className="quiz-draft-note" role="status">
        {draftSaved ? '선택한 답과 채점 결과는 이 탭에서 유지돼요. 다른 장이나 사전을 보고 돌아와도 이어서 풀 수 있어요.' : '이 브라우저에서는 답을 임시 저장할 수 없어요. 페이지를 떠나거나 새로고침하면 선택한 답이 사라질 수 있어요.'}
      </p>
      <div
        className="card padded"
        style={{
          borderColor: checked ? (allCorrect ? 'var(--accent-dim)' : '#f2af5555') : 'var(--border)',
        }}
      >
        {questions.map((q, qi) => (
          <fieldset key={qi} className="quiz-question" tabIndex={-1}>
            <legend>
              <span className="mono mute" style={{ marginRight: 8 }}>
                Q{qi + 1}.
              </span>
              {q.q}
            </legend>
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
                  state === 'correct'
                    ? 'var(--accent)'
                    : state === 'wrong'
                      ? 'var(--danger)'
                      : state === 'selected'
                        ? 'var(--accent-dim)'
                        : 'var(--border)'
                return (
                  <label
                    key={oi}
                    className="hstack quiz-option"
                    style={{
                      padding: '8px 10px',
                      background:
                        state === 'correct'
                          ? '#081014'
                          : state === 'wrong'
                            ? '#070f14'
                            : selected
                              ? '#081014'
                              : 'transparent',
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
                        updateAttempt(next, false)
                      }}
                    />
                    <span className="quiz-option-label">{opt}</span>
                    {checked && isCorrect && (
                      <span className="mono accent" style={{ marginLeft: 'auto', fontSize: 11 }}>
                        정답
                      </span>
                    )}
                    {checked && selected && !isCorrect && (
                      <span
                        className="mono"
                        style={{ marginLeft: 'auto', color: 'var(--danger)', fontSize: 11 }}
                      >
                        오답
                      </span>
                    )}
                  </label>
                )
              })}
            </div>
            {checked && (
              <div className="quiz-explanation">
                <b style={{ color: correctness[qi] ? 'var(--accent)' : 'var(--warn)' }}>해설</b>:{' '}
                {q.explain}
                {!correctness[qi] && q.review && (
                  <div>
                    <button
                      type="button"
                      className="quiz-review-link"
                      onClick={() => scrollToReview(q.review!.href, qi)}
                    >
                      ↑ 관련 설명 다시 보기 · {q.review.label}
                    </button>
                  </div>
                )}
              </div>
            )}
          </fieldset>
        ))}

        <div className="hstack quiz-actions" style={{ marginTop: 18 }} aria-live="polite">
          {!checked && (
            <span className="quiz-answer-count">
              {answers.filter((a) => a >= 0).length} / {questions.length}문제 선택
            </span>
          )}
          {!checked ? (
            <>
            {!allAnswered && <button type="button" onClick={() => focusQuestion(answers.findIndex(answer => answer < 0))}>아직 풀지 않은 문제로 이동</button>}
            <button className="primary" onClick={check} disabled={!allAnswered}>
              정답 확인
            </button>
            </>
          ) : (
            <>
              {allCorrect ? (
                <span className="chip accent">★ 확인 문제 통과 {progressSaved ? '(진행 상태에 저장됨)' : '(기록 저장 실패)'}</span>
              ) : (
                <span className="chip" style={{ color: 'var(--warn)', borderColor: '#f2af5555' }}>
                  {correctness.filter(Boolean).length} / {questions.length} 정답 · 해설을 보고 다시
                  시도
                </span>
              )}
              {!allCorrect && <button className="primary" onClick={retryMistakes}>틀린 문제만 다시 풀기</button>}
              <button onClick={reset}>다시 풀기</button>
              {allCorrect && progressSaved === false && <button type="button" onClick={() => setProgressSaved(persistUnderstood(chapterId))}>통과 기록 다시 저장</button>}
            </>
          )}
        </div>
      </div>
      {reviewing !== null && (
        <div className="quiz-review-return">
          <span>설명을 읽었다면</span>
          <button type="button" onClick={() => { focusQuestion(reviewing); setReviewing(null) }}>Q{reviewing + 1} 확인 문제로 돌아가기 ↓</button>
        </div>
      )}
    </section>
  )
}
