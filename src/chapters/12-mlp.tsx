import { LabShortcut } from '../components/LabShortcut'
import { useState } from 'react'
import { AdvancedSection } from '../components/AdvancedSection'
import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterRef } from '../components/ChapterRef'
import { ChapterTerms } from '../components/ChapterTerms'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'
import { Term } from '../components/Term'

export function MlpChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="12 · LLM 파이프라인 ④"
        title="MLP / FFN: 이 토큰만 놓고 생각한다"
        lead="어텐션이 토큰끼리 정보를 모았다면, MLP는 그렇게 모인 정보를 토큰 하나씩 따로 가공합니다. 벡터를 넓게 펼쳤다가 다시 접는 단순한 계산인데, LLM 파라미터의 대부분이 여기 있습니다."
      />

      <LabShortcut anchor="mlp-why" label="직접 살펴보기" />

      <LearningObjectives items={[
        'MLP가 하는 일을 어텐션과 대비해 말한다: 어텐션은 토큰 사이에서 모으고, MLP는 토큰 하나를 놓고 가공한다.',
        '"펼치기 → 걸러내기 → 접기" 세 단계가 각각 무엇을 하는지 설명한다.',
        '한 층의 MLP 가중치는 모든 토큰이 함께 쓰지만, 계산은 토큰마다 따로 이뤄진다는 점을 설명한다.',
        'LLM 파라미터의 대부분이 왜 MLP에 있는지 행렬의 크기로 설명한다.',
        '(심화) Llama 계열이 쓰는 SwiGLU가 행렬 세 개짜리 구조라는 것을 안다.',
      ]} />

      <ChapterTerms ids={['neuron', 'activation-fn', 'weight', 'parameter', 'residual']} />

      <section id="mlp-why" className="section">
        <h2>어텐션이 모으고, MLP가 가공한다</h2>
        <p>
          트랜스포머 블록 하나는 두 부분으로 되어 있습니다. 앞 장의 어텐션은 각 토큰이 <b>다른 토큰의 정보를 가져오는</b> 단계였습니다.
          이 장의 MLP는 그렇게 정보가 섞인 벡터를 <b>토큰 하나씩 따로</b> 받아, 다음 층이 쓰기 좋은 형태로 바꾸는 단계입니다.
        </p>
        <p>
          회의에 비유하면 어텐션은 다른 사람의 말을 듣는 시간이고, MLP는 각자 자리로 돌아가 들은 내용을 정리하는 시간입니다.
          정리하는 동안에는 옆 사람과 이야기하지 않습니다. 앞 장의 예로 보면, 어텐션을 지난 "배" 벡터에는 앞 토큰들의 정보가 섞여 있고,
          MLP는 그 벡터 하나만 놓고 계산합니다.
        </p>
        <div className="callout">
          <b>이름이 두 개입니다.</b> MLP(Multi-Layer Perceptron)와 FFN(Feed-Forward Network)은 이 맥락에서 같은 것을 가리킵니다.
          <ChapterRef id="neuron" />에서 본 "층"을 두 겹 쌓은, 가장 기본적인 신경망입니다.
          MLP가 구체적으로 무엇을 계산하는지는 어텐션의 헤드처럼 사람이 깔끔하게 이름 붙이기 어렵고, 아직 연구 중인 주제입니다.
        </div>
      </section>

      <section id="mlp-structure" className="section">
        <h2>구조: 펼치기 → 걸러내기 → 접기</h2>
        <p>토큰 벡터 하나가 들어오면 세 단계를 거칩니다.</p>
        <ol style={{ color: 'var(--text-dim)', lineHeight: 1.9, paddingLeft: 20, maxWidth: 780 }}>
          <li>
            <b>펼치기.</b> 벡터에 큰 행렬을 곱해 숫자 개수를 몇 배로 늘립니다. Llama 3 8B는 4,096개를 14,336개로, 약 3.5배로 늘립니다.
            늘어난 칸 하나하나가 <ChapterRef id="neuron" />에서 본 <Term id="neuron">뉴런</Term> 하나이고, 각 칸의 값은 "입력에 이런 패턴이 있는가"에 대한 점수입니다.
          </li>
          <li>
            <b>걸러내기.</b> <Term id="activation-fn">활성화 함수</Term>가 점수가 낮은 칸은 0 가까이로 눌러 끄고, 높은 칸은 통과시킵니다.
            <ChapterRef id="neuron" />에서 본 대로, 이 단계가 없으면 펼쳤다 접어도 행렬 하나를 곱한 것과 다르지 않습니다.
          </li>
          <li>
            <b>접기.</b> 또 다른 큰 행렬을 곱해 원래 숫자 개수로 되돌립니다. 켜져 있던 칸들이 결과 벡터에 각자의 몫을 보탭니다.
          </li>
        </ol>
        <ExpandContractVisual />
        <p>
          넓게 펼치는 이유는 <b>확인할 수 있는 패턴의 수</b>를 늘리기 위해서입니다. 칸이 14,336개면 한 층에서 14,336가지 패턴을 따로 점검할 수 있습니다.
          그리고 MLP의 결과는 입력 벡터를 대체하지 않고 <b>입력에 더해집니다</b>. <ChapterRef id="transformer" />에서 본 <Term id="residual">잔차 연결</Term>입니다. 원래 정보는 남고, MLP가 계산한 것이 그 위에 얹힙니다.
        </p>
        <p>
          교과서의 기본형은 행렬이 두 개입니다(펼치기 하나, 접기 하나). Llama 계열은 펼치는 행렬을 두 개 두는 변형을 써서 모두 세 개이고,
          아래 심화에서 다룹니다.
        </p>
      </section>

      <section id="mlp-token-independence" className="section">
        <h2>가중치는 함께 쓰고, 계산은 따로 한다</h2>
        <p>
          MLP는 문장 안의 토큰 벡터를 <b>하나씩 따로</b> 통과시킵니다. 그런데 토큰마다 MLP가 따로 있는 것은 아닙니다.
          한 층에는 MLP가 하나뿐이고, 모든 토큰이 <b>같은 <Term id="weight">가중치</Term></b>를 지나갑니다.
          그래서 토큰 하나의 입력을 바꾸면 그 토큰의 출력만 바뀌고, 가중치를 조금 바꾸면 <b>모든 토큰의 출력이 함께</b> 바뀝니다.
          아래에서 두 경우를 직접 확인해 보세요.
        </p>
        <div className="callout" style={{ marginBottom: 12 }}>
          <b>먼저 예측해 보세요.</b> 아래에서 T2의 입력 x[0]만 움직이면 T1·T3의 출력 막대도 움직일까요?
          반대로 함께 쓰는 가중치에 Δw를 더하면 세 토큰 중 몇 개의 출력이 바뀔까요? 두 슬라이더를 차례로 움직여 확인하세요.
        </div>
        <MlpTokenIndependence />
        <details className="dim" style={{ fontSize: 13, marginTop: 12 }}>
          <summary style={{ cursor: 'pointer' }}>예측의 답 보기</summary>
          <p style={{ margin: '8px 0 0' }}>
            1. T2의 입력을 바꾸면 <b>T2 줄의 입력과 출력만</b> 바뀌고 T1 · T3은 그대로입니다. MLP는 토큰 벡터를 하나씩 따로 계산하기 때문입니다.
          </p>
          <p style={{ margin: '8px 0 0' }}>
            2. Δw를 조금만 움직여도 <b>세 토큰의 출력이 모두</b> 바뀝니다. 한 층의 MLP 가중치를 모든 토큰이 함께 쓰기 때문입니다.
            학습이 가중치를 한 번 고치면 그 층을 지나는 모든 토큰에 영향이 가는 이유도 이것입니다.
          </p>
          <p style={{ margin: '8px 0 0' }}>
            단, 실제 트랜스포머 블록에서는 MLP 앞의 어텐션이 이미 토큰 사이의 정보를 섞어 놓아서, T2의 MLP 입력에 T1의 정보가 담겨 있을 수 있습니다.
            MLP가 토큰마다 따로라는 것은 <b>토큰 사이에 새로 정보를 섞지 않는다</b>는 뜻이지, 문맥이 없다는 뜻이 아닙니다.
          </p>
        </details>
      </section>

      <section id="mlp-params" className="section">
        <h2>파라미터 대부분이 여기 있는 이유</h2>
        <p>
          행렬에 든 숫자의 개수는 <b>입력 숫자 개수 × 출력 숫자 개수</b>입니다. Llama 3 8B에서 펼치는 행렬 하나는
          4,096 × 14,336 ≈ <b>5,900만 개</b>입니다. MLP에는 이런 행렬이 세 개라 한 층에 약 <b>1억 7,600만 개</b>가 들어갑니다.
          같은 층의 어텐션 행렬들은 넓게 펼치지 않으므로 다 합쳐도 약 4,200만 개입니다. MLP가 4배쯤 큽니다.
        </p>
        <BlockParamBreakdown />
        <div className="callout">
          이 블록이 모델에 따라 32번에서 100번 넘게 쌓입니다. 임베딩 표까지 더해 모델 전체로 세면 Llama 3 8B의 <Term id="parameter">파라미터</Term> 약 80억 개 중
          약 56억 개, <b>70%</b>가 MLP입니다. 큰 모델일수록 이 비중이 커져 70B는 80%, 405B는 81%입니다. 위 실습에서 모델을 바꾸면 맨 아래 줄에서 확인할 수 있습니다.
        </div>
        <p>
          하드웨어로 보면 이렇습니다. 16비트로 저장하면 8B의 MLP 가중치는 약 <b>11 GB</b>입니다. <ChapterRef id="memory" />에서 토큰 하나를 만들 때마다
          모델 전체(약 16 GB)를 메모리에서 읽느라 약 4.8 ms가 걸린다고 했는데, 그중 <b>약 3.4 ms가 MLP 가중치를 읽는 시간</b>입니다.
          토큰 하나의 MLP는 큰 행렬 곱 세 번(<span className="mono">x @ W_gate</span>, <span className="mono">x @ W_up</span>, <span className="mono">h @ W_down</span>)이고,
          이 가중치를 <Term id="hbm">HBM</Term>에서 <ChapterRef id="matmul" />의 텐서 코어로 흘려보내며 곱합니다.
          가중치를 4비트로 줄이는 양자화(<ChapterRef id="precision" />)가 속도에 크게 드러나는 것도 대부분 이 부분 덕분입니다.
        </p>
      </section>

      <AdvancedSection
        id="mlp-swiglu"
        title="실제 구조: SwiGLU와 세 개의 행렬"
        summary="Llama 계열이 쓰는 변형. 펼치는 행렬을 둘로 나눠, 한쪽이 다른 쪽을 얼마나 통과시킬지 정합니다."
        prereq="위 '펼치기 → 걸러내기 → 접기'를 읽고 오면 무엇이 달라졌는지 바로 보입니다."
      >
        <section className="section">
          <p>
            원 트랜스포머 논문은 숫자 개수를 <b>d의 4배</b>로 펼치는 것이 기본형이었습니다. Llama 계열은 <b>SwiGLU</b>라는 변형을 쓰고,
            펼친 폭(intermediate size)도 모델마다 다르게 잡습니다. 두 구조를 나란히 놓으면 이렇습니다.
          </p>
          <pre>{`# 기본형 FFN: 행렬 두 개 (bias 있는 경우)
h = σ(x @ W1 + b1)   # [d]   → [k·d]  펼치기 (k는 모델마다 다름, 예전엔 4)
y = h @ W2 + b2      # [k·d] → [d]    접기

# Llama 계열의 SwiGLU: 행렬 세 개 (bias 없음)
gate = x @ W_gate    # [d]   → [k·d]  펼치기 ①
up   = x @ W_up      # [d]   → [k·d]  펼치기 ②
h    = SiLU(gate) * up               # 칸끼리 곱하기 (Gated Linear Unit)
y    = h @ W_down    # [k·d] → [d]    접기`}</pre>
          <SwiGluDiagram />
        </section>
      </AdvancedSection>

      <Quiz
        chapterId="mlp"
        questions={[
          {
            q: 'MLP(FFN)의 계산은 문장 안의 다른 토큰과 어떻게 상호작용하는가?',
            options: [
              '모든 토큰이 서로의 벡터를 참조해 가중합을 만든 뒤 함께 통과한다',
              '토큰마다 따로, 같은 가중치를 통과할 뿐 다른 토큰의 정보는 섞지 않는다',
              '자기보다 앞에 있는 토큰의 벡터만 참조해 그 값을 더한 뒤 통과한다',
              '토큰 위치마다 따로 학습해 둔 전용 가중치 행렬을 각자 통과한다',
            ],
            answer: 1,
            explain: '토큰 사이의 정보를 섞는 것은 어텐션의 몫입니다. MLP는 각 토큰 벡터를 따로 펼치고, 걸러내고, 접습니다.',
            review: { label: '가중치는 함께 쓰고, 계산은 따로 한다', href: 'mlp-token-independence' },
          },
          {
            q: '전체 파라미터에서 MLP가 가장 큰 비중을 차지하는 이유로 가장 알맞은 것은?',
            options: [
              '어텐션에는 학습되는 파라미터가 없고 MLP에만 가중치가 있어서',
              '벡터를 몇 배로 펼치는 큰 행렬이 여러 개(Llama 계열은 세 개) 있기 때문',
              'MLP는 토큰마다 가중치를 따로 두어 토큰 수만큼 행렬이 늘어나서',
              'MLP 가중치만 어텐션보다 더 많은 비트의 정밀도로 저장되어서',
            ],
            answer: 1,
            explain: '행렬의 크기는 입력 개수 × 출력 개수입니다. Llama 3 8B에서 MLP는 4,096 × 14,336짜리 행렬 세 개(약 1억 7,600만), 어텐션은 다 합쳐 약 4,200만입니다. 이 블록이 층 수만큼 쌓입니다.',
            review: { label: '파라미터 대부분이 여기 있는 이유', href: 'mlp-params' },
          },
          {
            q: '실제 트랜스포머 블록 안에서, MLP가 토큰마다 독립으로 적용된다면 앞 토큰 T1을 바꿔도 T2 위치의 MLP 출력은 그대로인가?',
            options: [
              '그렇다. MLP는 토큰마다 독립이므로 T1을 바꿔도 T2의 MLP 출력은 달라질 수 없다',
              '아니다. 같은 블록의 어텐션이 먼저 T1의 정보를 T2의 입력 벡터에 섞어 넣을 수 있다',
              '아니다. MLP의 W_down이 이웃 토큰의 은닉 벡터까지 함께 읽어 축소하기 때문이다',
              '그렇다. 어텐션과 MLP는 서로 다른 토큰을 나눠 맡아 서로의 결과를 쓰지 않는다',
            ],
            answer: 1,
            explain: 'MLP 층만 놓고 보면 T1을 바꿔도 T2의 출력은 그대로입니다. 하지만 실제 블록에서는 MLP 앞의 어텐션이 T1의 정보를 T2의 벡터에 섞어 둘 수 있어, T2의 MLP 입력 자체가 달라집니다. 독립이라는 말은 MLP가 토큰 사이에 정보를 새로 섞지 않는다는 뜻입니다.',
            review: { label: '가중치는 함께 쓰고, 계산은 따로 한다', href: 'mlp-token-independence' },
          },
        ]}
      />
    </>
  )
}

