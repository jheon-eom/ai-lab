import { useState, useRef } from 'react'
import { useSteps, type StepState } from './Steps'

export const question = '오늘 비가 많이 온다는데 출근할 때 뭘 챙겨야 할까?'
const opening = '비가 많이 온다면 '
const starts = ['우산', '방수', '여벌'] as const
export type Start = (typeof starts)[number]

// Each row is a small, illustrative distribution, not a live model response.
// After the learner chooses the first token, the replay follows the first candidate.
type Candidates = [string, number][]
const first: Candidates = [
  ['우산', 68],
  ['방수', 21],
  ['여벌', 11],
]
const paths: Record<Start, Candidates[]> = {
  우산: [
    [
      ['을', 82],
      ['과', 11],
      ['은', 7],
    ],
    [
      [' 꼭', 60],
      [' 미리', 25],
      [' 하나', 15],
    ],
    [
      [' 챙기세요.', 75],
      [' 가져가세요.', 15],
      [' 준비하세요.', 10],
    ],
  ],
  방수: [
    [
      [' 신발', 61],
      [' 가방', 23],
      [' 재킷', 16],
    ],
    [
      ['을', 76],
      ['이', 14],
      ['과', 10],
    ],
    [
      [' 신으세요.', 55],
      [' 준비하세요.', 32],
      [' 챙기세요.', 13],
    ],
  ],
  여벌: [
    [
      [' 양말', 58],
      ['의', 30],
      [' 옷', 12],
    ],
    [
      ['을', 64],
      ['도', 23],
      ['이', 13],
    ],
    [
      [' 챙기세요.', 72],
      [' 준비하세요.', 18],
      [' 가져가세요.', 10],
    ],
  ],
}

function Continuation({ word }: { word: Start }) {
  return (
    <>
      <strong>{word}</strong>
      {paths[word].map((row) => row[0][0]).join('')}
    </>
  )
}

export function GuessToken({ choice, choose }: { choice: Start | null; choose: (s: Start) => void }) {
  return (
    <>
      <div className="j-message">{question}</div>
      <section className="j-surface j-chat">
        <small>AI　/　답변 생성 예시</small>
        <div className="j-utterance">
          {['비가 ', '많이 ', '온다면 '].map((piece, i) => (
            <span key={piece} style={{ animationDelay: i * 320 + 'ms' }}>
              {piece}
            </span>
          ))}
          <strong key={choice}>{choice ?? '___'}</strong>
        </div>
        <div className="j-freeze">
          <small>Ⅱ　잠깐, 여기서 멈춰 볼게요.</small>
          <h2>이번에는 당신이 AI입니다.</h2>
          <p>비 오는 출근길을 떠올리며 다음에 이어질 말을 하나 골라 보세요.</p>
          <div className="j-picks">
            {starts.map((word) => (
              <button key={word} aria-pressed={word === choice} onClick={() => choose(word)}>
                {word}
              </button>
            ))}
          </div>
          <p aria-live="polite">
            {choice
              ? '‘' + choice + '’ 뒤에는 어떤 말이 자연스러울까요? 이제 모델의 후보를 열어 보세요.'
              : '여러 답이 가능해요. 어떤 말을 먼저 떠올렸나요?'}
          </p>
        </div>
      </section>
    </>
  )
}

