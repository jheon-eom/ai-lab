import { useMemo, useState } from 'react'
import { ChapterHeader } from '../components/ChapterHeader'

export function EmbeddingChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="10 · LLM 파이프라인 ②"
        title="임베딩: 정수를 벡터로"
        lead="토큰 id는 그냥 번호일 뿐 의미가 없습니다. 임베딩 층은 각 id마다 학습된 d차원 벡터(예: 4096차원)를 붙여줍니다. 이 벡터에 '의미'가 담깁니다."
      />

      <section className="section">
        <h3>Lookup 테이블</h3>
        <p>
          임베딩 층은 <b>[vocab, d] 행렬</b>입니다. 토큰 id가 40이면 40번째 <b>행</b>을 꺼내는 것.
          "행렬 곱"이 아니라 <b>단순 인덱싱</b>이에요. 하지만 이 행렬 자체는 학습됩니다.
        </p>
        <EmbeddingDemo />
      </section>

      <section className="section">
        <h3>의미가 방향에 담긴다</h3>
        <p>
          잘 학습된 임베딩에서는 비슷한 의미의 토큰이 <b>가까운 방향</b>에 놓이는 경향이 있습니다.
          <b> "왕 − 남자 + 여자 ≈ 여왕"</b> 같은 벡터 산수는 word2vec/GloVe 시대의 <b>정적(static) 임베딩</b>에서 유명해진
          직관용 예시입니다. 실제 LLM에서 d는 4096~12288 정도이며, 우리는 2차원으로 축소해 감만 잡습니다.
        </p>
        <SemanticMap />
        <div className="callout">
          <b>단, 현대 LLM의 표현은 "문맥에 따라 계속 바뀝니다"</b>. 최초 입력 임베딩은 그냥 lookup 결과지만,
          Transformer 층을 통과할 때마다 <b>self-attention이 주변 토큰의 정보를 섞어</b> 같은 토큰이라도
          문장마다 다른 벡터로 바뀝니다(<span className="mono">contextual representation</span>).
          "bank"가 강둑이냐 은행이냐는 <b>주변 토큰과 상호작용해서</b> 결정되는 거죠.
        </div>
      </section>

      <section className="section">
        <h3>+ 위치 정보</h3>
        <p>
          같은 단어라도 <b>문장에서의 위치</b>에 따라 의미가 다릅니다. "그가 그녀를 좋아한다"와 "그녀가 그를 좋아한다"는
          토큰이 같아도 위치가 달라요. 그래서 위치 정보를 어딘가에 주입해야 합니다.
          방식은 크게 두 계열입니다.
        </p>
        <pre>{`# ① 예전 방식: 입력 임베딩에 더하기 (sinusoidal / learned absolute)
x = TokenEmbedding[token_id] + PositionEncoding[position]
# shape: [d]  (예: [4096])

# ② 요즘 방식(Llama 등): RoPE 를 Attention 내부의 Q, K 에 회전으로 적용
Q_rot = rotate(Q, position)   # 각 head 의 (짝수,홀수) 쌍을 각도 θ_p 만큼 회전
K_rot = rotate(K, position)
attn  = softmax(Q_rot @ K_rotᵀ / √d) @ V
# → 위치 정보가 "더해지는" 게 아니라 Q·K 내적이 상대 위치에 의존하도록 만든다`}</pre>
        <div className="callout">
          RoPE(Rotary Position Embedding)는 위치를 <b>입력 벡터에 더하지 않고</b>, 각 attention head 안에서
          Q와 K를 <b>토큰 위치별 각도만큼 회전</b>시켜 적용합니다. 그 결과 Q·K 내적이 자연스럽게
          <b> 상대 위치</b>에 의존하게 되고, 학습 때 본 것보다 긴 컨텍스트로 확장할 때 유리합니다.
          Llama, Qwen 등 대부분의 최신 오픈 LLM이 RoPE를 쓰고, ALiBi는 attention score에 거리 편향을 더하는
          또 다른 계열입니다.
        </div>
      </section>
    </>
  )
}

