import { useState } from 'react'
import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterTerms } from '../components/ChapterTerms'
import { LabShortcut } from '../components/LabShortcut'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'
import { Term } from '../components/Term'
import { FlowDiagram } from '../viz/FlowDiagram'
import { WeightLab } from '../viz/WeightLab'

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

      <ChapterTerms ids={['neuron', 'weight', 'bias', 'activation-fn', 'activation', 'training', 'inference', 'vector']} />

      <LabShortcut anchor="weight-lab" label="가중치 실습으로 바로가기" />

      <section id="weight-flow" className="section">
        <h3>문장에서 확률까지 · 가중치는 어디에 있나</h3>
        <p>
          LLM은 다음과 같은 여섯 단계를 거쳐 답을 만듭니다. <Term id="weight">가중치</Term>는 사람이 보이지 않는 04단계
          "여러 층의 계산" 안에 자리 잡고, 그 조합이 다음 토큰 후보의 점수와 확률에 영향을 줍니다.
          한 곡을 연주하는 음향 믹서를 떠올려 보면 편합니다 — 입력은 신호, 가중치는 손잡이 배치, 확률은 마지막에 흘러나오는 소리에 해당합니다.
          단, 실제 가중치에는 사람이 이해할 수 있는 기능명("보컬", "저음")이 하나씩 붙어 있지 않고, 음수도 얼마든지 가능합니다.
        </p>
        <FlowDiagram />
      </section>

      <section id="weight-lab" className="section">
        <h3>바꾸면 무엇이 달라지는가 · 입력 vs 가중치 실습</h3>
        <p>
          <b>같은 가중치</b>에서 입력만 바꾸면 <Term id="activation">활성값</Term>과 확률이 매번 새로 만들어집니다 —
          이것이 <Term id="inference">추론</Term>의 축소판이에요. <b>같은 입력</b>에서 가중치를 옮기면 확률 분포 자체가
          달라집니다 — <Term id="training">학습</Term>은 이 조작을 자동으로 반복하는 과정입니다. 두 가지를 번갈아 확인해 보세요.
        </p>
        <WeightLab />
      </section>

      <section id="neuron-demo" className="section">
        <h3>인터랙티브 뉴런 (한 개의 계산 자세히)</h3>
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
        <XorDecisionBoundary />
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
          {
            q: '사용자가 챗봇에 새 질문을 입력했습니다. 일반적인 추론 중에 무엇이 바뀔까요?',
            options: [
              '가중치가 조금씩 바뀐다',
              '가중치는 그대로이고, 그 질문에 대한 활성값이 새로 계산된다',
              '가중치와 활성값이 함께 바뀐다',
              '아무것도 바뀌지 않는다',
            ],
            answer: 1,
            explain:
              '가중치는 학습이 끝난 뒤 파일에 저장되어 고정입니다. 새 질문이 들어오면 그 질문을 층에 흘려보내면서 활성값(중간 숫자들)이 새로 만들어질 뿐이에요. 대화 맥락이 바뀌는 것과 가중치가 바뀌는 것은 서로 다른 층위입니다.',
            review: { label: '입력 vs 가중치 실습', href: 'weight-lab' },
          },
          {
            q: '같은 입력이더라도 가중치가 다르면 결과 확률이 달라질 수 있을까요?',
            options: [
              '없다 · 확률은 입력만으로 정해진다',
              '있다 · 층에서 입력을 조합하는 방식이 바뀌면 활성값과 확률도 함께 달라진다',
              '있다 · 그러나 랜덤 샘플링이 바뀔 때만 그렇다',
              '없다 · 가중치는 형식적인 이름일 뿐이다',
            ],
            answer: 1,
            explain:
              '가중치는 층에서 신호를 어떻게 섞고 전달할지를 정합니다. 조합 방식이 바뀌면 활성값이 달라지고, 그것이 다음 층·후보 점수·확률까지 이어져 결과가 달라져요. 학습이 하는 일이 바로 이 조작을 자동으로 반복하는 것입니다.',
            review: { label: '입력 vs 가중치 실습', href: 'weight-lab' },
          },
          {
            q: '"가중치 하나가 특정 지식 하나(예: 한국어 능력)를 전담한다"는 설명은 맞을까요?',
            options: [
              '맞다 · 각 가중치에 이름이 붙어 있다',
              '틀리다 · 개별 가중치는 여러 층의 다른 숫자들과 함께 모여야 하나의 능력·성향이 된다',
              '맞다 · 학습이 끝난 뒤에는 하나의 가중치가 하나의 단어를 담당한다',
              '틀리다 · 가중치는 실제로는 하나도 쓰이지 않는다',
            ],
            answer: 1,
            explain:
              '실제 가중치에는 사람이 이해하는 기능명이 하나씩 붙어 있지 않습니다. 특정 능력은 수많은 가중치의 조합에서 나오며, 값 하나만 바꿔서는 능력을 켜거나 끄기 어렵습니다. 음향 믹서의 손잡이 하나가 곡 전체의 성격을 결정하지 않는 것과 비슷해요.',
            review: { label: '문장에서 확률까지 흐름', href: 'weight-flow' },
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
      <input aria-label={`${label} 값`}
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
          <text key={`lb-${li}`} x={colX(li)} y={H - 6} fill="#85858f" fontSize="10" textAnchor="middle" fontFamily="ui-monospace">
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

function XorDecisionBoundary() {
  const [useActivation, setUseActivation] = useState(true)
  const sigmoid = (z: number) => 1 / (1 + Math.exp(-z))
  const relu = (z: number) => Math.max(0, z)

  // XOR 정답: 대각선 두 점끼리 한 클래스
  const pts = [
    { x1: 0, x2: 0, cls: 0 },
    { x1: 1, x2: 1, cls: 0 },
    { x1: 0, x2: 1, cls: 1 },
    { x1: 1, x2: 0, cls: 1 },
  ]

  // 단일 선형층: y = σ(w1·x1 + w2·x2 + b). 사전 구성된 값 (가장 좋게 배치해도 4개 중 2개까지만 분리 가능).
  function linearPredict(x1: number, x2: number): number {
    return sigmoid(6 * x1 - 6 * x2 + 0) // 대각선 경계 x1=x2 → (0,1) vs (1,0) 하나만 잘 분리
  }

  // 2-은닉 유닛 MLP · 사전 구성된 가중치. 활성화 유무로 표현력 차이를 확인.
  function mlpPredict(x1: number, x2: number, act: boolean): number {
    const z1 = x1 + x2 - 0.5
    const z2 = x1 + x2 - 1.5
    const h1 = act ? relu(z1) : z1
    const h2 = act ? relu(z2) : z2
    return sigmoid(6 * (h1 - 3 * h2) - 1.5)
  }

  const N = 32
  const cellW = 260 / N
  function cellFill(p: number) {
    // 0 → 파랑, 1 → 오렌지 (색맹 안전 · 라벨과 함께 사용)
    const t = Math.max(0, Math.min(1, p))
    const r = Math.round(30 + t * (255 - 30))
    const g = Math.round(60 + (1 - Math.abs(0.5 - t) * 2) * 40)
    const b = Math.round(200 - t * 180)
    return `rgb(${r},${g},${b})`
  }

  function renderPanel(title: string, predictFn: (a: number, b: number) => number, note: string) {
    // 정확도 계산
    let correct = 0
    for (const p of pts) {
      const y = predictFn(p.x1, p.x2)
      const cls = y >= 0.5 ? 1 : 0
      if (cls === p.cls) correct++
    }
    return (
      <div className="card padded" style={{ minWidth: 0 }}>
        <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 6, flexWrap: 'wrap', gap: 6 }}>
          <div style={{ fontSize: 13, fontWeight: 600 }}>{title}</div>
          <span className="chip" style={{ borderColor: correct === 4 ? 'var(--accent-dim)' : correct >= 3 ? '#ffb84d55' : '#ff5c7c55', color: correct === 4 ? 'var(--accent)' : correct >= 3 ? 'var(--warn)' : 'var(--danger)' }}>
            정답 {correct} / 4
          </span>
        </div>
        <svg viewBox="0 0 280 280" width="100%" style={{ maxWidth: 320, display: 'block', border: '1px solid var(--border)', borderRadius: 6 }}>
          {/* 결정 영역 히트맵 */}
          {Array.from({ length: N }, (_, iy) =>
            Array.from({ length: N }, (_, ix) => {
              const x1 = ix / (N - 1)
              const x2 = 1 - iy / (N - 1)
              const p = predictFn(x1, x2)
              return (
                <rect
                  key={`${ix}-${iy}`}
                  x={10 + ix * cellW}
                  y={10 + iy * cellW}
                  width={cellW + 0.5}
                  height={cellW + 0.5}
                  fill={cellFill(p)}
                  opacity={0.55}
                />
              )
            }),
          )}
          {/* 0.5 결정 경계 (approx by contour marching not implemented — 그리드 셀로 표현됨) */}
          {/* 축 */}
          <line x1={10} y1={270} x2={270} y2={270} stroke="#2a2a33" />
          <line x1={10} y1={10} x2={10} y2={270} stroke="#2a2a33" />
          <text x={140} y={278} fill="#85858f" fontSize="9" textAnchor="middle" fontFamily="ui-monospace">x₁</text>
          <text x={6} y={140} fill="#85858f" fontSize="9" textAnchor="end" fontFamily="ui-monospace">x₂</text>
          {/* XOR 4점 */}
          {pts.map((p, i) => {
            const cx = 10 + p.x1 * 260
            const cy = 10 + (1 - p.x2) * 260
            const y = predictFn(p.x1, p.x2)
            const pred = y >= 0.5 ? 1 : 0
            const correct = pred === p.cls
            return (
              <g key={i}>
                <circle cx={cx} cy={cy} r={10} fill={p.cls === 1 ? '#ffb84d' : '#61bffd'} stroke="#000" strokeWidth={1} />
                <text x={cx} y={cy + 3} fontSize="10" textAnchor="middle" fill="#000" fontFamily="ui-monospace">
                  {p.cls}
                </text>
                {!correct && (
                  <circle cx={cx} cy={cy} r={14} fill="none" stroke="#ff5c7c" strokeWidth={2} strokeDasharray="3 3" />
                )}
              </g>
            )
          })}
        </svg>
        <div className="dim" style={{ fontSize: 11, marginTop: 6 }}>
          {note}
        </div>
      </div>
    )
  }

  return (
    <div className="card padded" style={{ marginTop: 12 }}>
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>결정 경계 — 선형 vs 비선형</div>
          <div className="dim" style={{ fontSize: 13 }}>
            같은 XOR 4점을 두 모형이 어떻게 나누는지 나란히 보세요. 파랑=클래스 0, 오렌지=클래스 1.
          </div>
        </div>
        <label className="hstack" style={{ gap: 6, fontSize: 12 }}>
          <input
            type="checkbox"
            checked={useActivation}
            onChange={(e) => setUseActivation(e.target.checked)}
            aria-label="MLP에 ReLU 활성화 사용"
          />
          MLP에 ReLU 활성화 사용
        </label>
      </div>

      <div className="callout" style={{ fontSize: 12, marginBottom: 10 }}>
        <b>사전 구성된 가중치입니다.</b> 두 모형의 가중치는 학습으로 찾은 것이 아니라 <b>손으로 정한 값</b>이에요.
        무작위 초기화로 XOR을 한 번에 푸는 것처럼 보이지 않게 하기 위해서 최적화 애니메이션은 제공하지 않습니다.
      </div>

      <div className="grid-2" style={{ gap: 12 }}>
        {renderPanel(
          '① 단일 선형층 · σ(Wx + b)',
          linearPredict,
          '경계가 반드시 직선(하이퍼플레인)입니다. XOR의 대각선 두 점을 한 선으로 분리할 수 없어요.',
        )}
        {renderPanel(
          useActivation ? '② 2-은닉 MLP · ReLU 활성화 ON' : '② 2-은닉 MLP · 활성화 OFF (= 다시 선형)',
          (a, b) => mlpPredict(a, b, useActivation),
          useActivation
            ? 'ReLU가 층을 진짜 두 층으로 만들어 곡선 경계를 그립니다. 4점 모두 분리 가능.'
            : '활성화가 없으면 두 선형층의 합성이 다시 선형입니다. 결국 직선 경계 → XOR은 여전히 못 풀어요.',
        )}
      </div>

      <div className="dim" style={{ fontSize: 12, marginTop: 10, lineHeight: 1.7 }}>
        <b>확인 문제.</b> 선을 여러 번 변환해도 이 네 점을 왜 분리하지 못하는가? →
        선형 함수 여러 개의 합성은 다시 <b>하나의 선형 함수</b>이기 때문. 서로 다른 방향에서 오는 두 개의 판단을 <b>비선형 유닛</b>이 합쳐야 곡선(꺾이는 경계)이 만들어집니다.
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
