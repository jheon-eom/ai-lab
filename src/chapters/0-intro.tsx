import { ChapterHeader } from '../components/ChapterHeader'

export function IntroChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="00 · 시작"
        title="전자 하나가 왜 문장을 만들 수 있는가"
        lead="이 코스는 LLM이 사용자의 프롬프트에 답하는 과정을, 실리콘 위의 전자 스위칭에서 출발해 토큰이 튀어나올 때까지 한 층씩 쌓아 올려 이해합니다."
      />

      <section className="section">
        <div className="card padded">
          <div className="hstack" style={{ marginBottom: 14 }}>
            <span className="chip accent">core idea</span>
            <span className="mono dim" style={{ fontSize: 12 }}>hardware → math → model → token</span>
          </div>
          <p style={{ margin: 0 }}>
            LLM은 "언어를 이해하는 마법"이 아니라, <b className="accent">엄청난 양의 곱셈과 덧셈</b>입니다.
            그 곱셈과 덧셈은 결국 <b>트랜지스터의 on/off</b>로 실행됩니다. 이 코스는 그 다리를 놓습니다.
          </p>
        </div>
      </section>

      <section className="section">
        <h3>코스 지도</h3>
        <div className="grid-2">
          <Layer
            level="Layer 0"
            title="하드웨어"
            items={['트랜지스터 스위칭', '논리 게이트/가산기', 'CPU vs GPU 병렬성', '메모리 계층·대역폭', '행렬 곱과 텐서 코어', 'FP32/FP16/INT8 정밀도']}
          />
          <Layer
            level="Layer 1"
            title="신경망"
            items={['뉴런: y=σ(Wx+b)', '역전파(개요)', '트랜스포머 블록 구조']}
          />
          <Layer
            level="Layer 2"
            title="LLM 추론 파이프라인"
            items={['토크나이저 (BPE)', '임베딩 lookup', 'Self-Attention (Q·Kᵀ)', 'FFN 확대·축소', 'softmax + 샘플링', 'KV 캐시']}
          />
          <Layer
            level="Layer 3"
            title="통합"
            items={['프롬프트 한 개가 어떻게 GPU 사이클로 번역되는가', '왜 컨텍스트가 길수록 느린가', '왜 배치가 저렴한가']}
          />
        </div>
      </section>

      <section className="section">
        <h3>학습 방식</h3>
        <p>
          각 챕터에는 <b>직접 조작할 수 있는 데모</b>가 하나 이상 있습니다.
          숫자를 바꿔 보고, 벡터를 움직여 보고, softmax의 온도를 낮춰 보세요. 이해는 손끝에서 옵니다.
        </p>
        <div className="callout">
          왼쪽 사이드바 순서대로 진행하는 것을 권장합니다. 각 챕터는 이전 챕터의 개념을 전제로 합니다.
        </div>
      </section>
    </>
  )
}

function Layer({ level, title, items }: { level: string; title: string; items: string[] }) {
  return (
    <div className="card">
      <div className="mono dim" style={{ fontSize: 11, letterSpacing: '0.14em', textTransform: 'uppercase' }}>
        {level}
      </div>
      <div style={{ fontSize: 18, fontWeight: 600, marginTop: 4, marginBottom: 12 }}>{title}</div>
      <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--text-dim)', fontSize: 14, lineHeight: 1.9 }}>
        {items.map((it) => (
          <li key={it}>{it}</li>
        ))}
      </ul>
    </div>
  )
}
