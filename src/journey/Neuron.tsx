import { TriagePractice, TriageRecord, type Triage } from './Triage'
import { useState } from 'react'
import { SourceFile } from './SourceFile'
import { useSteps, type StepState } from './Steps'
import { cases, initial, neuronFile, predict, type Settings } from './neuronData'
import './neuron.css'

type Controls = { value: Settings; change: (patch: Partial<Settings>) => void }

function Inputs({ value, change }: Controls) {
  return (
    <>
      <div className="j-choices" role="group" aria-label="메모 입력">
        {['오늘 나는', '어제 나는'].map((label, i) => (
          <button key={label} aria-pressed={value.day === 1 - i} onClick={() => change({ day: 1 - i })}>
            {label}
          </button>
        ))}
      </div>
      <div className="j-choices" role="group" aria-label="직전 선택">
        {['사과', '바나나'].map((label, i) => (
          <button key={label} aria-pressed={value.apple === 1 - i} onClick={() => change({ apple: 1 - i })}>
            직전 {label}
          </button>
        ))}
      </div>
    </>
  )
}

function Output({ value }: { value: Settings }) {
  const { time, history, score, result, prompt, previous } = predict(value)
  return (
    <div className="nn-output" aria-live="polite">
      <small>뉴런의 계산　 /　 입력 × 가중치</small>
      <div className="nn-term">
        <span>오늘</span>
        <code>
          {value.day} × {value.timeWeight}
        </code>
        <b>{time}</b>
      </div>
      <div className="nn-term">
        <span>직전 사과</span>
        <code>
          {value.apple} × {value.historyWeight}
        </code>
        <b>{history}</b>
      </div>
      <div className="nn-term">
        <span>편향</span>
        <small>항상 더함</small>
        <b>{value.bias}</b>
      </div>
      <div className="j-row nn-score">
        <span>출력 점수</span>
        <strong>{score}</strong>
      </div>
      <div className="nn-scale" aria-hidden="true">
        <i style={{ left: ((score + 9) / 18) * 100 + '%' }} />
      </div>
      <div className="j-row">
        <small>음수 · 사과</small>
        <small>0 · 동점</small>
        <small>양수 · 바나나</small>
      </div>
      <div className="j-paper">
        <small>고객 메모장　 /　 직전 선택은 {previous}</small>
        <div>
          {prompt} <b>{result}</b>
        </div>
        <small>{score === 0 ? '공동 1위 두 개' : '단독 1위 한 개'} 추천</small>
      </div>
    </div>
  )
}

const weights = { timeWeight: '오늘 가중치', historyWeight: '직전 사과 가중치', bias: '편향' }
function Weights({ value, change }: Controls) {
  return (
    <>
      {(Object.keys(weights) as (keyof typeof weights)[]).map((key) => (
        <label className="nn-weight" key={key}>
          <span className="j-row">
            {weights[key]}
            <b>{value[key]}</b>
          </span>
          <input
            type="range"
            aria-label={weights[key]}
            min="-3"
            max="3"
            step="1"
            value={value[key]}
            onChange={(e) => change({ [key]: Number(e.target.value) })}
          />
        </label>
      ))}
      <div className="j-row">
        <small>조절 범위　−3 ~ 3</small>
        <button
          onClick={() =>
            change({
              timeWeight: initial.timeWeight,
              historyWeight: initial.historyWeight,
              bias: initial.bias,
            })
          }
        >
          가중치와 편향 초기화
        </button>
      </div>
    </>
  )
}