function EmbeddingDemo() {
  const [id, setId] = useState(42)
  const V = 100
  const d = 8
  const vector = useMemo(() => {
    // deterministic pseudo-random vector — LCG unrolled without let-reassign
    const out: string[] = []
    const base = (id * 9973) | 0
    let state = base
    for (let i = 0; i < d; i++) {
      state = ((Math.imul(state, 1103515245) + 12345) | 0) & 0x7fffffff
      out.push(((state / 0x7fffffff) * 2 - 1).toFixed(3))
    }
    return out
  }, [id])

  return (
    <div className="card padded">
      <div className="hstack">
        <span className="dim">token id</span>
        <input
          type="range"
          min="0"
          max={V - 1}
          value={id}
          onChange={(e) => setId(Number(e.target.value))}
          style={{ width: 240 }}
        />
        <input
          type="number"
          value={id}
          min="0"
          max={V - 1}
          style={{ width: 80 }}
          onChange={(e) => setId(Math.max(0, Math.min(V - 1, Number(e.target.value))))}
        />
      </div>

      <div style={{ marginTop: 20 }}>
        <div className="mono dim" style={{ fontSize: 12, marginBottom: 6 }}>lookup: E[{id}]</div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${d}, 1fr)`,
            gap: 6,
          }}
        >
          {vector.map((v, i) => {
            const n = Number(v)
            const bg = n > 0 ? `rgba(0,255,176,${Math.min(1, Math.abs(n))})` : `rgba(255,92,124,${Math.min(1, Math.abs(n))})`
            return (
              <div
                key={i}
                className="mono"
                style={{
                  padding: 12,
                  borderRadius: 8,
                  background: bg,
                  color: '#001',
                  fontSize: 12,
                  fontWeight: 600,
                  textAlign: 'center',
                }}
              >
                {v}
              </div>
            )
          })}
        </div>
        <div className="dim" style={{ fontSize: 12, marginTop: 8 }}>
          실제 LLM은 d = 4096 ~ 12,288 차원. 여기선 8차원으로 축소해서 보여주는 중.
        </div>
      </div>
    </div>
  )
}

const words: { w: string; x: number; y: number; cat: string }[] = [
  { w: '개', x: -3, y: 2, cat: 'animal' },
  { w: '고양이', x: -2.5, y: 2.4, cat: 'animal' },
  { w: '강아지', x: -3.2, y: 1.6, cat: 'animal' },
  { w: '호랑이', x: -2.1, y: 2.9, cat: 'animal' },
  { w: '사과', x: 2.6, y: 1.8, cat: 'fruit' },
  { w: '배', x: 3.1, y: 2.2, cat: 'fruit' },
  { w: '포도', x: 2.9, y: 1.3, cat: 'fruit' },
  { w: '왕', x: -1, y: -2.4, cat: 'royal' },
  { w: '여왕', x: 1.2, y: -2.6, cat: 'royal' },
  { w: '남자', x: -1.3, y: -1.2, cat: 'gender' },
  { w: '여자', x: 1.1, y: -1.3, cat: 'gender' },
]

function SemanticMap() {
  const W = 600
  const H = 380
  const toX = (x: number) => W / 2 + x * 60
  const toY = (y: number) => H / 2 - y * 60

  const colors: Record<string, string> = {
    animal: '#00ffb0',
    fruit: '#ffb84d',
    royal: '#7c5cff',
    gender: '#ff5c7c',
  }

  return (
    <div className="card">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', maxWidth: 720 }}>
        <line x1={0} y1={H / 2} x2={W} y2={H / 2} stroke="#151519" />
        <line x1={W / 2} y1={0} x2={W / 2} y2={H} stroke="#151519" />

        {/* king - man + woman = queen arrow */}
        <line x1={toX(-1)} y1={toY(-2.4)} x2={toX(1.2)} y2={toY(-2.6)} stroke="#7c5cff55" strokeDasharray="4 4" />
        <line x1={toX(-1.3)} y1={toY(-1.2)} x2={toX(1.1)} y2={toY(-1.3)} stroke="#ff5c7c55" strokeDasharray="4 4" />

        {words.map((w) => (
          <g key={w.w}>
            <circle cx={toX(w.x)} cy={toY(w.y)} r={6} fill={colors[w.cat]} />
            <text x={toX(w.x) + 10} y={toY(w.y) + 4} fill="var(--text)" fontSize="12">
              {w.w}
            </text>
          </g>
        ))}
      </svg>
      <div className="hstack" style={{ padding: 12 }}>
        {Object.entries(colors).map(([k, c]) => (
          <span key={k} className="chip" style={{ color: c, borderColor: c + '55' }}>
            {k}
          </span>
        ))}
      </div>
    </div>
  )
}
