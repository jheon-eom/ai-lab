import { useState } from 'react'
import { ChapterHeader } from '../components/ChapterHeader'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'

export function MlpChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="12 · LLM 파이프라인 ④"
        title="MLP / FFN: '이 토큰만 놓고 생각한다'"
        lead="어텐션이 토큰끼리 정보를 섞었다면, MLP는 각 토큰의 벡터를 독립적으로 크게 늘렸다가 다시 줄이면서 비선형 변환을 겁니다. LLM 파라미터의 대부분이 여기 있어요."
      />

      <LearningObjectives items={[
        'FFN이 "확대 → 비선형 → 축소" 두(또는 세) 개의 큰 선형층으로 이루어짐을 안다.',
        '토큰마다 <b>독립적으로</b> 적용된다는 점을 attention과 대비해 설명한다.',
        '왜 LLM 파라미터의 절반 이상이 FFN에 몰려 있는지 감각을 얻는다.',
        'SwiGLU가 gate/up/down 세 행렬 구조라는 이름 수준 개념을 인식한다.',
      ]} />

      <section id="mlp-structure" className="section">
        <h3>구조: expand → activate → project</h3>
        <p>
          두 개의 선형층과 그 사이의 활성화 함수. 원 트랜스포머 논문 기준으로는 은닉 차원을 <b>d의 4배</b>로 늘리는 것이
          기본형이었지만, 최근 Llama 계열은 <b>SwiGLU</b>라는 변형을 쓰고 <b>intermediate size가 항상 4d인 것도 아닙니다</b>.
          모델마다 파라미터 수/성능 균형을 맞추려고 다르게 잡습니다 (예: Llama 3 8B는 d=4096, intermediate=14336 → 약 3.5d).
        </p>
        <pre>{`# 원조 트랜스포머 FFN (bias 있는 경우)
h = σ(x @ W1 + b1)   # [d]  → [k·d]   (확장, k는 모델별. 예전엔 4)
y = h @ W2 + b2      # [k·d] → [d]    (축소)

# Llama 계열의 SwiGLU (bias 없음, 세 개의 행렬)
gate = x @ W_gate    # [d] → [k·d]
up   = x @ W_up      # [d] → [k·d]
h    = SiLU(gate) * up            # element-wise (Gated Linear Unit)
y    = h @ W_down    # [k·d] → [d]`}</pre>
        <div className="callout">
          SwiGLU는 <b>세 개의 큰 행렬</b>(<span className="mono">W_gate, W_up, W_down</span>)로 구성됩니다.
          같은 파라미터 예산을 유지하려고 <b>intermediate size를 살짝 줄여</b> 잡는 경우가 많고(예: 4d 대신 ~2.7d~3.5d 정도),
          그래서 파라미터 배분 표에서 FFN 항목이 <span className="mono">3 · k · d²</span> 형태로 계산됩니다.
        </div>
        <SwiGluDiagram />
      </section>

      <section id="mlp-params" className="section">
        <h3>파라미터 대부분이 여기 있는 이유</h3>
        <BlockParamBreakdown />
        <div className="callout">
          <b>FFN이 attention의 ~4배</b> 크기입니다. GQA로 KV 사영이 줄었고 SwiGLU로 FFN 행렬이 세 개(gate/up/down)로 늘어난 결과예요.
          이 블록이 32~80~126번 쌓이니 "LLM 무게는 대부분 FFN"이 됩니다.
        </div>
      </section>

      <section id="mlp-inference" className="section">
        <h3>추론 시 물리적으로 무슨 일이?</h3>
        <p>
          d=4096, intermediate=14336(Llama 3 8B 기준), 배치 1이면 <b>SwiGLU MLP 한 번은 세 개의 큰 MatMul</b>입니다
          — <span className="mono">x @ W_gate</span>, <span className="mono">x @ W_up</span>,
          그리고 <span className="mono">h @ W_down</span>. 이 가중치를 HBM에서 텐서 코어로 스트리밍하면서 곱합니다.
          이 부분이 앞서 배운 <b>HBM 대역폭 병목</b>과 <b>텐서 코어의 존재 이유</b>가 만나는 지점이에요.
        </p>
      </section>

      <Quiz
        chapterId="mlp"
        questions={[
          {
            q: 'FFN(MLP)의 계산은 시퀀스 안의 다른 토큰과 <b>어떻게</b> 상호작용하는가?',
            options: [
              '모든 토큰이 서로를 참조한다',
              '토큰마다 독립적으로 같은 W_gate/W_up/W_down 행렬을 통과할 뿐, 다른 토큰의 정보는 섞지 않는다',
              '앞 토큰만 참조한다',
              '뒤 토큰만 참조한다',
            ],
            answer: 1,
            explain: '토큰 사이 정보를 섞는 건 attention의 몫이에요. FFN은 각 토큰 벡터를 독립적으로 확장·비선형·축소합니다.',
            review: { label: '구조', href: 'mlp-structure' },
          },
          {
            q: '전체 파라미터에서 FFN이 가장 큰 비중을 차지하는 이유로 가장 알맞은 것은?',
            options: [
              '어텐션에 학습 파라미터가 아예 없어서',
              'intermediate 차원이 d의 여러 배가 되고 SwiGLU는 그런 큰 행렬이 세 개라 3·k·d² 규모로 커지기 때문',
              'FFN이 무한 반복돼서',
              '이름이 길어서',
            ],
            answer: 1,
            explain: 'Attention의 QKVO 파라미터(~4d²)에 비해 FFN(SwiGLU)은 3·k·d²로 훨씬 큽니다. 이 블록이 층 수만큼 쌓이니 FFN이 지배적이죠.',
            review: { label: '파라미터 대부분이 여기', href: 'mlp-params' },
          },
        ]}
      />
    </>
  )
}

