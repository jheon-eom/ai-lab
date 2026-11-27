import { useMemo, useState } from 'react'
import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterTerms } from '../components/ChapterTerms'
import { LabShortcut } from '../components/LabShortcut'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'
import { Term } from '../components/Term'

export function AttentionChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="11 · LLM 파이프라인 ③"
        title="Self-Attention: '어느 단어를 볼까'"
        lead="트랜스포머의 심장입니다. 각 토큰이 자신을 이해하기 위해 '이전 어떤 토큰들에 얼마나 주의를 기울일지'를 계산합니다."
      />

      <LearningObjectives items={[
        'Q, K, V가 학습 파라미터가 아니라 입력마다 새로 계산되는 텐서라는 점을 이해한다.',
        'QKᵀ / √d_head → causal mask → softmax → V 가중합 → W_O 의 순서와 각 shape를 손으로 따라간다.',
        'MHA vs GQA에서 KV 캐시 크기가 어떻게 달라지는지 계산한다.',
        'Prefill이 O(N²), decode가 새 토큰당 O(N)인 이유와 실제 서빙 지표(TTFT, TPOT)로의 연결을 설명한다.',
      ]} />

      <ChapterTerms ids={['attention', 'qkv', 'softmax', 'kv-cache', 'dot-product', 'transpose']} />

      <LabShortcut anchor="attn-exact" label="한 셀 계산 실습으로 바로가기" />

      <section id="attn-exact" className="section">
        <h3>세 가지 벡터: Q, K, V</h3>
        <p>
          각 토큰의 임베딩 <span className="mono">x</span>에 세 개의 <b>학습된 행렬</b>
          <span className="mono"> W_Q, W_K, W_V</span>를 곱해서 <Term id="qkv">Query, Key, Value</Term>를 만듭니다.
          이 행렬들은 학습으로 고정되지만, 그로부터 나오는 <Term id="attention">어텐션</Term> 점수는 입력마다 매번 새로 계산됩니다 — Q와 K를 <Term id="dot-product">내적</Term>해 점수를 만들고, 그 점수를 <Term id="softmax">softmax</Term>로 확률화한 뒤 V를 가중합해요.
          같은 모델이라도 문장이 바뀌면 attention 패턴이 통째로 바뀝니다. 그리고 이전 토큰들의 K, V를 재사용하려고 저장해 두는 저장소를 <Term id="kv-cache">KV 캐시</Term>라 부릅니다.
        </p>
        <pre>{`# 학습 파라미터 (고정): W_Q, W_K, W_V, W_O
# 입력마다 동적으로 계산되는 것: Q, K, V, 그리고 attention 점수

Q = x @ W_Q      # 이 토큰이 '무엇을 찾고 있는가'  · shape [B, T, d_model]
K = x @ W_K      # 다른 토큰이 '무엇을 제공하는가'· head마다 d_head (GQA면 kv_heads 만큼만)
V = x @ W_V      # 실제로 전달할 정보

# 스케일된 내적 → causal mask 적용(미래를 -inf로) → softmax → V 가중합
scores = Q @ K.transpose(-1, -2) / sqrt(d_head)   # [B, H, T_q, T_k]
scores = scores.masked_fill(causal_mask == 0, -inf)
attn   = softmax(scores, dim=-1)                    # 각 행의 합=1, 미래 위치=0
out    = attn @ V                                    # [B, H, T_q, d_head]
out    = out.transpose(1, 2).reshape(B, T_q, d_model) @ W_O`}</pre>
        <ExactAttentionDemo />
      </section>

      <section id="attn-heatmap" className="section">
        <h3>어텐션 히트맵</h3>
        <p>
          문장의 각 토큰이 다른 토큰에게 얼마나 주의를 기울이는지 시각화합니다.
          <b> 인과 마스크(causal mask)</b> 때문에 오른쪽 위 삼각형은 항상 0이에요 — 미래를 보면 안 되니까.
        </p>
        <div className="callout warn">
          <b>주의</b>: 아래 값은 실제 학습된 attention이 아니라 <b>단어 표면형 유사도로 만든 데모용 근사</b>입니다.
          실제 LLM의 attention 패턴은 학습된 W_Q, W_K에 의해 형성되며, 여기서 보이는 것보다 훨씬 복잡하고
          해석하기 어렵습니다.
        </div>
        <AttentionHeatmap />
      </section>

      <section id="attn-multihead" className="section">
        <h3>Multi-Head: 여러 관점</h3>
        <p>
          한 세트의 Q/K/V만 쓰면 시각이 하나뿐입니다. 그래서 <b>여러 헤드</b>를 병렬로 돌립니다.
          Llama 3 70B의 attention head 수는 <b>64</b>이고, 최근 모델들은 K/V를 여러 Q가 공유하는
          <b> GQA(Grouped-Query Attention)</b>로 KV 캐시 크기를 줄입니다.
        </p>
        <MultiHeadDiagram />
        <div className="callout">
          <b>"이 헤드는 문법, 저 헤드는 대명사 매칭"</b> 같은 설명은 <b>직관용 비유</b>입니다.
          실제로는 각 헤드가 무엇을 학습했는지 명확하게 라벨링되지 않고, 여러 역할이 섞이거나 겹치는 경우가 많으며,
          해석 가능성(mechanistic interpretability)은 아직 활발히 연구 중인 분야예요. "여러 관점을 병렬로 뽑는다"까지가
          안전한 표현입니다.
        </div>
      </section>

      <section id="attn-complexity" className="section">
        <h3>왜 컨텍스트가 길수록 느린가</h3>
        <p>
          Prefill 단계에서 <span className="mono">Q·Kᵀ</span>는 이론적으로 <b>토큰 수의 제곱</b>에 비례합니다.
          토큰이 2배가 되면 이 부분의 연산이 4배가 되고, 활성 메모리도 커집니다.
          이게 LLM이 초장문 프롬프트에서 첫 응답까지 오래 걸리는 근본 이유예요.
          (FlashAttention 같은 기법으로 <b>메모리 사용은 O(N)</b>까지 줄일 수 있지만, 연산량 자체는 여전히 O(N²)입니다.)
        </p>
        <div className="callout warn">
          <b>Prefill vs Decode — 계산 특성이 완전히 다릅니다.</b>
          <ul style={{ margin: '8px 0 0', paddingLeft: 18, lineHeight: 1.8 }}>
            <li><b>Prefill</b>(프롬프트를 한꺼번에 처리): 새 토큰마다 전체 시퀀스에 attention → 대략 <span className="mono">O(N²)</span>.
              연산량 많음, GPU가 잘 먹는 <b>compute-bound</b>에 가깝습니다.</li>
            <li><b>Decode</b>(토큰 한 개씩 생성): 이전에 계산한 K, V를 <b>KV 캐시</b>에서 재사용하고, 새 토큰 하나의 Q만
              기존 K/V와 내적 → 새 토큰 하나당 대략 <span className="mono">O(N)</span>.
              연산은 적지만 매 스텝 <b>모델 가중치 + KV 캐시를 HBM에서 다시 읽어야 해서 memory-bound</b>가 됩니다.</li>
            <li>그래서 첫 토큰(TTFT)은 프롬프트 길이에 크게 좌우되고, 이후 토큰간 지연(TPOT)은 KV 캐시가 커질수록 서서히 느려집니다.</li>
          </ul>
        </div>
        <ComplexityChart />
      </section>

      <Quiz
        chapterId="attention"
        questions={[
          {
            q: '학습된 W_Q, W_K와 다른 층의 Q, K 텐서의 관계로 옳은 것은?',
            options: [
              'W_Q, W_K는 매 입력마다 학습되고 Q, K는 고정',
              'W_Q, W_K는 학습 파라미터로 고정, Q·K는 입력 x에서 매번 계산',
              'Q=W_Q, K=W_K (동일한 값)',
              '둘 다 고정 상수',
            ],
            answer: 1,
            explain: 'W_Q, W_K, W_V는 학습으로 고정. 그 W들과 입력 x의 행렬곱으로 Q, K, V가 매 forward마다 새로 만들어진다.',
            review: { label: '세 가지 벡터: Q, K, V', href: 'attn-exact' },
          },
          {
            q: 'Llama 3 70B는 Q_heads=64, KV_heads=8, head_dim=128. 같은 컨텍스트에서 MHA(64,64) 대비 KV 캐시 크기 비율은?',
            options: ['같음', '1/2', '1/4', '1/8'],
            answer: 3,
            explain: 'KV 캐시 크기는 kv_heads에 비례. 64 → 8이면 정확히 1/8.',
            review: { label: 'Multi-Head: 여러 관점', href: 'attn-multihead' },
          },
          {
            q: 'Causal masking은 softmax의 어느 시점에 적용하는가?',
            options: [
              'softmax 이전 raw score에서 미래 위치를 −inf로',
              'softmax 이후 확률에서 미래 위치를 0으로 곱하기',
              'V 가중합 이후 결과에 mask',
              '어느 시점이든 결과 동일',
            ],
            answer: 0,
            explain: 'softmax 이전에 −inf로 채워야 exp(-inf)=0이 되어 결과가 정확히 0이 된다. 사후 곱하기는 나머지 확률 합이 1이 아니게 됨.',
            review: { label: '세 가지 벡터: Q, K, V · mask 실습', href: 'attn-exact' },
          },
        ]}
      />
    </>
  )
}

