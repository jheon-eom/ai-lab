import { useMemo, useState } from 'react'
import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterTerms } from '../components/ChapterTerms'
import { LabShortcut } from '../components/LabShortcut'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'
import { Term } from '../components/Term'
import { TrainingVsInferenceLab } from '../viz/TrainingVsInferenceLab'

export function TrainingChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="07b · 신경망"
        title="학습: 손실 · 기울기 · 경사하강"
        lead="추론(inference)은 가중치를 그대로 쓰는 계산이지만, 학습(training)은 그 가중치를 바꿔가는 과정입니다. LLM은 '다음 토큰 맞히기'를 손실로 정의해 수십조 번의 경사하강을 겪습니다."
      />

      <LearningObjectives items={[
        '학습과 추론의 메모리 부담이 왜 큰 차이를 내는지 (기울기·optimizer state) 설명한다.',
        '연쇄 법칙으로 손실이 뒤로 흘러 각 가중치의 gradient가 되는 흐름을 손으로 따라간다.',
        'LLM 학습의 손실이 "다음 토큰의 −log 확률"이라는 걸 이해하고, teacher forcing + causal mask가 왜 필수인지 안다.',
        '사전학습·지시튜닝·선호정렬의 데이터·손실·산출물 차이를 구분한다.',
      ]} />

      <ChapterTerms ids={['loss', 'gradient', 'lr', 'backprop', 'training', 'inference']} />

      <LabShortcut anchor="training-vs-inference" label="학습 vs 추론 실습으로 바로가기" />

      <section id="training-vs-inference" className="section">
        <h3>학습 vs 추론 — 무엇이 다른가</h3>
        <p>
          같은 모형·같은 입력으로 <b>추론</b>과 <b>학습</b>이 각각 무엇을 바꾸는지 나란히 확인해 보세요.
          왼쪽 패널은 입력만 바꿉니다(가중치는 그대로). 오른쪽 패널은 정답 토큰을 지정해 1 스텝을 밀면
          가중치가 옮겨지고, 결과적으로 정답 확률이 오르며 다른 확률이 내려갑니다.
        </p>
        <TrainingVsInferenceLab />

        <div className="grid-2" style={{ marginTop: 24 }}>
          <div className="card">
            <div className="chip" style={{ marginBottom: 8 }}>학습 (train)</div>
            <ul className="dim" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
              <li>forward → <b>손실 계산</b> → backward(기울기) → <b>가중치 업데이트</b></li>
              <li>backward를 위해 <b>활성값을 저장</b> (activation 메모리 큼)</li>
              <li>Optimizer state(Adam은 파라미터당 2개 float 추가) 필요 → 모델 크기의 <b>3~4배</b> 메모리</li>
              <li>배치·시퀀스 길이·데이터 셔플이 결과에 영향</li>
            </ul>
          </div>
          <div className="card">
            <div className="chip accent" style={{ marginBottom: 8 }}>추론 (inference)</div>
            <ul className="dim" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
              <li>forward만. 가중치는 <b>고정</b>·읽기 전용</li>
              <li>활성값은 다음 층으로 흘러가면 <b>버려짐</b> (KV 캐시만 유지)</li>
              <li>Optimizer state 불필요 → 메모리는 weight + KV + 활성값</li>
              <li>같은 입력·같은 배치에 대해 결정적 (마지막 sampling만 랜덤)</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="section">
        <h3>손실 → 기울기 → 경사하강 (수치 데모)</h3>
        <p>
          가장 단순한 예: <span className="mono">f(w) = (w - 3)²</span>. 여기서 f는 <Term id="loss">손실</Term>이고, 최솟값은 w=3.
          임의의 시작점에서 <Term id="gradient">기울기</Term> <span className="mono">df/dw = 2(w-3)</span>을
          따라 조금씩 내려가는 걸 <b>경사하강</b>이라 합니다. <Term id="lr">학습률</Term>이 너무 크면 발산, 너무 작으면 느립니다.
        </p>
        <SGDDemo />
      </section>

      <section className="section">
        <h3>연쇄 법칙과 역전파 — 아주 작은 신경망</h3>
        <p>
          여러 층을 통과한 뒤의 손실을 각 가중치로 미분하려면 <b>연쇄 법칙</b>을 씁니다.
          한 층씩 손실→입력 방향으로 기울기를 <b>거꾸로 전파</b>하며 각 가중치의 gradient를 얻어요. 이걸 <b>역전파(backpropagation)</b>라 합니다.
        </p>
        <BackpropTiny />
      </section>

      <section className="section">
        <h3>LLM의 손실: 다음 토큰 맞히기 · Cross-Entropy</h3>
        <p>
          LLM은 문장 <span className="mono">[x₁, x₂, ..., xₙ]</span>에 대해 <b>x_{'{t+1}'}을 x_{'{≤t}'}로부터 예측</b>합니다.
          입력을 <b>한 칸 shift한 것이 target</b>이고, 모든 위치에서 동시에 손실을 잡습니다 (teacher forcing).
          각 위치의 손실은 정답 토큰에 준 확률의 <b>−log</b>입니다.
        </p>
        <NextTokenLoss />
        <div className="callout">
          <b>Teacher forcing</b>: 학습 중에는 매 위치의 입력으로 모델이 방금 뽑은 토큰이 아니라 <b>데이터셋의 정답 토큰</b>을 씁니다.
          이렇게 하면 causal mask 아래에서 모든 위치의 손실을 <b>한 번의 forward로 병렬 계산</b>할 수 있어 한 스텝이 훨씬 저렴해집니다.
          각 위치의 손실에 대한 기울기는 <b>정상적으로 역전파</b>되어 그 위치까지의 모든 가중치를 업데이트합니다 — 뒤로 전파가 없다는 뜻이 아니에요.
          다만 학습 때는 <b>이전 예측 오류가 뒤 입력에 누적</b>되지 않지만 실제 추론에서는 누적되므로 학습·추론 분포 차이(<b>exposure bias</b>)가 생깁니다.
        </div>
        <div className="callout warn">
          <b>SFT/RLHF는 exposure bias 해소용이 아닙니다.</b>
          <ul style={{ margin: '6px 0 0', paddingLeft: 18, lineHeight: 1.75 }}>
            <li><b>Instruction tuning (SFT)</b>: 사람이 만든 (지시, 답변) 쌍으로 <b>다음 토큰 예측을 계속</b>하되, 손실을 <b>답변 부분에만</b> 걸어 <b>지시를 따르는 습관과 채팅 형식</b>을 학습시킵니다. 여전히 teacher forcing 방식으로 훈련합니다.</li>
            <li><b>RLHF / DPO</b>: (좋은 답, 나쁜 답) 비교 데이터로 <b>사람 선호에 가까운 응답을 더 자주 만들도록 정렬</b>합니다. 안전성·유용성·톤 같은 사람 판단을 반영하는 것이 목적이고, exposure bias 해소는 부수적 효과에 가깝습니다.</li>
            <li>노출 편향 자체를 완화하려는 별도 기법(scheduled sampling, minimum-risk training 등)은 존재하지만, 최근 오픈 LLM 학습 파이프라인의 SFT/RLHF와는 목적이 다릅니다.</li>
          </ul>
        </div>
      </section>

      <section className="section">
        <h3>Causal mask는 왜 학습에 필수인가</h3>
        <p>
          teacher forcing으로 전 위치를 동시에 학습하는데, 만약 attention이 <b>미래 토큰까지 본다면</b> 모델이
          "다음 토큰이 뭔지 살짝 보고" 답을 맞히게 됩니다. 그러면 학습은 손쉽게 낮은 손실을 내고 <b>추론 시에는 완전히 무너져요</b>.
          그래서 학습·추론 모두에서 <b>causal mask</b>로 위치 <span className="mono">i</span>는 위치 <span className="mono">≤ i</span>만 보게 합니다.
        </p>
      </section>

      <section className="section">
        <h3>학습 데이터 — 모델이 읽은 원본</h3>
        <p>
          다음 토큰 맞히기의 정답표는 <b>사람이 이미 써 놓은 텍스트</b>에서 옵니다.
          학습 파이프라인에 흘려보내는 이 방대한 텍스트 뭉치를 <b>학습 데이터(training corpus)</b>라 부르고,
          사람에게 책과 수업 자료가 하는 역할을 LLM에게는 이 텍스트가 합니다.
        </p>
        <div className="grid-2">
          <div className="card">
            <div className="chip" style={{ marginBottom: 8 }}>학습 데이터에 흔히 들어가는 것</div>
            <ul className="dim" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
              <li>웹 문서 (Common Crawl, 뉴스, 블로그)</li>
              <li>책과 기사</li>
              <li>위키 문서 (Wikipedia 등)</li>
              <li>프로그램 코드 (GitHub 저장소)</li>
              <li>질문·답변 쌍 (포럼, Stack Overflow 등)</li>
            </ul>
          </div>
          <div className="card">
            <div className="chip accent" style={{ marginBottom: 8 }}>세 개념을 한 줄로</div>
            <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13, color: 'var(--text-dim)' }}>
              <li><b>학습 데이터</b> = 사람의 <b>책 · 수업 자료</b></li>
              <li><Term id="parameter">파라미터</Term> = 그것을 읽고 형성된 <b>기억과 사고방식</b></li>
              <li><Term id="inference">추론</Term> = 그 기억으로 <b>새 질문에 대답하는 과정</b></li>
            </ul>
          </div>
        </div>
        <div className="callout">
          "Llama 3 8B에 문장 80억 개가 그대로 저장돼 있다"는 흔한 오해입니다.
          실제로는 <b>수조 개 토큰에서 뽑아낸 언어의 규칙과 관계가 약 80억 개의 숫자에 분산되어 반영</b>돼 있고,
          개별 <Term id="weight">가중치</Term> 하나가 특정 문장·사실을 담당하지 않습니다.
        </div>
      </section>

      <section className="section">
        <h3>사전학습 · 지시튜닝 · 정렬 — 세 단계</h3>
        <div className="grid-2">
          <Stage
            name="사전학습 (pretraining)"
            what="웹·책·코드 등 대규모 텍스트에서 다음 토큰 예측만으로 학습"
            data="수조 토큰"
            loss="cross-entropy on next-token"
            outcome="언어·세계 지식이 파라미터에 압축됨. 그러나 채팅 스타일은 아직 없음."
            color="#7c5cff"
          />
          <Stage
            name="지시튜닝 (SFT · instruction tuning)"
            what="(지시, 답변) 쌍으로 답변 부분에만 다음-토큰 손실을 걸어 채팅 형식·지시 이행 습관을 학습"
            data="수만~수십만 예시"
            loss="cross-entropy (답변 부분에만)"
            outcome="user/assistant 형식을 지키고 지시를 따르는 습관. exposure bias 해소가 아니라 지시 이행이 목표."
            color="#00ffb0"
          />
          <Stage
            name="선호 정렬 (RLHF · DPO 등)"
            what="(좋은 답, 나쁜 답) 쌍으로 사람 선호에 맞춰 응답 확률 분포를 이동"
            data="수만~수십만 pair"
            loss="preference loss (Bradley-Terry / DPO 등)"
            outcome="안전성·유용성·톤 같은 사람 판단을 반영. exposure bias 해소가 주 목적은 아님."
            color="#ffb84d"
          />
          <Stage
            name="계속학습 (continual · domain adapt)"
            what="자기 도메인 코퍼스로 마무리 학습·LoRA 등 부분 학습"
            data="도메인 수억~수십억 토큰"
            loss="cross-entropy 또는 preference"
            outcome="도메인 전문성/스타일. 학습 안정성은 세팅에 예민."
            color="#ff8c5a"
          />
        </div>
      </section>

      <section className="section">
        <h3>왜 학습은 이렇게 무거운가</h3>
        <div className="callout warn">
          <b>메모리 부담 감각</b> (fp16 기준):
          <ul style={{ margin: '8px 0 0', paddingLeft: 18, lineHeight: 1.8 }}>
            <li>가중치: params × 2 bytes</li>
            <li>기울기: params × 2 bytes (모든 파라미터마다 하나씩)</li>
            <li>Adam optimizer state: params × 8 bytes (fp32 m, v 두 개)</li>
            <li>활성값(backward 대비 저장): 시퀀스·배치·층 수에 비례해 <b>수십~수백 GB</b></li>
          </ul>
          <b>합쳐서 대략 파라미터의 12~20배</b> 메모리가 필요합니다. 그래서 대형 모델 학습은 곧바로 멀티 GPU/노드 · ZeRO/FSDP · activation checkpointing 등의 이야기로 갑니다.
          추론은 이 부담이 없어요 — 그래서 같은 모델도 <b>학습보다 추론이 훨씬 저렴</b>합니다.
        </div>
      </section>

      <Quiz
        chapterId="training"
        questions={[
          {
            q: 'f(w) = (w−3)²에서 시작점 w=7·learning rate=1.0으로 경사하강을 돌리면?',
            options: ['빠르게 w=3으로 수렴', 'w=−1과 w=7 사이를 진동', '즉시 발산', 'w는 그대로 7'],
            answer: 1,
            explain: 'df/dw = 2(w−3). w=7 → grad=8 → w ← 7 − 1·8 = −1 → grad=−8 → w ← −1 + 8 = 7. lr=1은 정확히 진동 조건.',
          },
          {
            q: 'LLM 사전학습의 손실이 정답 토큰 확률 p에 대해 −log p인 이유는?',
            options: ['원래 정보이론적으로 이 형태만 미분 가능', '확신에 차서 틀리는 걸 무겁게 벌해 분포 전체가 좋아지도록', 'softmax 없이 계산할 수 있어서', '확률을 −log로 바꾸면 loss가 항상 0~1'],
            answer: 1,
            explain: 'p→0이면 −log p→∞. 확신 있는 오답에 큰 gradient가 흐르도록 설계된 cross-entropy의 성질.',
          },
          {
            q: 'Causal mask 없이 학습하면 어떻게 되는가?',
            options: ['수렴이 빨라지고 추론에도 이득', '학습 loss는 낮아 보이지만 추론에서 무너짐 (미래를 커닝)', '기울기가 폭발', '무관 — mask는 추론 시에만 씀'],
            answer: 1,
            explain: 'teacher forcing으로 미래 토큰이 입력에 이미 들어 있으므로, mask가 없으면 모델이 답을 살짝 보고 맞히는 편법을 배운다.',
          },
        ]}
      />
    </>
  )
}