function SwiGluDiagram() {
  const W = 720
  const H = 340

  const boxW = 110
  const boxH = 44

  // positions
  const xIn = 40
  const xW = 210
  const xMid = 380
  const xDown = 540
  const xOut = 680

  const yGate = 80
  const yUp = 220
  const yMid = 150
  const yMul = 150

  return (
    <div className="card padded" style={{ marginTop: 16 }}>
      <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>SwiGLU 데이터플로우</div>
      <div className="dim" style={{ fontSize: 13, marginBottom: 12 }}>
        입력 x가 <b>두 갈래로 사영</b>되고 (gate, up), 한쪽은 SiLU를 통과합니다. 이 둘을 <b>원소곱</b>(gate)해서 하나로 합친 뒤,
        마지막 W_down으로 다시 원래 차원으로 <b>축소</b>합니다.
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', maxWidth: 800 }}>
        <defs>
          <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill="#9a9aa8" />
          </marker>
        </defs>

        {/* input x */}
        <rect x={xIn} y={yMid - boxH / 2} width={boxW} height={boxH} rx={6} fill="#0d0d12" stroke="#7c5cff" />
        <text x={xIn + boxW / 2} y={yMid + 4} textAnchor="middle" fill="#a08bff" fontSize="13" fontWeight="600">
          x
        </text>
        <text x={xIn + boxW / 2} y={yMid + 20} textAnchor="middle" fill="#62626d" fontSize="10" fontFamily="ui-monospace">
          [d = 4096]
        </text>

        {/* split lines */}
        <line x1={xIn + boxW} y1={yMid} x2={xW - 5} y2={yGate} stroke="#9a9aa8" markerEnd="url(#arr)" />
        <line x1={xIn + boxW} y1={yMid} x2={xW - 5} y2={yUp} stroke="#9a9aa8" markerEnd="url(#arr)" />

        {/* W_gate */}
        <rect x={xW} y={yGate - boxH / 2} width={boxW} height={boxH} rx={6} fill="#0d1512" stroke="#00ffb0" />
        <text x={xW + boxW / 2} y={yGate + 4} textAnchor="middle" fill="#00ffb0" fontSize="13" fontWeight="600">
          W_gate
        </text>
        <text x={xW + boxW / 2} y={yGate + 20} textAnchor="middle" fill="#62626d" fontSize="10" fontFamily="ui-monospace">
          [d → 14336]
        </text>

        {/* W_up */}
        <rect x={xW} y={yUp - boxH / 2} width={boxW} height={boxH} rx={6} fill="#0d1512" stroke="#00ffb0" />
        <text x={xW + boxW / 2} y={yUp + 4} textAnchor="middle" fill="#00ffb0" fontSize="13" fontWeight="600">
          W_up
        </text>
        <text x={xW + boxW / 2} y={yUp + 20} textAnchor="middle" fill="#62626d" fontSize="10" fontFamily="ui-monospace">
          [d → 14336]
        </text>

        {/* SiLU */}
        <line x1={xW + boxW} y1={yGate} x2={xMid - 60 - 5} y2={yGate} stroke="#9a9aa8" markerEnd="url(#arr)" />
        <rect x={xMid - 60} y={yGate - 18} width={60} height={36} rx={6} fill="#101018" stroke="#ffb84d" />
        <text x={xMid - 30} y={yGate + 5} textAnchor="middle" fill="#ffb84d" fontSize="12" fontWeight="600">
          SiLU
        </text>

        {/* into multiplication */}
        <line x1={xMid} y1={yGate} x2={xMid + 30} y2={yMul - 10} stroke="#9a9aa8" markerEnd="url(#arr)" />
        <line x1={xW + boxW} y1={yUp} x2={xMid + 30} y2={yMul + 10} stroke="#9a9aa8" markerEnd="url(#arr)" />

        {/* multiplication ⊙ */}
        <circle cx={xMid + 50} cy={yMul} r={18} fill="#0d0d12" stroke="#ff5c7c" strokeWidth="2" />
        <text x={xMid + 50} y={yMul + 6} textAnchor="middle" fill="#ff5c7c" fontSize="18" fontWeight="700">⊙</text>
        <text x={xMid + 50} y={yMul + 40} textAnchor="middle" fill="#ff5c7c" fontSize="10" fontFamily="ui-monospace">
          elementwise
        </text>

        {/* h */}
        <line x1={xMid + 68} y1={yMul} x2={xDown - 5} y2={yMul} stroke="#9a9aa8" markerEnd="url(#arr)" />

        {/* W_down */}
        <rect x={xDown} y={yMid - boxH / 2} width={boxW} height={boxH} rx={6} fill="#0d1512" stroke="#00ffb0" />
        <text x={xDown + boxW / 2} y={yMid + 4} textAnchor="middle" fill="#00ffb0" fontSize="13" fontWeight="600">
          W_down
        </text>
        <text x={xDown + boxW / 2} y={yMid + 20} textAnchor="middle" fill="#62626d" fontSize="10" fontFamily="ui-monospace">
          [14336 → d]
        </text>

        {/* output y */}
        <line x1={xDown + boxW} y1={yMid} x2={xOut - 5} y2={yMid} stroke="#9a9aa8" markerEnd="url(#arr)" />
        <rect x={xOut} y={yMid - boxH / 2} width={38} height={boxH} rx={6} fill="#0d0d12" stroke="#7c5cff" />
        <text x={xOut + 19} y={yMid + 5} textAnchor="middle" fill="#a08bff" fontSize="13" fontWeight="600">
          y
        </text>

        {/* Bottom summary sizes */}
        <text x={xMid + 50} y={H - 100} textAnchor="middle" fill="#62626d" fontSize="10" fontFamily="ui-monospace">
          중간 폭 [14336]
        </text>

        {/* Activation curve inset */}
        <g transform={`translate(${xMid - 90}, ${H - 90})`}>
          <text x={0} y={-4} fill="#62626d" fontSize="10" fontFamily="ui-monospace">SiLU: x · sigmoid(x)</text>
          <rect x={0} y={0} width={180} height={70} fill="#050505" stroke="#141419" rx={6} />
          <line x1={0} y1={50} x2={180} y2={50} stroke="#1c1c22" />
          <line x1={90} y1={0} x2={90} y2={70} stroke="#1c1c22" />
          <path
            d={Array.from({ length: 60 }, (_, i) => {
              const x = -4 + (i / 59) * 8
              const y = x / (1 + Math.exp(-x))
              const px = 90 + x * 20
              const py = 50 - y * 20
              return `${i === 0 ? 'M' : 'L'}${px.toFixed(1)} ${py.toFixed(1)}`
            }).join(' ')}
            fill="none" stroke="#ffb84d" strokeWidth="1.5"
          />
        </g>
      </svg>

      <pre style={{ marginTop: 12 }}>{`gate = x @ W_gate         # [d] → [14336]
up   = x @ W_up            # [d] → [14336]
h    = SiLU(gate) * up     # elementwise gating
y    = h @ W_down          # [14336] → [d]`}</pre>

      <div className="dim" style={{ fontSize: 12 }}>
        · <b>SiLU(gate)</b>이 "얼마나 통과시킬지" 문 역할, <b>up</b>이 "실제 값". 곱해서 <b>정보에 게이팅</b>을 겁니다.<br />
        · 원조 ReLU MLP는 행렬 2개(W1, W2)였는데, SwiGLU는 3개(W_gate, W_up, W_down)입니다. 그래서 파라미터 계산이 <b>3 · d · 4d</b>가 아니라 <b>3 · d · (~2.7d)</b> 같은 형태예요.<br />
        · Llama 3 8B: d=4096, intermediate=14336 → SwiGLU 한 층 파라미터 ≈ <b>176M</b>. 이게 32번 쌓입니다.
      </div>
    </div>
  )
}

