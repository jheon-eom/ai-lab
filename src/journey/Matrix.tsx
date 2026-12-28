import { useState } from 'react'
import { SourceFile } from './SourceFile'
import { useSteps, type StepState } from './Steps'
import { calculate, examples, matrixFile, vector, words, type Model } from './matrixData'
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
      title: '입력 순서 고정',
      lines: [1, 2, 3],
      text: 'x = ' + vector(m.x),
      note: '오늘 여부, 직전 사과 여부를 이 순서로 읽습니다.',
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

const devices = [
  { name: 'CPU', lanes: 2, setup: 1 },
  { name: 'GPU', lanes: 16, setup: 8 },
]
function Parallel() {
  const [size, setSize] = useState(1)
  const [choices, choose] = useState<Record<number, string>>({})
  const jobs = size * 3
  const times = devices.map((d) => d.setup + Math.ceil(jobs / d.lanes))
  const correct = (n: number) => choices[n] === (n === 1 ? 'CPU' : 'GPU')
  return (
    <>
      <p>
        메모 한 건에 세 후보의 점수가 필요합니다. 두 요청 규모에서 각각 더 빨리 끝나는 장치를 골라 보세요.
      </p>
      <div className="j-choices">
        {[1, 32].map((n) => (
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
        {correct(1) && correct(32)
          ? '과제 완료 · 한 건은 CPU, 32건은 GPU가 빨랐습니다. 실제 배포 전에는 요청이 모이는 대기 시간도 재보세요.'
          : !choices[size]
            ? '두 막대에서 준비와 계산을 합친 길이를 비교하세요.'
            : correct(size)
              ? '더 짧은 쪽을 골랐습니다. 다른 요청 규모도 확인하세요.'
              : size === 1
                ? '세 점수만 구할 때는 GPU의 준비 시간이 더 깁니다.'
                : '계산할 행이 많아지면 동시에 처리할 수 있는 개수도 중요합니다.'}
      </div>
      <small>
        교육용 가정입니다. 한 칸은 가상의 시간 단위이며 실제 장비 측정값이 아닙니다. 모든 요청은 동시에
        도착하고 계산 횟수는 올림합니다.
      </small>
    </>
  )
}

export default function Matrix({ stage, steps }: { stage: number; steps: StepState }) {
  const [index, choose] = useState(0)
  const [weight, setWeight] = useState(1)
  const m = calculate(index, weight)
  if (stage === 3) return <Parallel />
  return (
    <>
      {stage === 0 && (
        <p>
          메모장에 ‘귤을’ 추천 후보로 추가합니다. 같은 입력을 세 뉴런에 보내고 가장 높은 점수를 받은 과일을
          확인하세요.
        </p>
      )}
      <Inputs index={index} choose={choose} />
      {stage === 0 ? (
        <Vector m={m} />
      ) : stage === 1 ? (
        <Rows m={m} weight={weight} setWeight={setWeight} />
      ) : (
        <Code m={m} steps={steps} />
      )}
      {stage === 0 && (
        <small>
          이전 뉴런의 초기 점수를 바나나에, 부호를 뒤집은 점수를 사과에 사용합니다. 귤의 가중치와 편향은
          교육용으로 정했습니다.
        </small>
      )}
    </>
  )
}
