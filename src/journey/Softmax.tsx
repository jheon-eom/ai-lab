import { useState } from 'react'
import { SourceFile } from './SourceFile'
import { useSteps, type StepState } from './Steps'
import { recent } from './evaluationData'
import { trials } from './samplingData'
import {
  baseScores,
  distribution,
  list,
  pct,
  sample,
  softmaxFile,
  targets,
  words,
  type Distribution,
} from './softmaxData'
import {
  ConfidencePractice,
  ConfidenceRecord,
  type ConfidenceProps,
  type Confidence,
} from './ConfidencePractice'
import './softmax.css'

type Props = ConfidenceProps & {
  stage: number
  steps: StepState
  screen?: 'first' | 'cause' | Confidence['stage']
}
function Bars({ d }: { d: Distribution }) {
  return (
    <div className="sm-bars">
      <div className="sm-bar">
        <small>토큰</small>
        <small>로짓</small>
        <small>비율</small>
        <small>확률</small>
      </div>
      {words.map((word, i) => (
        <div className={'sm-bar' + (d.winners.includes(i) ? ' sm-best' : '')} key={word}>
          <b>{word}</b>
          <code>{d.logits[i]}</code>
          <i aria-hidden="true">
            <span style={{ width: d.probabilities[i] * 100 + '%' }} />
          </i>
          <strong>{pct(d.probabilities[i])}</strong>
        </div>
      ))}
      <div className="j-row">
        <small>확률 합</small>
        <strong>{(d.probabilities.reduce((a, b) => a + b, 0) * 100).toFixed(2)}%</strong>
      </div>
    </div>
  )
}
function Editor({ d, index, steps }: { d: Distribution; index: number; steps: StepState }) {
  const [selected, inspect] = useState<number | null>(null)
  const file = softmaxFile(d, index)
  const frames = [
    { title: '점수와 단어 연결', lines: [1, 2, 3], out: list(d.logits) },
    { title: '최댓값 빼기', lines: [4], out: list(d.shifted) },
    { title: '지수와 합 구하기', lines: [5, 6], out: '합 = ' + d.total.toFixed(6) },
    { title: '확률 합과 1위 확인', lines: [7, 8, 9], out: list(d.probabilities) },
    {
      title: '정답 확률로 채점',
      lines: [10, 11, 12],
      out: d.top + ' · ' + d.losses[index].toFixed(3) + '비트',
    },
  ]
  const { frame, controls } = useSteps(steps, frames.length, '코드')
  const current = frames[frame]
  return (
    <div className="j-ide">
      <aside>
        <small>▾　MY-AI</small>
        <button aria-pressed="true" onClick={() => inspect(null)}>
          {file.name}
          <span className="j-role">{file.role}</span>
        </button>
      </aside>
      <section className="j-editor">
        <SourceFile file={file} selected={selected} inspect={inspect} highlighted={current.lines} />
        <section className="j-shell">
          <small>{frame === 4 ? '터미널 출력 예시' : '중간값 해설'}</small>
          <code>$ python softmax.py</code>
          <div className="j-output" aria-live="polite">
            {current.out}
          </div>
          {controls}
        </section>
      </section>
      <section className="j-preview">
        <small>실행 과정　/　{frame + 1} of 5</small>
        <h2>{current.title}</h2>
        <p>{recent[index]}</p>
        <div className="j-output">
          정답 · {words[targets[index]]}
          <br />
          정답 확률 {pct(d.probabilities[targets[index]])}
        </div>
        <p>
          4행에서 가장 큰 값을 빼면 지수 계산이 넘치는 문제를 피할 수 있습니다. 모든 점수에 1000을 더해 확인해
          보세요.
        </p>
      </section>
    </div>
  )
}

