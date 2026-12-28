import { useState } from 'react'
import { SourceFile } from './SourceFile'
import { useSteps, type StepState } from './Steps'
import { BatchPractice, BatchRecord, type BatchProps, type Batch } from './BatchPractice'
import { initial, predict } from './neuronData'
import { devices, duration, calculate, examples, matrixFile, vector, words, type Model } from './matrixData'
import './matrix.css'

function Memo({ m }: { m: Model }) {
  return (
    <div className="j-paper mx-memo" aria-live="polite">
      <small>고객 메모장　 /　 직전 선택은 {m.last}</small>
      <div>
        {m.prompt} <b>{m.winners}</b>
      </div>
      <small>세 후보 중 최고점만 추천 · 공동 1위 포함</small>
    </div>
  )
}

function Inputs({ index, choose }: { index: number; choose: (n: number) => void }) {
  return (
    <div className="j-choices" role="group" aria-label="메모와 직전 선택">
      {examples.map(([day, apple], i) => (
        <button key={i} aria-pressed={i === index} onClick={() => choose(i)}>
          {day ? '오늘' : '어제'} · 직전 {apple ? '사과' : '바나나'}
        </button>
      ))}
    </div>
  )
}

function Vector({ m }: { m: Model }) {
  return (
    <div className="j-duo mx-pair">
      <section className="j-surface">
        <small>입력 벡터 x　 /　 숫자 두 개를 순서대로</small>
        <div className="mx-input">
          <div>
            오늘인가요?<strong>{m.x[0]}</strong>
          </div>
          <div>
            직전에 사과를 골랐나요?<strong>{m.x[1]}</strong>
          </div>
        </div>
        <div className="j-output">x = {vector(m.x)}　·　예는 1, 아니요는 0</div>
        <p>세 뉴런이 같은 입력을 읽습니다. 각 뉴런은 자신이 맡은 과일의 점수를 하나씩 냅니다.</p>
        <small>이 실습에서는 직전 선택을 사과와 바나나로 한정합니다. 귤은 새로 추가한 추천 후보입니다.</small>
      </section>
      <section className="j-surface" aria-live="polite">
        <small>출력 벡터　 /　 사과 · 바나나 · 귤 순서</small>
        {words.map((word, i) => (
          <div className="mx-score" key={word}>
            <b>{word}</b>
            <code>{m.formulas[i]}</code>
          </div>
        ))}
        <div className="j-row">
          <span>세 뉴런의 출력</span>
          <strong>{vector(m.scores)}</strong>
        </div>
        <Memo m={m} />
      </section>
    </div>
  )
}

function Rows({ m, weight, setWeight }: { m: Model; weight: number; setWeight: (n: number) => void }) {
  const [row, select] = useState(2)
  return (
    <div className="j-duo mx-pair">
      <section className="j-surface">
        <small>가중치 행렬 W　 /　 행을 눌러 계산 확인</small>
        <div className="mx-grid mx-label">
          <span>후보</span>
          <span>오늘</span>
          <span>직전 사과</span>
          <span>편향 b</span>
        </div>
        {words.map((word, i) => (
          <button className="mx-grid" key={word} aria-pressed={row === i} onClick={() => select(i)}>
            <b>{word}</b>
            <span>{m.weights[i][0]}</span>
            <span>{m.weights[i][1]}</span>
            <span>{m.bias[i]}</span>
          </button>
        ))}
        <div className="j-output" aria-live="polite">
          {words[row]}　{m.formulas[row]}
        </div>
        <small>귤의 ‘직전 사과’ 가중치만 바꿔 보세요.</small>
        <div className="j-choices" role="group" aria-label="귤의 직전 사과 가중치">
          {[-1, 0, 1, 2].map((w) => (
            <button
              key={w}
              aria-pressed={w === weight}
              onClick={() => {
                select(2)
                setWeight(w)
              }}
            >
              {w}
            </button>
          ))}
        </div>
        <small>
          {m.x[1]
            ? '입력의 둘째 값이 1이라 귤 점수가 가중치만큼 변합니다.'
            : '둘째 값이 0이라 가중치를 바꿔도 점수는 같습니다. 직전 사과를 선택해 보세요.'}
        </small>
      </section>
      <section className="j-surface" aria-live="polite">
        <small>행렬 곱　 /　 W @ x + b</small>
        <div className="mx-math">
          <div>
            <small>W</small>
            <div className="mx-bracket">
              {m.weights.map((pair, i) => (
                <code key={i} className={row === i ? 'mx-on' : ''}>
                  {pair.join('   ')}
                </code>
              ))}
            </div>
          </div>
          <b>×</b>
          <div>
            <small>x</small>
            <div className="mx-bracket">
              {m.x.map((v, i) => (
                <code key={i}>{v}</code>
              ))}
            </div>
          </div>
          <b>+</b>
          <div>
            <small>b</small>
            <div className="mx-bracket">
              {m.bias.map((v, i) => (
                <code key={i} className={row === i ? 'mx-on' : ''}>
                  {v}
                </code>
              ))}
            </div>
          </div>
          <b>=</b>
          <div>
            <small>출력</small>
            <div className="mx-bracket">
              {m.scores.map((v, i) => (
                <code key={i} className={row === i ? 'mx-on' : ''}>
                  {v}
                </code>
              ))}
            </div>
          </div>
        </div>
        <div className="j-row">
          <span>한 행씩 계산</span>
          <strong>{vector(m.scores)}</strong>
        </div>
        <div className="j-row">
          <span>행렬로 계산</span>
          <strong>
            {vector(m.weights.map((a, i) => a.reduce((sum, w, j) => sum + w * m.x[j], 0) + m.bias[i]))}
          </strong>
        </div>
        <Memo m={m} />
      </section>
    </div>
  )
}

