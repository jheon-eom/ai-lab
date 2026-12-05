import { useState } from 'react'
import { AdvancedSection } from '../components/AdvancedSection'
import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterTerms } from '../components/ChapterTerms'
import { LabShortcut } from '../components/LabShortcut'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'
import { Term } from '../components/Term'
import { FlowDiagram } from '../viz/FlowDiagram'
import { WeightLab } from '../viz/WeightLab'

export function NeuronChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="07 · 신경망"
        title="뉴런 한 개: 곱하고, 더하고, 걸러낸다"
        lead="여기서부터는 하드웨어가 아니라 그 위에서 돌아가는 계산입니다. 뉴런 하나는 입력 숫자들에 가중치를 곱해 더하고, 그 합을 함수 하나에 통과시킵니다. 신경망은 이 작은 계산을 엄청나게 많이 쌓은 것입니다."
      />

      <LabShortcut anchor="weight-lab" label="가중치 실습으로 바로가기" />

      <LearningObjectives items={[
        '뉴런 하나의 계산을 세 단계(곱하기 → 더하기 → 걸러내기)로 설명하고, 식 y = σ(Wx + b)의 각 기호와 연결한다.',
        '같은 가중치에 입력을 바꾸는 것(추론)과, 가중치 자체를 바꾸는 것(학습)의 차이를 말한다.',
        '층 사이에 활성화 함수가 없으면 층을 쌓아도 소용이 없는 이유를 설명한다.',
        '뉴런 여러 개를 한 층으로 묶으면 그것이 곧 행렬 곱임을 이해한다.',
        '메모리 계층 장의 "가중치"와 이 장의 W가 같은 대상임을 안다.',
      ]} />

      <ChapterTerms ids={['neuron', 'weight', 'bias', 'activation-fn', 'activation']} />

      <section id="neuron-what" className="section">
        <h2>뉴런 하나가 하는 일</h2>
        <p>
          <Term id="neuron">뉴런</Term>은 숫자 몇 개를 받아 숫자 하나를 내놓는 작은 계산입니다. 이름은 뇌의 신경세포에서 빌렸지만, 하는 일은 산수 세 단계입니다.
        </p>
        <ol style={{ color: 'var(--text-dim)', lineHeight: 1.9, paddingLeft: 20, maxWidth: 780 }}>
          <li><b>곱하기.</b> 입력마다 정해진 숫자를 곱합니다. 이 숫자가 <Term id="weight">가중치</Term>입니다. 가중치가 크면 그 입력을 크게 반영하고, 0에 가까우면 거의 무시하고, 음수면 반대로 반영합니다.</li>
          <li><b>더하기.</b> 곱한 결과를 모두 더하고, 숫자 하나를 더 더합니다. 이 숫자가 <Term id="bias">편향</Term>입니다. 입력과 상관없이 합계를 올리거나 내리는 기본값입니다.</li>
          <li><b>걸러내기.</b> 합계를 <Term id="activation-fn">활성화 함수</Term>에 넣습니다. 가장 단순한 것(ReLU)은 "음수면 0, 양수면 그대로"입니다. 이렇게 나온 숫자가 뉴런의 출력입니다.</li>
        </ol>
        <p>
          "우산을 챙길까"를 정하는 뉴런을 만든다고 해 봅시다. 입력은 비 올 확률 0.8과 바람 세기 0.3입니다.
          비가 훨씬 중요하니 가중치는 2.0과 0.5로, 웬만하면 안 챙기도록 편향은 −1로 둡니다.
        </p>
        <pre>{`곱하기:   0.8 × 2.0 = 1.6
          0.3 × 0.5 = 0.15
더하기:   1.6 + 0.15 + (−1) = 0.75
걸러내기: 양수이므로 0.75 그대로 출력`}</pre>
        <p>
          이것을 한 줄로 쓴 것이 <span className="mono">y = σ(Wx + b)</span>입니다.
          <span className="mono"> x</span>는 입력들, <span className="mono">W</span>는 가중치들, <span className="mono">b</span>는 편향,
          <span className="mono"> σ</span>(시그마)는 활성화 함수, <span className="mono">y</span>는 출력입니다.
          실제 모델에서는 가중치와 편향을 사람이 정하지 않고 학습으로 찾습니다. 다음 장에서 다룹니다.
        </p>
      </section>

      <section id="neuron-demo" className="section">
        <h2>직접 계산해 보기 · 뉴런 한 개</h2>
        <p>
          입력과 가중치, 편향을 움직여 보세요. 가중치 하나를 음수로 바꾸면 그 입력이 커질 때 출력이 어떻게 됩니까?
        </p>
        <NeuronDemo />
      </section>

      <section id="weight-flow" className="section">
        <h2>문장에서 확률까지 · 가중치는 어디에 있나</h2>
        <p>
          LLM은 다음과 같은 여섯 단계를 거쳐 답을 만듭니다. <Term id="weight">가중치</Term>의 대부분은 사람 눈에 보이지 않는 04단계
          "여러 층의 계산" 안에 있고(03단계의 임베딩 표와 05단계의 출력층도 학습된 가중치입니다), 그 조합이 다음 토큰 후보의 점수와 확률을 정합니다.
          음향 믹서를 떠올리면 편합니다. 입력은 들어오는 신호, 가중치는 손잡이들의 배치, 확률은 마지막에 나오는 소리입니다.
          다만 실제 가중치에는 "보컬", "저음"처럼 사람이 알아볼 이름이 붙어 있지 않고, 음수도 얼마든지 있습니다.
        </p>
        <FlowDiagram />
      </section>

      <section id="weight-lab" className="section">
        <h2>입력과 가중치, 바꾸면 어떻게 될까요?</h2>
        <p>
          문장을 바꾸거나 가중치를 움직여 보세요. 다음 단어의 확률이 어떻게 달라지는지 확인할 수 있어요.
        </p>
        <div className="callout">
          <b>먼저 예측해 보세요.</b> 가중치는 그대로 두고 입력만 "고양이가"에서 "선수가"로 바꾸면, 1위 후보는 그대로일까요, 바뀔까요?
        </div>
        <WeightLab />
        <details className="dim" style={{ fontSize: 13, marginTop: 12 }}>
          <summary style={{ cursor: 'pointer' }}>예측의 답 보기</summary>
          <p style={{ margin: '8px 0 0' }}>
            1위가 "잤어요"(약 60%)에서 "달렸어요"(약 65%)로 바뀝니다. 가중치 숫자는 하나도 달라지지 않았는데도요.
            입력이 바뀌면 활성값이 새로 계산되고, 그 결과로 확률이 달라집니다.
          </p>
        </details>
      </section>

      <section id="neuron-nonlinear" className="section">
        <h2>왜 활성화 함수가 필요한가</h2>
        <p>
          세 번째 단계인 걸러내기를 빼면 어떻게 될까요. 곱하고 더하기만 하는 층은 몇 개를 쌓아도 <b>한 층과 같아집니다.</b>
          어떤 수에 2를 곱한 뒤 3을 곱하는 것은 처음부터 6을 곱하는 것과 같기 때문입니다.
          식으로는 <span className="mono">Wx + b</span>를 계속 겹쳐도 결국 <span className="mono">W'x + b'</span> 하나로 줄어듭니다.
        </p>
        <p>
          <Term id="activation-fn">활성화 함수</Term>는 그래프가 중간에 꺾이거나 휘는 함수입니다. 이것이 층 사이에 끼어 있어야 층을 쌓을수록
          더 복잡한 모양을 만들 수 있습니다. 이런 성질을 <b>비선형</b>이라고 부릅니다. LLM에서는 주로 <b>SiLU / GELU</b>라는 부드럽게 휘는 함수를 씁니다.
        </p>
        <ActivationCurves />
        <p>
          아래는 직선 하나로는 절대 나눌 수 없는 점들을 나누는 예입니다. 활성화 함수가 있는 층을 한 겹 더하면 나눌 수 있게 됩니다.
        </p>
        <XorDecisionBoundary />
        <div className="callout">
          <b>이름이 비슷한 두 가지.</b> <Term id="activation-fn">활성화 함수</Term>는 계산 규칙이고,
          <Term id="activation">활성값</Term>은 그 함수를 통과해 다음 층으로 넘어가는 결과 숫자입니다.
          가중치는 학습이 끝나면 고정되지만, 활성값은 입력이 들어올 때마다 새로 만들어집니다.
        </div>
      </section>

      <section id="neuron-layer" className="section">
        <h2>뉴런을 묶으면 층, 층은 행렬 곱</h2>
        <p>
          같은 입력을 받는 뉴런 여러 개를 나란히 놓은 것이 <b>층</b>입니다. 뉴런마다 가중치가 다르므로 같은 입력에서 서로 다른 것을 봅니다.
          뉴런 하나의 가중치를 한 줄로 적고, 그 줄들을 위아래로 쌓으면 표 하나가 됩니다. 이 표가 행렬 <span className="mono">W</span>입니다.
          그러면 층 전체의 계산이 <b>행렬 곱 한 번</b>이 됩니다. 한 줄로 쓰면 <span className="mono">h = σ(W @ x + b)</span>이고,
          <span className="mono"> @</span>는 행렬 곱입니다.
        </p>
        <NetworkDiagram />
        <p>
          행렬 곱 장에서 본 "곱하고 더하기"(MAC)가 바로 여기에 쓰입니다. 신경망이 GPU를 필요로 하는 이유도,
          메모리 계층 장에서 말한 "모델이 담고 있는 숫자들"의 정체도 이 <span className="mono">W</span>입니다.
        </p>
      </section>

      <AdvancedSection
        id="neuron-code"
        title="코드로 보는 층 · 실제 LLM의 MLP는 조금 다르다"
        summary="교과서 형태의 층을 코드로 옮기고, 최근 LLM이 쓰는 변형(SwiGLU)을 짧게 소개합니다."
        prereq="위 '층은 행렬 곱'을 읽고 오면 됩니다. 자세한 구조는 MLP 장에서 다룹니다."
      >
        <section className="section">
          <pre>{`# 일반적인 fully-connected layer (교과서 형태)
h = σ(W @ x + b)     # W: [out, in],  x: [in],  h: [out]

# 교과서에 자주 나오는 MLP: 확장 → 활성화 → 축소
h1 = σ(W1 @ x + b1)  # 확장 (in → k·in,  k는 모델별. 예전엔 4)
h2 = W2 @ h1 + b2    # 축소 (k·in → in)`}</pre>
          <div className="callout">
            <b>실제 LLM MLP는 조금 다릅니다.</b> Llama, Mistral, Qwen 같은 최근 오픈 LLM은 대체로 <b>bias 없는 SwiGLU</b>를 씁니다.
            입력에 두 확장 행렬(<span className="mono">W_gate</span>, <span className="mono">W_up</span>)을 각각 곱해, 한쪽은 SiLU를 통과시킨 뒤 다른 쪽과 원소별로 곱하고,
            <span className="mono"> W_down</span>으로 다시 축소하는 세 행렬 구조예요.
            <b> bias 파라미터는 아예 없습니다</b>(성능·안정성상 크게 중요하지 않아서 뺀 경우가 많습니다). 자세한 구조는 MLP 장에서 다룹니다.
          </div>
        </section>
      </AdvancedSection>

      <Quiz
        chapterId="neuron"
        questions={[
          {
            q: '뉴런 하나의 식 y = σ(Wx + b)에서 W와 b의 역할을 가장 정확하게 설명한 것은?',
            options: [
              'W는 층에 들어오는 입력값이고, b는 활성화 함수를 거친 뒤의 출력값이다',
              'W(가중치)는 각 입력을 얼마나 크게 반영할지, b(편향)는 합계에 더하는 기본값. 둘 다 학습으로 조정되는 파라미터',
              'W는 학습으로 정해지지만, b는 사람이 미리 정해 두는 고정 상수다',
              'W는 입력이 바뀔 때마다 새로 계산되는 값이고, b만 파일에 저장된다',
            ],
            answer: 1,
            explain: 'W는 입력마다 곱하는 가중치, b는 합계에 더해 뉴런이 켜지는 기준을 옮기는 편향입니다. 메모리 계층 장에서 "메모리에 사는 가중치"가 바로 이 W들이에요.',
            review: { label: '뉴런 하나가 하는 일', href: 'neuron-what' },
          },
          {
            q: '층을 여러 개 쌓기만 하고 사이에 비선형(σ)이 없으면?',
            options: [
              '층을 쌓은 만큼 표현력은 늘지만, 학습 속도가 느려진다',
              '결국 한 번 곱하고 더한 것(W\'x + b\')과 같아져 층 수의 의미가 없어진다',
              '계산은 되지만 출력이 항상 0과 1 사이로 눌려 버린다',
              '행렬 곱이 연달아 붙어 GPU에서 병렬로 계산할 수 없게 된다',
            ],
            answer: 1,
            explain: '곱하고 더하기를 여러 번 이어 붙여도 결과는 곱하고 더하기 한 번과 같습니다. ReLU/GELU/SiLU 같은 활성화 함수가 사이사이 있어야 층을 쌓는 의미가 생깁니다.',
            review: { label: '왜 활성화 함수가 필요한가', href: 'neuron-nonlinear' },
          },
          {
            q: '여러 개의 뉴런을 한 층으로 묶는다는 것은 실제 계산에서 무엇과 같은가?',
            options: [
              '뉴런을 하나씩 차례로 계산해야만 하는 순차 반복문',
              '입력 벡터에 행렬을 한 번 곱하는 것: h = σ(W @ x + b)',
              '입력과 가장 비슷한 뉴런 하나를 골라내는 표 조회',
              '뉴런들의 출력을 모두 더해 숫자 하나로 만드는 합산',
            ],
            answer: 1,
            explain: '한 층의 뉴런들은 같은 입력을 받고 가중치만 서로 다릅니다. 뉴런마다의 가중치를 한 줄씩 쌓으면 행렬 W가 되고, 층 전체가 행렬 곱 한 번이 됩니다. 그래서 GPU의 행렬 곱 회로가 이것을 그대로 처리합니다.',
            review: { label: '뉴런을 묶으면 층, 층은 행렬 곱', href: 'neuron-layer' },
          },
          {
            q: '사용자가 챗봇에 새 질문을 입력했습니다. 일반적인 추론 중에 무엇이 바뀔까요?',
            options: [
              '가중치가 질문에 맞게 조금씩 바뀌고, 활성값은 그대로 유지된다',
              '가중치는 그대로이고, 그 질문에 대한 활성값이 새로 계산된다',
              '가중치와 활성값이 함께 바뀌어, 다음 질문부터 답이 달라진다',
              '둘 다 바뀌지 않고, 저장해 둔 답 가운데 하나를 꺼내 온다',
            ],
            answer: 1,
            explain:
              '가중치는 학습이 끝난 뒤 파일에 저장되어 고정입니다. 새 질문이 들어오면 그 질문을 층에 흘려보내면서 활성값(중간 숫자들)이 새로 만들어질 뿐이에요. 대화 맥락이 바뀌는 것과 가중치가 바뀌는 것은 서로 다른 층위입니다.',
            review: { label: '입력 vs 가중치 실습', href: 'weight-lab' },
          },
          {
            q: '같은 입력이더라도 가중치가 다르면 결과 확률이 달라질 수 있을까요?',
            options: [
              '없다 · 확률은 입력만으로 정해지고, 가중치는 계산 속도에만 영향을 준다',
              '있다 · 입력을 조합하는 방식이 바뀌어 활성값과 확률이 함께 달라진다',
              '있다 · 다만 가중치가 아니라 샘플링의 무작위성이 달라질 때만 그렇다',
              '없다 · 가중치가 달라도 softmax가 확률을 다시 같은 값으로 맞춰 준다',
            ],
            answer: 1,
            explain:
              '가중치는 층에서 신호를 어떻게 섞고 전달할지를 정합니다. 조합 방식이 바뀌면 활성값이 달라지고, 그것이 다음 층·후보 점수·확률까지 이어져 결과가 달라져요. 학습이 하는 일이 바로 이 조작을 자동으로 반복하는 것입니다.',
            review: { label: '입력 vs 가중치 실습', href: 'weight-lab' },
          },
          {
            q: '"가중치 하나가 특정 지식 하나(예: 한국어 능력)를 전담한다"는 설명은 맞을까요?',
            options: [
              '맞다 · 학습이 끝나면 가중치마다 담당하는 기능의 이름이 정해진다',
              '틀리다 · 능력은 여러 층의 수많은 가중치가 함께 만들어 내는 결과다',
              '맞다 · 다만 단어 하나가 아니라 문법 규칙 하나를 가중치 하나가 맡는다',
              '틀리다 · 지식은 가중치가 아니라 추론 중의 활성값에만 저장된다',
            ],
            answer: 1,
            explain:
              '실제 가중치에는 사람이 이해하는 기능명이 하나씩 붙어 있지 않습니다. 특정 능력은 수많은 가중치의 조합에서 나오며, 값 하나만 바꿔서는 능력을 켜거나 끄기 어렵습니다. 음향 믹서의 손잡이 하나가 곡 전체의 성격을 결정하지 않는 것과 비슷해요.',
            review: { label: '문장에서 확률까지 흐름', href: 'weight-flow' },
          },
        ]}
      />
    </>
  )
}

