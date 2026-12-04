import { useMemo, useState } from 'react'

/**
 * 학습(training)과 추론(inference)이 무엇이 다른지를 <b>같은 모형·같은 입력</b>으로 나란히 보여주는 실습.
 *
 *   x ∈ ℝ²  →  logits = W · x  ∈ ℝ³  →  softmax → probs ∈ ℝ³
 *   Loss = −log p[target]  (cross-entropy)
 *   ∂L/∂W[t, :] = (p[t] − 1_{t=target}) · xᵀ
 *
 * - 왼쪽(추론): 입력만 바뀌고 가중치는 고정. 활성값(logits)·확률만 새로 계산된다.
 * - 오른쪽(학습): 입력은 고정이고 정답 토큰을 지정해 "1 스텝" 눌러 가중치를 옮긴다.
 *   before/after 확률과 W의 변화(Δ)를 나란히 보여 준다.
 *
 * 실제 LLM에 비해 극도로 단순한 장난감(2 입력·3 후보 토큰) 임을 명시한다.
 */

const INPUT_PRESETS: { id: string; label: string; x: [number, number] }[] = [
  { id: 'a', label: '입력 A', x: [1.0, 0.2] },
  { id: 'b', label: '입력 B', x: [0.2, 1.0] },
  { id: 'c', label: '입력 C', x: [0.6, 0.6] },
]

const VOCAB = ['잤어요', '달렸어요', '먹었어요']

const W_INIT: number[][] = [
  [0.4, 0.1],
  [0.1, 0.4],
  [0.2, 0.2],
]

type State = { W: number[][]; steps: number; history: { probs: number[]; W: number[][]; step: number }[] }

function computeProbs(W: number[][], x: [number, number]) {
  const logits = W.map((row) => row[0] * x[0] + row[1] * x[1])
  const max = Math.max(...logits)
  const exps = logits.map((v) => Math.exp(v - max))
  const sum = exps.reduce((a, b) => a + b, 0)
  const probs = exps.map((e) => e / sum)
  return { logits, probs }
}

function crossEntropyStep(W: number[][], x: [number, number], target: number, lr: number) {
  const { probs } = computeProbs(W, x)
  // grad[t] = (p[t] - [t==target]) * x
  const nextW = W.map((row, t) => {
    const gt = probs[t] - (t === target ? 1 : 0)
    return row.map((wij, j) => wij - lr * gt * x[j])
  })
  return { nextW, probsBefore: probs }
}

