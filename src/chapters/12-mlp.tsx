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
          두 개의 선형층과 그 사이의 활성화 함수. 은닉 차원은 보통 <b>d의 4배</b>로 확대됩니다.
          Llama 계열은 <b>SwiGLU</b>라는 변형을 씁니다.
        </p>
        <pre>{`# 일반 FFN
h = σ(x @ W1)     # [d]  → [4d]  (확장)
y = h @ W2        # [4d] → [d]   (축소)

# SwiGLU (Llama)
h = SiLU(x @ W_gate) * (x @ W_up)
y = h @ W_down`}</pre>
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
          d=4096, 배치 1이면 FFN 한 번은 <b>4096 × 16384 행렬 곱 두 번</b>입니다.
          이 가중치를 HBM에서 텐서 코어로 스트리밍하면서 곱합니다.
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