type Act = 'ReLU' | 'GELU' | 'SiLU' | 'sigmoid' | 'tanh'

const ACT_INFO: Record<Act, string> = {
  ReLU: 'ReLU: 음수면 0, 양수면 그대로. 가장 단순한 활성화 함수입니다.',
  GELU: 'GELU: ReLU를 부드럽게 만든 함수입니다. 작은 음수를 0에 가깝게 조금 남깁니다. LLM에서 많이 씁니다.',
  SiLU: 'SiLU: GELU와 비슷하게 부드럽게 꺾입니다. Llama 같은 최근 LLM이 씁니다.',
  sigmoid: 'sigmoid: 어떤 값이든 0과 1 사이로 눌러 줍니다.',
  tanh: 'tanh: 어떤 값이든 −1과 1 사이로 눌러 줍니다.',
}

function NeuronDemo() {
  const [x, setX] = useState([0.5, -0.3, 0.8])
  // z starts positive (0.22), so ReLU visibly passes it through; w3 stays negative to show a negative weight.
  const [w, setW] = useState([0.8, 0.4, -0.2])
  const [b, setB] = useState(0.1)
  // Starts on ReLU because the text above explains ReLU ("negative → 0, positive unchanged").
  const [act, setAct] = useState<Act>('ReLU')

  const z = x[0] * w[0] + x[1] * w[1] + x[2] * w[2] + b
  const y = applyAct(act, z)

  return (
    <div className="card padded">
      <div className="hstack" style={{ gap: 30, alignItems: 'flex-start' }}>
        <div>
          <div className="dim mono" style={{ fontSize: 12, marginBottom: 8 }}>입력 x</div>
          {x.map((v, i) => (
            <Row
              key={i}
              label={`x${i + 1}`}
              val={v}
              onChange={(nv) => {
                const nx = [...x]
                nx[i] = nv
                setX(nx)
              }}
            />
          ))}
        </div>
        <div>
          <div className="dim mono" style={{ fontSize: 12, marginBottom: 8 }}>가중치 W</div>
          {w.map((v, i) => (
            <Row
              key={i}
              label={`w${i + 1}`}
              val={v}
              onChange={(nv) => {
                const nw = [...w]
                nw[i] = nv
                setW(nw)
              }}
            />
          ))}
          <Row label="b" val={b} onChange={setB} />
        </div>
        <div style={{ flex: 1 }}>
          <div className="dim mono" style={{ fontSize: 12, marginBottom: 8 }}>계산</div>
          <div className="mono" style={{ fontSize: 14, lineHeight: 1.9 }}>
            <div>
              z = {x[0].toFixed(2)}·{w[0].toFixed(2)} + {x[1].toFixed(2)}·{w[1].toFixed(2)} + {x[2].toFixed(2)}·{w[2].toFixed(2)} + {b.toFixed(2)}
            </div>
            <div className="accent" style={{ fontSize: 16 }}>z = {z.toFixed(4)}</div>
            <div style={{ marginTop: 12 }}>
              <span className="dim">활성화 함수: </span>
              {(['ReLU', 'GELU', 'SiLU', 'sigmoid', 'tanh'] as const).map((a) => (
                <button key={a} className={act === a ? 'primary' : ''} aria-pressed={act === a} onClick={() => setAct(a)} style={{ marginRight: 6 }}>
                  {a}
                </button>
              ))}
            </div>
            <div className="dim" aria-live="polite" style={{ fontSize: 13, marginTop: 6, fontFamily: 'inherit' }}>
              {ACT_INFO[act]}
            </div>
            <div className="accent" style={{ fontSize: 18, marginTop: 10 }}>
              y = σ(z) = {y.toFixed(4)}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function Row({ label, val, onChange }: { label: string; val: number; onChange: (v: number) => void }) {
  return (
    <div className="hstack" style={{ marginBottom: 6 }}>
      <span className="mono dim" style={{ width: 24, fontSize: 12 }}>{label}</span>
      <input aria-label={`${label} 값`}
        type="range"
        min="-1"
        max="1"
        step="0.05"
        value={val}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ width: 140 }}
      />
      <span className="mono" style={{ width: 50, fontSize: 12 }}>{val.toFixed(2)}</span>
    </div>
  )
}

