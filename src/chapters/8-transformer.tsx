import { ChapterHeader } from '../components/ChapterHeader'

export function TransformerChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="08 · 신경망"
        title="트랜스포머: LLM의 뼈대"
        lead="GPT는 결국 같은 블록(Transformer Block)을 수십 번 쌓은 구조입니다. 각 블록은 '문맥을 섞는 부분(Attention)'과 '단어별로 생각하는 부분(FFN)' 두 개로 되어 있어요."
      />

      <section className="section">
        <h3>블록 다이어그램</h3>
        <div className="card padded">
          <TransformerDiagram />
        </div>
      </section>

      <section className="section">
        <h3>두 개의 서브층</h3>
        <div className="grid-2">
          <div className="card">
            <div className="chip accent" style={{ marginBottom: 8 }}>Attention</div>
            <div style={{ fontWeight: 600, marginBottom: 6 }}>토큰끼리 정보 섞기</div>
            <div className="dim" style={{ fontSize: 13 }}>
              W_Q, W_K, W_V는 <b>학습으로 고정</b>되지만, 여기서 얻은 Q·K 내적으로 만든
              <b> attention 점수는 입력 문장마다 매번 새로 계산</b>됩니다. 그래서 같은 모델도 문장이 바뀌면
              보는 곳이 통째로 바뀌어요.
            </div>
          </div>
          <div className="card">
            <div className="chip" style={{ marginBottom: 8 }}>FFN (MLP)</div>
            <div style={{ fontWeight: 600, marginBottom: 6 }}>토큰별로 생각하기</div>
            <div className="dim" style={{ fontSize: 13 }}>
              각 토큰의 벡터를 독립적으로 확대/비선형/축소합니다.
              사실상 LLM 파라미터의 <b>대부분(2/3 안팎)</b>이 여기에 있어요.
            </div>
          </div>
        </div>
        <div className="callout">
          <b>"Context window"와 "attention"은 같은 말이 아닙니다.</b>
          <b> 컨텍스트 윈도우</b>는 모델이 <b>한 번에 볼 수 있는 최대 토큰 수</b>(예: 8k, 128k)로,
          위치 인코딩과 학습 데이터가 정한 <b>상한</b>입니다. <b>Attention</b>은 그 윈도우 안의 토큰들을 <b>매 스텝
          동적으로 섞는 연산</b>이에요. attention이 윈도우를 만드는 게 아니라, 윈도우 안에서 attention이 돌아갑니다.
        </div>
      </section>

      <section className="section">
        <h3>스케일 감각</h3>
        <div className="grid-2">
          <ModelCard name="GPT-2 Small" layers={12} d={768} heads={12} params="124M" />
          <ModelCard name="GPT-3 175B" layers={96} d={12288} heads={96} params="175B" />
          <ModelCard name="Llama 3 8B" layers={32} d={4096} heads={32} params="8B" />
          <ModelCard name="Llama 3 70B" layers={80} d={8192} heads={64} params="70B" />
        </div>
      </section>

      <section className="section">
        <h3>왜 residual · normalize가 있나</h3>
        <p>
          블록을 수십 번 쌓으면 <b>기울기가 사라지거나 폭발</b>합니다. 그래서 각 서브층 결과를 <b>원 입력에 더하고</b>(residual),
          <b> LayerNorm</b>으로 스케일을 안정화합니다. 이 두 장치가 없으면 100층짜리 트랜스포머는 학습이 안 됩니다.
        </p>
        <ResidualDiagram />
      </section>
    </>
  )
}