function ParamBar({ label, pct, color, formula, count }: { label: string; pct: number; color: string; formula: string; count: number }) {
  return (
    <div style={{ marginTop: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
        <span style={{ fontSize: 13 }}>
          {label} <span className="mute mono" style={{ fontSize: 11 }}>({formula})</span>
        </span>
        <span className="mono" style={{ fontSize: 12, color }}>
          {count.toLocaleString()} · {pct.toFixed(2)}%
        </span>
      </div>
      <div style={{ height: 10, background: '#0a0a0a', borderRadius: 6, overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: color, opacity: 0.7 }} />
      </div>
    </div>
  )
}

// Ref: Meta Llama 3 config.json — d, n_heads, n_kv_heads, head_dim, intermediate_size.
const MLP_MODELS = {
  'Llama 3 8B':   { d: 4096,  qHeads: 32,  kvHeads: 8, headDim: 128, intermediate: 14336 },
  'Llama 3 70B':  { d: 8192,  qHeads: 64,  kvHeads: 8, headDim: 128, intermediate: 28672 },
  'Llama 3 405B': { d: 16384, qHeads: 128, kvHeads: 8, headDim: 128, intermediate: 53248 },
} as const

function BlockParamBreakdown() {
  const [name, setName] = useState<keyof typeof MLP_MODELS>('Llama 3 8B')
  const cfg = MLP_MODELS[name]

  // GQA attention: Q_proj [d,d] + K_proj [d, kv_heads*head_dim] + V_proj [d, kv_heads*head_dim] + O_proj [d,d]
  const attnParams =
    cfg.d * cfg.d +
    cfg.d * (cfg.kvHeads * cfg.headDim) +
    cfg.d * (cfg.kvHeads * cfg.headDim) +
    cfg.d * cfg.d
  // SwiGLU MLP: 3 matrices d × intermediate
  const mlpParams = 3 * cfg.d * cfg.intermediate
  // RMSNorm: 2 vectors of size d (attention pre-norm + ffn pre-norm)
  const normParams = 2 * cfg.d
  const total = attnParams + mlpParams + normParams

  return (
    <div className="card padded">
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
        <div className="dim" style={{ fontSize: 13 }}>한 블록의 파라미터 분포 (GQA + SwiGLU + RMSNorm 공식으로 자동 계산)</div>
        <div className="hstack">
          {(Object.keys(MLP_MODELS) as (keyof typeof MLP_MODELS)[]).map((m) => (
            <button key={m} className={name === m ? 'primary' : ''} onClick={() => setName(m)}>{m}</button>
          ))}
        </div>
      </div>
      <div className="mono mute" style={{ fontSize: 11 }}>
        d={cfg.d}, Q_heads={cfg.qHeads}, KV_heads={cfg.kvHeads}, head_dim={cfg.headDim}, intermediate={cfg.intermediate}
      </div>
      <ParamBar
        label="Attention (Q,K,V,O · GQA)"
        pct={(attnParams / total) * 100}
        color="#7c5cff"
        formula={`2d² + 2·d·(kv·h_d) = 2·${cfg.d}² + 2·${cfg.d}·${cfg.kvHeads * cfg.headDim}`}
        count={attnParams}
      />
      <ParamBar
        label="FFN / MLP (SwiGLU)"
        pct={(mlpParams / total) * 100}
        color="#00ffb0"
        formula={`3·d·intermediate = 3·${cfg.d}·${cfg.intermediate}`}
        count={mlpParams}
      />
      <ParamBar
        label="RMSNorm × 2"
        pct={(normParams / total) * 100}
        color="#ffb84d"
        formula={`2·d = 2·${cfg.d}`}
        count={normParams}
      />
      <div className="mono" style={{ marginTop: 12, fontSize: 12 }}>
        <span className="dim">block total: </span>
        <b className="accent">{total.toLocaleString()}</b>
        <span className="dim"> params</span>
      </div>
    </div>
  )
}
