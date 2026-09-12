import { useState } from 'react'
import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterTerms } from '../components/ChapterTerms'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'
import { Term } from '../components/Term'

export function NeuronChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="07 · 신경망"
        title="뉴런 한 개: y = σ(Wx + b)"
        lead="여기서부터는 하드웨어가 아니라 그 위에서 돌아가는 수학입니다. 뉴런 하나는 입력에 가중치를 곱해 더하고, 비선형 함수를 통과시킨 결과입니다. 이게 다예요."
      />

      <LearningObjectives items={[
        '뉴런 하나의 정의 y = σ(Wx + b)에서 W, x, b, σ의 역할을 각각 설명한다.',
        '층을 쌓을 때 비선형 함수(σ)가 없으면 왜 표현력이 늘어나지 않는지 말할 수 있다.',
        '여러 뉴런을 한 층으로 묶으면 그것이 곧 행렬 곱임을 이해한다.',
        '4장의 "가중치"와 이 챕터의 W가 같은 대상임을 인식한다.',
      ]} />

      <ChapterTerms ids={['neuron', 'weight', 'bias', 'activation-fn', 'activation', 'vector']} />

      <section id="neuron-demo" className="section">
        <h3>인터랙티브 뉴런</h3>
        <NeuronDemo />
      </section>

      <section id="neuron-nonlinear" className="section">
        <h3>왜 비선형?</h3>
        <p>
          여기서 <span className="mono">W</span>가 바로 4장에서 말한 <Term id="weight">가중치</Term>이고, <span className="mono">b</span>는 <Term id="bias">편향</Term>이에요.
          <span className="mono"> Wx + b</span>만 계속 쌓으면 결국 <span className="mono">W'x + b'</span>
          로 압축됩니다. 층을 쌓아도 표현력이 안 늘어요. <Term id="activation-fn">활성화 함수</Term>(σ)가 사이사이 끼어야
          <b> 층수가 의미</b>를 갖습니다. LLM에서는 주로 <b>SiLU / GELU</b>를 씁니다.
          σ를 통과해 다음 층으로 넘어가는 결과 숫자는 <Term id="activation">활성값</Term>이라 부르고, 이 둘은 이름이 비슷하지만 다른 대상이에요.
        </p>
        <ActivationCurves />
      </section>

      <section id="neuron-layer" className="section">
        <h3>층 하나</h3>
        <p>
          뉴런을 여러 개 쌓으면 층이 됩니다. 층은 결국 <b>행렬 곱</b>입니다. 그래서 5장에서 배운 MAC이
          바로 여기에 쓰입니다.
        </p>
        <NetworkDiagram />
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

      <Quiz
        chapterId="neuron"
        questions={[
          {
            q: '뉴런 하나의 수식 y = σ(Wx + b)에서 W와 b의 역할을 가장 정확하게 설명한 것은?',
            options: [
              'W는 입력, b는 출력',
              'W(가중치)는 각 입력의 중요도, b(바이어스)는 편이(offset). 둘 다 학습으로 조정되는 파라미터',
              'W와 b는 항상 0',
              'W는 데이터의 이름, b는 데이터의 값',
            ],
            answer: 1,
            explain: 'W는 학습 파라미터로 각 입력의 가중치, b는 활성 임계를 밀어주는 바이어스입니다. 4장에서 "메모리에 사는 가중치"가 바로 이 W들이에요.',
            review: { label: '인터랙티브 뉴런', href: 'neuron-demo' },
          },
          {
            q: '층을 여러 개 쌓기만 하고 사이에 비선형(σ)이 없으면?',
            options: [
              '표현력이 층 수만큼 늘어난다',
              '결국 하나의 행렬 곱 W\'x + b\'로 압축되어 층 수의 의미가 없어진다',
              'GPU가 못 돌린다',
              '메모리를 반만 쓴다',
            ],
            answer: 1,
            explain: '선형 변환들의 합성은 다시 선형이라, ReLU/GELU/SiLU 같은 비선형이 사이사이 있어야 층 수가 실제 표현력이 됩니다.',
            review: { label: '왜 비선형', href: 'neuron-nonlinear' },
          },
          {
            q: '여러 개의 뉴런을 한 층으로 묶는다는 것은 실제 계산에서 무엇과 같은가?',
            options: [
              '순차 반복문',
              '행렬 곱 h = σ(W @ x + b)',
              '데이터베이스 조회',
              'GPU를 통해 화면에 픽셀을 그리는 것',
            ],
            answer: 1,
            explain: '한 층의 모든 뉴런은 같은 입력을 다른 W_row로 곱해 나온 결과입니다. 그래서 GPU의 행렬 곱 회로가 이걸 그대로 처리합니다.',
            review: { label: '층 하나', href: 'neuron-layer' },
          },
        ]}
      />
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

