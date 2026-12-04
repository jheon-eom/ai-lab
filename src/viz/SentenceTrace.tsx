import { useMemo, useState } from 'react'

/**
 * "한 문장을 끝까지 추적" — 하나의 짧은 입력이 토큰 id → 임베딩 → 어텐션 → MLP → 로짓 → 확률
 * 순으로 흘러가는 과정을 <b>동일한 색·데이터·shape 표기</b>로 잇는 교육용 시각화.
 *
 * 실제 LLM과 다른 점을 배너·각 단계 라벨에 명시한다.
 *   - 토큰 2개, d_model = 3, 단일 헤드 attention, vocab 7개(입력과 출력이 같은 어휘).
 *   - 정규화(norm) 없음, MLP는 게이트 없는 SiLU 하나(SwiGLU의 단순화), 블록 1개.
 *   - 가중치는 아래 네 예시에서 문맥에 따라 예측이 갈리도록 미리 맞춰 둔 고정값이며, 브라우저에서 학습하지 않는다.
 *
 * 앞서 등장한 흐름 카드(FlowDiagram)와 개별 실습(WeightLab, ExactAttentionDemo, TinyModelDemo) 사이의 다리로,
 * 특정 입력에 대해 각 단계의 <b>실제 수치</b>가 어떻게 이어지는지 보여주는 것이 목적.
 * 마지막 토큰이 같아도 앞 토큰(문맥)이 다르면 어텐션을 거치며 예측이 달라지는 것을 프리셋으로 확인할 수 있다.
 */

type Preset = { id: string; label: string; tokenIds: [number, number] }

// 입력과 출력이 함께 쓰는 어휘 7개. 실제 LM도 입력을 읽는 어휘와 다음 토큰을 고르는 어휘가 같다.
const VOCAB = ['졸린', '배고픈', '고양이가', '아기가', '잤어요', '먹었어요', '울었어요']

// 각 토큰의 임베딩(d=3). 입력으로 쓰는 앞의 네 토큰만 값을 둔다(나머지는 이 예시에서 입력으로 쓰지 않아 0).
const EMBED_TABLE: number[][] = [
  [-1.0, -1.0, -0.3], // 졸린
  [0.8, 0.9, -0.7], // 배고픈
  [0.7, -0.7, -0.6], // 고양이가
  [0.5, -0.5, 0.4], // 아기가
  [0.0, 0.0, 0.0], // 잤어요
  [0.0, 0.0, 0.0], // 먹었어요
  [0.0, 0.0, 0.0], // 울었어요
]

// [문맥 토큰, 주어 토큰]. 마지막 토큰이 같은 쌍과 문맥이 같은 쌍을 모두 넣어 비교할 수 있게 한다.
const PRESETS: Preset[] = [
  { id: 'sleepy-cat', label: '"졸린 고양이가"', tokenIds: [0, 2] },
  { id: 'hungry-cat', label: '"배고픈 고양이가"', tokenIds: [1, 2] },
  { id: 'sleepy-baby', label: '"졸린 아기가"', tokenIds: [0, 3] },
  { id: 'hungry-baby', label: '"배고픈 아기가"', tokenIds: [1, 3] },
]

// 어텐션 파라미터 (d=3, single head, d_head=3). 고정.
const W_Q: number[][] = [
  [0.5, -0.4, 0.2],
  [-0.2, -0.2, 0.6],
  [-0.1, 0.7, 0.5],
]
const W_K: number[][] = [
  [0.1, -0.3, -0.1],
  [-0.2, -0.2, 0.1],
  [-0.5, -0.5, 0.4],
]
const W_V: number[][] = [
  [-0.9, -0.9, 0.6],
  [-0.8, 0.1, 1.0],
  [-0.5, 0.9, -0.4],
]
const W_O: number[][] = [
  [1.0, 0.0, 0.0],
  [0.0, 1.0, 0.0],
  [0.0, 0.0, 1.0],
]

// MLP 파라미터 (3 → 4 → 3). SwiGLU의 gate/up 두 갈래 대신 확장 하나 + SiLU로 단순화했다.
const W_UP: number[][] = [
  [0.4, 0.6, -0.2, -0.4],
  [-0.3, 0.1, -0.6, 1.0],
  [0.9, -0.2, 0.3, -0.5],
]
const W_DOWN: number[][] = [
  [-0.5, 0.8, 0.1],
  [0.2, -0.4, -0.3],
  [0.2, -0.2, 0.7],
  [0.3, 0.9, -0.1],
]

// 마지막 head → vocab (7). 열 순서는 VOCAB과 같다.
const W_HEAD: number[][] = [
  [-1.1, -0.5, -0.9, -0.9, 1.0, 0.4, -0.3],
  [0.3, 0.6, 1.2, 1.0, -0.1, -1.1, -0.4],
  [-0.3, -0.4, -0.6, -0.3, -0.8, 0.5, 1.1],
]