function Stage({ name, what, data, loss, outcome, color }: { name: string; what: string; data: string; loss: string; outcome: string; color: string }) {
  return (
    <div className="card" style={{ borderColor: color + '55' }}>
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
        <div style={{ fontWeight: 600, fontSize: 15 }}>{name}</div>
      </div>
      <div className="dim" style={{ fontSize: 13, marginBottom: 10 }}>{what}</div>
      <div className="kv" style={{ gridTemplateColumns: '90px 1fr', fontSize: 12 }}>
        <div>데이터</div><b>{data}</b>
        <div>손실</div><b className="mono" style={{ fontSize: 11 }}>{loss}</b>
        <div>산출물</div><b>{outcome}</b>
      </div>
    </div>
  )
}

function SGDDemo() {
  const [w, setW] = useState(-1)
  const [lr, setLr] = useState(0.2)
  const [history, setHistory] = useState<number[]>([-1])

  const f = (x: number) => (x - 3) ** 2
  const grad = (x: number) => 2 * (x - 3)

  const step = () => {
    const g = grad(w)
    const next = w - lr * g
    setW(next)
    setHistory((h) => [...h, next])
  }
  const reset = (start = -1) => {
    setW(start)
    setHistory([start])
  }

  const W = 640
  const H = 220
  const padL = 40
  const padR = 20
  const padT = 20
  const padB = 40
  const xMin = -3
  const xMax = 9
  const yMax = f(xMin)
  const toX = (x: number) => padL + ((x - xMin) / (xMax - xMin)) * (W - padL - padR)
  const toY = (y: number) => H - padB - (y / yMax) * (H - padT - padB)

  const curve = Array.from({ length: 80 }, (_, i) => {
    const x = xMin + (i / 79) * (xMax - xMin)
    return `${i === 0 ? 'M' : 'L'}${toX(x)} ${toY(f(x))}`
  }).join(' ')

  return (
    <div className="card padded">
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>f(w) = (w − 3)²</div>
          <div className="dim" style={{ fontSize: 13 }}>
            기울기 df/dw = 2(w − 3). 매 스텝 w ← w − lr · df/dw
          </div>
        </div>
        <div className="hstack">
          <button className="primary" onClick={step}>▶ step</button>
          <button onClick={() => reset(-1)}>reset (w=−1)</button>
          <button onClick={() => reset(7)}>start w=7</button>
        </div>
      </div>

      <div className="hstack" style={{ marginBottom: 10 }}>
        <span className="dim">learning rate</span>
        <input type="range" min="0.02" max="1.1" step="0.02" value={lr} onChange={(e) => setLr(Number(e.target.value))} style={{ width: 240 }} />
        <span className="chip accent">lr = {lr.toFixed(2)}</span>
        {lr > 1 && <span className="chip" style={{ color: 'var(--danger)' }}>발산 가능 (2를 넘으면 확정)</span>}
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', maxWidth: 720 }}>
        <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke="#2a2a33" />
        <line x1={toX(3)} y1={padT} x2={toX(3)} y2={H - padB} stroke="#7c5cff44" strokeDasharray="3 4" />
        <text x={toX(3) + 4} y={padT + 12} fill="#a08bff" fontSize="10" fontFamily="ui-monospace">min at w=3</text>
        <path d={curve} fill="none" stroke="#00ffb0" strokeWidth="2" />
        {history.map((h, i) => (
          <g key={i}>
            <circle cx={toX(h)} cy={toY(f(h))} r={i === history.length - 1 ? 6 : 3} fill={i === history.length - 1 ? '#ffb84d' : '#5bffc9'} />
            {i > 0 && (
              <line
                x1={toX(history[i - 1])} y1={toY(f(history[i - 1]))}
                x2={toX(h)} y2={toY(f(h))}
                stroke="#5bffc966" strokeWidth="1"
              />
            )}
          </g>
        ))}
        {/* axis labels */}
        <text x={W - padR - 4} y={H - padB + 14} fill="#62626d" fontSize="10" textAnchor="end" fontFamily="ui-monospace">w</text>
        <text x={padL + 4} y={padT + 10} fill="#62626d" fontSize="10" fontFamily="ui-monospace">loss</text>
      </svg>

      <div className="hstack" style={{ marginTop: 10 }}>
        <span className="chip">step {history.length - 1}</span>
        <span className="chip">w = {w.toFixed(3)}</span>
        <span className="chip">loss = {f(w).toFixed(4)}</span>
        <span className="chip">|w − 3| = {Math.abs(w - 3).toFixed(3)}</span>
      </div>
      <div className="dim" style={{ fontSize: 12, marginTop: 8 }}>
        lr ≈ 0.2 → 부드럽게 수렴 · lr = 1.0 → 두 점 사이 진동 · lr &gt; 1 → 발산.
        실제 LLM 학습은 이걸 <b>수십~수백억 개 파라미터에</b> 동시에 적용합니다.
      </div>
    </div>
  )
}

