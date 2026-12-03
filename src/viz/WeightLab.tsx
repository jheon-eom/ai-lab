import { INPUTS, VOCAB, W1_INIT, W2, computeState } from './weightEngine'
import { useCallback, useMemo, useState } from 'react'

/**
 * "입력만 바꾸기 vs 가중치만 바꾸기" 를 눈으로 비교하기 위한 아주 작은 교육용 모형.
 *
 *   x (2) ── W1(2x2) ── h_pre (2) ── tanh ── h (2, "활성값") ── W2(3x2) ── logits (3) ── softmax ── probs (3)
 *
 * - 입력은 세 개의 프리셋 문맥 중 선택 (2차원 벡터 하나).
 * - 슬라이더는 W1의 네 개 값(사용자 조작). 나머지(W2·b)는 실제 계산에서 그대로 쓰이며 읽기 전용으로 보여준다.
 * - 확률은 softmax(logits)로 계산하므로 합이 항상 1이다. 슬라이더와 무관한 연출 값을 쓰지 않는다.
 * - 부호와 크기는 색뿐 아니라 실선/점선(양수/음수)과 부호 글리프(+ / −)로도 표시한다.
 *
 * 이 모형은 실제 LLM에 비해 극단적으로 단순한 두 층·2차원 장난감이라는 사실을 화면 상단에 항상 표시한다.
 */

type Mode = 'input' | 'weight'