const STAGE_COLORS = {
  token: '#b8b2fc',
  embed: '#bbaffd',
  attn: '#00ffb0',
  mlp: '#f2af55',
  logits: '#fda581',
  probs: '#ff9fa9',
} as const

export function SentenceTrace() {
  const [presetId, setPresetId] = useState<string>('sleepy-cat')
  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0]
  const trace = useMemo(() => runTrace(preset.tokenIds), [preset.tokenIds])

  return (
    <div className="sent-trace card padded">
      <div className="sent-trace-banner" role="note">
        <span className="mono sent-trace-eyebrow">교육용 축소 모형</span>
        <span className="dim">
          토큰 2개 · d_model 3 · 단일 헤드 · 블록 1개 · vocab 7개. 앞서 본 WeightLab과 어텐션 실습에서 나온 계산이
          입력 하나에 대해 <b>어떻게 연결되는지</b>를 보여줍니다. 가중치는 학습한 것이 아니라 네 예시에서 문맥에 따라 답이 갈리도록
          미리 맞춰 둔 고정값입니다. <b>단계의 순서와 shape</b>(토큰 → 임베딩 → 어텐션 → MLP → 로짓 → 확률, 잔차 연결 포함)는
          실제 트랜스포머와 같고, 정규화는 생략했으며 MLP는 게이트 없는 단순형입니다.
        </span>
      </div>

      <div className="hstack" role="radiogroup" aria-label="입력 프리셋 선택">
        <span className="mono mute sent-trace-eyebrow">입력</span>
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={presetId === p.id}
            className={presetId === p.id ? 'primary' : ''}
            onClick={() => setPresetId(p.id)}
          >
            {p.label}
          </button>
        ))}
      </div>

      <ol className="sent-trace-stages">
        <Stage
          idx="01"
          color={STAGE_COLORS.token}
          title="토큰 id"
          shape="[T=2]"
          note="토크나이저가 문자열을 잘라 만든 정수 시퀀스."
        >
          <TokenRow tokens={preset.tokenIds} labels={preset.tokenIds.map((id) => VOCAB[id])} />
        </Stage>

        <Stage
          idx="02"
          color={STAGE_COLORS.embed}
          title="임베딩"
          shape="[T=2, d=3]"
          note="임베딩 표 E[id]에서 각 토큰의 벡터를 꺼낸다."
        >
          <MatrixCells rows={trace.embed} color={STAGE_COLORS.embed} rowLabels={preset.tokenIds.map((id) => VOCAB[id])} />
        </Stage>

        <Stage
          idx="03"
          color={STAGE_COLORS.attn}
          title="어텐션 (Q · Kᵀ / √d_head → mask → softmax → V)"
          shape="[T=2, d_head=3]"
          note="Q, K, V는 매 입력마다 새로 계산. 두 번째 토큰(pos 1)이 앞 토큰(pos 0)의 V를 얼마나 섞어 오는지가 여기서 정해진다."
        >
          <AttentionBlock
            q={trace.q}
            k={trace.k}
            v={trace.v}
            attn={trace.attn}
            out={trace.attnOut}
          />
        </Stage>

        <Stage
          idx="04"
          color={STAGE_COLORS.mlp}
          title="MLP (SiLU · 잔차 연결 뒤의 값)"
          shape="[T=2, d=3]"
          note="어텐션이 정보를 섞는다면 MLP는 그 토큰만 놓고 더 처리한다. 표시한 값은 x + 어텐션 출력 + MLP 출력."
        >
          <MatrixCells rows={trace.mlp} color={STAGE_COLORS.mlp} rowLabels={preset.tokenIds.map((id) => VOCAB[id])} />
        </Stage>

        <Stage
          idx="05"
          color={STAGE_COLORS.logits}
          title="로짓 (마지막 토큰만)"
          shape="[vocab=7]"
          note="다음 토큰 후보 전체(입력과 같은 어휘)에 대한 실수 점수. 마지막 위치의 벡터만 사용."
        >
          <VocabBars values={trace.logits} labels={VOCAB} color={STAGE_COLORS.logits} />
        </Stage>

        <Stage
          idx="06"
          color={STAGE_COLORS.probs}
          title="확률 (softmax)"
          shape="[vocab=7], 합=1"
          note="로짓에 softmax를 씌우면 다음 토큰 후보 확률이 된다."
        >
          <VocabBars values={trace.probs} labels={VOCAB} color={STAGE_COLORS.probs} normalize={false} percent />
          <div className="dim sent-trace-note">
            top-1 = <b style={{ color: 'var(--accent)' }}>{VOCAB[trace.topIdx]}</b>
            {' · '}
            합 = {trace.probs.reduce((a, b) => a + b, 0).toFixed(3)}
          </div>
        </Stage>
      </ol>

      <div className="callout sent-trace-recap">
        <b>연결 지점.</b>{' '}
        입력만 바꿨을 뿐인데 02·03·04 단계의 숫자가 통째로 바뀌고, 이 변화가 05·06단계의 후보 점수와 확률로 이어집니다.
        "졸린 아기가"와 "배고픈 아기가"를 번갈아 눌러 보세요. 마지막 토큰 "아기가"의 임베딩(02단계 pos 1 행)은 똑같은데,
        03단계에서 앞 토큰의 V가 섞여 들어오면서 out이 달라지고, 그 차이가 top-1을 "잤어요"와 "울었어요"로 가릅니다.
        어텐션이 없다면 두 입력의 예측은 같을 수밖에 없습니다.
        같은 실험을 슬라이더로 하고 싶다면 <a href="#neuron::weight-lab">WeightLab</a>·
        <a href="#attention::attn-exact">어텐션 실습</a>·
        <a href="#full::tiny-transformer">초소형 트랜스포머</a>를 참고하세요.
      </div>
    </div>
  )
}