// 펼치기 → 걸러내기 → 접기를 칸 수로 보여 주는 정적 그림. 8칸 → 28칸은 Llama 3 8B의 실제 비율(약 3.5배)이다.
// 어느 칸이 꺼지는지는 설명용으로 정한 무늬다.
const EC_NARROW = 8
const EC_WIDE = 28
const EC_OFF = new Set([1, 2, 5, 7, 8, 11, 12, 13, 16, 18, 19, 22, 24, 25, 27])

function ExpandContractVisual() {
  const cell = (on: boolean, color: string, key: number) => (
    <span
      key={key}
      style={{
        width: 12, height: 18, borderRadius: 3, flex: '0 0 auto',
        background: on ? color : '#1d252b',
        border: `1px solid ${on ? color : '#1a4434'}`,
        opacity: on ? 0.85 : 1,
      }}
    />
  )
  const row = (label: string, note: string, cells: React.ReactNode) => (
    <div style={{ display: 'grid', gap: 4 }}>
      <div style={{ fontSize: 13 }}>
        <b>{label}</b> <span className="dim">{note}</span>
      </div>
      <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>{cells}</div>
    </div>
  )
  return (
    <div className="card padded" style={{ margin: '16px 0' }}>
      <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 4 }}>벡터의 폭이 어떻게 바뀌나</div>
      <div className="dim" style={{ fontSize: 13, marginBottom: 14 }}>
        칸 하나를 숫자 512개로 보면 Llama 3 8B의 실제 비율입니다. 어느 칸이 꺼지는지는 설명용으로 정한 무늬이고, 실제로는 입력마다 달라집니다.
      </div>
      <div style={{ display: 'grid', gap: 14 }}>
        {row('입력', '· 숫자 4,096개', Array.from({ length: EC_NARROW }, (_, i) => cell(true, '#b8b2fc', i)))}
        {row('① 펼치기', '· 14,336개. 칸마다 패턴 하나의 점수', Array.from({ length: EC_WIDE }, (_, i) => cell(true, '#00ffb0', i)))}
        {row('② 걸러내기', '· 점수가 낮은 칸은 꺼짐', Array.from({ length: EC_WIDE }, (_, i) => cell(!EC_OFF.has(i), '#00ffb0', i)))}
        {row('③ 접기', '· 다시 4,096개. 입력에 더해짐', Array.from({ length: EC_NARROW }, (_, i) => cell(true, '#f2af55', i)))}
      </div>
    </div>
  )
}