function Editor({ value, change, steps }: Controls & { steps: StepState }) {
  const [selected, inspect] = useState<number | null>(null)
  const { score, result, time, history, prompt, previous } = predict(value)
  const frames = [
    {
      lines: [1, 2],
      title: '두 단서를 숫자로 바꾸기',
      out: `${prompt} → ${value.day}　직전 ${previous} → ${value.apple}`,
    },
    {
      lines: [3, 4, 5],
      title: '가중치와 편향 읽기',
      out: `오늘 × ${value.timeWeight}　직전 사과 × ${value.historyWeight}　편향 ${value.bias}`,
    },
    { lines: [6], title: '점수 계산하기', out: `${time} + (${history}) + (${value.bias}) = ${score}` },
    {
      lines: score > 0 ? [7, 8] : score < 0 ? [7, 9, 10] : [7, 9, 11, 12],
      title: '점수에 따라 추천하기',
      out: result,
    },
  ]
  const { frame, controls } = useSteps(steps, frames.length, '코드')
  const current = frames[frame]
  const file = neuronFile(value)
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
          <small>{frame === 3 ? '터미널 출력 예시' : '중간값 해설'}</small>
          <code>$ python neuron.py</code>
          <div className="j-output" aria-live="polite">
            {current.out}
          </div>
          {controls}
        </section>
      </section>
      <section className="j-preview">
        <small>실행 과정　 /　 {frame + 1} of 4</small>
        <h2>{current.title}</h2>
        <Inputs value={value} change={change} />
        <p>입력을 바꾸면 같은 코드 단계에서 값과 줄별 해설이 함께 바뀝니다.</p>
        {frame === 3 && (
          <div className="j-paper">
            <small>고객 메모장</small>
            <div>
              {prompt} <b>{result}</b>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}

function Challenge({ value, change }: Controls) {
  const rows = cases.map((row) => ({ ...row, ...predict({ ...value, ...row }) }))
  const hits = rows.filter((r) => r.result === r.expected).length
  return (
    <div className="j-duo nn-pair">
      <section className="j-surface">
        <h2>네 가지 조건을 모두 만족시켜 보세요</h2>
        <p>
          오늘이고 직전에 바나나를 고른 경우에만 바나나를 추천하세요. 나머지는 사과를 추천합니다. 동점은
          통과하지 않습니다.
        </p>
        <Weights value={value} change={change} />
        <details>
          <summary>힌트 보기</summary>
          <p>
            초기값으로 돌아가 직전 사과 가중치를 −1보다 낮춰 보세요. 직전 선택이 바나나인 두 행의 점수는
            그대로입니다.
          </p>
        </details>
      </section>
      <section className="j-surface" aria-live="polite">
        <div className="j-row">
          <h2>추천 검사</h2>
          <strong>{hits} / 4 통과</strong>
        </div>
        {rows.map((row) => (
          <div className="nn-case" key={row.prompt + row.previous}>
            <div className="j-row">
              <b>
                {row.prompt} · 직전 {row.previous}
              </b>
              <span>{row.result === row.expected ? '통과' : '수정 필요'}</span>
            </div>
            <small>
              목표 {row.expected}　/　점수 {row.score} → {row.result}
            </small>
          </div>
        ))}
        <div className="j-output">
          {hits === 4
            ? '과제 완료 · 네 조건을 모두 만족했습니다. 실제 고객의 선호도는 별도 검증 메모로 확인해야 합니다.'
            : '수정이 필요한 행에서 어떤 입력이 1인지 확인하세요. 편향을 바꾸면 모든 행이 영향을 받습니다.'}
        </div>
        <small>
          교육용 요구사항 네 건입니다. 편향을 올리면 모든 점수가 올라갑니다. 문의 분류 기준을 낮추는 것과 어떤
          점이 비슷할까요?
        </small>
      </section>
    </div>
  )
}

type NeuronProps = {
  stage: number
  steps: StepState
  screen?: 'first' | 'cause' | Triage['stage']
  state: Triage
  update: (patch: Triage) => void
  reset: () => void
}

export default function Neuron({ stage, steps, screen, state, update, reset }: NeuronProps) {
  if (screen) return <TriagePractice key={screen} state={state} update={update} reset={reset} />
  const value = state.settings ?? initial
  return (
    <>
      <Lab
        stage={stage}
        steps={steps}
        value={value}
        change={(patch) => update({ settings: { ...value, ...patch } })}
      />
      <TriageRecord state={state} reset={reset} />
    </>
  )
}

function Lab({ stage, steps, value, change }: Controls & Pick<NeuronProps, 'stage' | 'steps'>) {
  const current = predict(value)
  if (stage === 1) return <Editor value={value} change={change} steps={steps} />
  if (stage === 3) return <Challenge value={value} change={change} />
  return (
    <>
      {stage === 0 && (
        <p>
          같은 ‘오늘 나는’이라도 직전에 고른 과일에 따라 추천을 달리하려고 합니다. 두 단서를 숫자로 바꾸고
          뉴런 하나로 추천 점수를 계산해 보세요. 뉴런이 처음이라면 상단 ‘이론 학습’에서 예시를 확인하세요.
        </p>
      )}
      <div className="j-duo nn-pair">
        <section className="j-surface">
          <small>{stage === 0 ? '고객 입력　 /　 가상 메모' : '개발자 설정　 /　 직접 조정'}</small>
          <h2>{stage === 0 ? '입력 하나만 바꿔 볼까요?' : '어느 단서에 더 힘을 줄까요?'}</h2>
          <Inputs value={value} change={change} />
          {stage === 0 ? (
            <>
              <div className="j-output">
                오늘이면 1, 어제면 0입니다.
                <br />
                직전 선택이 사과면 1, 바나나면 0입니다.
              </div>
              <p>
                Trigram은 ‘{current.prompt}’만 보고 <b>{value.day ? '바나나를' : '사과를'}</b> 추천합니다.
                직전 선택을 바꿔 두 방식의 차이를 확인하세요.
              </p>
              <small>
                Trigram은 기존 메모 8건을 사용합니다. 뉴런의 가중치와 편향은 실습용으로 정한 값입니다.
              </small>
            </>
          ) : (
            <>
              <Weights value={value} change={change} />
              <div className="nn-compact" aria-hidden="true">
                점수 {current.score}　→　{current.result}
              </div>
            </>
          )}
        </section>
        <section className="j-surface">
          <Output value={value} />
          {stage === 2 && (
            <small>
              입력이 0이면 해당 가중치를 바꿔도 점수가 같습니다. 편향은 두 입력이 모두 0일 때도 적용됩니다.
            </small>
          )}
        </section>
      </div>
    </>
  )
}