export function TokenLab({
  word,
  setWord,
  steps,
}: {
  word: Start
  setWord: (s: Start) => void
  steps: StepState
}) {
  const lab = useRef<HTMLElement>(null)
  const { frame, controls, seek } = useSteps(steps, 1 + paths[word].length, '토큰')
  const [inside, setInside] = useState(false)
  const [compared, setCompared] = useState(false)
  const showEndings = frame === 3 || compared
  const path = paths[word]
  const tokens = [word, ...path.map((row) => row[0][0])]
  const rows = [first, ...path]
  const picked = tokens[frame]
  return (
    <div className="j-lab">
      <div className="j-message">{question}</div>
      <div className="j-compare">
        <section className="j-surface" ref={lab} tabIndex={-1} aria-label="다음 토큰 예측">
          <div className="j-row">
            <small>답변에 붙은 토큰</small>
            {frame === 0 && <small>선택 · {word}</small>}
          </div>
          <div className="j-tape" aria-live="polite">
            {opening}
            {tokens.slice(0, frame + 1).map((token, i) => (
              <span key={word + i} className={frame === i ? 'j-picked' : ''}>
                {token}
              </span>
            ))}
          </div>
          <div className="j-row">
            <small>{frame === 0 ? '첫 토큰 후보' : '‘' + tokens[frame - 1].trim() + '’ 뒤의 후보'}</small>
            <small>교육용 확률</small>
          </div>
          <div className="j-distribution" key={word + frame}>
            {rows[frame].map(([token, value]) => (
              <div key={token} className={token === picked ? 'j-chosen' : ''}>
                <b>{token.trim()}</b>
                <div>
                  <i style={{ width: value + '%' }} />
                </div>
                <span>
                  {value}% {token === picked ? '✓' : ''}
                </span>
              </div>
            ))}
          </div>
          <p>
            {frame === 0
              ? '문장을 이루는 작은 조각을 토큰이라고 해요. 모델은 다음 토큰의 확률을 계산합니다. 이번에는 선택한 ‘' +
                word +
                '’부터 이어 씁니다.'
              : frame === 3
                ? '앞서 고른 토큰까지 입력에 붙이고 다음 확률을 다시 계산했습니다. 이 과정을 반복해 문장이 만들어집니다.'
                : '질문과 지금까지 쓴 답변을 함께 보고, 새 후보 중 확률이 가장 높은 ‘' +
                  picked.trim() +
                  '’' +
                  (frame === 1 ? ' 토큰을 붙였습니다.' : ' 토큰을 이어 붙였습니다.')}
          </p>
          {controls}
          <small>토큰 분할과 확률은 설명을 위한 예시입니다.</small>
        </section>
        <section className="j-fork">
          <h2>같은 질문에 다른 대답이 나오는 이유</h2>
          <p>
            확률에 따라 토큰을 뽑는 방식을 샘플링이라고 해요. 여기서는 첫 토큰을 직접 바꾸고, 그 뒤에는 매번
            확률이 가장 높은 후보를 붙입니다.
          </p>
          <div className="j-paths">
            {starts.map((start) => (
              <button
                key={start}
                aria-pressed={start === word}
                onClick={() => {
                  setCompared(true)
                  setInside(false)
                  setWord(start)
                  seek(0)
                  lab.current?.focus({ preventScroll: true })
                  if ((lab.current?.getBoundingClientRect().top ?? 0) < 0)
                    lab.current?.scrollIntoView({ block: 'start' })
                }}
              >
                <span>
                  {opening}
                  {showEndings ? (
                    <Continuation word={start} />
                  ) : (
                    <>
                      <strong>{start}</strong> …
                    </>
                  )}
                </span>
                <small>{start === word ? '현재 경로' : '경로 보기'} ↗</small>
              </button>
            ))}
          </div>
          {showEndings && (
            <div className="j-takeaway j-rise">
              ‘우산’ 다음엔 <strong>을</strong>, ‘방수’ 다음엔 <strong>신발</strong>. 방금 붙인 말이 다음
              예측의 입력이 됩니다.
            </div>
          )}
        </section>
      </div>
      <div className="j-under">
        <p>이제 문장 네 줄로 다음 단어를 예측하는 모델을 직접 만들어 보세요.</p>
        <button aria-expanded={inside} onClick={() => setInside(!inside)}>
          다음 토큰의 확률은 어디서 나올까요? {inside ? '−' : '＋'}
        </button>
        {inside && (
          <div className="j-depth">
            {[
              '후보마다 점수를 매겨 확률로 바꿉니다.',
              'Transformer가 앞의 토큰들 사이의 관계를 반영합니다.',
              '여러 신경망 층이 토큰을 나타내는 숫자를 갱신합니다.',
              '그 안에서는 행렬 곱 같은 연산이 반복됩니다.',
            ].map((text, i) => (
              <div key={text} style={{ animationDelay: i * 320 + 'ms' }}>
                {i > 0 && <span>↓</span>}
                {text}
              </div>
            ))}
            <p>이 많은 계산의 출발점인 ‘다음에 올 말 맞히기’부터 직접 만들어 봅시다.</p>
          </div>
        )}
      </div>
    </div>
  )
}
