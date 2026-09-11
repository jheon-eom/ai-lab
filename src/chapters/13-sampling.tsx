import { useMemo, useState } from 'react'
import { ChapterHeader } from '../components/ChapterHeader'

export function SamplingChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="13 · LLM 파이프라인 ⑤"
        title="로짓과 샘플링: 어떻게 '다음 단어'가 튀어나오나"
        lead="마지막 층은 모든 어휘(수만~수십만 개)에 대해 점수(logits)를 뱉습니다. 이걸 softmax로 확률화하고, 그 분포에서 하나를 뽑습니다. 이 '뽑는 방식'이 답의 성격을 정합니다."
      />

      <section className="section">
        <h3>softmax + temperature</h3>
        <p>
          <span className="mono">softmax(logits / T)</span>. 온도 T가 낮을수록 <b>확신에 찬(뾰족한)</b> 분포,
          T가 높을수록 <b>다양한(평탄한)</b> 분포가 됩니다.
        </p>
        <SamplingDemo />
      </section>

      <section className="section">
        <h3>탐욕 vs 샘플링</h3>
        <div className="grid-2">
          <div className="card">
            <div className="chip" style={{ marginBottom: 8 }}>Greedy · T→0</div>
            <div className="dim" style={{ fontSize: 13 }}>
              항상 최고 확률만 고름. 재현 가능, 무난하지만 지루하고 반복하기 쉬움.
              벤치마크·요약에 유리.
            </div>
          </div>
          <div className="card">
            <div className="chip accent" style={{ marginBottom: 8 }}>Sampling · T&gt;0</div>
            <div className="dim" style={{ fontSize: 13 }}>
              확률 분포에서 뽑음. 창의적 답, 대신 랜덤성.
              보통 <b>top-k</b> 또는 <b>top-p (nucleus)</b>와 함께 씀.
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <h3>왜 같은 프롬프트인데 답이 매번 다른가</h3>
        <p>
          모델 자체는 결정적입니다. 같은 입력에 항상 같은 logits를 냅니다.
          다양성은 <b>샘플링 단계에서</b> 발생해요. T=0 + top-k=1 로 두면 재현 가능해집니다.
        </p>
        <pre>{`# 한 번의 토큰 생성
logits    = model(input_ids)              # [vocab]
probs     = softmax(logits / temperature) # 조정된 확률
top_probs = top_p_filter(probs, p=0.9)    # 상위 90% 질량만 남김
next_id   = sample(top_probs)             # 이 중 하나 랜덤
input_ids = input_ids + [next_id]         # 다시 첫 줄로!`}</pre>
      </section>
    </>
  )
}

const vocab = ['맛있다', '먹었다', '갔다', '봤다', '샀다', '만들었다', '고쳤다', '읽었다']
const baseLogits = [4.2, 3.8, 2.1, 2.9, 1.4, 3.1, 0.9, 2.5]

function SamplingDemo() {
  const [T, setT] = useState(1)

  const probs = useMemo(() => {
    const scaled = baseLogits.map((l) => l / Math.max(0.01, T))
    const max = Math.max(...scaled)
    const exp = scaled.map((v) => Math.exp(v - max))
    const sum = exp.reduce((a, b) => a + b, 0)
    return exp.map((v) => v / sum)
  }, [T])

  const max = Math.max(...probs)

  return (
    <div className="card padded">
      <div className="hstack">
        <span className="dim">Temperature</span>
        <input
          type="range"
          min="0.05"
          max="3"
          step="0.05"
          value={T}
          onChange={(e) => setT(Number(e.target.value))}
          style={{ width: 240 }}
        />
        <span className="chip accent">T = {T.toFixed(2)}</span>
        <div style={{ marginLeft: 'auto' }}>
          <button onClick={() => setT(0.1)}>결정적</button>
          <button onClick={() => setT(0.7)} style={{ marginLeft: 6 }}>기본</button>
          <button onClick={() => setT(1.5)} style={{ marginLeft: 6 }}>창의적</button>
        </div>
      </div>

      <div style={{ marginTop: 22 }}>
        {vocab.map((w, i) => {
          const p = probs[i]
          const width = (p / max) * 100
          return (
            <div key={w} style={{ display: 'grid', gridTemplateColumns: '100px 1fr 70px', gap: 12, alignItems: 'center', margin: '6px 0' }}>
              <span className="mono" style={{ fontSize: 13 }}>{w}</span>
              <div style={{ height: 18, background: '#0a0a0a', borderRadius: 6, overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${width}%`,
                    height: '100%',
                    background: `linear-gradient(90deg, #00ffb0aa, #00ffb055)`,
                    transition: 'width 200ms ease',
                  }}
                />
              </div>
              <span className="mono dim" style={{ fontSize: 12, textAlign: 'right' }}>
                {(p * 100).toFixed(1)}%
              </span>
            </div>
          )
        })}
      </div>

      <div className="dim" style={{ fontSize: 12, marginTop: 14 }}>
        T&lt;1 → 뾰족 (top-1이 지배) · T=1 → 원본 확률 · T&gt;1 → 평탄 (희귀 단어도 가능성이 커짐)
      </div>
    </div>
  )
}
