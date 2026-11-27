import { useMemo, useState } from 'react'
import { AdvancedSection } from '../components/AdvancedSection'
import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterTerms } from '../components/ChapterTerms'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'
import { Term } from '../components/Term'

export function EmbeddingChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="10 · LLM 파이프라인 ②"
        title="임베딩: 정수를 벡터로"
        lead="토큰 id는 그냥 번호일 뿐 의미가 없습니다. 임베딩 층은 각 id마다 학습된 d차원 벡터(예: 4096차원)를 붙여줍니다. 이 벡터에 '의미'가 담깁니다."
      />

      <LearningObjectives items={[
        '임베딩이 [vocab, d] 크기의 lookup 테이블이며 학습되는 파라미터임을 이해한다.',
        '"의미가 방향에 담긴다"는 직관과, 실제 LLM에서는 문맥에 따라 표현이 계속 바뀐다는 사실을 구분한다.',
        '순수 lookup만으로는 위치 정보를 담을 수 없어 별도 위치 인코딩이 필요함을 안다.',
        '(참고) RoPE가 Q·K 회전으로 상대 위치를 넣는 방식임을 이름 수준에서 인식한다.',
      ]} />

      <ChapterTerms ids={['embedding', 'token', 'vector', 'dim', 'rope']} />

      <section id="embedding-lookup" className="section">
        <h3>Lookup 테이블</h3>
        <p>
          <Term id="embedding">임베딩</Term> 층은 <b>[vocab, d] 행렬</b>입니다.
          <Term id="token">토큰</Term> id가 40이면 40번째 <b>행</b>을 꺼내는 것 — 여기서 나오는 <Term id="vector">벡터</Term>가 이후 모든 층의 입력이 됩니다.
          "행렬 곱"이 아니라 <b>단순 인덱싱</b>이에요. 하지만 이 행렬 자체는 학습됩니다.
        </p>
        <EmbeddingDemo />
      </section>

      <section id="embedding-semantic" className="section">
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

      <section id="embedding-position" className="section">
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
        <RopeDemo />
      </section>

      <AdvancedSection
        id="embedding-multimodal"
        title="이미지는 어떻게 입력되나 — 조각을 벡터로"
        summary="글자는 표에서 벡터를 꺼내고, 이미지는 조각마다 벡터를 계산합니다. 차원만 맞추면 이후 층은 둘을 구분하지 않습니다."
        prereq="위 'Lookup 테이블'을 읽고 오면 무엇이 같고 무엇이 다른지 바로 보입니다."
      >
        <section className="section">
          <p>
            이미지를 받는 LLM도 트랜스포머 블록은 그대로입니다. 달라지는 것은 <b>입구</b>입니다.
            글자 토큰은 id로 임베딩 표의 행을 꺼내지만, 이미지에는 id도 표도 없습니다.
            대신 이미지를 작은 정사각형 <b>조각(패치)</b>으로 자르고, 별도의 인코더가 조각마다 픽셀 값에서 벡터를 계산합니다.
            이것이 <Term id="multimodal-input">멀티모달 입력</Term>의 기본 형태입니다.
          </p>
          <pre>{`# 글자: 표에서 꺼낸다
x_text  = TokenEmbedding[token_ids]            # [T, d]

# 이미지: 조각마다 벡터를 계산한다 (표에 없음)
patches = split(image, patch=16)               # [N, 16*16*3]  N = 조각 수
x_image = Project(VisionEncoder(patches))      # [N, d]  ← 차원 d를 글자 쪽과 맞춘다

# 한 시퀀스로 이어 붙이면, 이후 층은 둘을 같은 방식으로 처리한다
x = concat(x_text_앞, x_image, x_text_뒤)      # [T + N, d]`}</pre>
          <PatchDemo />
          <div className="callout">
            <b>이미지는 컨텍스트를 많이 씁니다.</b> 조각 하나가 시퀀스의 위치 하나를 차지합니다.
            조각 수는 이미지 넓이에 비례하므로, 한 변을 2배로 키우면 위치는 4배가 됩니다.
            그 위치들은 글자 토큰과 똑같이 윈도우를 쓰고 어텐션 계산에 들어갑니다.
            그래서 모델에 따라 조각을 다시 합쳐 개수를 줄이거나, 큰 이미지를 줄여서 넣는 단계를 둡니다.
          </div>
          <p className="dim" style={{ fontSize: 13 }}>
            여기서 다룬 것은 입력 쪽입니다. 이미지를 입력받는 LLM의 출력은 보통 여전히 글자 토큰입니다.
            "이미지를 본다"는 것은 이미지 위치의 벡터에 어텐션을 걸어 다음 글자 토큰을 고른다는 뜻입니다.
          </p>
        </section>
      </AdvancedSection>

      <Quiz
        chapterId="embedding"
        questions={[
          {
            q: '임베딩 층에서 실제로 일어나는 연산은?',
            options: [
              '큰 행렬 곱 W·x',
              '토큰 id를 인덱스로 [vocab, d] 테이블의 한 <b>행</b>을 꺼내는 lookup',
              'FFT',
              '정수를 실수로 캐스팅만 한다',
            ],
            answer: 1,
            explain: '임베딩은 lookup 테이블이에요. 곱셈이 아니라 인덱싱. 그 테이블 자체는 학습으로 조정됩니다.',
            review: { label: 'Lookup 테이블', href: 'embedding-lookup' },
          },
          {
            q: '"현대 LLM의 표현은 문맥에 따라 계속 바뀐다"는 문장을 가장 잘 설명하는 것은?',
            options: [
              '토크나이저가 매번 다르게 자른다',
              '초기 임베딩은 순수 lookup이지만, transformer 층의 self-attention이 주변 토큰 정보를 섞어 문맥별 표현으로 바꾼다',
              '가중치가 forward마다 재학습된다',
              '입력이 매번 랜덤이다',
            ],
            answer: 1,
            explain: '고정된 정적 임베딩(word2vec 등)과 달리, LLM은 층을 통과할수록 같은 토큰도 문장에 따라 다른 벡터가 됩니다.',
            review: { label: '의미가 방향에 담긴다', href: 'embedding-semantic' },
          },
          {
            q: '위치 정보를 넣는 이유로 가장 알맞은 것은?',
            options: [
              '입력을 압축하기 위해',
              '순수 lookup만으로는 토큰의 순서·위치가 사라져 attention이 순서 없는 집합처럼 보기 때문',
              'GPU 활용도를 높이기 위해',
              '토큰 개수를 줄이기 위해',
            ],
            answer: 1,
            explain: 'attention은 기본적으로 위치 무관 연산이라, 별도의 위치 인코딩(absolute/relative/RoPE 등)이 필요합니다.',
            review: { label: '+ 위치 정보', href: 'embedding-position' },
          },
        ]}
      />
    </>
  )
}

