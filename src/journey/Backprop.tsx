import { useState } from 'react'
import { SourceFile } from './SourceFile'
import { useSteps, type StepState } from './Steps'
import { recent } from './evaluationData'
import { pct, targets, words } from './softmaxData'
import {
  apple,
  batches,
  batchNames,
  feature,
  fmt,
  forward,
  rates,
  step,
  trainingFile,
  trigram,
  type Run,
} from './backpropData'
import { TrainingPractice, TrainingRecord, type TrainingProps, type TrainingState } from './TrainingPractice'
import './backprop.css'

type Props = TrainingProps & {
  stage: number
  steps: StepState
  screen?: 'first' | 'cause' | TrainingState['stage']
}

function Trace({
  run,
  reverse,
  selected,
  choose,
}: {
  run: Run
  reverse: boolean
  selected: number
  choose: (n: number) => void
}) {
  const { before: b, gradients, blocked, dz, dh, du, dw } = run
  const cards = reverse
    ? [
        [
          '평균 손실',
          fmt(b.loss) + '비트',
          '출발점 · ∂L/∂L = 1',
          '손실을 줄이려면 각 값이 조금 바뀔 때 손실이 얼마나 달라지는지 알아야 합니다. L은 손실입니다. L이 1만큼 늘면 L 자체도 1만큼 늘어납니다. 이 변화율을 ∂L/∂L = 1로 씁니다.',
        ],
        [
          '점수 기울기 dz',
          fmt(dz),
          '(사과 확률 − 정답 표시) ÷ ln 2',
          '사과가 정답이면 표시가 1, 아니면 0입니다. 손실을 비트로 썼기 때문에 자연로그 값 ln 2(약 0.693)로 나눕니다. 메모별 기울기 ' +
            gradients.map(fmt).join(' / ') +
            '의 평균을 전달합니다.',
        ],
        [
          '은닉 기울기 dh',
          fmt(dh),
          blocked ? '전달 누락 → 0' : '2 × (' + fmt(dz) + ')',
          blocked
            ? '사과 점수까지 기울기가 있지만 여기서 0으로 덮어썼습니다. 손실이 있어도 앞쪽 가중치가 바뀌지 않습니다.'
            : '사과 점수는 2h − 1.5입니다. h가 조금 움직이면 점수는 두 배만큼 움직여 기울기에도 2를 곱합니다.',
        ],
        [
          '입력 기울기 du',
          fmt(du),
          '1 × (' + fmt(dh) + ')',
          '순전파에서 저장한 u는 0.75입니다. 양수인 구간에서 ReLU의 기울기는 1입니다. 음수라면 0이 됩니다.',
        ],
        [
          '가중치 기울기 dw',
          fmt(dw),
          feature + ' × (' + fmt(du) + ')',
          'u = x × w이므로 입력 x를 곱합니다. ' +
            (blocked
              ? '전달이 끊겨 갱신에 쓰일 값이 0입니다.'
              : dw < 0
                ? '기울기가 음수이므로 w를 조금 키우면 손실이 줄어듭니다.'
                : '기울기가 양수이므로 w를 조금 낮추면 손실이 줄어듭니다.'),
        ],
      ]
    : [
        [
          '입력 x',
          String(feature),
          '오늘 나는 → 고정 특징 1개',
          '앞 실습의 바나나 점수 1.5를 입력 하나로 재사용합니다. 여섯 점수 중 사과에만 새 경로를 연결합니다.',
        ],
        [
          '가중합 u',
          String(b.u),
          feature + ' × ' + b.weight,
          '입력에 학습할 가중치 w를 곱합니다. 이 경로에서 바꿀 수 있는 값은 w 하나입니다.',
        ],
        [
          '은닉값 h',
          String(b.h),
          'ReLU(' + b.u + ')',
          '양수는 그대로 통과합니다. 역전파에서 필요하므로 ReLU 직전 값도 기억합니다.',
        ],
        [
          '사과 점수',
          String(b.z),
          '2 × ' + b.h + ' − 1.5',
          '출력 가중치 2와 편향 −1.5는 고정합니다. 초기 사과 점수 0을 재현했습니다.',
        ],
        [
          '사과 확률',
          pct(b.probabilities[apple]),
          'Softmax(' + b.logits.join(', ') + ')',
          '앞서 본 여섯 점수를 같은 방식으로 확률로 바꿉니다. 이 단계까지는 정답이 필요하지 않습니다.',
        ],
      ]
  return (
    <section className="j-surface bp-trace">
      <small>
        {reverse ? '역전파　/　손실에서 가중치까지' : '순전파　/　입력에서 예측까지'}　·　칸을 눌러 계산 확인
      </small>
      {reverse && (
        <p>
          첫 칸은 손실입니다. 나머지 칸은 각 값이 조금 커질 때 손실이 얼마나 변하는지 나타냅니다. 가중치 w는
          아직 0.5입니다.
        </p>
      )}
      <div className="bp-path" role="group" aria-label={reverse ? '기울기 경로' : '예측 경로'}>
        {cards.map(([title, value], i) => (
          <button key={title} onClick={() => choose(i)} aria-pressed={selected === i}>
            <small>
              {i + 1}　{title}
            </small>
            <b>{value}</b>
          </button>
        ))}
      </div>
      <div className="j-output" aria-live="polite">
        <b>{cards[selected][2]}</b>
        <br />
        {cards[selected][3]}
      </div>
    </section>
  )
}