function BackpropTiny() {
  const [x, setX] = useState(1.0)
  const [w1, setW1] = useState(0.7)
  const [w2, setW2] = useState(-1.2)
  const [target, setTarget] = useState(0.5)
  const lr = 0.2

  const sigmoid = (z: number) => 1 / (1 + Math.exp(-z))
  const dSigmoid = (z: number) => sigmoid(z) * (1 - sigmoid(z))

  // forward: h = sigmoid(w1 * x), y = w2 * h, loss = 0.5*(y - target)^2
  const zh = w1 * x
  const h = sigmoid(zh)
  const y = w2 * h
  const err = y - target
  const loss = 0.5 * err * err

  // backward
  const dLoss_dy = err
  const dLoss_dw2 = dLoss_dy * h
  const dLoss_dh = dLoss_dy * w2
  const dLoss_dzh = dLoss_dh * dSigmoid(zh)
  const dLoss_dw1 = dLoss_dzh * x

  const stepOnce = () => {
    setW1((v) => v - lr * dLoss_dw1)
    setW2((v) => v - lr * dLoss_dw2)
  }
  const stepMany = () => {
    let a = w1, b = w2
    for (let i = 0; i < 50; i++) {
      const zh2 = a * x
      const h2 = sigmoid(zh2)
      const y2 = b * h2
      const e = y2 - target
      const dL_dy2 = e
      const dL_dw2_ = dL_dy2 * h2
      const dL_dh2 = dL_dy2 * b
      const dL_dzh2 = dL_dh2 * dSigmoid(zh2)
      const dL_dw1_ = dL_dzh2 * x
      a = a - lr * dL_dw1_
      b = b - lr * dL_dw2_
    }
    setW1(a); setW2(b)
  }

  return (
    <div className="card padded">
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>2층 신경망 (스칼라)</div>
          <div className="dim" style={{ fontSize: 13 }}>
            forward: <span className="mono">h = σ(w1·x)</span>, <span className="mono">y = w2·h</span>, loss = ½(y − target)²
          </div>
        </div>
        <div className="hstack">
          <button className="primary" onClick={stepOnce}>▶ 1 step</button>
          <button onClick={stepMany}>▶▶ 50 steps</button>
          <button onClick={() => { setW1(0.7); setW2(-1.2) }}>reset</button>
        </div>
      </div>

      <div className="grid-2" style={{ gap: 16 }}>
        <div>
          <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>파라미터·입력</div>
          <SliderRow label="x" val={x} onChange={setX} min={-2} max={2} step={0.05} />
          <SliderRow label="w1" val={w1} onChange={setW1} min={-3} max={3} step={0.05} />
          <SliderRow label="w2" val={w2} onChange={setW2} min={-3} max={3} step={0.05} />
          <SliderRow label="target" val={target} onChange={setTarget} min={-1} max={2} step={0.05} />
        </div>
        <div>
          <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>Forward</div>
          <div className="mono" style={{ fontSize: 13, lineHeight: 1.9 }}>
            <div>zh = w1·x = {zh.toFixed(3)}</div>
            <div>h  = σ(zh) = {h.toFixed(3)}</div>
            <div>y  = w2·h = {y.toFixed(3)}</div>
            <div className="accent">loss = {loss.toFixed(4)}</div>
          </div>
          <div className="mono dim" style={{ fontSize: 11, marginTop: 12, marginBottom: 6 }}>Backward (chain rule)</div>
          <div className="mono" style={{ fontSize: 12, lineHeight: 1.85, color: 'var(--text-dim)' }}>
            <div>∂L/∂y  = y − target = {dLoss_dy.toFixed(3)}</div>
            <div>∂L/∂w2 = (∂L/∂y)·h = <b className="accent">{dLoss_dw2.toFixed(4)}</b></div>
            <div>∂L/∂h  = (∂L/∂y)·w2 = {dLoss_dh.toFixed(3)}</div>
            <div>∂L/∂zh = (∂L/∂h)·σ'(zh) = {dLoss_dzh.toFixed(4)}</div>
            <div>∂L/∂w1 = (∂L/∂zh)·x = <b className="accent">{dLoss_dw1.toFixed(4)}</b></div>
          </div>
        </div>
      </div>

      <div className="dim" style={{ fontSize: 12, marginTop: 10 }}>
        핵심: 손실 스칼라부터 시작해 <b>연쇄적으로 뒤로 곱해가며</b> 각 파라미터의 gradient를 얻습니다.
        Transformer도 원리는 같아요 — 층이 수십 겹이라 손으로는 못 쓰지만 autograd가 이걸 자동으로 합니다.
      </div>
    </div>
  )
}