function MultiHeadDiagram() {
  const [mode, setMode] = useState<'mha' | 'gqa'>('gqa')
  const numHeads = 8
  const kvHeads = mode === 'mha' ? 8 : 2

  const headColors = ['#00ffb0', '#7c5cff', '#ffb84d', '#ff5c7c', '#00d4ff', '#a08bff', '#5bffc9', '#ff8c5a']

  return (
    <div className="card padded">
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>Multi-Head Attention</div>
          <div className="dim" style={{ fontSize: 13 }}>
            같은 x를 서로 다른 W_Q/W_K/W_V로 여러 번 사영해 <b>병렬 헤드</b>를 만들고, 결과를 이어붙여(W_O로 다시 사영) 출력합니다.
          </div>
        </div>
        <div className="hstack">
          <button className={mode === 'mha' ? 'primary' : ''} onClick={() => setMode('mha')}>MHA</button>
          <button className={mode === 'gqa' ? 'primary' : ''} onClick={() => setMode('gqa')}>GQA (2 KV)</button>
        </div>
      </div>

      <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>input x [seq, d]</div>
      <div style={{ height: 18, background: 'linear-gradient(90deg, #7c5cff, #a08bff)', borderRadius: 4 }} />

      <div className="mono dim" style={{ fontSize: 11, marginTop: 14, marginBottom: 6 }}>
        {numHeads}개 Q 헤드 · {kvHeads}개 K/V 헤드
        <span className="mute mha-scroll-hint"> · 좁은 화면에서는 옆으로 스와이프하세요</span>
      </div>
      <div className="mha-scroll">
        <div className="mha-heads">
          {Array.from({ length: numHeads }, (_, i) => {
            const kvGroup = Math.floor(i / (numHeads / kvHeads))
            const color = headColors[i]
            const kvColor = headColors[kvGroup * (numHeads / kvHeads)]
            return (
              <div key={i} className="mha-head-card">
                <div className="mono mute mha-head-label">head {i}</div>
                <div style={{ height: 12, background: color, borderRadius: 3, marginBottom: 3 }} />
                <div className="mono mute mha-head-label" style={{ fontSize: 11 }}>Q</div>
                <div style={{ height: 12, background: kvColor, borderRadius: 3, marginTop: 6, opacity: mode === 'gqa' ? 0.6 : 1 }} />
                <div className="mono mute mha-head-label" style={{ fontSize: 11 }}>K/V{mode === 'gqa' ? ` (grp ${kvGroup})` : ''}</div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="mono dim" style={{ fontSize: 11, marginTop: 14, marginBottom: 6 }}>각 헤드의 attention 결과 → concat → W_O</div>
      <div className="mha-scroll">
        <div className="mha-concat">
          {Array.from({ length: numHeads }, (_, i) => (
            <div key={i} style={{ height: 16, background: headColors[i], opacity: 0.6, borderRadius: 2 }} />
          ))}
        </div>
      </div>
      <div style={{ height: 4 }} />
      <div style={{ height: 18, background: 'linear-gradient(90deg, #00ffb055, #00ffb0)', borderRadius: 4 }} />
      <div className="mono dim" style={{ fontSize: 11, marginTop: 6 }}>output [seq, d]</div>

      <div className="hstack" style={{ marginTop: 14 }}>
        <span className="chip">Q 헤드: {numHeads}</span>
        <span className="chip">KV 헤드: {kvHeads}</span>
        <span className="chip" style={{ color: mode === 'gqa' ? 'var(--accent)' : 'var(--text-mute)' }}>
          KV 캐시 크기: {mode === 'gqa' ? `${Math.round((kvHeads / numHeads) * 100)}%` : '100%'}
        </span>
      </div>
      <div className="dim" style={{ fontSize: 12, marginTop: 10 }}>
        {mode === 'mha'
          ? 'MHA: 헤드마다 자기 K, V. 표현력은 좋지만 KV 캐시가 큼.'
          : 'GQA: 여러 Q 헤드가 K/V를 공유. Llama 3 70B는 Q=64, KV=8로 KV 캐시를 1/8로 줄임.'}
      </div>
    </div>
  )
}

// —— 작은 크기의 정확한 attention 계산 데모 ——
// T=3, d_head=2, single head. 사용자가 Q,K,V의 값을 조정하며 QK^T→/sqrt(d)→mask→softmax→attn@V→W_O 를 확인.
function ExactAttentionDemo() {
  const T = 3
  const dHead = 2
  const [q, setQ] = useState<number[][]>([
    [1, 0],
    [0.6, 0.5],
    [0.1, 0.9],
  ])
  const [k, setK] = useState<number[][]>([
    [1, 0.2],
    [0.4, 0.9],
    [0.7, 0.8],
  ])
  const [v, setV] = useState<number[][]>([
    [1, 0],
    [0, 1],
    [0.5, 0.5],
  ])
  const [applyMask, setApplyMask] = useState(true)
  const [inspect, setInspect] = useState<{ i: number; j: number }>({ i: 1, j: 0 })

  // scores = Q @ K^T / sqrt(d_head)
  const raw = useMemo(() => {
    const s: number[][] = Array.from({ length: T }, () => Array(T).fill(0))
    for (let i = 0; i < T; i++)
      for (let j = 0; j < T; j++) {
        let sum = 0
        for (let m = 0; m < dHead; m++) sum += q[i][m] * k[j][m]
        s[i][j] = sum / Math.sqrt(dHead)
      }
    return s
  }, [q, k])

  const masked = useMemo(() => {
    if (!applyMask) return raw
    return raw.map((row, i) => row.map((v, j) => (j > i ? -Infinity : v)))
  }, [raw, applyMask])

  const attn = useMemo(() => {
    return masked.map((row) => {
      const finiteMax = Math.max(...row.filter((x) => Number.isFinite(x)))
      const exps = row.map((x) => (Number.isFinite(x) ? Math.exp(x - finiteMax) : 0))
      const sum = exps.reduce((a, b) => a + b, 0)
      return exps.map((e) => e / sum)
    })
  }, [masked])

  // out = attn @ V   shape [T, d_head]
  const out = useMemo(() => {
    return attn.map((row) =>
      Array.from({ length: dHead }, (_, m) => row.reduce((s, w, j) => s + w * v[j][m], 0)),
    )
  }, [attn, v])

  // W_O identity in this demo (d_head→d_model with d_model = d_head)
  const rowSum = (row: number[]) => row.reduce((s, x) => s + x, 0)

  const renderMatrix = (
    name: string,
    m: number[][],
    color: string,
    editable?: (i: number, j: number, val: number) => void,
    highlight?: (i: number, j: number) => boolean,
  ) => (
    <div>
      <div className="mono dim" style={{ fontSize: 11, marginBottom: 4 }}>{name}</div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${m[0].length}, 44px)`, gap: 3 }}>
        {m.flatMap((row, i) =>
          row.map((val, j) => {
            const hot = highlight?.(i, j)
            const display = Number.isFinite(val) ? val.toFixed(2) : '−∞'
            if (editable) {
              return (
                <input aria-label={`${i + 1}행 ${j + 1}열 값`}
                  key={`${i}-${j}`}
                  type="number"
                  step="0.1"
                  value={val}
                  onChange={(e) => editable(i, j, Number(e.target.value))}
                  style={{
                    width: 44, height: 30,
                    textAlign: 'center', padding: 0,
                    fontSize: 12, fontFamily: 'var(--mono)',
                    background: hot ? '#0d1512' : 'var(--bg-elev)',
                    borderColor: hot ? color : 'var(--border)',
                  }}
                />
              )
            }
            return (
              <div
                key={`${i}-${j}`}
                title={String(val)}
                style={{
                  width: 44, height: 30,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 12, fontFamily: 'var(--mono)',
                  background: hot ? '#0d1512' : '#101014',
                  color: hot ? color : Number.isFinite(val) ? 'var(--text)' : 'var(--text-mute)',
                  border: `1px solid ${hot ? color : 'var(--border)'}`,
                  borderRadius: 4,
                }}
              >
                {display}
              </div>
            )
          }),
        )}
      </div>
    </div>
  )

  return (
    <div className="card padded">
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>정확한 Q · K · V 계산 (T=3, d_head=2, 1 head)</div>
          <div className="dim" style={{ fontSize: 13 }}>
            셀 값을 바꾸면 QKᵀ / √d_head → mask → softmax → V 가중합 결과가 즉시 갱신됩니다. 표면형 유사도가 아니라 <b>진짜 수식</b>.
          </div>
        </div>
        <label className="hstack" style={{ cursor: 'pointer' }}>
          <input type="checkbox" checked={applyMask} onChange={(e) => setApplyMask(e.target.checked)} />
          <span className="mono" style={{ fontSize: 12 }}>causal mask</span>
        </label>
      </div>

      <div className="hstack" style={{ gap: 24, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        {renderMatrix('Q [T,d_head]', q, '#00ffb0', (i, j, val) => {
          const next = q.map((r) => r.slice())
          next[i][j] = val
          setQ(next)
        })}
        {renderMatrix('K [T,d_head]', k, '#7c5cff', (i, j, val) => {
          const next = k.map((r) => r.slice())
          next[i][j] = val
          setK(next)
        })}
        {renderMatrix('V [T,d_head]', v, '#ffb84d', (i, j, val) => {
          const next = v.map((r) => r.slice())
          next[i][j] = val
          setV(next)
        })}
      </div>

      <div className="hstack" style={{ gap: 24, marginTop: 20, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        {renderMatrix('raw scores = QKᵀ / √d_head', raw, '#5bffc9')}
        {renderMatrix(applyMask ? 'after causal mask' : 'no mask', masked, '#a08bff')}
        {renderMatrix('attn = softmax(row)', attn, '#00ffb0', undefined, (_i, _j) => false)}
      </div>

      <div className="hstack" style={{ gap: 24, marginTop: 20, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        {renderMatrix('out = attn @ V  [T,d_head]', out, '#ffb84d')}
        <div className="mono" style={{ fontSize: 12, lineHeight: 1.9, alignSelf: 'center' }}>
          <div className="dim" style={{ marginBottom: 6 }}>불변식(sanity checks)</div>
          {attn.map((row, i) => (
            <div key={i}>
              row {i} sum ={' '}
              <span className="accent">{rowSum(row).toFixed(4)}</span>{' '}
              (기대 = 1.0000)
            </div>
          ))}
          {applyMask && (
            <div style={{ marginTop: 6, color: 'var(--warn)' }}>
              causal 확인: attn[0][1..], attn[1][2] 등 미래 위치가 <b>정확히 0</b>이어야 합니다.
            </div>
          )}
        </div>
      </div>

      <OneCellCalculator
        q={q}
        k={k}
        v={v}
        masked={masked}
        attn={attn}
        out={out}
        applyMask={applyMask}
        dHead={dHead}
        T={T}
        inspect={inspect}
        onInspect={setInspect}
      />

      <div className="dim" style={{ fontSize: 12, marginTop: 10 }}>
        · <b>W_O</b>는 데모에서 identity (d_head = d_model). 실제 모델은 d_head × d_model로 사영해 다른 head들과 concat한 뒤 섞습니다.<br />
        · Q, K, V의 부호와 크기를 바꿔 보세요 — attention 행이 어떻게 특정 위치에 몰리거나 퍼지는지 바로 보입니다.
      </div>
    </div>
  )
}

/**
 * "이 셀은 어떻게 나왔나요?" — attention 행렬의 셀 하나를 골라 dot product → scale → mask → softmax → V 가중합 순서로
 * 계산 과정을 단계별로 풀어 보여준다. 상위 데모와 같은 Q, K, V 값을 그대로 사용해 수치가 항상 일치한다.
 */
function OneCellCalculator({
  q,
  k,
  v,
  masked,
  attn,
  out,
  applyMask,
  dHead,
  T,
  inspect,
  onInspect,
}: {
  q: number[][]
  k: number[][]
  v: number[][]
  masked: number[][]
  attn: number[][]
  out: number[][]
  applyMask: boolean
  dHead: number
  T: number
  inspect: { i: number; j: number }
  onInspect: (v: { i: number; j: number }) => void
}) {
  const { i, j } = inspect
  const isMasked = applyMask && j > i
  const dot = q[i].reduce((s, qi, m) => s + qi * k[j][m], 0)
  const scaled = dot / Math.sqrt(dHead)
  const finalScore = isMasked ? -Infinity : scaled
  const attnRow = attn[i]
  const outRow = out[i]

  const rowLabel = `attn[${i}][${j}]`
  const scoreFmt = (v: number) => (Number.isFinite(v) ? v.toFixed(3) : '−∞')

  return (
    <div className="one-cell">
      <div className="one-cell-head">
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>이 셀은 어떻게 나왔나요? · 단계별 계산</div>
          <div className="dim" style={{ fontSize: 13 }}>
            {rowLabel} 셀 하나를 골라 <b>dot product → √d로 나눔 → causal mask → softmax → V 가중합</b>까지의
            중간 값을 한 화면에서 확인합니다. 위 Q/K/V를 편집하면 아래 값도 즉시 갱신됩니다.
          </div>
        </div>
      </div>

      <div className="mono mute one-cell-eyebrow">셀 선택 (i = query row, j = key col)</div>
      <div className="one-cell-grid" role="grid" aria-label="attention 행렬 셀 선택">
        {Array.from({ length: T }, (_, ri) =>
          Array.from({ length: T }, (_, cj) => {
            const active = ri === i && cj === j
            const cellMasked = applyMask && cj > ri
            const val = attn[ri][cj]
            return (
              <button
                key={`${ri}-${cj}`}
                type="button"
                role="gridcell"
                aria-selected={active}
                aria-label={`row ${ri}, col ${cj}, value ${val.toFixed(2)}`}
                className={`one-cell-cell${active ? ' active' : ''}${cellMasked ? ' masked' : ''}`}
                onClick={() => onInspect({ i: ri, j: cj })}
              >
                <span className="mono one-cell-cell-idx">
                  [{ri}][{cj}]
                </span>
                <span className="one-cell-cell-val">{cellMasked ? '—' : `${(val * 100).toFixed(0)}%`}</span>
              </button>
            )
          }),
        )}
      </div>

      <ol className="one-cell-steps">
        <li>
          <div className="mono one-cell-step-idx">01</div>
          <div>
            <div className="one-cell-step-title">Q[{i}] · K[{j}] (element-wise 곱의 합)</div>
            <div className="mono one-cell-step-body">
              {q[i]
                .map((qi, m) => `${qi.toFixed(2)}·${k[j][m].toFixed(2)}`)
                .join(' + ')}
              {' = '}
              <b className="accent">{dot.toFixed(3)}</b>
            </div>
          </div>
        </li>
        <li>
          <div className="mono one-cell-step-idx">02</div>
          <div>
            <div className="one-cell-step-title">÷ √d_head (수치 안정용 스케일)</div>
            <div className="mono one-cell-step-body">
              {dot.toFixed(3)} ÷ √{dHead} ≈ <b className="accent">{scaled.toFixed(3)}</b>
            </div>
          </div>
        </li>
        <li className={isMasked ? 'one-cell-step-warn' : ''}>
          <div className="mono one-cell-step-idx">03</div>
          <div>
            <div className="one-cell-step-title">
              causal mask · j &gt; i 이면 −∞로 대체
            </div>
            <div className="mono one-cell-step-body">
              j={j}, i={i} → {isMasked ? '미래 위치 → −∞ (softmax 후 0)' : '통과'} ·{' '}
              raw score = <b className="accent">{scoreFmt(finalScore)}</b>
            </div>
          </div>
        </li>
        <li>
          <div className="mono one-cell-step-idx">04</div>
          <div>
            <div className="one-cell-step-title">
              softmax across row (행 전체를 확률로)
            </div>
            <div className="mono one-cell-step-body">
              raw row = [{masked[i].map(scoreFmt).join(', ')}]<br />
              softmax = [{attnRow.map((a) => a.toFixed(3)).join(', ')}] · 합 ={' '}
              <b className="accent">{attnRow.reduce((a, b) => a + b, 0).toFixed(3)}</b>
              <br />
              <b>{rowLabel}</b> = <b className="accent">{attnRow[j].toFixed(3)}</b>
            </div>
          </div>
        </li>
        <li>
          <div className="mono one-cell-step-idx">05</div>
          <div>
            <div className="one-cell-step-title">V 가중합 → out[{i}]</div>
            <div className="mono one-cell-step-body">
              out[{i}] = Σⱼ attn[{i}][j] · V[j] = [{outRow.map((o) => o.toFixed(3)).join(', ')}]
              <br />
              위 attn[{i}][{j}] = {attnRow[j].toFixed(3)}가 V[{j}] = [{v[j].map((x) => x.toFixed(2)).join(', ')}]에
              곱해져 이 행의 일부를 이룹니다.
            </div>
          </div>
        </li>
      </ol>
    </div>
  )
}

function ComplexityChart() {
  const W = 640
  const H = 260
  const padL = 60
  const padR = 40
  const padT = 20
  const padB = 44

  const maxN = 16
  const prefill = (n: number) => n * n
  const decode = (n: number) => n

  const maxY = prefill(maxN)
  const toX = (n: number) => padL + (n / maxN) * (W - padL - padR)
  const toY = (v: number) => H - padB - (v / maxY) * (H - padT - padB)

  const prefillPath = Array.from({ length: maxN + 1 }, (_, i) => `${i === 0 ? 'M' : 'L'}${toX(i)} ${toY(prefill(i))}`).join(' ')
  const decodePath = Array.from({ length: maxN + 1 }, (_, i) => `${i === 0 ? 'M' : 'L'}${toX(i)} ${toY(decode(i))}`).join(' ')

  return (
    <div className="card padded" style={{ marginTop: 16 }}>
      <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>왜 컨텍스트가 길수록 급격히 느려지나</div>
      <div className="dim" style={{ fontSize: 13, marginBottom: 12 }}>
        Prefill은 시퀀스 길이 N에 대해 <b>O(N²)</b>, Decode는 한 스텝당 <b>O(N)</b>. 컨텍스트 4배 → prefill 16배, decode 4배.
      </div>

      <div className="hscroll-inner diagram-scroll">
        <svg role="img" aria-label="시퀀스 길이에 따라 어텐션 계산량이 늘어나는 그래프" viewBox={`0 0 ${W} ${H}`} style={{ minWidth: 540, width: '100%', maxWidth: 780 }}>
          {/* grid */}
          {[0, 4, 8, 12, 16].map((n) => (
            <g key={n}>
              <line x1={toX(n)} y1={padT} x2={toX(n)} y2={H - padB} stroke="#141419" />
              <text x={toX(n)} y={H - padB + 14} textAnchor="middle" fill="#85858f" fontSize="10" fontFamily="ui-monospace">{n}k</text>
            </g>
          ))}
  
          <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke="#2a2a33" />
          <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="#2a2a33" />
  
          {/* decode line */}
          <path d={decodePath} fill="none" stroke="#00ffb0" strokeWidth="2.5" />
          <text x={toX(maxN) - 10} y={toY(decode(maxN)) - 10} fill="#00ffb0" fontSize="12" textAnchor="end">
            Decode · O(N)
          </text>
  
          {/* prefill curve */}
          <path d={prefillPath} fill="none" stroke="#ff5c7c" strokeWidth="2.5" />
          <text x={toX(maxN) - 10} y={toY(prefill(maxN)) + 16} fill="#ff5c7c" fontSize="12" textAnchor="end">
            Prefill · O(N²)
          </text>
  
          {/* markers */}
          {[4, 8, 16].map((n) => (
            <g key={`m${n}`}>
              <circle cx={toX(n)} cy={toY(prefill(n))} r="4" fill="#ff5c7c" />
              <circle cx={toX(n)} cy={toY(decode(n))} r="4" fill="#00ffb0" />
            </g>
          ))}
  
          {/* axis labels */}
          <text x={(W + padL) / 2} y={H - 8} textAnchor="middle" fill="#9a9aa8" fontSize="12">
            context length N (tokens, in 1000s)
          </text>
          <text
            x={-H / 2}
            y={16}
            transform="rotate(-90)"
            textAnchor="middle"
            fill="#9a9aa8"
            fontSize="12"
          >
            relative work
          </text>
        </svg>
      </div>

      <div className="hstack" style={{ marginTop: 10 }}>
        <span className="chip" style={{ color: '#ff5c7c', borderColor: '#ff5c7c55' }}>
          Prefill 4k → 16k: <b>16×</b> 연산
        </span>
        <span className="chip" style={{ color: '#00ffb0', borderColor: '#00ffb055' }}>
          Decode 4k → 16k: <b>4×</b> KV 로드
        </span>
      </div>

      <div className="dim" style={{ fontSize: 12, marginTop: 10 }}>
        FlashAttention은 <b>메모리 사용을 O(N)</b>으로 낮추지만 연산량 자체는 여전히 O(N²)입니다.
        128k 컨텍스트에서 첫 토큰이 유독 오래 걸리는 이유가 여기 있어요.
      </div>
    </div>
  )
}

function AttentionHeatmap() {
  const [sentence, setSentence] = useState('The cat sat on the mat')
  const tokens = useMemo(() => sentence.trim().split(/\s+/), [sentence])
  const n = tokens.length

  // simulate attention: each token attends to itself and semantically-related tokens
  const scores = useMemo(() => {
    const m: number[][] = Array.from({ length: n }, () => Array(n).fill(0))
    for (let i = 0; i < n; i++) {
      for (let j = 0; j <= i; j++) {
        // pseudo-similarity by shared characters + distance
        const a = tokens[i].toLowerCase()
        const b = tokens[j].toLowerCase()
        let shared = 0
        for (const ch of a) if (b.includes(ch)) shared++
        const dist = Math.abs(i - j)
        m[i][j] = shared / (a.length + 1) + 0.6 / (dist + 1) + (i === j ? 0.3 : 0)
      }
      // softmax normalize per row
      const row = m[i].slice(0, i + 1)
      const max = Math.max(...row)
      const exps = row.map((v) => Math.exp(v - max))
      const sum = exps.reduce((a, b) => a + b, 0)
      for (let j = 0; j <= i; j++) m[i][j] = exps[j] / sum
    }
    return m
  }, [tokens, n])

  return (
    <div className="card padded">
      <input aria-label="어텐션을 계산할 문장 (공백으로 토큰 구분)"
        type="text"
        value={sentence}
        onChange={(e) => setSentence(e.target.value)}
        style={{ width: '100%' }}
      />
      <div className="dim" style={{ fontSize: 12, marginTop: 6 }}>공백으로 구분된 각 단어가 한 토큰.</div>

      <div style={{ display: 'grid', gridTemplateColumns: `120px repeat(${n}, 1fr)`, marginTop: 22, gap: 2 }}>
        <div />
        {tokens.map((t, i) => (
          <div key={i} className="mono" style={{ fontSize: 11, color: 'var(--text-mute)', textAlign: 'center', writingMode: 'vertical-rl', transform: 'rotate(180deg)', padding: '2px 0' }}>
            {t}
          </div>
        ))}
        {tokens.map((rowTok, i) => (
          <div key={i} style={{ display: 'contents' }}>
            <div className="mono" style={{ fontSize: 11, color: 'var(--text-dim)', textAlign: 'right', paddingRight: 8, alignSelf: 'center' }}>
              {rowTok} →
            </div>
            {tokens.map((_, j) => {
              const val = scores[i][j]
              const isMasked = j > i
              return (
                <div
                  key={j}
                  title={`attn[${i}][${j}] = ${val.toFixed(2)}`}
                  style={{
                    aspectRatio: '1 / 1',
                    background: isMasked ? '#111' : `rgba(0,255,176,${val})`,
                    border: '1px solid var(--border)',
                    borderRadius: 4,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 11,
                    color: val > 0.5 ? '#001' : 'var(--text-dim)',
                    fontFamily: 'var(--mono)',
                  }}
                >
                  {isMasked ? '' : val.toFixed(2)}
                </div>
              )
            })}
          </div>
        ))}
      </div>

      <div className="dim" style={{ fontSize: 12, marginTop: 12 }}>
        행 = 지금 이 토큰. 열 = 참조 대상. 각 행의 합은 1 (softmax).
        오른쪽 위 삼각형은 <b>인과 마스크</b>로 가려져 있음.
      </div>
    </div>
  )
}