function Code({ m, steps }: { m: Model; steps: StepState }) {
  const [line, inspect] = useState<number | null>(null)
  const file = matrixFile(m)
  const frames = [
    {
      title: m.swapped ? '입력 순서 오류 재현' : '입력 순서 고정',
      lines: [1, 2, 3],
      text: 'x = ' + vector(m.x),
      note: m.swapped
        ? '직전 사과가 먼저 들어왔습니다. 길이는 같아도 열의 뜻이 달라집니다.'
        : '오늘 여부, 직전 사과 여부를 이 순서로 읽습니다.',
    },
    {
      title: '세 뉴런을 행으로 쌓기',
      lines: [4, 5, 6, 7, 8, 9],
      text: 'W.shape = (3, 2)　b.shape = (3,)',
      note: '가중치 행렬의 열 두 개가 입력 두 개와 맞습니다. 각 행에는 편향 하나가 대응합니다.',
    },
    {
      title: '후보별 점수 구하기',
      lines: [10],
      text: 'scores = ' + vector(m.scores),
      note: '@는 행렬 곱입니다. 세 행의 계산을 한 줄에 표현해도 출력은 세 개입니다.',
    },
    {
      title: '공동 1위까지 출력',
      lines: [11, 12, 13, 14],
      text: m.winners.split(' · ').join('\n'),
      note: '최댓값과 같은 점수를 받은 단어를 모두 보여 줍니다.',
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
        <SourceFile file={file} highlighted={current.lines} selected={line} inspect={inspect} />
        <section className="j-shell">
          <small>{frame === 3 ? '출력 예시' : '중간값 해설'}</small>
          <code>$ python matrix.py</code>
          <div className="j-output" aria-live="polite">
            {current.text}
          </div>
          {controls}
        </section>
      </section>
      <section className="j-preview">
        <small>실행 과정　 /　 {frame + 1} of 4</small>
        <h2>{current.title}</h2>
        <p>{current.note}</p>
        <div className="j-output">
          {m.prompt} · 직전 {m.last}
          <br />귤 가중치 {vector(m.weights[2])}
        </div>
        {frame === 3 && <Memo m={m} />}
      </section>
    </div>
  )
}

function Parallel() {
  const [size, setSize] = useState(1)
  const [choices, choose] = useState<Record<number, string>>({})
  const jobs = size * 3
  const times = devices.map((d) => duration(size, d))
  const correct = (n: number) =>
    choices[n] === (duration(n, devices[0]) < duration(n, devices[1]) ? 'CPU' : 'GPU')
  return (
    <>
      <p>
        메모 한 건에 세 후보의 점수가 필요합니다. 1건과 32건에서 더 빠른 장치를 고르세요. 8건 묶음의 준비 시간도 비교해 보세요.
      </p>
      <div className="j-choices">
        {[1, 8, 32].map((n) => (
          <button key={n} aria-pressed={size === n} onClick={() => setSize(n)}>
            메모 {n}건{correct(n) ? ' · 확인 완료' : ''}
          </button>
        ))}
      </div>
      <div className="j-output" aria-live="polite">
        {size}건 × 3행 = 점수 계산 {jobs}개　·　입력 순서와 추천 결과는 같습니다.
      </div>
      <div className="j-duo mx-pair">
        {devices.map(({ name, lanes, setup }, i) => (
          <section className="j-surface" key={name}>
            <div className="j-row">
              <h2>{name}</h2>
              <strong>총 {times[i]}칸</strong>
            </div>
            <p>
              준비 {setup}칸 · 한 칸에 최대 {lanes}개 계산
            </p>
            <div className="mx-bar" aria-hidden="true">
              <i style={{ width: (setup / Math.max(...times)) * 100 + '%' }} />
              <b style={{ width: ((times[i] - setup) / Math.max(...times)) * 100 + '%' }} />
            </div>
            <small>
              보라 · 준비 {setup}칸　/　민트 · 계산 {times[i] - setup}칸
            </small>
            <div className="j-choices">
              <button
                aria-pressed={choices[size] === name}
                onClick={() => choose({ ...choices, [size]: name })}
              >
                {name} 선택
              </button>
            </div>
          </section>
        ))}
      </div>
      <div className="j-output" role="status">
        {size !== 8 && correct(1) && correct(32)
          ? '과제 완료 · 한 건은 CPU, 32건은 GPU가 빨랐습니다. 실제 배포 전에는 요청이 모이는 대기 시간도 재보세요.'
          : !choices[size]
            ? '두 막대에서 준비와 계산을 합친 길이를 비교하세요.'
            : correct(size)
              ? '더 짧은 쪽을 골랐습니다. 다른 요청 규모도 확인하세요.'
              : size === 1
                ? '세 점수만 구할 때는 GPU의 준비 시간이 더 깁니다.'
                : '준비와 계산을 더한 전체 시간을 비교하세요.'}
      </div>
      <small>
        교육용 가정입니다. 한 칸은 가상의 시간 단위이며 실제 장비 측정값이 아닙니다. 모든 요청은 동시에
        도착하고 계산 횟수는 올림합니다.
      </small>
    </>
  )
}

type MatrixProps = BatchProps & {
  stage: number
  steps: StepState
  screen?: 'first' | 'cause' | Batch['stage']
}

function Comparison({ state, triage, update }: Pick<BatchProps,'state'|'triage'|'update'>) {
  const previous = triage.checked
  const index = state.index ?? 0
  const [day, apple] = examples[index]
  const old = predict({ ...(previous ?? initial), day, apple })
  const base = calculate(index, 1)
  return (
    <section className="j-surface">
      <small>{previous ? '뉴런 재도전 직전 설정' : '뉴런 저장 기록 없음 · 초기값으로 비교'}</small>
      <h2>두 후보의 순위는 그대로일까요?</h2>
      <p>
        뉴런 점수 z = {old.score} → {old.result} 추천. 사과에 −z, 바나나에 z를 주면 두 후보의 순위를
        유지합니다.
      </p>
      <div className="j-output">
        뉴런에서 옮긴 두 점수 {vector([-old.score, old.score])} · 기본 행렬의 두 점수{' '}
        {vector(base.scores.slice(0, 2))}
      </div>
      {previous && (
        <div className="j-choices" role="group" aria-label="두 후보의 가중치와 편향">
          <button aria-pressed={!state.saved} onClick={() => update({ saved: false })}>
            기본 행렬 사용
          </button>
          <button aria-pressed={!!state.saved} onClick={() => update({ saved: true })}>
            뉴런 설정 가져오기
          </button>
        </div>
      )}
      <small>귤 행은 그대로 둡니다. 두 후보의 순위가 유지돼도 귤이 최고점이면 추천이 바뀝니다.</small>
    </section>
  )
}

function Lab({ stage, steps, state, update, triage }: MatrixProps) {
  const { index = 0, weight = 1 } = state
  const settings = state.saved ? triage.checked : undefined
  const wrong = stage === 2 && !!state.swapped
  const m = calculate(index, weight, settings, wrong)
  if (stage === 3) return <Parallel />
  return (
    <>
      {stage === 0 && (
        <p>
          메모장에 ‘귤을’ 추천 후보로 추가합니다. 입력 한 쌍을 세 뉴런에 보내고, 각 후보의 점수와 1위를
          확인하세요.
        </p>
      )}
      <Inputs index={index} choose={(n) => update({ index: n })} />
      {stage === 0 ? (
        <>
          <Vector m={m} />
          <Comparison state={state} update={update} triage={triage} />
        </>
      ) : stage === 1 ? (
        <Rows m={m} weight={weight} setWeight={(n) => update({ weight: n })} />
      ) : (
        <>
          <div className="j-choices" role="group" aria-label="입력 순서">
            <button aria-pressed={!wrong} onClick={() => update({swapped:false})}>
              오늘 → 직전 사과
            </button>
            <button aria-pressed={wrong} onClick={() => update({swapped:true})}>
              입력 순서 뒤집기
            </button>
          </div>
          {wrong && (
            <section className="j-surface" aria-live="polite">
              <h2>가중치는 그대로, 입력만 반대로</h2>
              <p>
                두 값이 다를 때 점수와 1위가 어떻게 달라지는지 확인하세요. 계산은 실행돼도 입력의 뜻이
                어긋납니다.
              </p>
              {examples.map((_, i) => {
                const a = calculate(i, weight, settings)
                const b = calculate(i, weight, settings, true)
                return (
                  <div key={i} className="mx-score">
                    <b>
                      {a.prompt} · 직전 {a.last}
                    </b>
                    <span>
                      {vector(a.scores)} {a.winners} → {vector(b.scores)} {b.winners}
                    </span>
                  </div>
                )
              })}
            </section>
          )}
          <Code m={m} steps={steps} />
        </>
      )}
    </>
  )
}

export default function Matrix(props: MatrixProps) {
  if (props.screen) return <BatchPractice key={props.screen} {...props} />
  return (
    <>
      <Lab {...props} />
      <BatchRecord state={props.state} reset={props.reset} />
    </>
  )
}