function ResidualDiagram() {
  const W = 700
  const H = 340

  return (
    <div className="card padded">
      <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>Pre-Norm Transformer Block (Llama 계열)</div>
      <div className="dim" style={{ fontSize: 13, marginBottom: 12 }}>
        입력이 서브층을 <b>건너뛰는 지름길(residual)</b>과 서브층을 통과하는 길로 나뉘고, 마지막에 <b>더해집니다</b>.
        기울기가 서브층을 우회해서 흐를 수 있어 깊은 스택도 학습이 가능해져요.
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', maxWidth: 800 }}>
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="8" markerHeight="8" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill="#9a9aa8" />
          </marker>
          <marker id="arrowAccent" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="8" markerHeight="8" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill="#00ffb0" />
          </marker>
        </defs>

        {/* input */}
        <rect x={W / 2 - 60} y={16} width={120} height={30} rx={6} fill="#0d0d12" stroke="#7c5cff" />
        <text x={W / 2} y={36} textAnchor="middle" fill="#a08bff" fontSize="12">x</text>

        {/* main vertical */}
        <line x1={W / 2} y1={46} x2={W / 2} y2={80} stroke="#9a9aa8" strokeWidth="1.5" markerEnd="url(#arrow)" />

        {/* fork point */}
        <circle cx={W / 2} cy={82} r="4" fill="#9a9aa8" />

        {/* skip connection (right side, curved) */}
        <path
          d={`M ${W / 2} 82 C ${W - 60} 82, ${W - 60} 180, ${W / 2 + 66} 190`}
          fill="none" stroke="#00ffb0" strokeWidth="2" strokeDasharray="6 4"
          markerEnd="url(#arrowAccent)"
        />
        <text x={W - 100} y={130} fill="#00ffb0" fontSize="11" fontFamily="ui-monospace">
          skip (identity)
        </text>
        <text x={W - 100} y={144} fill="#00ffb0" fontSize="11" fontFamily="ui-monospace">
          → x 그대로
        </text>

        {/* left path: LayerNorm → Attention */}
        <line x1={W / 2} y1={82} x2={W / 2} y2={100} stroke="#9a9aa8" strokeWidth="1.5" />
        <rect x={W / 2 - 90} y={100} width={180} height={30} rx={6} fill="#0d0d12" stroke="#2a2a33" />
        <text x={W / 2} y={120} textAnchor="middle" fill="#e8e8ee" fontSize="12">
          LayerNorm / RMSNorm
        </text>

        <line x1={W / 2} y1={130} x2={W / 2} y2={150} stroke="#9a9aa8" strokeWidth="1.5" markerEnd="url(#arrow)" />

        <rect x={W / 2 - 90} y={150} width={180} height={34} rx={6} fill="#0d1512" stroke="#00ffb0" />
        <text x={W / 2} y={172} textAnchor="middle" fill="#00ffb0" fontSize="13" fontWeight="700">
          Attention
        </text>

        {/* add */}
        <line x1={W / 2} y1={184} x2={W / 2} y2={200} stroke="#9a9aa8" strokeWidth="1.5" />
        <circle cx={W / 2} cy={210} r="14" fill="#0d0d12" stroke="#00ffb0" strokeWidth="2" />
        <text x={W / 2} y={215} textAnchor="middle" fill="#00ffb0" fontSize="18" fontWeight="700">+</text>

        {/* -> second block */}
        <line x1={W / 2} y1={224} x2={W / 2} y2={240} stroke="#9a9aa8" strokeWidth="1.5" markerEnd="url(#arrow)" />

        {/* fork 2 */}
        <circle cx={W / 2} cy={242} r="4" fill="#9a9aa8" />
        <path
          d={`M ${W / 2} 242 C 60 242, 60 320, ${W / 2 - 66} 320`}
          fill="none" stroke="#00ffb0" strokeWidth="2" strokeDasharray="6 4"
          markerEnd="url(#arrowAccent)"
        />
        <text x={40} y={286} fill="#00ffb0" fontSize="11" fontFamily="ui-monospace">
          skip
        </text>

        {/* second sub-layer: FFN */}
        <line x1={W / 2} y1={242} x2={W / 2} y2={260} stroke="#9a9aa8" strokeWidth="1.5" />
        <rect x={W / 2 - 90} y={260} width={180} height={30} rx={6} fill="#0d0d12" stroke="#2a2a33" />
        <text x={W / 2} y={280} textAnchor="middle" fill="#e8e8ee" fontSize="12">
          LayerNorm / RMSNorm
        </text>
        <line x1={W / 2} y1={290} x2={W / 2} y2={306} stroke="#9a9aa8" strokeWidth="1.5" markerEnd="url(#arrow)" />
        <rect x={W / 2 - 90} y={306} width={180} height={30} rx={6} fill="#101018" stroke="#7c5cff" />
        <text x={W / 2} y={326} textAnchor="middle" fill="#a08bff" fontSize="13" fontWeight="700">
          FFN (MLP)
        </text>
      </svg>

      <div className="hstack" style={{ marginTop: 12 }}>
        <span className="chip">y = x + Attention(Norm(x))</span>
        <span className="chip">z = y + FFN(Norm(y))</span>
      </div>

      <div className="dim" style={{ fontSize: 12, marginTop: 10 }}>
        · <b>Residual</b>이 없으면 100층에서 기울기가 층마다 곱해지며 소실/폭발. 있으면 기울기가 skip을 통해 그대로 전달됩니다.<br />
        · <b>Norm</b>이 없으면 층마다 활성화 크기가 요동쳐 학습이 불안정. LayerNorm(예전) 또는 RMSNorm(Llama 등)이 이걸 잡아줍니다.<br />
        · Pre-Norm(위 그림)은 서브층 <b>안</b>에서 norm하고 밖에서 add. 초창기 GPT는 Post-Norm이었지만 요즘은 대부분 Pre-Norm이에요.
      </div>
    </div>
  )
}