function applyAct(a: string, z: number): number {
  if (a === 'ReLU') return Math.max(0, z)
  if (a === 'sigmoid') return 1 / (1 + Math.exp(-z))
  if (a === 'tanh') return Math.tanh(z)
  if (a === 'SiLU') return z / (1 + Math.exp(-z)) // z · sigmoid(z)
  // GELU approx
  return 0.5 * z * (1 + Math.tanh(Math.sqrt(2 / Math.PI) * (z + 0.044715 * z ** 3)))
}

function NetworkDiagram() {
  const [highlight, setHighlight] = useState<{ layer: number; node: number } | null>(null)
  const layers = [4, 6, 6, 3] // input, hidden, hidden, output
  const W = 640
  const H = 260
  const colX = (li: number) => 60 + li * ((W - 120) / (layers.length - 1))
  const nodeY = (li: number, i: number) => {
    const n = layers[li]
    const spacing = (H - 40) / (n + 1)
    return 20 + spacing * (i + 1)
  }

  const layerLabels = ['input\n[in=4]', 'W1·x+b1\n→σ\n[k·in=6]', 'W2·h1+b2\n→σ\n[6]', 'W3·h2+b3\n[out=3]']

  return (
    <div className="card padded">
      <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>여러 층 = 여러 행렬 곱</div>
      <div className="dim" style={{ fontSize: 13, marginBottom: 12 }}>
        각 층은 <b>완전 연결(fully-connected)</b>. 한 층의 모든 뉴런이 다음 층 모든 뉴런과 연결되고,
        그 가중치의 집합이 하나의 행렬 W가 됩니다. 노드에 마우스를 올려 연결을 확인해 보세요.
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', maxWidth: 780 }}>
        {/* connections */}
        {layers.slice(0, -1).map((n, li) =>
          Array.from({ length: n }, (_, i) =>
            Array.from({ length: layers[li + 1] }, (_, j) => {
              const hot =
                highlight &&
                ((highlight.layer === li && highlight.node === i) ||
                  (highlight.layer === li + 1 && highlight.node === j))
              return (
                <line
                  key={`${li}-${i}-${j}`}
                  x1={colX(li)} y1={nodeY(li, i)}
                  x2={colX(li + 1)} y2={nodeY(li + 1, j)}
                  stroke={hot ? '#00ffb0' : '#1b2429'}
                  strokeWidth={hot ? 1.4 : 0.7}
                  opacity={hot ? 0.9 : 0.6}
                />
              )
            }),
          ),
        )}

        {/* nodes */}
        {layers.map((n, li) =>
          Array.from({ length: n }, (_, i) => {
            const isHot = highlight?.layer === li && highlight?.node === i
            const isInput = li === 0
            const isOutput = li === layers.length - 1
            const color = isInput ? '#b8b2fc' : isOutput ? '#f2af55' : '#00ffb0'
            return (
              <g key={`n-${li}-${i}`}>
                <circle
                  cx={colX(li)} cy={nodeY(li, i)}
                  r={isHot ? 9 : 7}
                  fill={isHot ? color : '#13202a'}
                  stroke={color}
                  strokeWidth={2}
                  style={{ cursor: 'pointer' }}
                  onMouseEnter={() => setHighlight({ layer: li, node: i })}
                  onMouseLeave={() => setHighlight(null)}
                />
              </g>
            )
          }),
        )}

        {/* labels */}
        {layers.map((_, li) => (
          <text key={`lb-${li}`} x={colX(li)} y={H - 6} fill="#b0b8bd" fontSize="10" textAnchor="middle" fontFamily="ui-monospace">
            {layerLabels[li].split('\n').map((line, k) => (
              <tspan key={k} x={colX(li)} dy={k === 0 ? 0 : 11}>{line}</tspan>
            ))}
          </text>
        ))}
      </svg>

      <div className="hstack" style={{ marginTop: 8 }}>
        <span className="chip" style={{ color: '#b8b2fc', borderColor: '#b8b2fc55' }}>입력 x</span>
        <span className="chip" style={{ color: '#00ffb0', borderColor: '#00ffb055' }}>은닉 h</span>
        <span className="chip" style={{ color: '#f2af55', borderColor: '#f2af5555' }}>출력 y</span>
      </div>

      <div className="mono dim" style={{ fontSize: 12, marginTop: 14 }}>
        <div>h1 = σ(<span style={{ color: '#00ffb0' }}>W1</span> · x + b1)  · W1 크기 [6 × 4]</div>
        <div>h2 = σ(<span style={{ color: '#00ffb0' }}>W2</span> · h1 + b2) · W2 크기 [6 × 6]</div>
        <div>y  =   <span style={{ color: '#00ffb0' }}>W3</span> · h2 + b3   · W3 크기 [3 × 6]</div>
        <div style={{ marginTop: 6, color: 'var(--text-mute)' }}>
          → 총 <b className="accent">4·6 + 6·6 + 6·3 = 78</b>개 가중치. LLM은 이 숫자가 층당 <b>수천만~수억</b>이 되는 거예요.
        </div>
      </div>
    </div>
  )
}