export function WeightLab() {
  const [mode, setMode] = useState<Mode>('input')
  const [inputId, setInputId] = useState<string>('cat')
  const [w1, setW1] = useState<number[][]>(() => W1_INIT.map((r) => r.slice()))

  const input = INPUTS.find((p) => p.id === inputId) ?? INPUTS[0]

  const state = useMemo(() => computeState(input.x, w1), [input.x, w1])

  const resetInput = useCallback(() => setInputId('cat'), [])
  const resetWeights = useCallback(() => setW1(W1_INIT.map((r) => r.slice())), [])
  const resetAll = useCallback(() => {
    resetInput()
    resetWeights()
    setMode('input')
  }, [resetInput, resetWeights])

  const updateW1 = useCallback((i: number, j: number, v: number) => {
    setW1((prev) => {
      const next = prev.map((row) => row.slice())
      next[i][j] = v
      return next
    })
  }, [])

  return (
    <div className="weight-lab card padded">
      <details className="weight-lab-banner">
        <summary>교육용 축소 모형 · 실제 LLM과는 달라요</summary>
        <p className="dim weight-lab-banner-text">
          2차원 입력과 층, 3개 후보 토큰으로 줄인 계산 모형입니다. 아래 확률은 실제로 계산되지만,
          특정 가중치와 단어의 관계는 이 모형 안에서만 성립합니다.
        </p>
      </details>

      <div className="weight-lab-mode">
        <div className="mono mute weight-lab-eyebrow">비교 실험</div>
        <div className="hstack" role="group" aria-label="실험 모드">
          <button
            type="button"
            aria-pressed={mode === 'input'}
            className={mode === 'input' ? 'primary' : ''}
            onClick={() => setMode('input')}
          >
            1&nbsp;·&nbsp;입력만 바꾸기
          </button>
          <button
            type="button"
            aria-pressed={mode === 'weight'}
            className={mode === 'weight' ? 'primary' : ''}
            onClick={() => setMode('weight')}
          >
            2&nbsp;·&nbsp;가중치만 바꾸기
          </button>
        </div>
        <div className="dim weight-lab-mode-hint">
          {mode === 'input'
            ? '가중치는 그대로 두고 입력만 세 가지 중에서 골라 보세요. 이것이 "추론"의 축소판입니다.'
            : '입력을 하나로 고정하고, 층의 가중치 네 개를 사람이 직접 옮겨 보세요. 학습은 자동으로 이 조작을 대신해 줍니다.'}
        </div>
      </div>

      <button
        type="button"
        className="weight-lab-reset text-action"
        onClick={resetAll}
        aria-label="입력과 가중치를 모두 초기값으로"
      >
        전부 초기화
      </button>
      <div className="weight-lab-live-result" aria-live="polite">
        <span>지금 가장 가능성이 높은 단어</span>
        <strong>
          {VOCAB[state.topIdx]} <small>{(state.probs[state.topIdx] * 100).toFixed(1)}%</small>
        </strong>
      </div>
      <div className="weight-lab-grid">
        <section className="weight-lab-controls" aria-label="입력과 가중치">
          <div className="weight-lab-panel active" hidden={mode !== 'input'}>
            <div className="mono weight-lab-eyebrow">입력 (문맥)</div>
            <div className="hstack" role="radiogroup" aria-label="입력 문맥 선택">
              {INPUTS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={inputId === p.id}
                  tabIndex={inputId === p.id ? 0 : -1}
                  onKeyDown={(e) => {
                    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
                    e.preventDefault()
                    e.stopPropagation()
                    const offset = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1
                    const index =
                      (INPUTS.findIndex((item) => item.id === p.id) + offset + INPUTS.length) %
                      INPUTS.length
                    setInputId(INPUTS[index].id)
                    const buttons =
                      e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(
                        '[role="radio"]',
                      )
                    buttons?.[index]?.focus()
                  }}
                  className={inputId === p.id ? 'primary' : ''}
                  onClick={() => setInputId(p.id)}
                >
                  {p.label}
                </button>
              ))}
              <button type="button" className="ghost" onClick={resetInput}>
                입력 초기화
              </button>
            </div>
            <div className="mono dim weight-lab-vec">
              x = [{input.x[0].toFixed(2)}, {input.x[1].toFixed(2)}]
              <span className="mute">
                {' '}
                이 두 숫자에 사람이 해석할 수 있는 특징 이름이 붙어 있지는 않아요.
              </span>
            </div>
          </div>

          <div className="weight-lab-panel active" hidden={mode !== 'weight'}>
            <p className="weight-fixed-input">
              고정한 입력 <strong>{input.label}</strong>
            </p>
            <div className="mono weight-lab-eyebrow">층의 가중치 W₁ (2 × 2)</div>
            <div className="weight-lab-w1">
              {[0, 1].map((i) => (
                <div key={i} className="weight-lab-w1-row">
                  <div className="mono mute weight-lab-w1-label">h{i + 1} ←</div>
                  {[0, 1].map((j) => (
                    <label key={j} className="weight-lab-w1-cell">
                      <span className="mono mute">
                        w
                        <span className="weight-lab-sub">
                          {i + 1}
                          {j + 1}
                        </span>
                      </span>
                      <input
                        type="range"
                        min={-2}
                        max={2}
                        step={0.05}
                        value={w1[i][j]}
                        aria-label={`W1 ${i + 1}행 ${j + 1}열`}
                        disabled={mode !== 'weight'}
                        onChange={(e) => updateW1(i, j, Number(e.target.value))}
                      />
                      <span className={`mono weight-lab-w1-val ${w1[i][j] < 0 ? 'neg' : 'pos'}`}>
                        <span aria-hidden="true" className="weight-lab-sign">
                          {w1[i][j] < 0 ? '−' : '+'}
                        </span>
                        {Math.abs(w1[i][j]).toFixed(2)}
                      </span>
                    </label>
                  ))}
                </div>
              ))}
              <button type="button" className="ghost weight-lab-w1-reset" onClick={resetWeights}>
                가중치 초기화
              </button>
            </div>
            <div className="mono mute weight-lab-fixed">
              W₂와 b는 이 실습에서 고정 · W₂ = [[1.20, −0.20], [−0.30, 1.40], [0.30, 0.30]], b = 0
            </div>
          </div>
        </section>

        <section className="weight-lab-viz" aria-label="계산 시각화">
          <NetworkView x={input.x} w1={w1} h={state.h} probs={state.probs} />

          <div className="weight-lab-numbers">
            <div className="mono mute weight-lab-eyebrow">활성값 · 중간 결과</div>
            <div className="weight-lab-h">
              {[0, 1].map((i) => (
                <div key={i} className="weight-lab-h-row">
                  <span className="mono mute">h{i + 1}</span>
                  <div className="weight-lab-h-bar-wrap" aria-hidden="true">
                    <div className="weight-lab-h-bar-axis" />
                    <div
                      className={`weight-lab-h-bar ${state.h[i] < 0 ? 'neg' : 'pos'}`}
                      style={{
                        left: state.h[i] < 0 ? `${50 + state.h[i] * 45}%` : '50%',
                        width: `${Math.abs(state.h[i]) * 45}%`,
                      }}
                    />
                  </div>
                  <span className={`mono weight-lab-h-val ${state.h[i] < 0 ? 'neg' : 'pos'}`}>
                    <span aria-hidden="true" className="weight-lab-sign">
                      {state.h[i] < 0 ? '−' : '+'}
                    </span>
                    {Math.abs(state.h[i]).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
            <div className="dim weight-lab-numbers-hint">
              활성값은 저장된 가중치와 달리 <b>지금 이 계산 중에만</b> 존재합니다. 입력을 바꾸면
              매번 새로 만들어집니다.
            </div>
          </div>

          <div className="weight-lab-probs">
            <div className="mono mute weight-lab-eyebrow">
              다음 토큰 후보 확률 (softmax, 합 = 1)
            </div>
            {VOCAB.map((tok, i) => {
              const p = state.probs[i]
              const isTop = i === state.topIdx
              return (
                <div key={tok} className="weight-lab-prob-row">
                  <span className={`weight-lab-prob-tok ${isTop ? 'top' : ''}`}>
                    {isTop && (
                      <span aria-hidden="true" className="weight-lab-prob-mark">
                        ▶
                      </span>
                    )}
                    {tok}
                  </span>
                  <div className="weight-lab-prob-bar-wrap" aria-hidden="true">
                    <div
                      className={`weight-lab-prob-bar ${isTop ? 'top' : ''}`}
                      style={{ width: `${p * 100}%` }}
                    />
                  </div>
                  <span className="mono weight-lab-prob-val">{(p * 100).toFixed(1)}%</span>
                </div>
              )
            })}
            <div className="mono mute weight-lab-fixed">
              세 확률의 합 = {state.probs.reduce((a, b) => a + b, 0).toFixed(3)} · 로짓 = [
              {state.logits.map((v) => v.toFixed(2)).join(', ')}]
            </div>
          </div>
        </section>
      </div>

      <div className="callout weight-lab-note">
        <b>이 실습에서 확인할 점.</b>
        <ul style={{ margin: '6px 0 0', paddingLeft: 18, lineHeight: 1.75 }}>
          <li>
            같은 가중치에서도 입력이 바뀌면 활성값과 확률이 매번 새로 만들어진다 — 이것이 추론 중에
            일어나는 변화.
          </li>
          <li>
            같은 입력에서 가중치를 옮기면 확률 분포가 통째로 달라진다 — 학습이 하는 일은 이 조작을
            자동으로 반복하는 것.
          </li>
          <li>
            한 가중치를 올린다고 특정 단어의 확률이 반드시 오르는 것은 아니다 — 여러 층의 다른
            가중치와 함께 작동한다.
          </li>
        </ul>
      </div>
    </div>
  )
}

// ── 계산 로직 ───────────────────────────────────────────────────
// ── SVG 회로 그림 ────────────────────────────────────────────────
function NetworkView({
  x,
  w1,
  h,
  probs,
}: {
  x: readonly [number, number]
  w1: number[][]
  h: number[]
  probs: number[]
}) {
  const W = 460
  const H = 200
  const xCol = 40
  const hCol = 220
  const yCol = 400

  const inputY = [60, 140]
  const hiddenY = [60, 140]
  const outY = [40, 100, 160]

  const strokeW = (v: number) => {
    const abs = Math.min(2, Math.abs(v))
    return 0.8 + abs * 1.8
  }

  return (
    <div className="hscroll-inner diagram-scroll weight-lab-net-wrap">
      <svg
        className="weight-lab-net"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="입력, 층 계산, 다음 토큰 후보 세 단계를 잇는 회로 그림"
      >
        {/* Layer labels */}
        <text
          x={xCol}
          y={16}
          fill="#b0b8bd"
          fontSize="10"
          textAnchor="middle"
          fontFamily="ui-monospace, monospace"
        >
          입력 x
        </text>
        <text
          x={hCol}
          y={16}
          fill="#b0b8bd"
          fontSize="10"
          textAnchor="middle"
          fontFamily="ui-monospace, monospace"
        >
          활성값 h
        </text>
        <text
          x={yCol}
          y={16}
          fill="#b0b8bd"
          fontSize="10"
          textAnchor="middle"
          fontFamily="ui-monospace, monospace"
        >
          후보
        </text>

        <text
          x={(xCol + hCol) / 2}
          y={190}
          fill="#bbaffd"
          fontSize="10"
          textAnchor="middle"
          fontFamily="ui-monospace, monospace"
        >
          ← 가중치 W₁ (사용자 조작) →
        </text>
        <text
          x={(hCol + yCol) / 2}
          y={190}
          fill="#b0b8bd"
          fontSize="10"
          textAnchor="middle"
          fontFamily="ui-monospace, monospace"
        >
          ← 가중치 W₂ (고정) →
        </text>

        {/* Edges: x → h (W1) */}
        {[0, 1].map((i) =>
          [0, 1].map((j) => {
            const w = w1[i][j]
            const isNeg = w < 0
            const midX = (xCol + hCol) / 2
            const midY = (inputY[j] + hiddenY[i]) / 2
            return (
              <g key={`w1-${i}-${j}`}>
                <line
                  x1={xCol + 14}
                  y1={inputY[j]}
                  x2={hCol - 14}
                  y2={hiddenY[i]}
                  stroke={isNeg ? '#fda581' : '#00ffb0'}
                  strokeWidth={strokeW(w)}
                  strokeDasharray={isNeg ? '6 4' : undefined}
                  opacity={0.85}
                />
                <text
                  x={midX}
                  y={midY - 4}
                  fill={isNeg ? '#fda581' : '#00ffb0'}
                  fontSize="10"
                  fontFamily="ui-monospace, monospace"
                  textAnchor="middle"
                >
                  <tspan aria-hidden="true">{isNeg ? '−' : '+'}</tspan>
                  {Math.abs(w).toFixed(2)}
                </text>
              </g>
            )
          }),
        )}

        {/* Edges: h → y (W2 fixed) */}
        {W2.map((row, t) =>
          row.map((w, i) => {
            const isNeg = w < 0
            return (
              <line
                key={`w2-${t}-${i}`}
                x1={hCol + 14}
                y1={hiddenY[i]}
                x2={yCol - 14}
                y2={outY[t]}
                stroke={isNeg ? '#ffaa81' : '#46d6dd'}
                strokeWidth={strokeW(w)}
                strokeDasharray={isNeg ? '6 4' : undefined}
                opacity={0.65}
              />
            )
          }),
        )}

        {/* Input nodes */}
        {[0, 1].map((i) => (
          <g key={`x-${i}`}>
            <circle
              cx={xCol}
              cy={inputY[i]}
              r={14}
              fill="#040907"
              stroke="#b8b2fc"
              strokeWidth={1.5}
            />
            <text
              x={xCol}
              y={inputY[i] + 3}
              fill="#d9e2e7"
              fontSize="10"
              textAnchor="middle"
              fontFamily="ui-monospace, monospace"
            >
              {x[i].toFixed(2)}
            </text>
            <text
              x={xCol - 20}
              y={inputY[i] + 3}
              fill="#b0b8bd"
              fontSize="9"
              textAnchor="end"
              fontFamily="ui-monospace, monospace"
            >
              x{i + 1}
            </text>
          </g>
        ))}

        {/* Hidden nodes */}
        {[0, 1].map((i) => {
          const isNeg = h[i] < 0
          return (
            <g key={`h-${i}`}>
              <circle
                cx={hCol}
                cy={hiddenY[i]}
                r={16}
                fill={isNeg ? '#311a15' : '#050a08'}
                stroke={isNeg ? '#fda581' : '#00ffb0'}
                strokeWidth={1.6}
              />
              <text
                x={hCol}
                y={hiddenY[i] + 3}
                fill="#d9e2e7"
                fontSize="10"
                textAnchor="middle"
                fontFamily="ui-monospace, monospace"
              >
                <tspan aria-hidden="true">{isNeg ? '−' : '+'}</tspan>
                {Math.abs(h[i]).toFixed(2)}
              </text>
              <text
                x={hCol}
                y={hiddenY[i] - 22}
                fill="#b0b8bd"
                fontSize="9"
                textAnchor="middle"
                fontFamily="ui-monospace, monospace"
              >
                h{i + 1}
              </text>
            </g>
          )
        })}

        {/* Output nodes */}
        {VOCAB.map((tok, t) => (
          <g key={`y-${t}`}>
            <circle
              cx={yCol}
              cy={outY[t]}
              r={13}
              fill="#040907"
              stroke="#f2af55"
              strokeWidth={1.5}
            />
            <text
              x={yCol}
              y={outY[t] + 3}
              fill="#d9e2e7"
              fontSize="9"
              textAnchor="middle"
              fontFamily="ui-monospace, monospace"
            >
              {(probs[t] * 100).toFixed(0)}%
            </text>
            <text x={yCol + 20} y={outY[t] + 3} fill="#d9e2e7" fontSize="11" textAnchor="start">
              {tok}
            </text>
          </g>
        ))}

        {/* legend */}
        <g>
          <line x1={W - 155} y1={H - 8} x2={W - 135} y2={H - 8} stroke="#00ffb0" strokeWidth={2} />
          <text
            x={W - 130}
            y={H - 5}
            fill="#d9e2e7"
            fontSize="9"
            fontFamily="ui-monospace, monospace"
          >
            양수 (실선)
          </text>
          <line
            x1={W - 70}
            y1={H - 8}
            x2={W - 50}
            y2={H - 8}
            stroke="#fda581"
            strokeWidth={2}
            strokeDasharray="4 3"
          />
          <text
            x={W - 45}
            y={H - 5}
            fill="#d9e2e7"
            fontSize="9"
            fontFamily="ui-monospace, monospace"
          >
            음수 (점선)
          </text>
        </g>
      </svg>
    </div>
  )
}