function NetworkDiagram() {
  const [highlight, setHighlight] = useState<{ layer: number; node: number } | null>(null)
  const layers = [4, 6, 6, 3] // input, hidden, hidden, output
  const W = 640
  const H = 260
  const colX = (li: number) => 60 + li * ((W - 120) / (layers.length - 1))
  const nodeY = (li: number, i: number) => {
    const n = layers[li]
    const spacing = (H - 40) / (n + 1)
    return 20 + spacing * (i + 1)
  }

  const layerLabels = ['input\n[in=4]', 'W1·x+b1\n→σ\n[k·in=6]', 'W2·h1+b2\n→σ\n[6]', 'W3·h2+b3\n[out=3]']

  return (
    <div className="card padded">
      <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>여러 층 = 여러 행렬 곱</div>
      <div className="dim" style={{ fontSize: 13, marginBottom: 12 }}>
        각 층은 <b>완전 연결(fully-connected)</b>. 한 층의 모든 뉴런이 다음 층 모든 뉴런과 연결되고,
        그 가중치의 집합이 하나의 행렬 W가 됩니다. 노드에 마우스를 올려 연결을 확인해 보세요.
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', maxWidth: 780 }}>
        {/* connections */}
        {layers.slice(0, -1).map((n, li) =>
          Array.from({ length: n }, (_, i) =>
            Array.from({ length: layers[li + 1] }, (_, j) => {
              const hot =
                highlight &&
                ((highlight.layer === li && highlight.node === i) ||
                  (highlight.layer === li + 1 && highlight.node === j))
              return (
                <line
                  key={`${li}-${i}-${j}`}
                  x1={colX(li)} y1={nodeY(li, i)}
                  x2={colX(li + 1)} y2={nodeY(li + 1, j)}
                  stroke={hot ? '#00ffb0' : '#1c1c22'}
                  strokeWidth={hot ? 1.4 : 0.7}
                  opacity={hot ? 0.9 : 0.6}
                />
              )
            }),
          ),
        )}

        {/* nodes */}
        {layers.map((n, li) =>
          Array.from({ length: n }, (_, i) => {
            const isHot = highlight?.layer === li && highlight?.node === i
            const isInput = li === 0
            const isOutput = li === layers.length - 1
            const color = isInput ? '#7c5cff' : isOutput ? '#ffb84d' : '#00ffb0'
            return (
              <g key={`n-${li}-${i}`}>
                <circle
                  cx={colX(li)} cy={nodeY(li, i)}
                  r={isHot ? 9 : 7}
                  fill={isHot ? color : '#0a0a0a'}
                  stroke={color}
                  strokeWidth={2}
                  style={{ cursor: 'pointer' }}
                  onMouseEnter={() => setHighlight({ layer: li, node: i })}
                  onMouseLeave={() => setHighlight(null)}
                />
              </g>
            )
          }),
        )}

        {/* labels */}
        {layers.map((_, li) => (
          <text key={`lb-${li}`} x={colX(li)} y={H - 6} fill="#62626d" fontSize="10" textAnchor="middle" fontFamily="ui-monospace">
            {layerLabels[li].split('\n').map((line, k) => (
              <tspan key={k} x={colX(li)} dy={k === 0 ? 0 : 11}>{line}</tspan>
            ))}
          </text>
        ))}
      </svg>

      <div className="hstack" style={{ marginTop: 8 }}>
        <span className="chip" style={{ color: '#7c5cff', borderColor: '#7c5cff55' }}>input x</span>
        <span className="chip" style={{ color: '#00ffb0', borderColor: '#00ffb055' }}>hidden h</span>
        <span className="chip" style={{ color: '#ffb84d', borderColor: '#ffb84d55' }}>output y</span>
      </div>

      <div className="mono dim" style={{ fontSize: 12, marginTop: 14 }}>
        <div>h1 = σ(<span style={{ color: '#00ffb0' }}>W1</span> · x + b1)  · W1 shape [6 × 4]</div>
        <div>h2 = σ(<span style={{ color: '#00ffb0' }}>W2</span> · h1 + b2) · W2 shape [6 × 6]</div>
        <div>y  =   <span style={{ color: '#00ffb0' }}>W3</span> · h2 + b3   · W3 shape [3 × 6]</div>
        <div style={{ marginTop: 6, color: 'var(--text-mute)' }}>
          → 총 <b className="accent">4·6 + 6·6 + 6·3 = 78</b>개 가중치. LLM은 이 숫자가 층당 <b>수천만~수억</b>이 되는 거예요.
        </div>
      </div>
    </div>
  )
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
