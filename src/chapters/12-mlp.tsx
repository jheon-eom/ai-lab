import { ChapterHeader } from '../components/ChapterHeader'

export function MlpChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="12 · LLM 파이프라인 ④"
        title="MLP / FFN: '이 토큰만 놓고 생각한다'"
        lead="어텐션이 토큰끼리 정보를 섞었다면, MLP는 각 토큰의 벡터를 독립적으로 크게 늘렸다가 다시 줄이면서 비선형 변환을 겁니다. LLM 파라미터의 대부분이 여기 있어요."
      />

      <section className="section">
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
      </section>

      <section className="section">
        <h3>파라미터 대부분이 여기 있는 이유</h3>
        <div className="card padded">
          <div className="dim" style={{ fontSize: 13 }}>Llama 3 8B 한 블록 파라미터 분포 (개략)</div>
          <ParamBar label="Attention (Q,K,V,O)" pct={30} color="#7c5cff" tokens="4 · d²" />
          <ParamBar label="FFN / MLP" pct={65} color="#00ffb0" tokens="3 · 4d² (SwiGLU)" />
          <ParamBar label="LayerNorm 등" pct={5} color="#ffb84d" tokens="2 · d" />
        </div>
        <div className="callout">
          한 블록만 봐도 FFN이 <b>~2배 더 무거워요</b>. 그리고 이 블록이 32~80번 쌓입니다.
          그래서 "LLM 무게는 대부분 FFN"이라고 흔히 말합니다.
        </div>
      </section>

      <section className="section">
        <h3>추론 시 물리적으로 무슨 일이?</h3>
        <p>
          d=4096, intermediate=14336(Llama 3 8B 기준), 배치 1이면 <b>SwiGLU MLP 한 번은 세 개의 큰 MatMul</b>입니다
          — <span className="mono">x @ W_gate</span>, <span className="mono">x @ W_up</span>,
          그리고 <span className="mono">h @ W_down</span>. 이 가중치를 HBM에서 텐서 코어로 스트리밍하면서 곱합니다.
          이 부분이 앞서 배운 <b>HBM 대역폭 병목</b>과 <b>텐서 코어의 존재 이유</b>가 만나는 지점이에요.
        </p>
      </section>
    </>
  )
}

function ParamBar({ label, pct, color, tokens }: { label: string; pct: number; color: string; tokens: string }) {
  return (
    <div style={{ marginTop: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
        <span style={{ fontSize: 13 }}>
          {label} <span className="mute mono" style={{ fontSize: 11 }}>({tokens})</span>
        </span>
        <span className="mono" style={{ fontSize: 12, color }}>
          ~{pct}%
        </span>
      </div>
      <div style={{ height: 10, background: '#0a0a0a', borderRadius: 6, overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: color, opacity: 0.6 }} />
      </div>
    </div>
  )
}
