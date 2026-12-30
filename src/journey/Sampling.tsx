import { useState } from 'react'
import { historyFile } from './trigramFiles'
import { draft, draw, prompt, sampleAt, sampleFile, trials } from './samplingData'
import { SourceFile } from './SourceFile'
import { useSteps, type StepState } from './Steps'
import './sampling.css'

function Slots({ pool, index }: { pool: string[]; index: number }) {
  return (
    <div className="sample-slots" aria-label="후보 목록">
      {pool.map((word, i) => (
        <div key={i} className={i === index ? 'slot-hit' : ''}>
          <small>
            {i}번 {i === index ? '✓' : ''}
          </small>
          {word}
        </div>
      ))}
    </div>
  )
}

function Task() {
  const [tick, setTick] = useState(16)
  const { pool, index, picked } = draw(prompt, tick / 100)
  return (
    <div className="j-duo">
      <section className="j-surface">
        <small>TASK 03　 /　 메모장</small>
        <h2>같은 시작 문구로 여러 초안을 만들 수 있어야 합니다.</h2>
        <p>
          기존 자동 완성은 가장 자주 나온 단어만 추천합니다. 이번에는 사용자가 ‘다른 초안’을 요청할 때
          확률에 따라 다음 단어를 뽑는 기능을 추가합니다.
        </p>
        <div className="j-paper">
          <small>내 메모　 /　 초안 미리보기</small>
          <div>
            오늘 나는 <em>{picked}</em>
          </div>
          <small>첫 토큰 선택 결과</small>
        </div>
        <p>학습 자료와 모델은 그대로 두고 단어를 고르는 규칙만 바꿉니다.</p>
      </section>
      <section className="j-surface">
        <small>샘플링 실험　 /　 history.txt</small>
        <h2>25%인 사과도 뽑힐 수 있을까요?</h2>
        <p>
          ‘오늘 나는’ 뒤에는 사과가 한 번, 바나나가 세 번 나왔습니다. 네 칸 중 한 칸을 같은 확률로 뽑으면
          바나나가 뽑힐 확률은 사과의 세 배입니다.
        </p>
        <Slots pool={pool} index={index} />
        <div className="sample-scale">
          <span>25%</span>
          <span>75%</span>
        </div>
        <input
          className="sample-range"
          type="range"
          min="0"
          max="99"
          aria-label="예시 난수"
          aria-valuetext={(tick / 100).toFixed(2)}
          value={tick}
          onChange={(e) => setTick(+e.target.value)}
        />
        <div className="j-row">
          <small>0.00</small>
          <small>0.25</small>
          <small>0.50</small>
          <small>0.75</small>
          <small>1 미만</small>
        </div>
        <div className="j-output" aria-live="polite">
          난수 {(tick / 100).toFixed(2)} × 4 → {index}번 → <strong>{picked}</strong>
        </div>
        <p>슬라이더를 움직이거나 경계값을 선택하세요. 0.25부터는 두 번째 칸입니다.</p>
        <div className="j-choices">
          {[24, 25, 86].map((n) => (
            <button key={n} aria-pressed={tick === n} onClick={() => setTick(n)}>
              {(n / 100).toFixed(2)}
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}

const frames = [
  {
    lines: [1, 2, 3, 4, 5, 6],
    title: '후보 목록 만들기',
    out: '오늘 나는 → 사과를 1회 · 바나나를 3회',
    note: '같은 단어도 나온 횟수만큼 넣습니다. 네 칸에 똑같은 당첨 기회를 줍니다.',
  },
  {
    lines: [7, 8, 9, 10, 11, 12],
    title: '첫 단어 뽑기',
    out: '0.16 × 4 = 0.64 → 0번 → 사과를',
    note: '첫 칸이 선택됐습니다. 이제 ‘사과를’이 메모에 추가됩니다.',
  },
  {
    lines: [8, 9, 10, 11, 12],
    title: '새 문맥에서 다시 뽑기',
    out: '나는 사과를 → 0.92 × 5 = 4.6 → 4번 → 먹는다',
    note: '‘오늘’은 두 토큰 범위 밖으로 밀려납니다. ‘나는 사과를’ 뒤에 나온 다섯 단어가 새 후보입니다.',
  },
  {
    lines: [13],
    title: '두 토큰에서 멈추기',
    out: '오늘 나는 사과를 먹는다',
    note: '이번 기능은 두 토큰을 추가하면 종료합니다. 실제 생성 서비스에서도 종료 조건과 최대 출력 길이를 정합니다.',
  },
]

function Editor({ steps }: { steps: StepState }) {
  const [file, setFile] = useState(sampleFile)
  const [selected, select] = useState<number | null>(null)
  const { frame, seek, controls } = useSteps(steps, frames.length, '코드')
  const current = frames[frame]
  const result = draft(trials[0])
  const step = result[frame < 2 ? 0 : 1]
  function open(next: typeof sampleFile) {
    select(null)
    setFile(next)
  }
  return (
    <div className="j-ide">
      <aside>
        <small>▾　MY-AI</small>
        {[historyFile, sampleFile].map((item) => (
          <button key={item.name} aria-pressed={file === item} onClick={() => open(item)}>
            {item.name}
            <span className="j-role">{item.role}</span>
          </button>
        ))}
      </aside>
      <section className="j-editor">
        <SourceFile
          file={file === sampleFile ? sampleAt(frame < 2 ? 0 : 1) : file}
          highlighted={file === sampleFile ? current.lines : []}
          selected={selected}
          inspect={select}
        />
        <section className="j-shell">
          <small>터미널　 /　 실행 예시</small>
          <code>$ python sample.py</code>
          <div key={frame} className="j-output j-rise" aria-live="polite">
            {current.out}
          </div>
          <div onClickCapture={() => open(sampleFile)}>{controls}</div>
        </section>
      </section>
      <section className="j-preview">
        <small>생성 과정　 /　 {frame + 1} of 4</small>
        <h2>{current.title}</h2>
        <p>{current.note}</p>
        {frame < 3 && (
          <>
            <small>문맥　{step.context.join(' ')}</small>
            <Slots pool={step.pool} index={frame === 0 ? -1 : step.index} />
          </>
        )}
        <div className="j-paper">
          <small>내 메모　/　생성 {Math.min(frame, 2)}토큰</small>
          <div>
            오늘 나는{' '}
            {result.slice(0, frame).map((r) => (
              <span key={r.roll}>{r.picked} </span>
            ))}
          </div>
        </div>
        {frame < 3 && (
          <button
            onClick={() => {
              open(sampleFile)
              seek(3)
            }}
          >
            결과 바로 보기 →
          </button>
        )}
      </section>
    </div>
  )
}

function Compare() {
  const [trial, setTrial] = useState(0)
  const [count, setCount] = useState(2)
  function showDraft(i: number) {
    setCount(2)
    setTrial(i)
  }
  return (
    <>
      <div className="j-row">
        <div className="j-choices">
          {trials.map((rolls, i) => (
            <button key={i} aria-pressed={trial === i} onClick={() => showDraft(i)}>
              예시 {i + 1} · {rolls.join(' / ')}
            </button>
          ))}
        </div>
        <small>예시를 바꾸면 샘플링에 쓰는 난수만 달라집니다.</small>
      </div>
      <div className="j-duo sample-pair">
        {[true, false].map((greedy) => {
          const path = draft(trials[trial], greedy)
          const current = path[Math.min(count, 1)]
          return (
            <section key={String(greedy)} className="j-surface">
              <small>{greedy ? 'Greedy　/　최고 확률 선택' : 'Sampling　/　확률에 따라 추첨'}</small>
              <div className="j-paper">
                <small>고객 화면　 /　 내 메모</small>
                <div aria-live="polite">
                  오늘 나는{' '}
                  {path.slice(0, count).map((r) => (
                    <span key={r.roll}>{r.picked} </span>
                  ))}
                </div>
                <small>입력 2토큰 · 생성 {count}토큰</small>
              </div>
              <div className="j-row">
                <b>
                  {current.context.join(' ')} → {count === 2 ? current.picked : '?'}
                </b>
                <small>{count === 2 ? '마지막 선택' : '다음 후보'}</small>
              </div>
              <div className="j-chart" key={trial + '-' + count}>
                {current.rows.map(({ word, count: n }) => {
                  const pct = ((n / current.pool.length) * 100).toFixed(1).replace(/\.0$/, '')
                  return (
                    <div key={word}>
                      {word}
                      <div>
                        <i style={{ width: pct + '%' }} />
                      </div>
                      <b>{pct}%</b>
                    </div>
                  )
                })}
              </div>
              <p>
                {greedy
                  ? '가장 많이 나온 단어를 고릅니다. 동률이면 파일에서 먼저 나온 단어를 씁니다.'
                  : count === 2
                    ? path.map((step) => step.roll + ' → ' + step.picked).join('　/　')
                    : '난수 ' + current.roll + ' → ' + current.index + '번 칸에서 뽑습니다.'}
              </p>
            </section>
          )
        })}
      </div>
      <div className="sample-summary" aria-live="polite">
        {[true, false].map((greedy) => (
          <div key={String(greedy)}>
            <small>{greedy ? 'Greedy' : 'Sampling'}</small>오늘 나는{' '}
            <strong>
              {draft(trials[trial], greedy)
                .slice(0, count)
                .map((r) => r.picked)
                .join(' ') || '___'}
            </strong>
          </div>
        ))}
      </div>
      <div className="j-row">
        <div className="j-choices">
          <button disabled={!count} onClick={() => setCount(count - 1)}>
            이전 토큰
          </button>
          <button disabled={count === 2} onClick={() => setCount(count + 1)}>
            다음 토큰
          </button>
          <button disabled={!count} onClick={() => setCount(0)}>처음부터 보기</button>
        </div>
        <small>두 방식 함께 진행　{count} / 2</small>
      </div>
      <p>
        {count === 2
          ? trial === 0
            ? '첫 선택이 달라서 두 번째 토큰을 뽑는 후보 목록도 달라졌습니다. 예시 2와 3에서는 첫 단어가 같아도 문장이 달라집니다.'
            : trial === 3
              ? '난수 0.33으로 ‘바나나를’, 0.05로 ‘산다’를 뽑아 Greedy와 같은 문장이 됐습니다.'
              : '첫 토큰은 같지만 두 번째 선택이 달라져 문장이 바뀌었습니다.'
          : '‘다음 토큰’을 누르면 두 방식이 각각 한 단어를 추가합니다. 예시를 선택하면 완성된 문장으로 돌아갑니다.'}
      </p>
    </>
  )
}

function Decide() {
  const [copies, setCopies] = useState(1)
  const [decision, decide] = useState<'repeat' | 'stop' | null>(null)
  const samples = trials.slice(0, copies).map((rolls) =>
    draft(rolls)
      .map((step) => step.picked)
      .join(' '),
  )
  const distinct = new Set(samples).size
  return (
    <div className="j-duo">
      <section className="j-surface">
        <small>요구사항　 /　 서로 다른 초안 2개</small>
        <h2>출력 예산은 네 토큰입니다.</h2>
        <p>
          초안마다 ‘오늘 나는’을 새로 입력하고 두 토큰을 생성합니다. 앞 단계의 예시 순서대로 몇 번 요청할지
          골라 보세요.
        </p>
        <div className="j-choices">
          {[1, 2, 3, 4].map((n) => (
            <button
              aria-pressed={copies === n}
              key={n}
              onClick={() => {
                setCopies(n)
                decide(null)
              }}
            >
              {n}회
            </button>
          ))}
        </div>
        <div aria-live="polite">
          <div className="j-output">
            입력 {copies * 2} + 출력 {copies * 2} = 총 {copies * 4}토큰
            <br />
            <strong>
              {copies > 2 ? '출력 예산 초과' : distinct >= 2 ? '두 조건 충족' : '초안 수 부족'}
            </strong>
          </div>
          <p>공백 기준 교육용 계산입니다. 실제 요금이나 모델 사용량과 다릅니다.</p>
        </div>
      </section>
      <section className="j-surface">
        <small>고객 화면　 /　 초안 비교</small>
        <div className="j-paper">
          {samples.map((sample, i) => (
            <div key={i}>오늘 나는 {sample}</div>
          ))}
        </div>
        <h2>두 번째 초안이 첫 번째와 같다면?</h2>
        <div className="j-choices">
          <button aria-pressed={decision === 'repeat'} onClick={() => decide('repeat')}>
            다를 때까지 계속 생성
          </button>
          <button aria-pressed={decision === 'stop'} onClick={() => decide('stop')}>
            예산 안에서 중복을 제거하고 종료
          </button>
        </div>
        <p role="status">
          {decision === 'repeat'
            ? '세 번째 요청부터 출력 예산을 넘깁니다. 같은 결과가 또 나올 수도 있습니다.'
            : decision
              ? '중복이면 한 개만 보여주고 추가 생성에 필요한 예산을 안내합니다. 서로 다른 두 개를 보장해야 한다면 후보 중복을 미리 제한하는 방법도 검토하세요.'
              : '샘플링은 서로 다른 결과를 보장하지 않습니다. 중단 규칙을 정해 보세요.'}
        </p>
        {copies === 2 && decision === 'stop' && (
          <strong>과제 완료 · 생성 횟수와 예외 처리 규칙을 정했습니다.</strong>
        )}
      </section>
    </div>
  )
}

export function Sampling({ stage, steps }: { stage: number; steps: StepState }) {
  if (stage === 0) return <Task />
  if (stage === 1) return <Editor steps={steps} />
  if (stage === 2) return <Compare />
  return <Decide />
}