function SliderRow({ label, val, onChange, min, max, step }: { label: string; val: number; onChange: (v: number) => void; min: number; max: number; step: number }) {
  return (
    <div className="hstack" style={{ marginBottom: 6 }}>
      <span className="mono dim" style={{ width: 60, fontSize: 12 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={val} onChange={(e) => onChange(Number(e.target.value))} style={{ width: 160 }} />
      <span className="mono" style={{ width: 60, fontSize: 12 }}>{val.toFixed(2)}</span>
    </div>
  )
}

const NTL_TEXT = ['The', 'cat', 'sat', 'on', 'the', 'mat']
const NTL_VOCAB = ['cat', 'sat', 'on', 'the', 'mat', '.']
const NTL_TARGETS = ['cat', 'sat', 'on', 'the', 'mat'] // shift(text, 1) 대응

function NextTokenLoss() {
  const [pos, setPos] = useState(2)

  // toy probabilities per position (predicted next-token dist)
  const probsByPos = useMemo(() => {
    const map: Record<number, number[]> = {}
    for (let p = 0; p < NTL_TARGETS.length; p++) {
      const targetIdx = NTL_VOCAB.indexOf(NTL_TARGETS[p])
      const noise = [0.05, 0.05, 0.05, 0.05, 0.05, 0.05]
      noise[targetIdx] = 0.5 + Math.min(0.4, p * 0.1)
      const sum = noise.reduce((a, b) => a + b)
      map[p] = noise.map((v) => v / sum)
    }
    return map
  }, [])

  const text = NTL_TEXT
  const vocab = NTL_VOCAB
  const targets = NTL_TARGETS

  const probs = probsByPos[pos]
  const target = targets[pos]
  const targetIdx = vocab.indexOf(target)
  const pTarget = probs[targetIdx]
  const posLoss = -Math.log(pTarget)
  const meanLoss = targets.reduce((sum, tg, p) => {
    const idx = vocab.indexOf(tg)
    return sum + (-Math.log(probsByPos[p][idx]))
  }, 0) / targets.length

  return (
    <div className="card padded">
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>한 문장의 학습 손실</div>
          <div className="dim" style={{ fontSize: 13 }}>
            input = "The cat sat on the mat", target = 같은 문장을 <b>한 칸 shift</b>. 각 위치에서 다음 토큰 확률의 −log가 그 위치 손실입니다.
          </div>
        </div>
      </div>

      <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>input / target 정렬</div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${text.length}, 1fr)`, gap: 4, marginBottom: 8 }}>
        {text.map((w, i) => (
          <button
            key={i}
            className={pos === i ? 'primary' : ''}
            onClick={() => i < targets.length && setPos(i)}
            disabled={i >= targets.length}
            style={{ padding: '6px 4px', fontSize: 13 }}
          >
            {w}
          </button>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${text.length}, 1fr)`, gap: 4 }}>
        {text.map((_, i) => (
          <div
            key={i}
            className="mono"
            style={{
              padding: '6px 4px',
              fontSize: 12,
              textAlign: 'center',
              color: i < targets.length ? (pos === i ? 'var(--accent)' : 'var(--text-dim)') : 'var(--text-mute)',
              background: pos === i ? '#0d1512' : 'transparent',
              border: '1px solid var(--border)',
              borderRadius: 6,
            }}
          >
            {i < targets.length ? `→ ${targets[i]}` : '(no target)'}
          </div>
        ))}
      </div>

      <div className="mono dim" style={{ fontSize: 11, marginTop: 20, marginBottom: 6 }}>
        위치 {pos}("{text[pos]}" 뒤)에서 모델이 예측한 다음 토큰 분포 · 정답: "{target}"
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {vocab.map((w, i) => {
          const p = probs[i]
          const isTarget = i === targetIdx
          return (
            <div key={w} style={{ display: 'grid', gridTemplateColumns: '80px 1fr 70px', gap: 10, alignItems: 'center' }}>
              <span className="mono" style={{ fontSize: 12, color: isTarget ? 'var(--accent)' : 'var(--text)' }}>{w}</span>
              <div style={{ height: 14, background: '#0a0a0a', borderRadius: 4, overflow: 'hidden' }}>
                <div style={{ width: `${p * 100}%`, height: '100%', background: isTarget ? 'var(--accent)' : '#7c5cff77' }} />
              </div>
              <span className="mono mute" style={{ fontSize: 11, textAlign: 'right' }}>
                {(p * 100).toFixed(1)}%
              </span>
            </div>
          )
        })}
      </div>

      <div className="hstack" style={{ marginTop: 12 }}>
        <span className="chip">p(정답) = {(pTarget * 100).toFixed(1)}%</span>
        <span className="chip accent">이 위치 loss = −log p = {posLoss.toFixed(3)}</span>
        <span className="chip">문장 평균 loss = {meanLoss.toFixed(3)}</span>
      </div>

      <div className="dim" style={{ fontSize: 12, marginTop: 10 }}>
        · p(정답) = 100% → loss = 0.<br />
        · p(정답) = 50% → loss ≈ 0.693 (ln 2).<br />
        · p(정답) → 0 → loss → ∞ (모델이 확신에 차서 <b>틀리면</b> 벌이 큼).<br />
        · 학습은 <b>모든 위치의 loss 평균</b>이 낮아지도록 파라미터를 조금씩 밉니다. Causal mask 덕분에 위치 i는 위치 ≤ i만 보고 다음을 예측해요.
      </div>
    </div>
  )
}