export function TrainingVsInferenceLab() {
  // 두 패널이 <b>같은 W</b>를 공유한다. 학습 패널에서 가중치를 바꾸면 추론 패널의 확률도 함께 갱신된다.
  const [state, setState] = useState<State>(() => ({
    W: W_INIT.map((r) => r.slice()),
    steps: 0,
    history: [],
  }))
  const [inferInputId, setInferInputId] = useState('a')
  const [trainInputId] = useState('a') // 학습 입력은 A로 고정 — 비교의 초점을 가중치 변화에 둔다.
  const [target, setTarget] = useState(1) // 정답: "달렸어요"
  const [lr, setLr] = useState(0.5)

  const inferInput = INPUT_PRESETS.find((p) => p.id === inferInputId) ?? INPUT_PRESETS[0]
  const trainInput = INPUT_PRESETS.find((p) => p.id === trainInputId) ?? INPUT_PRESETS[0]

  const inferView = useMemo(() => computeProbs(state.W, inferInput.x), [state.W, inferInput.x])
  const trainView = useMemo(() => computeProbs(state.W, trainInput.x), [state.W, trainInput.x])

  const doStep = () => {
    setState((prev) => {
      const { nextW, probsBefore } = crossEntropyStep(prev.W, trainInput.x, target, lr)
      const nextHist = [
        ...prev.history.slice(-3),
        { probs: probsBefore, W: prev.W.map((r) => r.slice()), step: prev.steps + 1 },
      ]
      // history는 최근 몇 개만 남기므로, 누적 스텝 수는 따로 센다.
      return { W: nextW, steps: prev.steps + 1, history: nextHist }
    })
  }

  const reset = () => setState({ W: W_INIT.map((r) => r.slice()), steps: 0, history: [] })

  const lastHist = state.history[state.history.length - 1]

  return (
    <div className="tvsi card padded">
      <div className="tvsi-banner" role="note">
        <span className="mono tvsi-eyebrow">교육용 축소 모형</span>
        <span className="dim tvsi-banner-text">
          입력 2차원 · 후보 3개인 단일 층 모형. 두 패널은 <b>같은 가중치</b>를 공유합니다.
          왼쪽은 <b>추론</b>: 입력이 바뀌면 활성값과 확률만 새로 계산됩니다. 오른쪽은 <b>학습</b>: 정답을 정해 1 스텝 눌러 보세요.
          실제 LLM은 수십억 개의 가중치를, 수조 개가 넘는 토큰을 읽으며 수십만~수백만 번 이 절차로 옮깁니다.
        </span>
      </div>

      <div className="tvsi-cols">
        <section className="tvsi-panel" aria-label="추론 패널">
          <div className="tvsi-panel-head">
            <div className="tvsi-panel-title">추론 (inference)</div>
            <div className="dim tvsi-panel-sub">가중치는 그대로. 활성값·확률이 새로 계산됨.</div>
          </div>

          <div className="hstack" role="radiogroup" aria-label="추론 입력">
            <span className="mono mute tvsi-eyebrow">입력</span>
            {INPUT_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={inferInputId === p.id}
                className={inferInputId === p.id ? 'primary' : ''}
                onClick={() => setInferInputId(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="mono dim tvsi-cell">
            x = [{inferInput.x[0].toFixed(2)}, {inferInput.x[1].toFixed(2)}]
          </div>

          <div className="mono mute tvsi-eyebrow" style={{ marginTop: 10 }}>logits = W · x (활성값)</div>
          <ProbRows values={inferView.logits} labels={VOCAB} kind="logit" />

          <div className="mono mute tvsi-eyebrow" style={{ marginTop: 10 }}>softmax → 확률</div>
          <ProbRows values={inferView.probs} labels={VOCAB} kind="prob" />

          <div className="tvsi-hint">
            같은 W에서 <b>입력만 바꿔도</b> logits과 확률이 통째로 달라집니다. 가중치는 하나도 변하지 않았습니다.
          </div>
        </section>

        <section className="tvsi-panel" aria-label="학습 패널">
          <div className="tvsi-panel-head">
            <div className="tvsi-panel-title">학습 (training)</div>
            <div className="dim tvsi-panel-sub">정답을 지정하고 1 스텝을 누르면 가중치가 옮겨집니다.</div>
          </div>

          <div className="hstack" role="radiogroup" aria-label="정답 토큰">
            <span className="mono mute tvsi-eyebrow">정답</span>
            {VOCAB.map((tok, i) => (
              <button
                key={tok}
                type="button"
                role="radio"
                aria-checked={target === i}
                className={target === i ? 'primary' : ''}
                onClick={() => setTarget(i)}
              >
                {tok}
              </button>
            ))}
          </div>
          <div className="mono dim tvsi-cell">
            입력 x = [{trainInput.x[0].toFixed(2)}, {trainInput.x[1].toFixed(2)}] · lr = {lr.toFixed(2)}
          </div>

          <div className="hstack" style={{ marginTop: 8 }}>
            <button type="button" className="primary" onClick={doStep}>▶ 1 스텝 학습</button>
            <button type="button" onClick={() => { for (let i = 0; i < 10; i++) doStep() }}>▶▶ 10 스텝</button>
            <button type="button" onClick={reset}>초기화</button>
            <label className="hstack" style={{ marginLeft: 'auto' }}>
              <span className="mono mute" style={{ fontSize: 11 }}>lr</span>
              <input
                type="range"
                min="0.05"
                max="1.5"
                step="0.05"
                value={lr}
                onChange={(e) => setLr(Number(e.target.value))}
                style={{ width: 100 }}
              />
            </label>
          </div>

          <div className="tvsi-loss">
            <span className="chip">
              step {state.steps}
            </span>
            <span className="chip" style={{ color: 'var(--accent)', borderColor: 'var(--accent-dim)' }}>
              p(정답 "{VOCAB[target]}") = {(trainView.probs[target] * 100).toFixed(1)}%
            </span>
            <span className="chip" style={{ color: 'var(--warn)', borderColor: '#f2af5555' }}>
              loss = −log p = {(-Math.log(Math.max(1e-9, trainView.probs[target]))).toFixed(3)}
            </span>
          </div>

          <div className="mono mute tvsi-eyebrow" style={{ marginTop: 12 }}>
            현재 확률 · <span style={{ color: '#fda581' }}>Δ</span> = 방금 전 스텝 대비 변화
          </div>
          <ProbRows
            values={trainView.probs}
            labels={VOCAB}
            kind="prob"
            targetIdx={target}
            deltas={lastHist ? trainView.probs.map((p, i) => p - lastHist.probs[i]) : undefined}
          />

          <div className="mono mute tvsi-eyebrow" style={{ marginTop: 12 }}>가중치 W [3 × 2]</div>
          <WeightGrid W={state.W} prevW={lastHist?.W} highlightRow={target} />

          <div className="tvsi-hint">
            정답 행의 가중치는 <b style={{ color: 'var(--accent)' }}>커지고</b>,
            다른 행의 가중치는 <b style={{ color: '#fda581' }}>줄어드는</b> 방향으로 이동합니다.
            결과적으로 정답 확률이 오르고 다른 확률은 내려가요.
          </div>
        </section>
      </div>

      <div className="callout tvsi-recap">
        <b>핵심 차이.</b>{' '}
        추론에서는 입력이 바뀌면 <b>활성값</b>(logits)만 매번 다시 계산됩니다.
        학습에서는 정답과의 오차로 계산한 gradient가 <b>가중치</b>를 살짝 옮기며,
        같은 입력이라도 다음 스텝의 확률 분포가 달라집니다.
        LLM 학습이 하는 일은 이 절차를 <b>수십억 개 가중치 · 수십만~수백만 스텝</b>(읽는 토큰은 수조 개 이상)으로 확장한 것입니다.
      </div>
    </div>
  )
}

function ProbRows({
  values,
  labels,
  kind,
  targetIdx,
  deltas,
}: {
  values: number[]
  labels: string[]
  kind: 'logit' | 'prob'
  targetIdx?: number
  deltas?: number[]
}) {
  const max = kind === 'prob' ? 1 : Math.max(...values.map((v) => Math.abs(v)))
  return (
    <div className="tvsi-rows">
      {values.map((v, i) => {
        const width = kind === 'prob'
          ? v * 100
          : Math.min(100, (Math.abs(v) / (max || 1)) * 100)
        const isTarget = targetIdx === i
        const delta = deltas?.[i]
        return (
          <div key={i} className="tvsi-row">
            <span className={`tvsi-row-label${isTarget ? ' target' : ''}`}>
              {isTarget && <span aria-hidden="true">▶ </span>}
              {labels[i]}
            </span>
            <div className="tvsi-row-bar-wrap" aria-hidden="true">
              <div
                className="tvsi-row-bar"
                style={{
                  width: `${width}%`,
                  background: v < 0 ? '#fda58155' : (isTarget ? '#00ffb055' : '#b8b2fc55'),
                  borderRight: `2px solid ${v < 0 ? '#fda581' : isTarget ? 'var(--accent)' : '#b8b2fc'}`,
                }}
              />
            </div>
            <span className="mono tvsi-row-val">
              {kind === 'prob' ? `${(v * 100).toFixed(1)}%` : v.toFixed(2)}
              {delta !== undefined && Math.abs(delta) > 1e-4 && (
                <span
                  className="tvsi-row-delta"
                  style={{ color: delta > 0 ? 'var(--accent)' : '#fda581' }}
                >
                  {' '}
                  Δ{delta > 0 ? '+' : ''}{(delta * 100).toFixed(1)}
                </span>
              )}
            </span>
          </div>
        )
      })}
    </div>
  )
}

function WeightGrid({ W, prevW, highlightRow }: { W: number[][]; prevW?: number[][]; highlightRow: number }) {
  return (
    <div className="tvsi-weights">
      {W.map((row, i) => (
        <div
          key={i}
          className={`tvsi-weight-row${i === highlightRow ? ' target' : ''}`}
        >
          <span className="mono mute tvsi-weight-label">
            W[{i}] · "{VOCAB[i]}"
          </span>
          {row.map((val, j) => {
            const prev = prevW?.[i]?.[j]
            const delta = prev !== undefined ? val - prev : 0
            const isNeg = val < 0
            return (
              <span
                key={j}
                className={`tvsi-weight-cell ${isNeg ? 'neg' : 'pos'}`}
              >
                <span aria-hidden="true" className="tvsi-weight-sign">
                  {isNeg ? '−' : '+'}
                </span>
                {Math.abs(val).toFixed(2)}
                {Math.abs(delta) > 1e-4 && (
                  <span
                    className="tvsi-weight-delta"
                    style={{ color: delta > 0 ? 'var(--accent)' : '#fda581' }}
                  >
                    {delta > 0 ? '↑' : '↓'}
                    {Math.abs(delta).toFixed(2)}
                  </span>
                )}
              </span>
            )
          })}
        </div>
      ))}
    </div>
  )
}