function MlpTokenIndependence() {
  // 3 토큰 × 4차원 입력 (초기 예시 값)
  const D_IN = 4
  const D_HID = 6
  const [tokens, setTokens] = useState<number[][]>([
    [0.8, -0.4, 0.2, 0.5],
    [-0.3, 0.9, -0.6, 0.1],
    [0.4, 0.1, 0.7, -0.5],
  ])
  const [selectedToken, setSelectedToken] = useState(1)
  const [selectedDim, setSelectedDim] = useState(0)
  // 공유 가중치 (교육용 미니 크기). SwiGLU 축소 모형: W_gate, W_up, W_down.
  const [wGate] = useState<number[][]>(() => makeMatrix(D_HID, D_IN, [
    [0.6, -0.2, 0.3, 0.1],
    [-0.1, 0.5, -0.3, 0.2],
    [0.2, 0.2, 0.4, -0.4],
    [-0.5, 0.3, 0.1, 0.3],
    [0.4, -0.1, -0.2, 0.5],
    [0.1, 0.3, 0.2, -0.2],
  ]))
  const [wUp] = useState<number[][]>(() => makeMatrix(D_HID, D_IN, [
    [0.3, 0.1, -0.2, 0.4],
    [0.2, -0.3, 0.5, -0.1],
    [-0.4, 0.2, 0.3, 0.2],
    [0.1, 0.4, -0.1, -0.3],
    [-0.2, 0.5, 0.2, 0.1],
    [0.3, -0.2, 0.4, 0.3],
  ]))
  const [wDown, setWDown] = useState<number[][]>(() => makeMatrix(D_IN, D_HID, [
    [0.3, -0.1, 0.4, 0.2, -0.2, 0.1],
    [0.1, 0.4, -0.2, 0.3, 0.5, -0.1],
    [-0.3, 0.2, 0.1, -0.4, 0.2, 0.3],
    [0.2, 0.3, -0.4, 0.1, 0.3, 0.2],
  ]))
  const [sharedWeightSlider, setSharedWeightSlider] = useState(0)

  // SwiGLU forward pass · 하나의 토큰
  function silu(z: number) { return z / (1 + Math.exp(-z)) }
  function matmul(mat: number[][], vec: number[]): number[] {
    return mat.map((row) => row.reduce((s, w, i) => s + w * vec[i], 0))
  }
  function forward(x: number[]): number[] {
    const gate = matmul(wGate, x)
    const up = matmul(wUp, x)
    const h = gate.map((g, i) => silu(g) * up[i])
    return matmul(wDown, h)
  }
  const outputs = tokens.map(forward)

  // 관찰 편의: 이전 출력 저장 대신, 각 토큰 out 표시
  function setTokenDim(t: number, d: number, v: number) {
    setTokens((prev) => prev.map((row, i) => i !== t ? row : row.map((x, j) => j === d ? v : x)))
  }
  // 공유 가중치를 한 슬라이더로 조절 (W_down의 모든 원소에 같은 값을 더한다)
  function applySharedWeightScale(scale: number) {
    setSharedWeightSlider(scale)
    setWDown(() => {
      const base = [
        [0.3, -0.1, 0.4, 0.2, -0.2, 0.1],
        [0.1, 0.4, -0.2, 0.3, 0.5, -0.1],
        [-0.3, 0.2, 0.1, -0.4, 0.2, 0.3],
        [0.2, 0.3, -0.4, 0.1, 0.3, 0.2],
      ]
      return base.map((row) => row.map((w) => w + scale))
    })
  }

  return (
    <div className="card padded">
      <div className="hstack" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>토큰별 독립 통과 · 공유 가중치</div>
          <div className="dim" style={{ fontSize: 13 }}>
            세 토큰이 각각 다른 색 줄로 <b>같은 작은 MLP</b>를 통과합니다. 입력 숫자 4개, 펼친 폭 6칸 (교육용 축소).
          </div>
        </div>
      </div>

      <div className="callout" style={{ fontSize: 12, marginBottom: 10 }}>
        <b>교육용 축소 모형입니다.</b> 실제 LLM은 입력 숫자 약 4,096개, 펼친 폭 약 14,336칸, 토큰 수백~수만 개입니다.
        아래 슬라이더는 <b>실제 MLP 계산</b>(심화에서 다루는 SwiGLU 구조)을 브라우저에서 그대로 실행합니다. 가중치와 크기만 손으로 정한 값입니다.
      </div>

      {/* 세 토큰 각각의 흐름 */}
      <div className="mlp-token-grid">
        {tokens.map((x, ti) => {
          const y = outputs[ti]
          const isSelected = selectedToken === ti
          const rowColor = ti === 0 ? '#00ffb0' : ti === 1 ? '#b8b2fc' : '#f2af55'
          return (
            <button
              key={ti}
              type="button"
              onClick={() => setSelectedToken(ti)}
              className={`mlp-token-row${isSelected ? ' selected' : ''}`}
              style={{ borderColor: isSelected ? rowColor : 'var(--border)', textAlign: 'left' }}
              aria-pressed={isSelected}
            >
              <span className="mono" style={{ color: rowColor, fontSize: 11, marginRight: 6 }}>T{ti + 1}</span>
              <MiniVector values={x} label="입력 x" color={rowColor} />
              <span className="mono mute" style={{ fontSize: 12, margin: '0 4px' }}>→ 같은 MLP →</span>
              <MiniVector values={y} label="출력 y" color={rowColor} />
            </button>
          )
        })}
      </div>

      <div className="grid-2" style={{ gap: 12, marginTop: 12 }}>
        <div className="card padded" style={{ padding: '10px 12px' }}>
          <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>
            선택된 토큰 T{selectedToken + 1}의 입력 숫자 하나만 바꿔 보세요
          </div>
          <div className="hstack" style={{ gap: 4, marginBottom: 6, flexWrap: 'wrap' }}>
            {tokens[selectedToken].map((_, d) => (
              <button
                key={d}
                onClick={() => setSelectedDim(d)}
                className={selectedDim === d ? 'primary' : ''}
                style={{ padding: '2px 8px', fontSize: 12 }}
              >
                x[{d}]
              </button>
            ))}
          </div>
          <div className="hstack">
            <span className="mono dim" style={{ fontSize: 11, width: 40 }}>x[{selectedDim}]</span>
            <input
              type="range"
              min={-1.5}
              max={1.5}
              step={0.05}
              value={tokens[selectedToken][selectedDim]}
              onChange={(e) => setTokenDim(selectedToken, selectedDim, Number(e.target.value))}
              style={{ flex: 1 }}
              aria-label={`토큰 ${selectedToken + 1} 차원 ${selectedDim}`}
            />
            <span className="mono" style={{ width: 50, fontSize: 12, textAlign: 'right' }}>
              {tokens[selectedToken][selectedDim].toFixed(2)}
            </span>
          </div>
          <div className="dim" style={{ fontSize: 11, marginTop: 6, lineHeight: 1.6 }}>
            슬라이더를 움직이며 T{selectedToken + 1} 줄과 다른 두 줄의 막대를 비교해 보세요. 위의 T1~T3 줄을 눌러 다른 토큰을 고를 수도 있습니다.
          </div>
        </div>

        <div className="card padded" style={{ padding: '10px 12px' }}>
          <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>함께 쓰는 가중치 바꾸기 (접는 행렬 전체에 같은 값을 더함)</div>
          <div className="hstack">
            <span className="mono dim" style={{ fontSize: 11, width: 40 }}>Δw</span>
            <input
              type="range"
              min={-0.4}
              max={0.4}
              step={0.02}
              value={sharedWeightSlider}
              onChange={(e) => applySharedWeightScale(Number(e.target.value))}
              style={{ flex: 1 }}
              aria-label="공유 가중치에 더할 값 Δw"
            />
            <span className="mono" style={{ width: 50, fontSize: 12, textAlign: 'right' }}>
              {sharedWeightSlider >= 0 ? '+' : ''}{sharedWeightSlider.toFixed(2)}
            </span>
          </div>
          <div className="dim" style={{ fontSize: 11, marginTop: 6, lineHeight: 1.6 }}>
            슬라이더를 움직이며 세 줄의 출력 막대를 함께 지켜보세요.
          </div>
        </div>
      </div>
    </div>
  )
}

