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
          각 토큰의 임베딩 <span className="mono">x</span>에 세 개의 학습된 행렬을 곱해서
          <b> Query, Key, Value</b>를 만듭니다. 이 셋만 있으면 어텐션이 됩니다.
        </p>
        <pre>{`Q = x @ W_Q      # 이 토큰이 '무엇을 찾고 있는가'
K = x @ W_K      # 다른 토큰이 '무엇을 제공하는가'
V = x @ W_V      # 실제로 전달할 정보

attention(Q,K,V) = softmax(Q @ Kᵀ / √d) @ V`}</pre>
      </section>

      <section className="section">
        <h3>어텐션 히트맵</h3>
        <p>
          문장의 각 토큰이 다른 토큰에게 얼마나 주의를 기울이는지 시각화합니다.
          이 값들이 실제 LLM에서는 학습되지만, 여기서는 직관용으로 시뮬레이션합니다.
          <b> 인과 마스크(causal mask)</b> 때문에 오른쪽 위 삼각형은 항상 0이에요 — 미래를 보면 안 되니까.
        </p>
        <AttentionHeatmap />
      </section>

      <section className="section">
        <h3>Multi-Head: 여러 관점</h3>
        <p>
          한 세트의 Q/K/V만 쓰면 시각이 하나뿐입니다. 그래서 <b>여러 헤드</b>를 병렬로 돌립니다.
          한 헤드는 <b>문법 관계</b>를, 다른 헤드는 <b>단어 뜻</b>을, 또 다른 헤드는 <b>이름-대명사 매칭</b>을 학습합니다.
          Llama 3 70B의 헤드 수는 <b>64</b>.
        </p>
      </section>

      <section className="section">
        <h3>왜 컨텍스트가 길수록 느린가</h3>
        <p>
          <span className="mono">Q·Kᵀ</span>는 <b>토큰 수의 제곱</b>에 비례합니다.
          토큰이 2배가 되면 어텐션 연산이 4배가 되고, 메모리도 4배가 필요해요.
          이게 LLM이 초장문에서 급격히 느려지는 근본 원인.
        </p>
        <div className="callout warn">
          <b>KV 캐시</b>: 생성 중에는 이미 계산한 K, V를 저장해두고 재사용합니다.
          그래서 첫 토큰(프리필)은 느리고, 그 다음부터는 빨라져요.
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