function XorDecisionBoundary() {
  const [useActivation, setUseActivation] = useState(true)
  const sigmoid = (z: number) => 1 / (1 + Math.exp(-z))
  const relu = (z: number) => Math.max(0, z)

  // XOR 정답: 대각선 두 점끼리 한 클래스
  const pts = [
    { x1: 0, x2: 0, cls: 0 },
    { x1: 1, x2: 1, cls: 0 },
    { x1: 0, x2: 1, cls: 1 },
    { x1: 1, x2: 0, cls: 1 },
  ]

  // 뉴런 한 개: y = σ(w1·x1 + w2·x2 + b). 사전 구성된 값.
  // 직선 하나로는 XOR 4점 중 최대 3점까지만 맞는다 — 여기서는 경계 x1 + x2 = 0.5 (OR 모양)라 (1,1)만 틀린다.
  function linearPredict(x1: number, x2: number): number {
    return sigmoid(6 * (x1 + x2) - 3)
  }

  // 2-은닉 유닛 MLP · 사전 구성된 가중치. 활성화 유무로 표현력 차이를 확인.
  function mlpPredict(x1: number, x2: number, act: boolean): number {
    const z1 = x1 + x2 - 0.5
    const z2 = x1 + x2 - 1.5
    const h1 = act ? relu(z1) : z1
    const h2 = act ? relu(z2) : z2
    return sigmoid(6 * (h1 - 3 * h2) - 1.5)
  }

  const N = 32
  const cellW = 260 / N
  function cellFill(p: number) {
    // 0 → 파랑, 1 → 오렌지 (색맹 안전 · 라벨과 함께 사용)
    const t = Math.max(0, Math.min(1, p))
    const r = Math.round(30 + t * (255 - 30))
    const g = Math.round(60 + (1 - Math.abs(0.5 - t) * 2) * 40)
    const b = Math.round(200 - t * 180)
    return `rgb(${r},${g},${b})`
  }

  function renderPanel(title: string, predictFn: (a: number, b: number) => number, note: string) {
    // 정확도 계산
    let correct = 0
    for (const p of pts) {
      const y = predictFn(p.x1, p.x2)
      const cls = y >= 0.5 ? 1 : 0
      if (cls === p.cls) correct++
    }
    return (
      <div className="card padded" style={{ minWidth: 0 }}>
        <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 6, flexWrap: 'wrap', gap: 6 }}>
          <div style={{ fontSize: 13, fontWeight: 600 }}>{title}</div>
          <span className="chip" style={{ borderColor: correct === 4 ? 'var(--accent-dim)' : correct >= 3 ? '#f2af5555' : '#ff9fa955', color: correct === 4 ? 'var(--accent)' : correct >= 3 ? 'var(--warn)' : 'var(--danger)' }}>
            정답 {correct} / 4
          </span>
        </div>
        <svg viewBox="0 0 280 280" width="100%" style={{ maxWidth: 320, display: 'block', border: '1px solid var(--border)', borderRadius: 6 }}>
          {/* 결정 영역 히트맵 */}
          {Array.from({ length: N }, (_, iy) =>
            Array.from({ length: N }, (_, ix) => {
              const x1 = ix / (N - 1)
              const x2 = 1 - iy / (N - 1)
              const p = predictFn(x1, x2)
              return (
                <rect
                  key={`${ix}-${iy}`}
                  x={10 + ix * cellW}
                  y={10 + iy * cellW}
                  width={cellW + 0.5}
                  height={cellW + 0.5}
                  fill={cellFill(p)}
                  opacity={0.55}
                />
              )
            }),
          )}
          {/* 0.5 결정 경계 (approx by contour marching not implemented — 그리드 셀로 표현됨) */}
          {/* 축 */}
          <line x1={10} y1={270} x2={270} y2={270} stroke="#1a4434" />
          <line x1={10} y1={10} x2={10} y2={270} stroke="#1a4434" />
          <text x={140} y={278} fill="#b0b8bd" fontSize="9" textAnchor="middle" fontFamily="ui-monospace">x₁</text>
          <text x={6} y={140} fill="#b0b8bd" fontSize="9" textAnchor="end" fontFamily="ui-monospace">x₂</text>
          {/* XOR 4점 */}
          {pts.map((p, i) => {
            const cx = 10 + p.x1 * 260
            const cy = 10 + (1 - p.x2) * 260
            const y = predictFn(p.x1, p.x2)
            const pred = y >= 0.5 ? 1 : 0
            const correct = pred === p.cls
            return (
              <g key={i}>
                <circle cx={cx} cy={cy} r={10} fill={p.cls === 1 ? '#f2af55' : '#88c1fe'} stroke="#000" strokeWidth={1} />
                <text x={cx} y={cy + 3} fontSize="10" textAnchor="middle" fill="#000" fontFamily="ui-monospace">
                  {p.cls}
                </text>
                {!correct && (
                  <circle cx={cx} cy={cy} r={14} fill="none" stroke="#ff9fa9" strokeWidth={2} strokeDasharray="3 3" />
                )}
              </g>
            )
          })}
        </svg>
        <div className="dim" style={{ fontSize: 11, marginTop: 6 }}>
          {note}
        </div>
      </div>
    )
  }

  return (
    <div className="card padded" style={{ marginTop: 12 }}>
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>결정 경계 — 선형 vs 비선형</div>
          <div className="dim" style={{ fontSize: 13 }}>
            같은 XOR 4점을 두 모형이 어떻게 나누는지 나란히 보세요. 파랑=클래스 0, 오렌지=클래스 1.
            <b> 먼저 예측해 보세요.</b> 직선 하나로 네 점 중 몇 개까지 맞힐 수 있을까요?
          </div>
        </div>
        <label className="hstack" style={{ gap: 6, fontSize: 12 }}>
          <input
            type="checkbox"
            checked={useActivation}
            onChange={(e) => setUseActivation(e.target.checked)}
            aria-label="MLP에 ReLU 활성화 사용"
          />
          MLP에 ReLU 활성화 사용
        </label>
      </div>

      <div className="callout" style={{ fontSize: 12, marginBottom: 10 }}>
        <b>사전 구성된 가중치입니다.</b> 두 모형의 가중치는 학습으로 찾은 것이 아니라 <b>손으로 정한 값</b>이에요.
        무작위 초기화로 XOR을 한 번에 푸는 것처럼 보이지 않게 하기 위해서 최적화 애니메이션은 제공하지 않습니다.
      </div>

      <div className="grid-2" style={{ gap: 12 }}>
        {renderPanel(
          '① 뉴런 한 개 · σ(Wx + b)',
          linearPredict,
          'σ는 단조 함수라 σ(z) ≥ 0.5는 z ≥ 0과 같습니다. 그래서 경계는 Wx + b = 0, 곧 직선 그대로예요. 어떤 직선을 골라도 네 점 중 최대 3점까지만 맞습니다(여기서는 (1,1)이 틀림).',
        )}
        {renderPanel(
          useActivation ? '② 2-은닉 MLP · ReLU 활성화 ON' : '② 2-은닉 MLP · 활성화 OFF (= 다시 선형)',
          (a, b) => mlpPredict(a, b, useActivation),
          useActivation
            ? 'ReLU가 층을 진짜 두 층으로 만들어 꺾인 경계(두 직선 사이의 띠)를 그립니다. 4점 모두 분리 가능.'
            : '활성화가 없으면 두 선형층의 합성이 다시 선형입니다. 결국 직선 경계 하나 → ①과 마찬가지로 최대 3점(여기서는 (0,0)이 틀림).',
        )}
      </div>

      <div className="dim" style={{ fontSize: 12, marginTop: 10, lineHeight: 1.7 }}>
        <b>확인 문제.</b> 선을 여러 번 변환해도 이 네 점을 왜 분리하지 못하는가? →
        선형 함수 여러 개의 합성은 다시 <b>하나의 선형 함수</b>이기 때문. 그래서 ①과 활성화를 끈 ②는 직선의 위치만 다를 뿐 둘 다 3 / 4에서 멈춥니다.
        두 개의 판단을 <b>비선형 유닛</b>이 합쳐야 꺾이는 경계가 만들어져 4 / 4가 됩니다.
      </div>
    </div>
  )
}