function Editor({ run, steps }: { run: Run; steps: StepState }) {
  const [selected, inspect] = useState<number | null>(null)
  const file = trainingFile(run)
  const frames = [
    { title: '두 단어와 다음 정답', lines: [1, 2, 3, 4], out: 'ids = [' + run.before.ids.join(', ') + ']' },
    { title: '순전파', lines: [5, 6, 7, 8, 9, 10], out: '사과 확률 ' + pct(run.before.probabilities[apple]) },
    { title: '평균 손실', lines: [11], out: fmt(run.before.loss) + '비트' },
    {
      title: '점수에서 은닉값으로',
      lines: [12, 13, 14],
      out: 'dz = ' + fmt(run.dz) + ' · dh = ' + fmt(run.dh),
    },
    { title: '가중치까지 역전파', lines: [15, 16], out: 'dw = ' + fmt(run.dw) },
    { title: '한 번 갱신', lines: [17, 18], out: String(Number(fmt(run.after.weight))) },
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
          <small>{frame === 5 ? '터미널 출력 예시' : '중간값 해설'}</small>
          <code>$ python train.py</code>
          <div className="j-output" aria-live="polite">
            {current.out}
          </div>
          {controls}
        </section>
      </section>
      <section className="j-preview">
        <small>실행 과정　/　{frame + 1} of 6</small>
        <h2>{current.title}</h2>
        <p>
          {batchNames[run.batch]} · 학습률 {run.rate}
        </p>
        <div className="j-output">
          {run.blocked
            ? '14행에서 기울기 전달이 끊겼습니다.'
            : '14행에서 출력 가중치 2를 곱해 기울기를 전달합니다.'}
        </div>
        <p>17행의 학습률은 이동 크기를 정합니다. 실험마다 초기 가중치 0.5에서 한 번만 갱신합니다.</p>
      </section>
    </div>
  )
}

function Review({ run }: { run: Run }) {
  const { before: b, after: a, blocked } = run
  return (
    <section className="j-surface bp-review">
      <small>
        같은 입력으로 다시 순전파　/　가중치 {b.weight} → {fmt(a.weight)}
      </small>
      <h2>
        {blocked
          ? '가중치 유지 · 전달 경로 확인'
          : a.loss < b.loss && a.valid > b.valid
            ? '학습 손실 감소 · 검증 손실 증가'
            : a.valid < b.valid
              ? '검증 손실 감소'
              : '검증 손실이 줄지 않았습니다'}
      </h2>
      <div className="j-output" role="status">
        새 가중치 = {b.weight} − {run.rate} × ({fmt(run.dw)}) ≈ {fmt(a.weight)}
        <br />
        사과 점수 {fmt(b.z)} → {fmt(a.z)} · 사과 확률 {pct(b.probabilities[apple])} →{' '}
        {pct(a.probabilities[apple])}
      </div>
      <div className="bp-compare">
        {[b, a].map((m, i) => (
          <article key={i}>
            <small>{i ? '한 번 갱신한 뒤' : '갱신 전'}</small>
            <h2>{m.top} 추천</h2>
            <div className="bp-row">
              학습 손실 <strong>{fmt(m.loss)}비트</strong>
            </div>
            <div className="bp-row">
              검증 손실 <strong>{fmt(m.valid)}비트</strong>
            </div>
            <div className="bp-row">
              검증 1위 일치 <strong>{m.hits} / 4</strong>
            </div>
          </article>
        ))}
      </div>
      <p>04 평가에서 쓴 별도 검증 메모입니다. 정답에 준 확률이 어떻게 바뀌었는지 확인하세요.</p>
      {recent.map((text, i) => (
        <div key={text} className="bp-row">
          <span>{text}</span>
          <b>
            {pct(b.probabilities[targets[i]])} → {pct(a.probabilities[targets[i]])}
          </b>
        </div>
      ))}
      <div className="j-output">
        Trigram 기준 · 같은 네 건에서 {trigram.top} 추천 · {trigram.hits} / 4 일치
        <br />
        이전 모델은 후보 범위가 달라 1위 일치만 대조합니다.
      </div>
      <p>
        같은 두 단어로 시작하는 작은 예시입니다. 이 결과를 보고 설정을 골랐다면 다른 기간의 자료로 다시
        검사하세요.
      </p>
    </section>
  )
}