function MiniVector({ values, label, color }: { values: number[]; label: string; color: string }) {
  const maxAbs = Math.max(0.5, ...values.map((v) => Math.abs(v)))
  return (
    <span className="mlp-mini-vec" title={label}>
      <span className="mono mute" style={{ fontSize: 11, marginRight: 4 }}>{label}</span>
      {values.map((v, i) => (
        <span
          key={i}
          className="mlp-mini-bar"
          style={{
            height: `${Math.min(16, Math.abs(v) / maxAbs * 16)}px`,
            background: v >= 0 ? color : color + '55',
            marginTop: v >= 0 ? `${16 - Math.min(16, Math.abs(v) / maxAbs * 16)}px` : '16px',
            borderTop: v < 0 ? `1px solid ${color}` : 'none',
          }}
          title={`x[${i}]=${v.toFixed(2)}`}
        />
      ))}
    </span>
  )
}

function makeMatrix(rows: number, _cols: number, initial: number[][]): number[][] {
  return Array.from({ length: rows }, (_, i) => [...(initial[i] ?? [])])
}

function SwiGluDiagram() {
  const W = 720
  const H = 340

  const boxW = 110
  const boxH = 44

  // positions (가로: x → W_gate/W_up → SiLU → ⊙ → W_down → y). 상자끼리 20px 이상 띄운다.
  const xIn = 20
  const xW = 170
  const xSilu = 305
  const xMul = 430
  const xDown = 520
  const xOut = 665

  const yGate = 80
  const yUp = 220
  const yMid = 150
  const yMul = 150

  return (
    <div className="card padded" style={{ marginTop: 16 }}>
      <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>SwiGLU: 값이 흐르는 길</div>
      <div className="dim" style={{ fontSize: 13, marginBottom: 12 }}>
        입력 x에 서로 다른 행렬 두 개를 곱해 <b>두 갈래</b>(gate, up)를 만들고, gate 쪽은 SiLU를 통과시킵니다. 두 갈래를 <b>칸끼리 곱해</b>(⊙) 하나로 합친 뒤,
        W_down으로 원래 숫자 개수로 <b>접습니다</b>.
      </div>

      <div className="hscroll-inner diagram-scroll">
        <svg role="img" aria-label="SwiGLU 흐름: x에 W_gate와 W_up을 곱해 두 갈래를 만들고, SiLU를 거친 gate와 up을 칸끼리 곱한 뒤 W_down으로 접음" viewBox={`0 0 ${W} ${H}`} style={{ minWidth: 600, width: '100%', maxWidth: 800 }}>
          <defs>
            <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M0,0 L10,5 L0,10 z" fill="#b6bfc4" />
            </marker>
          </defs>
  
          {/* input x */}
          <rect x={xIn} y={yMid - boxH / 2} width={boxW} height={boxH} rx={6} fill="#040907" stroke="#b8b2fc" />
          <text x={xIn + boxW / 2} y={yMid + 4} textAnchor="middle" fill="#bbaffd" fontSize="13" fontWeight="600">
            x
          </text>
          <text x={xIn + boxW / 2} y={yMid + 20} textAnchor="middle" fill="#b0b8bd" fontSize="10" fontFamily="ui-monospace">
            [d = 4096]
          </text>
  
          {/* split lines */}
          <line x1={xIn + boxW} y1={yMid} x2={xW - 5} y2={yGate} stroke="#b6bfc4" markerEnd="url(#arr)" />
          <line x1={xIn + boxW} y1={yMid} x2={xW - 5} y2={yUp} stroke="#b6bfc4" markerEnd="url(#arr)" />
  
          {/* W_gate */}
          <rect x={xW} y={yGate - boxH / 2} width={boxW} height={boxH} rx={6} fill="#050a08" stroke="#00ffb0" />
          <text x={xW + boxW / 2} y={yGate + 4} textAnchor="middle" fill="#00ffb0" fontSize="13" fontWeight="600">
            W_gate
          </text>
          <text x={xW + boxW / 2} y={yGate + 20} textAnchor="middle" fill="#b0b8bd" fontSize="10" fontFamily="ui-monospace">
            [d → 14336]
          </text>
  
          {/* W_up */}
          <rect x={xW} y={yUp - boxH / 2} width={boxW} height={boxH} rx={6} fill="#050a08" stroke="#00ffb0" />
          <text x={xW + boxW / 2} y={yUp + 4} textAnchor="middle" fill="#00ffb0" fontSize="13" fontWeight="600">
            W_up
          </text>
          <text x={xW + boxW / 2} y={yUp + 20} textAnchor="middle" fill="#b0b8bd" fontSize="10" fontFamily="ui-monospace">
            [d → 14336]
          </text>
  
          {/* SiLU */}
          <line x1={xW + boxW} y1={yGate} x2={xSilu - 5} y2={yGate} stroke="#b6bfc4" markerEnd="url(#arr)" />
          <rect x={xSilu} y={yGate - 18} width={60} height={36} rx={6} fill="#040907" stroke="#f2af55" />
          <text x={xSilu + 30} y={yGate + 5} textAnchor="middle" fill="#f2af55" fontSize="12" fontWeight="600">
            SiLU
          </text>
  
          {/* into multiplication */}
          <line x1={xSilu + 60} y1={yGate} x2={xMul - 16} y2={yMul - 12} stroke="#b6bfc4" markerEnd="url(#arr)" />
          <line x1={xW + boxW} y1={yUp} x2={xMul - 16} y2={yMul + 12} stroke="#b6bfc4" markerEnd="url(#arr)" />
  
          {/* multiplication ⊙ */}
          <circle cx={xMul} cy={yMul} r={18} fill="#040907" stroke="#ff9fa9" strokeWidth="2" />
          <text x={xMul} y={yMul + 6} textAnchor="middle" fill="#ff9fa9" fontSize="18" fontWeight="700">⊙</text>
          <text x={xMul} y={yMul + 40} textAnchor="middle" fill="#ff9fa9" fontSize="10" fontFamily="ui-monospace">
            칸끼리 곱
          </text>
  
          {/* h */}
          <line x1={xMul + 18} y1={yMul} x2={xDown - 5} y2={yMul} stroke="#b6bfc4" markerEnd="url(#arr)" />
          <text x={(xMul + 18 + xDown) / 2} y={yMul - 8} textAnchor="middle" fill="#b0b8bd" fontSize="10" fontFamily="ui-monospace">
            h [14336]
          </text>
  
          {/* W_down */}
          <rect x={xDown} y={yMid - boxH / 2} width={boxW} height={boxH} rx={6} fill="#050a08" stroke="#00ffb0" />
          <text x={xDown + boxW / 2} y={yMid + 4} textAnchor="middle" fill="#00ffb0" fontSize="13" fontWeight="600">
            W_down
          </text>
          <text x={xDown + boxW / 2} y={yMid + 20} textAnchor="middle" fill="#b0b8bd" fontSize="10" fontFamily="ui-monospace">
            [14336 → d]
          </text>
  
          {/* output y */}
          <line x1={xDown + boxW} y1={yMid} x2={xOut - 5} y2={yMid} stroke="#b6bfc4" markerEnd="url(#arr)" />
          <rect x={xOut} y={yMid - boxH / 2} width={38} height={boxH} rx={6} fill="#040907" stroke="#b8b2fc" />
          <text x={xOut + 19} y={yMid + 5} textAnchor="middle" fill="#bbaffd" fontSize="13" fontWeight="600">
            y
          </text>
  
          {/* Activation curve inset: W_up 오른쪽 아래, 다른 상자와 겹치지 않는 자리 */}
          <g transform={`translate(${xSilu}, ${H - 90})`}>
            <text x={0} y={-4} fill="#b0b8bd" fontSize="10" fontFamily="ui-monospace">SiLU: x · sigmoid(x)</text>
            <rect x={0} y={0} width={180} height={70} fill="#040907" stroke="#040907" rx={6} />
            <line x1={0} y1={50} x2={180} y2={50} stroke="#1b2429" />
            <line x1={90} y1={0} x2={90} y2={70} stroke="#1b2429" />
            <path
              d={Array.from({ length: 60 }, (_, i) => {
                const x = -4 + (i / 59) * 8
                const y = x / (1 + Math.exp(-x))
                const px = 90 + x * 20
                const py = 50 - y * 11 // y는 −0.28~3.93이라 틀(높이 70) 안에 들어오게 줄인다
                return `${i === 0 ? 'M' : 'L'}${px.toFixed(1)} ${py.toFixed(1)}`
              }).join(' ')}
              fill="none" stroke="#f2af55" strokeWidth="1.5"
            />
          </g>
        </svg>
      </div>

      <div className="dim" style={{ fontSize: 12, marginTop: 12, lineHeight: 1.8 }}>
        · <b>SiLU(gate)</b>가 칸마다 "얼마나 통과시킬지"를 정하는 문 역할을 하고, <b>up</b>이 실제로 건네줄 값입니다.<br />
        · 기본형은 행렬이 2개(W1, W2), SwiGLU는 3개(W_gate, W_up, W_down)입니다. 같은 파라미터 수를 유지하려면 펼친 폭을 4d의 2/3인 <b>약 2.7d</b>로 줄이는 것이 출발점이고(3 · d · 2.7d ≈ 2 · d · 4d), 모델마다 여기서 조정합니다. Llama 3 8B는 <b>약 3.5d</b>(4,096 → 14,336)로 잡았습니다.<br />
        · 그래서 Llama 3 8B의 MLP 한 층은 3 × 4,096 × 14,336 ≈ <b>1억 7,600만</b> 개이고, 이것이 32번 쌓입니다.
      </div>
    </div>
  )
}