function ActivationCurves() {
  const W = 480
  const H = 200
  const xs = Array.from({ length: 200 }, (_, i) => -4 + (i / 199) * 8)
  const curves = [
    { name: 'ReLU', color: '#00ffb0', fn: (z: number) => Math.max(0, z) },
    { name: 'GELU', color: '#b8b2fc', fn: (z: number) => applyAct('GELU', z) },
    { name: 'SiLU', color: '#88c1fe', fn: (z: number) => applyAct('SiLU', z) },
    { name: 'sigmoid', color: '#f2af55', fn: (z: number) => 1 / (1 + Math.exp(-z)) },
    { name: 'tanh', color: '#ff9fa9', fn: (z: number) => Math.tanh(z) },
  ]
  const toX = (x: number) => 30 + ((x + 4) / 8) * (W - 40)
  const toY = (y: number) => H / 2 - y * 40

  return (
    <div className="card">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', maxWidth: 640 }}>
        <line x1={30} y1={H / 2} x2={W - 10} y2={H / 2} stroke="#1b2429" />
        <line x1={toX(0)} y1={10} x2={toX(0)} y2={H - 10} stroke="#1b2429" />
        {curves.map((c) => (
          <polyline
            key={c.name}
            fill="none"
            stroke={c.color}
            strokeWidth={2}
            points={xs.map((x) => `${toX(x)},${toY(c.fn(x))}`).join(' ')}
          />
        ))}
      </svg>
      <div className="hstack" style={{ padding: '6px 12px' }}>
        {curves.map((c) => (
          <span key={c.name} className="chip" style={{ color: c.color, borderColor: c.color + '55' }}>
            {c.name}
          </span>
        ))}
      </div>
    </div>
  )
}
