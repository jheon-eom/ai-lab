import { useMemo, useState } from 'react'
import { ChapterHeader } from '../components/ChapterHeader'

export function AttentionChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="11 · LLM 파이프라인 ③"
        title="Self-Attention: '어느 단어를 볼까'"
        lead="트랜스포머의 심장입니다. 각 토큰이 자신을 이해하기 위해 '이전 어떤 토큰들에 얼마나 주의를 기울일지'를 계산합니다."
      />

      <section className="section">
        <h3>세 가지 벡터: Q, K, V</h3>
        <p>
          각 토큰의 임베딩 <span className="mono">x</span>에 세 개의 <b>학습된 행렬</b>
          <span className="mono"> W_Q, W_K, W_V</span>를 곱해서 <b>Query, Key, Value</b>를 만듭니다.
          이 행렬들은 학습으로 고정되지만, 그로부터 나오는 <b>attention 점수는 입력마다 매번 새로 계산</b>됩니다.
          같은 모델이라도 문장이 바뀌면 attention 패턴이 통째로 바뀝니다.
        </p>
        <pre>{`# 학습 파라미터 (고정): W_Q, W_K, W_V, W_O
# 입력마다 동적으로 계산되는 것: Q, K, V, 그리고 attention 점수

Q = x @ W_Q      # 이 토큰이 '무엇을 찾고 있는가'
K = x @ W_K      # 다른 토큰이 '무엇을 제공하는가'
V = x @ W_V      # 실제로 전달할 정보

attention(Q,K,V) = softmax(Q @ Kᵀ / √d) @ V`}</pre>
      </section>

      <section className="section">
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

      <section className="section">
        <h3>Multi-Head: 여러 관점</h3>
        <p>
          한 세트의 Q/K/V만 쓰면 시각이 하나뿐입니다. 그래서 <b>여러 헤드</b>를 병렬로 돌립니다.
          Llama 3 70B의 attention head 수는 <b>64</b>이고, 최근 모델들은 K/V를 여러 Q가 공유하는
          <b> GQA(Grouped-Query Attention)</b>로 KV 캐시 크기를 줄입니다.
        </p>
        <div className="callout">
          <b>"이 헤드는 문법, 저 헤드는 대명사 매칭"</b> 같은 설명은 <b>직관용 비유</b>입니다.
          실제로는 각 헤드가 무엇을 학습했는지 명확하게 라벨링되지 않고, 여러 역할이 섞이거나 겹치는 경우가 많으며,
          해석 가능성(mechanistic interpretability)은 아직 활발히 연구 중인 분야예요. "여러 관점을 병렬로 뽑는다"까지가
          안전한 표현입니다.
        </div>
      </section>

      <section className="section">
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
      </section>
    </>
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
      <input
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
                    fontSize: 10,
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