function Lab({ state, update, stage, steps }: Props) {
  const { apple = baseScores[5], offset = false, index = 0, roll = 16 } = state
  const d = distribution(apple, offset)
  const draw = sample(d.probabilities, roll / 100)
  const picked = draw.findIndex((r) => r.chosen)
  const choices = (
    <div className="j-choices" role="group" aria-label="사과 로짓">
      {[-2, 0, 1.5, 3, 6].map((n, i) => (
        <button key={n} aria-pressed={apple === n} onClick={() => update({ apple: n })}>
          {['−2', '0 · 초기값', '1.5 · 동점', '3', '6'][i]}
        </button>
      ))}
    </div>
  )
  const shift = (
    <div className="j-choices">
      <button aria-pressed={offset} onClick={() => update({ offset: !offset })}>
        {offset ? '공통 이동 취소' : '모든 로짓에 1000 더하기'}
      </button>
    </div>
  )
  const target = (
    <div className="j-choices" role="group" aria-label="검증 메모">
      {recent.map((text, i) => (
        <button key={text} aria-pressed={index === i} onClick={() => update({ index: i })}>
          {i + 1}번 · {words[targets[i]]}
        </button>
      ))}
    </div>
  )
  if (stage === 1)
    return (
      <>
        <small>사과 로짓 조정　/　공통 이동 전</small>
        {choices}
        {shift}
        {target}
        <Editor d={d} index={index} steps={steps} />
      </>
    )
  if (stage === 2)
    return (
      <>
        <small>사과 로짓 조정　/　공통 이동 전 {offset ? '· 전체 +1000 적용 중' : ''}</small>
        {choices}
        <div className="j-duo sm-pair">
          <section className="j-surface">
            <h2>1위 추천과 추첨을 비교하세요</h2>
            <Bars d={d} />
            <div className="j-output">1위 추천 · {d.top}</div>
            <small>동점이면 공동 1위를 모두 표시합니다. 표의 백분율은 반올림했습니다.</small>
          </section>
          <section className="j-surface">
            <small>샘플링 실습의 첫 추첨값 네 개</small>
            <h2>같은 확률로 다른 단어 뽑기</h2>
            <div className="j-choices" role="group" aria-label="추첨값 선택">
              {trials.map(([value]) => (
                <button
                  key={value}
                  aria-pressed={roll === Math.round(value * 100)}
                  onClick={() => update({ roll: Math.round(value * 100) })}
                >
                  {value.toFixed(2)}
                </button>
              ))}
            </div>
            <div className="sm-track" aria-hidden="true">
              {draw.map((r, i) => (
                <span
                  key={i}
                  className={r.chosen ? 'sm-selected' : ''}
                  style={{ width: d.probabilities[i] * 100 + '%' }}
                />
              ))}
              <i style={{ left: roll + '%' }} />
            </div>
            <input
              className="sm-range"
              type="range"
              aria-label="추첨 위치"
              min="0"
              max="99"
              value={roll}
              onChange={(e) => update({ roll: Number(e.target.value) })}
            />
            <div className="j-output" role="status">
              추첨값 {(roll / 100).toFixed(2)} → {words[picked]}
              <br />
              구간 [{draw[picked].start.toFixed(4)}, {draw[picked].end.toFixed(4)})
            </div>
            <p>표의 순서대로 확률만큼 구간을 배정합니다. 왼쪽 끝은 포함하고 오른쪽 끝은 제외합니다.</p>
            <small>
              구간 경계는 네 자리로 표시하며 실제 선택은 반올림 전에 계산합니다. 미등록 기호도 포함한 여섯
              후보 전체를 사용합니다.
            </small>
          </section>
        </div>
      </>
    )
  if (stage === 3)
    return (
      <section className="j-surface sm-panel">
        <small>모델 평가 실습에서 가져온 검증 메모 4건</small>
        <h2>같은 1위라도 손실은 같을까요?</h2>
        <p>
          ‘오늘 나는’ 다음에 고객이 쓴 세 번째 단어만 채점합니다. 사과 로짓만 바꾸고 메모별 손실을 비교하세요.
        </p>
        <small>사과 로짓 조정　/　공통 이동 전 {offset ? '· 전체 +1000 적용 중' : ''}</small>
        {choices}
        <div className="j-output" aria-live="polite">
          1위 · {d.top}　/　평균 손실 {d.mean.toFixed(3)}비트　/　PPL {d.ppl.toFixed(2)}
        </div>
        {recent.map((text, i) => (
          <div className="sm-row" key={text}>
            <b>{text}</b>
            <span>
              정답 확률 {pct(d.probabilities[targets[i]])} · {d.losses[i].toFixed(3)}비트
            </span>
          </div>
        ))}
        <p>
          사과 로짓을 3에서 6으로 올리면 1위는 유지됩니다. 바나나가 정답인 2번은 더 큰 손실을 냅니다. 나머지
          세 건의 손실도 함께 보세요.
        </p>
        <small>
          이 메모를 보고 조정한 설정의 성능은 별도 자료에서 재검증해야 합니다. 문의 전송 실험은 별도 점수를
          사용합니다.
        </small>
      </section>
    )
  return (
    <>
      <p>
        임베딩 실습의 ‘오늘 나는’에 v2를 적용한 과일 점수는 바나나 1.5, 사과 0입니다. 앞에 기존 어휘 네 개의
        교육용 점수를 더해 전체 여섯 후보를 비교합니다.
      </p>
      <div className="j-duo sm-pair">
        <section className="j-surface">
          <small>출력 점수　/　로짓</small>
          <h2>사과 점수만 바꿔 보세요</h2>
          {choices}
          <Bars d={d} />
          <div className="j-output" role="status">
            최고 확률 · {d.top} {pct(d.probabilities[d.winners[0]])}
          </div>
          <small>
            확률은 소수 둘째 자리까지 표시합니다. 사과 점수를 바꾸면 다른 토큰의 확률도 달라집니다.
          </small>
        </section>
        <section className="j-surface">
          <small>Softmax　/　점수에서 확률까지</small>
          <h2>여섯 값의 합을 1로 만들기</h2>
          <div className="sm-steps">
            <small>① 모든 점수에서 최댓값 {d.max} 빼기</small>
            <code>{list(d.shifted)}</code>
            <small>② 각 값에 지수 함수 적용</small>
            <code>{list(d.weights)}</code>
            <small>③ 여섯 값을 더하고 각각을 합으로 나누기</small>
            <code>
              사과 · {d.weights[5].toFixed(5)} ÷ {d.total.toFixed(5)} ≈ {pct(d.probabilities[5])}
            </code>
          </div>
          {shift}
          <p>
            {offset
              ? '원래 점수에 바로 지수 함수를 쓰면 수치가 너무 커집니다. 최댓값을 뺀 뒤의 값과 확률은 이동 전과 같습니다.'
              : '모든 점수에 같은 값을 더하면 순위와 확률이 어떻게 될까요?'}
          </p>
          <small>메모장의 예시 점수이며 실제 고객이 단어를 선택할 확률을 측정한 값은 아닙니다.</small>
        </section>
      </div>
    </>
  )
}

export default function Softmax(props: Props) {
  if (props.screen) return <ConfidencePractice key={props.screen} {...props} />
  return (
    <>
      <Lab {...props} />
      <ConfidenceRecord state={props.state} reset={props.reset} />
    </>
  )
}