function ParamBar({ label, pct, color, formula, count }: { label: string; pct: number; color: string; formula: string; count: number }) {
  return (
    <div style={{ marginTop: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
        <span style={{ fontSize: 13 }}>
          {label} <span className="mute mono" style={{ fontSize: 11 }}>({formula})</span>
        </span>
        <span className="mono" style={{ fontSize: 12, color }}>
          {count.toLocaleString()} · {pct.toFixed(2)}%
        </span>
      </div>
      <div style={{ height: 10, background: '#13202a', borderRadius: 6, overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: color, opacity: 0.7 }} />
      </div>
    </div>
  )
}

// Ref: Meta Llama 3 / 3.1 config.json — d, n_heads, n_kv_heads, head_dim, intermediate_size, num_hidden_layers. (405B는 Llama 3.1에서 나온 크기)
// 세 모델 모두 입력 임베딩 표와 출력 층을 따로 둔다(tie_word_embeddings = false). 그래서 표 두 개를 센다.
const LLAMA3_VOCAB = 128256
const MLP_MODELS = {
  'Llama 3 8B':   { d: 4096,  qHeads: 32,  kvHeads: 8, headDim: 128, intermediate: 14336, layers: 32 },
  'Llama 3 70B':  { d: 8192,  qHeads: 64,  kvHeads: 8, headDim: 128, intermediate: 28672, layers: 80 },
  'Llama 3.1 405B': { d: 16384, qHeads: 128, kvHeads: 8, headDim: 128, intermediate: 53248, layers: 126 },
} as const

function eok(n: number) {
  return `${(n / 1e8).toLocaleString('ko-KR', { maximumFractionDigits: 1 })}억`
}

function BlockParamBreakdown() {
  const [name, setName] = useState<keyof typeof MLP_MODELS>('Llama 3 8B')
  const cfg = MLP_MODELS[name]

  // GQA attention: Q_proj [d,d] + K_proj [d, kv_heads*head_dim] + V_proj [d, kv_heads*head_dim] + O_proj [d,d]
  const attnParams =
    cfg.d * cfg.d +
    cfg.d * (cfg.kvHeads * cfg.headDim) +
    cfg.d * (cfg.kvHeads * cfg.headDim) +
    cfg.d * cfg.d
  // SwiGLU MLP: 3 matrices d × intermediate
  const mlpParams = 3 * cfg.d * cfg.intermediate
  // RMSNorm: 2 vectors of size d (attention pre-norm + ffn pre-norm)
  const normParams = 2 * cfg.d
  const total = attnParams + mlpParams + normParams
  // 모델 전체: 블록 × 층 수 + 입력 임베딩 표 + 출력 층 + 마지막 정규화
  const modelTotal = cfg.layers * total + 2 * LLAMA3_VOCAB * cfg.d + cfg.d
  const modelMlpPct = ((cfg.layers * mlpParams) / modelTotal) * 100

  return (
    <div className="card padded">
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
        <div className="dim" style={{ fontSize: 13 }}>한 블록의 파라미터 분포 (모델 설정값으로 계산)</div>
        <div className="hstack" role="group" aria-label="모델 고르기">
          {(Object.keys(MLP_MODELS) as (keyof typeof MLP_MODELS)[]).map((m) => (
            <button key={m} className={name === m ? 'primary' : ''} aria-pressed={name === m} onClick={() => setName(m)}>{m}</button>
          ))}
        </div>
      </div>
      <div className="mono mute" style={{ fontSize: 11 }}>
        d={cfg.d} · Q 헤드 {cfg.qHeads}개 · K/V {cfg.kvHeads}벌 · 헤드 폭 {cfg.headDim} · 펼친 폭 {cfg.intermediate} · 층 {cfg.layers}개
      </div>
      <ParamBar
        label="어텐션 (Q·K·V·O, GQA)"
        pct={(attnParams / total) * 100}
        color="#b8b2fc"
        formula={`2d² + 2·d·(kv·h_d) = 2·${cfg.d}² + 2·${cfg.d}·${cfg.kvHeads * cfg.headDim}`}
        count={attnParams}
      />
      <ParamBar
        label="MLP (SwiGLU)"
        pct={(mlpParams / total) * 100}
        color="#00ffb0"
        formula={`3·d·intermediate = 3·${cfg.d}·${cfg.intermediate}`}
        count={mlpParams}
      />
      <ParamBar
        label="정규화 (RMSNorm) × 2"
        pct={(normParams / total) * 100}
        color="#f2af55"
        formula={`2·d = 2·${cfg.d}`}
        count={normParams}
      />
      <div className="mono" style={{ marginTop: 12, fontSize: 12 }}>
        <span className="dim">블록 하나 합계: </span>
        <b className="accent">{total.toLocaleString()}</b>
        <span className="dim">개</span>
      </div>
      <div style={{ marginTop: 10, fontSize: 13 }}>
        <span className="dim">모델 전체(블록 {cfg.layers}개 + 입력 표 · 출력 층): </span>
        <b className="mono">{eok(modelTotal)}</b>
        <span className="dim"> 개 중 MLP가 </span>
        <b className="accent mono">{modelMlpPct.toFixed(0)}%</b>
      </div>
    </div>
  )
}