function RopeDemo() {
  const [pos, setPos] = useState(3)
  const maxPos = 12

  // simplified: 3 (freq, base_vec) pairs shown side-by-side
  const pairs = [
    { freq: 1.0, base: [1, 0], color: '#00ffb0', label: 'pair 0 (θ_0 = 1.0)' },
    { freq: 0.3, base: [0.7, 0.7], color: '#7c5cff', label: 'pair 1 (θ_1 = 0.3)' },
    { freq: 0.09, base: [0, 1], color: '#ffb84d', label: 'pair 2 (θ_2 = 0.09)' },
  ]

  return (
    <div className="card padded">
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>RoPE: 위치가 곧 회전각</div>
          <div className="dim" style={{ fontSize: 13 }}>
            벡터 차원을 <b>(x, y) 쌍</b>으로 묶고, 각 쌍을 <b>position × θ<sub>i</sub></b>만큼 회전시킵니다.
            θ가 작은 쌍은 천천히, 큰 쌍은 빠르게 돌아요.
          </div>
        </div>
      </div>

      <div className="hstack" style={{ marginBottom: 16 }}>
        <span className="dim">token position</span>
        <input aria-label="토큰 위치"
          type="range"
          min="0"
          max={maxPos}
          value={pos}
          onChange={(e) => setPos(Number(e.target.value))}
          style={{ width: 220 }}
        />
        <span className="chip accent mono">pos = {pos}</span>
      </div>

      <div className="grid-2" style={{ gap: 20 }}>
        {pairs.map((p) => {
          const angle = pos * p.freq
          const rotated = [
            p.base[0] * Math.cos(angle) - p.base[1] * Math.sin(angle),
            p.base[0] * Math.sin(angle) + p.base[1] * Math.cos(angle),
          ]
          const S = 180
          const cx = S / 2
          const cy = S / 2
          const scale = 60
          const bx = cx + p.base[0] * scale
          const by = cy - p.base[1] * scale
          const rx = cx + rotated[0] * scale
          const ry = cy - rotated[1] * scale

          // arc
          const startAngle = 0
          const endAngle = angle
          const largeArc = Math.abs(endAngle - startAngle) > Math.PI ? 1 : 0
          const arcR = 32
          const arcStart = { x: cx + arcR * Math.cos(startAngle), y: cy - arcR * Math.sin(startAngle) }
          const arcEnd = { x: cx + arcR * Math.cos(endAngle), y: cy - arcR * Math.sin(endAngle) }

          return (
            <div key={p.label}>
              <div className="mono dim" style={{ fontSize: 11, marginBottom: 4 }}>{p.label}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <svg viewBox={`0 0 ${S} ${S}`} style={{ width: S, height: S, background: '#050505', border: '1px solid var(--border)', borderRadius: 10 }}>
                  {/* axes */}
                  <line x1={0} y1={cy} x2={S} y2={cy} stroke="#1c1c22" />
                  <line x1={cx} y1={0} x2={cx} y2={S} stroke="#1c1c22" />
                  {/* unit circle */}
                  <circle cx={cx} cy={cy} r={scale} fill="none" stroke="#141419" strokeDasharray="3 4" />

                  {/* arc */}
                  <path
                    d={`M ${arcStart.x} ${arcStart.y} A ${arcR} ${arcR} 0 ${largeArc} 0 ${arcEnd.x} ${arcEnd.y}`}
                    fill="none" stroke={p.color} strokeWidth="1.5" opacity="0.6"
                  />

                  {/* base vector (faded) */}
                  <line x1={cx} y1={cy} x2={bx} y2={by} stroke={p.color} strokeWidth="1.5" strokeDasharray="3 3" opacity="0.4" />
                  <circle cx={bx} cy={by} r={3} fill={p.color} opacity="0.4" />

                  {/* rotated vector */}
                  <line x1={cx} y1={cy} x2={rx} y2={ry} stroke={p.color} strokeWidth="2.5" />
                  <circle cx={rx} cy={ry} r={5} fill={p.color} />

                  <text x={cx + 4} y={cy - 4} fill="#85858f" fontSize="10" fontFamily="ui-monospace">0</text>
                </svg>

                <div className="mono" style={{ fontSize: 12, color: 'var(--text-dim)' }}>
                  <div>angle = pos·θ</div>
                  <div>= {pos} · {p.freq}</div>
                  <div className="accent">= {angle.toFixed(2)} rad</div>
                  <div className="mute" style={{ marginTop: 6, fontSize: 11 }}>
                    ({rotated[0].toFixed(2)}, {rotated[1].toFixed(2)})
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <pre style={{ marginTop: 20 }}>{`# Q, K의 (2i, 2i+1) 차원 쌍을 각 위치 p마다
# θ_i = base^(-2i/d) 만큼 회전 (base ≈ 10000)
def rope(x, p):
    for i in range(0, d, 2):
        θ = p * base ** (-i/d)
        c, s = cos(θ), sin(θ)
        x[i], x[i+1] = x[i]*c - x[i+1]*s, x[i]*s + x[i+1]*c
    return x

Q_rot = rope(Q, position)
K_rot = rope(K, position)
attn  = softmax(Q_rot @ K_rot.T / √d) @ V`}</pre>

      <div className="dim" style={{ fontSize: 12, marginTop: 10 }}>
        핵심: 두 토큰의 <b>Q·K 내적이 상대 위치 (p_q − p_k)에만 의존</b>하도록 회전이 상쇄됩니다.
        그래서 학습 때 본 길이보다 긴 컨텍스트에서도 <b>상대 거리 감각</b>이 살아 있어요.
      </div>
    </div>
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
        <input aria-label="토큰 id"
          type="range"
          min="0"
          max={V - 1}
          value={id}
          onChange={(e) => setId(Number(e.target.value))}
          style={{ width: 240 }}
        />
        <input aria-label="토큰 id 직접 입력"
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
        <div className="embed-vector">
          {vector.map((v, i) => {
            const n = Number(v)
            const bg = n > 0 ? `rgba(0,255,176,${Math.min(1, Math.abs(n))})` : `rgba(255,92,124,${Math.min(1, Math.abs(n))})`
            return (
              <div
                key={i}
                className="mono embed-vector-cell"
                style={{ background: bg }}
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
      <div className="hscroll-inner diagram-scroll">
        <svg role="img" aria-label="2차원으로 줄인 임베딩 지도: 비슷한 의미의 토큰이 가까이 놓임" viewBox={`0 0 ${W} ${H}`} style={{ minWidth: 510, width: '100%', maxWidth: 720 }}>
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
      </div>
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

// 개념 계산: 조각 수 = (한 변 ÷ 조각 크기)². 실제 모델은 조각을 합치거나 타일로 나누는 등 세부가 다르다.
const PATCH_SIDES = [224, 448, 672, 896]
const PATCH_SIZES = [14, 16, 28, 32]

function PatchDemo() {
  const [side, setSide] = useState(224)
  const [patch, setPatch] = useState(16)
  const perSide = Math.floor(side / patch)
  const count = perSide * perSide
  // 그림은 최대 32칸까지만 그리고, 그 이상은 숫자로만 보여준다.
  const drawn = Math.min(perSide, 32)
  const cell = 160 / drawn

  return (
    <div className="card padded">
      <div className="hstack" style={{ flexWrap: 'wrap', gap: 16 }}>
        <label className="hstack" style={{ gap: 8 }}>
          <span className="dim">이미지 한 변</span>
          <select value={side} onChange={(e) => setSide(Number(e.target.value))} aria-label="이미지 한 변의 픽셀 수">
            {PATCH_SIDES.map((v) => (
              <option key={v} value={v}>{v}px</option>
            ))}
          </select>
        </label>
        <label className="hstack" style={{ gap: 8 }}>
          <span className="dim">조각 크기</span>
          <select value={patch} onChange={(e) => setPatch(Number(e.target.value))} aria-label="조각 한 변의 픽셀 수">
            {PATCH_SIZES.map((v) => (
              <option key={v} value={v}>{v}px</option>
            ))}
          </select>
        </label>
      </div>

      <div className="hstack" style={{ flexWrap: 'wrap', gap: 20, marginTop: 14, alignItems: 'center' }}>
        <svg viewBox="0 0 160 160" width="160" height="160" role="img" aria-label={`${perSide}×${perSide} 격자로 자른 이미지`}>
          <rect x="0" y="0" width="160" height="160" fill="#0d0d12" stroke="var(--border-strong)" />
          {Array.from({ length: drawn - 1 }, (_, i) => (
            <g key={i}>
              <line x1={(i + 1) * cell} y1="0" x2={(i + 1) * cell} y2="160" stroke="#00ffb055" strokeWidth="0.6" />
              <line x1="0" y1={(i + 1) * cell} x2="160" y2={(i + 1) * cell} stroke="#00ffb055" strokeWidth="0.6" />
            </g>
          ))}
        </svg>
        <div style={{ flex: '1 1 200px', minWidth: 0 }}>
          <div className="mono" style={{ fontSize: 13 }}>
            {perSide} × {perSide} = <b style={{ color: 'var(--accent)' }}>{count.toLocaleString()}</b>개 위치
          </div>
          <div className="dim" style={{ fontSize: 12, marginTop: 6, lineHeight: 1.7 }}>
            이 이미지 한 장이 시퀀스에서 {count.toLocaleString()}개 위치를 차지합니다.
            글자 100토큰짜리 문단의 약 {(count / 100).toFixed(1)}배입니다.
            {perSide > drawn ? ` (그림은 ${drawn}칸까지만 그렸습니다.)` : ''}
          </div>
        </div>
      </div>
      <div className="mono mute" style={{ fontSize: 11, marginTop: 10 }}>
        개념 계산 · 실제 모델은 조각을 합치거나 이미지를 여러 타일로 나누는 등 방식이 다릅니다.
      </div>
    </div>
  )
}