function Lab({ state, update, stage, steps }: Props) {
  const { batch = 0, rate = 0.2, blocked = false, front = 0, back = 0 } = state
  const run = step(batch, rate, stage > 0 && blocked)
  const b = run.before
  const numeric = (forward(b.weight + 0.0001, batch).loss - forward(b.weight - 0.0001, batch).loss) / 0.0002
  return (
    <>
      {stage === 0 && (
        <p>
          Softmax 실습의 ‘오늘 나는’에 연결된 가중치 하나를 바꿔 봅니다. 정답을 바꿔도 예측은 같은지, 손실은
          어떻게 달라지는지 확인하세요.
        </p>
      )}
      <div className="j-choices" role="group" aria-label="학습 메모">
        {batchNames.map((name, i) => (
          <button key={name} aria-pressed={batch === i} onClick={() => update({ batch: i })}>
            {name}
          </button>
        ))}
      </div>
      {stage > 0 && (
        <div className="j-choices" role="group" aria-label="역전파 경로">
          {[false, true].map((cut) => (
            <button key={String(cut)} aria-pressed={blocked === cut} onClick={() => update({ blocked: cut })}>
              {cut ? '기울기 전달 끊기' : '정상 전달'}
            </button>
          ))}
        </div>
      )}
      {stage >= 2 && (
        <div className="j-choices" role="group" aria-label="학습률">
          {rates.map((n) => (
            <button key={n} aria-pressed={rate === n} onClick={() => update({ rate: n })}>
              학습률 {n}
            </button>
          ))}
        </div>
      )}
      {stage < 2 && (
        <Trace
          run={run}
          reverse={stage === 1}
          selected={stage === 0 ? front : back}
          choose={(i) => update(stage === 0 ? { front: i } : { back: i })}
        />
      )}
      {stage === 0 && (
        <section className="j-surface bp-review">
          <small>history.txt　/　앞 두 단어로 세 번째 단어 맞히기</small>
          <h2>예측은 {b.top} · 정답은 무엇일까요?</h2>
          {batches[batch].map((text, i) => (
            <div className="bp-row" key={text}>
              <span>
                {text}
                <br />
                <small>입력　오늘 나는 → 정답　{words[b.ids[i]]}</small>
              </span>
              <b>
                {pct(b.probabilities[b.ids[i]])} · {fmt(b.losses[b.ids[i]])}비트
              </b>
            </div>
          ))}
          <div className="j-output" role="status">
            평균 손실 {fmt(b.loss)}비트 · {b.ids.length}건
          </div>
          <small>
            두 건을 함께 고르면 한 번에 처리할 작은 묶음인 미니배치가 됩니다. 아직 가중치는 그대로입니다.
          </small>
        </section>
      )}
      {stage === 1 && (
        <section className="j-surface bp-review">
          <h2>계산한 기울기를 직접 확인하세요</h2>
          <p>
            초기 가중치 양옆에서 손실을 다시 계산합니다. 두 손실의 차이를 가중치 간격으로 나누면 기울기를
            근사할 수 있습니다.
          </p>
          <div className="bp-row">
            가중치 0.4999 → 0.5001{' '}
            <span>
              {forward(0.4999, batch).loss.toFixed(6)} → {forward(0.5001, batch).loss.toFixed(6)}비트
            </span>
          </div>
          <div className="bp-row">
            손실 변화로 구한 기울기 <strong>{fmt(numeric)}</strong>
          </div>
          <div className="bp-row">
            역전파로 전달된 값 <strong>{fmt(run.dw)}</strong>
          </div>
          <div className="j-output" role="status">
            {Math.abs(numeric - run.dw) > 0.00001
              ? '불일치 · 은닉값으로 전달되는 기울기가 사라졌습니다. 추가 학습 전에 14행을 점검하세요.'
              : '일치 · 이 입력에서는 기울기가 가중치까지 도착했습니다.'}
          </div>
        </section>
      )}
      {stage === 2 && <Editor run={run} steps={steps} />}
      {stage === 3 && <Review run={run} />}
    </>
  )
}
export default function Backprop(props: Props) {
  if (props.screen) return <TrainingPractice key={props.screen} {...props} />
  return (
    <>
      <Lab {...props} />
      <TrainingRecord state={props.state} reset={props.reset} />
    </>
  )
}