function ModelCard({ name, layers, d, heads, params }: { name: string; layers: number; d: number; heads: number; params: string }) {
  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <div style={{ fontWeight: 600 }}>{name}</div>
        <span className="chip accent">{params}</span>
      </div>
      <div className="kv" style={{ marginTop: 10 }}>
        <div>층 수</div>
        <b>{layers}</b>
        <div>은닉 차원 d</div>
        <b>{d.toLocaleString()}</b>
        <div>어텐션 헤드</div>
        <b>{heads}</b>
      </div>
    </div>
  )
}

function TransformerDiagram() {
  const boxStyle: React.CSSProperties = {
    border: '1px solid var(--border-strong)',
    borderRadius: 10,
    padding: '10px 14px',
    background: 'var(--bg-elev-2)',
    minWidth: 260,
    textAlign: 'center',
  }
  const arrow = (
    <div style={{ textAlign: 'center', color: 'var(--text-mute)', fontSize: 18, lineHeight: 1 }}>↓</div>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center', padding: '10px 0' }}>
      <div style={{ ...boxStyle, borderColor: '#7c5cff', color: '#a08bff' }}>Input: token ids</div>
      {arrow}
      <div style={{ ...boxStyle }}>Embedding · +position</div>
      {arrow}

      <div style={{ border: '1px dashed var(--accent-dim)', borderRadius: 14, padding: 16, display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
        <div className="mono dim" style={{ fontSize: 11 }}>× N layers</div>
        <div style={{ ...boxStyle, borderColor: 'var(--accent-dim)' }}>LayerNorm → <b>Attention</b> → residual +</div>
        {arrow}
        <div style={{ ...boxStyle, borderColor: 'var(--accent-dim)' }}>LayerNorm → <b>FFN (MLP)</b> → residual +</div>
      </div>

      {arrow}
      <div style={{ ...boxStyle }}>Final LayerNorm</div>
      {arrow}
      <div style={{ ...boxStyle }}>Linear → vocab logits</div>
      {arrow}
      <div style={{ ...boxStyle, borderColor: 'var(--accent)', color: 'var(--accent)' }}>softmax → sample next token</div>
    </div>
  )
}
