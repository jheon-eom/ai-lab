import { useState } from 'react'
import { ChapterHeader } from '../components/ChapterHeader'

export function NeuronChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="07 · 신경망"
        title="뉴런 한 개: y = σ(Wx + b)"
        lead="여기서부터는 하드웨어가 아니라 그 위에서 돌아가는 수학입니다. 뉴런 하나는 입력에 가중치를 곱해 더하고, 비선형 함수를 통과시킨 결과입니다. 이게 다예요."
      />

      <section className="section">
        <h3>인터랙티브 뉴런</h3>
        <NeuronDemo />
      </section>

      <section className="section">
        <h3>왜 비선형?</h3>
        <p>
          <span className="mono">Wx + b</span>만 계속 쌓으면 결국 <span className="mono">W'x + b'</span>
          로 압축됩니다. 층을 쌓아도 표현력이 안 늘어요. <b>비선형 함수(σ)</b>가 사이사이 끼어야
          <b> 층수가 의미</b>를 갖습니다. LLM에서는 주로 <b>SiLU / GELU</b>를 씁니다.
        </p>
        <ActivationCurves />
      </section>

      <section className="section">
        <h3>층 하나</h3>
        <p>
          뉴런을 여러 개 쌓으면 층이 됩니다. 층은 결국 <b>행렬 곱</b>입니다. 그래서 5장에서 배운 MAC이
          바로 여기에 쓰입니다.
        </p>
        <pre>{`# 일반적인 fully-connected layer (교과서 형태)
h = σ(W @ x + b)     # W: [out, in],  x: [in],  h: [out]

# 교과서에 자주 나오는 MLP: 확장 → 활성화 → 축소
h1 = σ(W1 @ x + b1)  # 확장 (in → k·in,  k는 모델별. 예전엔 4)
h2 = W2 @ h1 + b2    # 축소 (k·in → in)`}</pre>
        <div className="callout">
          <b>실제 LLM MLP는 조금 다릅니다.</b> Llama, Mistral, Qwen 같은 최근 오픈 LLM은 대체로 <b>bias 없는 SwiGLU</b>를 씁니다.
          두 개의 확장 행렬(<span className="mono">W_gate</span>, <span className="mono">W_up</span>)을 곱해 하나는 SiLU를 통과시키고 다른 하나와 곱한 뒤,
          <span className="mono"> W_down</span>으로 다시 축소하는 세 행렬 구조예요.
          <b> bias 파라미터는 아예 없습니다</b>(성능·안정성상 크게 중요하지 않아서 뺀 경우가 많습니다). 자세한 구조는 12장에서.
        </div>
      </section>
    </>
  )
}

function NeuronDemo() {
  const [x, setX] = useState([0.5, -0.3, 0.8])
  const [w, setW] = useState([0.8, 0.4, -0.6])
  const [b, setB] = useState(0.1)
  const [act, setAct] = useState<'ReLU' | 'GELU' | 'sigmoid' | 'tanh'>('GELU')

  const z = x[0] * w[0] + x[1] * w[1] + x[2] * w[2] + b
  const y = applyAct(act, z)

  return (
    <div className="card padded">
      <div className="hstack" style={{ gap: 30, alignItems: 'flex-start' }}>
        <div>
          <div className="dim mono" style={{ fontSize: 12, marginBottom: 8 }}>입력 x</div>
          {x.map((v, i) => (
            <Row
              key={i}
              label={`x${i + 1}`}
              val={v}
              onChange={(nv) => {
                const nx = [...x]
                nx[i] = nv
                setX(nx)
              }}
            />
          ))}
        </div>
        <div>
          <div className="dim mono" style={{ fontSize: 12, marginBottom: 8 }}>가중치 W</div>
          {w.map((v, i) => (
            <Row
              key={i}
              label={`w${i + 1}`}
              val={v}
              onChange={(nv) => {
                const nw = [...w]
                nw[i] = nv
                setW(nw)
              }}
            />
          ))}
          <Row label="b" val={b} onChange={setB} />
        </div>
        <div style={{ flex: 1 }}>
          <div className="dim mono" style={{ fontSize: 12, marginBottom: 8 }}>계산</div>
          <div className="mono" style={{ fontSize: 14, lineHeight: 1.9 }}>
            <div>
              z = {x[0].toFixed(2)}·{w[0].toFixed(2)} + {x[1].toFixed(2)}·{w[1].toFixed(2)} + {x[2].toFixed(2)}·{w[2].toFixed(2)} + {b.toFixed(2)}
            </div>
            <div className="accent" style={{ fontSize: 16 }}>z = {z.toFixed(4)}</div>
            <div style={{ marginTop: 12 }}>
              <span className="dim">activation: </span>
              {(['ReLU', 'GELU', 'sigmoid', 'tanh'] as const).map((a) => (
                <button key={a} className={act === a ? 'primary' : ''} onClick={() => setAct(a)} style={{ marginRight: 6 }}>
                  {a}
                </button>
              ))}
            </div>
            <div className="accent" style={{ fontSize: 18, marginTop: 10 }}>
              y = σ(z) = {y.toFixed(4)}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function Row({ label, val, onChange }: { label: string; val: number; onChange: (v: number) => void }) {
  return (
    <div className="hstack" style={{ marginBottom: 6 }}>
      <span className="mono dim" style={{ width: 24, fontSize: 12 }}>{label}</span>
      <input
        type="range"
        min="-1"
        max="1"
        step="0.05"
        value={val}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ width: 140 }}
      />
      <span className="mono" style={{ width: 50, fontSize: 12 }}>{val.toFixed(2)}</span>
    </div>
  )
}

function applyAct(a: string, z: number): number {
  if (a === 'ReLU') return Math.max(0, z)
  if (a === 'sigmoid') return 1 / (1 + Math.exp(-z))
  if (a === 'tanh') return Math.tanh(z)
  // GELU approx
  return 0.5 * z * (1 + Math.tanh(Math.sqrt(2 / Math.PI) * (z + 0.044715 * z ** 3)))
}

function ActivationCurves() {
  const W = 480
  const H = 200
  const xs = Array.from({ length: 200 }, (_, i) => -4 + (i / 199) * 8)
  const curves = [
    { name: 'ReLU', color: '#00ffb0', fn: (z: number) => Math.max(0, z) },
    { name: 'GELU', color: '#7c5cff', fn: (z: number) => applyAct('GELU', z) },
    { name: 'sigmoid', color: '#ffb84d', fn: (z: number) => 1 / (1 + Math.exp(-z)) },
    { name: 'tanh', color: '#ff5c7c', fn: (z: number) => Math.tanh(z) },
  ]
  const toX = (x: number) => 30 + ((x + 4) / 8) * (W - 40)
  const toY = (y: number) => H / 2 - y * 40

  return (
    <div className="card">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', maxWidth: 640 }}>
        <line x1={30} y1={H / 2} x2={W - 10} y2={H / 2} stroke="#1c1c22" />
        <line x1={toX(0)} y1={10} x2={toX(0)} y2={H - 10} stroke="#1c1c22" />
        {curves.map((c) => (
          <polyline
            key={c.name}
            fill="none"
            stroke={c.color}
            strokeWidth={2}
            points={xs.map((x) => `${toX(x)},${toY(c.fn(x))}`).join(' ')}
          />
        ))}
      </svg>
      <div className="hstack" style={{ padding: '6px 12px' }}>
        {curves.map((c) => (
          <span key={c.name} className="chip" style={{ color: c.color, borderColor: c.color + '55' }}>
            {c.name}
          </span>
        ))}
      </div>
    </div>
  )
}