function Stage({
  idx,
  color,
  title,
  shape,
  note,
  children,
}: {
  idx: string
  color: string
  title: string
  shape: string
  note: string
  children: React.ReactNode
}) {
  return (
    <li className="sent-trace-stage" style={{ borderLeftColor: color }}>
      <div className="sent-trace-stage-head">
        <span className="mono sent-trace-stage-idx" style={{ color }}>{idx}</span>
        <span className="sent-trace-stage-title">{title}</span>
        <span className="mono mute sent-trace-stage-shape">{shape}</span>
      </div>
      <div className="dim sent-trace-stage-note">{note}</div>
      <div className="sent-trace-stage-body">{children}</div>
    </li>
  )
}

function TokenRow({ tokens, labels }: { tokens: number[]; labels: string[] }) {
  return (
    <div className="sent-trace-tokens">
      {tokens.map((t, i) => (
        <div key={i} className="sent-trace-token">
          <span className="mono mute sent-trace-cell-pos">pos {i}</span>
          <span className="sent-trace-token-word">{labels[i]}</span>
          <span className="mono sent-trace-token-id">id = {t}</span>
        </div>
      ))}
    </div>
  )
}

function MatrixCells({ rows, color, rowLabels }: { rows: number[][]; color: string; rowLabels?: string[] }) {
  return (
    <div className="sent-trace-matrix">
      {rows.map((row, i) => (
        <div key={i} className="sent-trace-matrix-row">
          {rowLabels && (
            <span className="mono mute sent-trace-cell-pos">
              pos {i} · {rowLabels[i]}
            </span>
          )}
          <div className="sent-trace-matrix-cells">
            {row.map((v, j) => (
              <span
                key={j}
                className={`sent-trace-cell ${v < 0 ? 'neg' : 'pos'}`}
                style={{ borderColor: color, color: v < 0 ? '#fda581' : color }}
                title={`col ${j} = ${v.toFixed(3)}`}
              >
                <span aria-hidden="true" className="sent-trace-sign">
                  {v < 0 ? '−' : '+'}
                </span>
                {Math.abs(v).toFixed(2)}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function AttentionBlock({
  q,
  k,
  v,
  attn,
  out,
}: {
  q: number[][]
  k: number[][]
  v: number[][]
  attn: number[][]
  out: number[][]
}) {
  return (
    <div className="sent-trace-attn">
      <div className="sent-trace-attn-grid">
        <MatrixInline label="Q" rows={q} color="#00ffb0" />
        <MatrixInline label="K" rows={k} color="#b8b2fc" />
        <MatrixInline label="V" rows={v} color="#f2af55" />
      </div>
      <div className="sent-trace-attn-grid">
        <MatrixInline label="attn (row sum = 1)" rows={attn} color="#00ffb0" percent />
        <MatrixInline label="out = attn · V" rows={out} color="#00ffb0" />
      </div>
      <div className="dim sent-trace-note">
        pos 1 행의 attn = [{attn[1].map((v) => v.toFixed(2)).join(', ')}] — 앞 토큰(pos 0)과 자기 자신에게 주의를
        이만큼씩 나누고, 그 비율로 두 위치의 V를 섞은 것이 out의 pos 1 행입니다.
      </div>
    </div>
  )
}

function MatrixInline({
  label,
  rows,
  color,
  percent,
}: {
  label: string
  rows: number[][]
  color: string
  percent?: boolean
}) {
  return (
    <div>
      <div className="mono mute sent-trace-cell-pos" style={{ color }}>
        {label}
      </div>
      <div className="sent-trace-matrix-cells" style={{ marginTop: 4 }}>
        {rows.map((row, i) => (
          <div key={i} className="sent-trace-matrix-cells" style={{ marginBottom: 4 }}>
            {row.map((v, j) => (
              <span
                key={j}
                className={`sent-trace-cell ${v < 0 ? 'neg' : 'pos'}`}
                style={{ borderColor: color, color: v < 0 ? '#fda581' : color }}
              >
                {percent ? `${(v * 100).toFixed(0)}%` : (
                  <>
                    <span aria-hidden="true" className="sent-trace-sign">
                      {v < 0 ? '−' : '+'}
                    </span>
                    {Math.abs(v).toFixed(2)}
                  </>
                )}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

function VocabBars({
  values,
  labels,
  color,
  normalize = true,
  percent,
}: {
  values: number[]
  labels: string[]
  color: string
  normalize?: boolean
  percent?: boolean
}) {
  const max = normalize
    ? Math.max(...values.map((v) => Math.abs(v)))
    : Math.max(...values)
  return (
    <div className="sent-trace-vocab">
      {values.map((v, i) => {
        const isNeg = v < 0
        const w = Math.min(100, (Math.abs(v) / (max || 1)) * 100)
        return (
          <div key={i} className="sent-trace-vocab-row">
            <span className="mono sent-trace-vocab-label">{labels[i]}</span>
            <div className="sent-trace-vocab-bar-wrap" aria-hidden="true">
              <div
                className={`sent-trace-vocab-bar ${isNeg ? 'neg' : ''}`}
                style={{ width: `${w}%`, background: isNeg ? '#fda58155' : `${color}55`, borderColor: isNeg ? '#fda581' : color }}
              />
            </div>
            <span className="mono sent-trace-vocab-val" style={{ color: isNeg ? '#fda581' : color }}>
              {percent ? `${(v * 100).toFixed(1)}%` : v.toFixed(2)}
            </span>
          </div>
        )
      })}
    </div>
  )
}

// ── 계산 로직 ─────────────────────────────────────────────
function matVec(m: number[][], x: number[]): number[] {
  // out[j] = sum_i x[i] · m[i][j]
  const cols = m[0].length
  const out = new Array(cols).fill(0)
  for (let i = 0; i < m.length; i++) {
    const xi = x[i]
    if (xi === 0) continue
    const row = m[i]
    for (let j = 0; j < cols; j++) out[j] += xi * row[j]
  }
  return out
}

function silu(x: number) {
  return x / (1 + Math.exp(-x))
}

function runTrace(tokenIds: [number, number]) {
  const T = tokenIds.length
  const embed = tokenIds.map((id) => EMBED_TABLE[id])

  const q = embed.map((x) => matVec(W_Q, x))
  const k = embed.map((x) => matVec(W_K, x))
  const v = embed.map((x) => matVec(W_V, x))

  // scaled dot product with causal mask
  const dHead = q[0].length
  const scale = 1 / Math.sqrt(dHead)
  const attn: number[][] = []
  const attnOut: number[][] = []
  for (let i = 0; i < T; i++) {
    const scores: number[] = []
    for (let j = 0; j < T; j++) {
      if (j > i) {
        scores.push(-Infinity)
        continue
      }
      let s = 0
      for (let m = 0; m < dHead; m++) s += q[i][m] * k[j][m]
      scores.push(s * scale)
    }
    const finiteMax = Math.max(...scores.filter(Number.isFinite))
    const exps = scores.map((s) => (Number.isFinite(s) ? Math.exp(s - finiteMax) : 0))
    const sum = exps.reduce((a, b) => a + b, 0)
    const row = exps.map((e) => e / (sum || 1))
    attn.push(row)

    const outRow = new Array(dHead).fill(0)
    for (let j = 0; j < T; j++) {
      for (let m = 0; m < dHead; m++) outRow[m] += row[j] * v[j][m]
    }
    attnOut.push(matVec(W_O, outRow))
  }

  // Residual add
  const post = embed.map((row, i) => row.map((val, j) => val + attnOut[i][j]))

  // MLP
  const mlp = post.map((x) => {
    const hidden = matVec(W_UP, x).map(silu)
    const y = matVec(W_DOWN, hidden)
    return y.map((val, j) => val + x[j]) // residual
  })

  // last-position logits
  const lastHidden = mlp[T - 1]
  const logits = matVec(W_HEAD, lastHidden)
  const maxLogit = Math.max(...logits)
  const exps = logits.map((l) => Math.exp(l - maxLogit))
  const sumExp = exps.reduce((a, b) => a + b, 0)
  const probs = exps.map((e) => e / (sumExp || 1))
  const topIdx = probs.reduce((best, p, i) => (p > probs[best] ? i : best), 0)

  return { embed, q, k, v, attn, attnOut, mlp, logits, probs, topIdx }
}
