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

      <section id="training-sgd" className="section">
        <h3>손실 → 기울기 → 경사하강 (수치 데모)</h3>
        <p>
          가장 단순한 예: <span className="mono">f(w) = (w - 3)²</span>. 여기서 f는 <Term id="loss">손실</Term>이고, 최솟값은 w=3.
          임의의 시작점에서 <Term id="gradient">기울기</Term> <span className="mono">df/dw = 2(w-3)</span>을
          따라 조금씩 내려가는 걸 <b>경사하강</b>이라 합니다. <Term id="lr">학습률</Term>이 너무 크면 발산, 너무 작으면 느립니다.
        </p>
        <SGDDemo />
      </section>

      <section id="training-backprop" className="section">
        <h3>연쇄 법칙과 역전파 — 아주 작은 신경망</h3>
        <p>
          여러 층을 통과한 뒤의 손실을 각 가중치로 미분하려면 <b>연쇄 법칙</b>을 씁니다.
          한 층씩 손실→입력 방향으로 기울기를 <b>거꾸로 전파</b>하며 각 가중치의 gradient를 얻어요. 이걸 <b>역전파(backpropagation)</b>라 합니다.
        </p>
        <BackpropTiny />
      </section>

      <section id="training-loss" className="section">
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

      <section id="training-causal-mask" className="section">
        <h3>Causal mask는 왜 학습에 필수인가</h3>
        <p>
          teacher forcing으로 전 위치를 동시에 학습하는데, 만약 attention이 <b>미래 토큰까지 본다면</b> 모델이
          "다음 토큰이 뭔지 살짝 보고" 답을 맞히게 됩니다. 그러면 학습은 손쉽게 낮은 손실을 내고 <b>추론 시에는 완전히 무너져요</b>.
          그래서 학습·추론 모두에서 <b>causal mask</b>로 위치 <span className="mono">i</span>는 위치 <span className="mono">≤ i</span>만 보게 합니다.
        </p>
        <TeacherForceVsGen />
      </section>

      <section id="training-data" className="section">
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

      <section id="training-stages" className="section">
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

      <section id="training-cost" className="section">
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
            review: { label: '손실 → 기울기 → 경사하강', href: 'training-sgd' },
          },
          {
            q: 'LLM 사전학습의 손실이 정답 토큰 확률 p에 대해 −log p인 이유는?',
            options: ['원래 정보이론적으로 이 형태만 미분 가능', '확신에 차서 틀리는 걸 무겁게 벌해 분포 전체가 좋아지도록', 'softmax 없이 계산할 수 있어서', '확률을 −log로 바꾸면 loss가 항상 0~1'],
            answer: 1,
            explain: 'p→0이면 −log p→∞. 확신 있는 오답에 큰 gradient가 흐르도록 설계된 cross-entropy의 성질.',
            review: { label: 'LLM의 손실: 다음 토큰 맞히기', href: 'training-loss' },
          },
          {
            q: 'Causal mask 없이 학습하면 어떻게 되는가?',
            options: ['수렴이 빨라지고 추론에도 이득', '학습 loss는 낮아 보이지만 추론에서 무너짐 (미래를 커닝)', '기울기가 폭발', '무관 — mask는 추론 시에만 씀'],
            answer: 1,
            explain: 'teacher forcing으로 미래 토큰이 입력에 이미 들어 있으므로, mask가 없으면 모델이 답을 살짝 보고 맞히는 편법을 배운다.',
            review: { label: 'Causal mask는 왜 학습에 필수인가', href: 'training-causal-mask' },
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
        <input aria-label="학습률" type="range" min="0.02" max="1.1" step="0.02" value={lr} onChange={(e) => setLr(Number(e.target.value))} style={{ width: 240 }} />
        <span className="chip accent">lr = {lr.toFixed(2)}</span>
        {lr > 1 && <span className="chip" style={{ color: 'var(--danger)' }}>발산 가능 (2를 넘으면 확정)</span>}
      </div>

      <div className="hscroll-inner diagram-scroll">
        <svg role="img" aria-label="손실 곡선 위에서 가중치가 최솟값 쪽으로 이동하는 경로" viewBox={`0 0 ${W} ${H}`} style={{ minWidth: 540, width: '100%', maxWidth: 720 }}>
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
          <text x={W - padR - 4} y={H - padB + 14} fill="#85858f" fontSize="10" textAnchor="end" fontFamily="ui-monospace">w</text>
          <text x={padL + 4} y={padT + 10} fill="#85858f" fontSize="10" fontFamily="ui-monospace">loss</text>
        </svg>
      </div>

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
  const [gStep, setGStep] = useState(0) // 0..10
  const lr = 0.2

  const sigmoid = (z: number) => 1 / (1 + Math.exp(-z))
  const dSigmoid = (z: number) => sigmoid(z) * (1 - sigmoid(z))

  const zh = w1 * x
  const h = sigmoid(zh)
  const y = w2 * h
  const err = y - target
  const loss = 0.5 * err * err

  const dLoss_dy = err
  const dLoss_dw2 = dLoss_dy * h
  const dLoss_dh = dLoss_dy * w2
  const dLoss_dzh = dLoss_dh * dSigmoid(zh)
  const dLoss_dw1 = dLoss_dzh * x

  const nextW1 = w1 - lr * dLoss_dw1
  const nextW2 = w2 - lr * dLoss_dw2

  const applyUpdate = () => {
    setW1(nextW1)
    setW2(nextW2)
    setGStep(0)
  }
  const resetAll = () => {
    setW1(0.7); setW2(-1.2); setGStep(0)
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
    setW1(a); setW2(b); setGStep(0)
  }

  // ── 계산 그래프 단계 ──
  // 0: 초기 / 1-4: forward / 5-9: backward / 10: update preview
  const goPrev = () => setGStep((s) => Math.max(0, s - 1))
  const goNext = () => setGStep((s) => Math.min(10, s + 1))

  const phase: 'idle' | 'forward' | 'backward' | 'update' =
    gStep === 0 ? 'idle' : gStep <= 4 ? 'forward' : gStep <= 9 ? 'backward' : 'update'

  const stepInfo: { title: string; detail: string; color: string }[] = [
    { title: '준비', detail: '슬라이더로 x, w₁, w₂, target을 정한 뒤 Next를 눌러 순전파부터 시작하세요.', color: 'var(--text-dim)' },
    { title: '순전파 1/4', detail: `zh = w₁·x = ${w1.toFixed(2)}·${x.toFixed(2)} = ${zh.toFixed(3)}`, color: 'var(--accent)' },
    { title: '순전파 2/4', detail: `h = σ(zh) = σ(${zh.toFixed(2)}) = ${h.toFixed(3)}`, color: 'var(--accent)' },
    { title: '순전파 3/4', detail: `ŷ = w₂·h = ${w2.toFixed(2)}·${h.toFixed(2)} = ${y.toFixed(3)}`, color: 'var(--accent)' },
    { title: '순전파 4/4', detail: `L = ½(ŷ − target)² = ½(${y.toFixed(2)}−${target.toFixed(2)})² = ${loss.toFixed(4)}`, color: 'var(--accent)' },
    { title: '역전파 1/5', detail: `∂L/∂ŷ = ŷ − target = ${dLoss_dy.toFixed(3)}   (손실 노드에서 출발)`, color: '#a08bff' },
    { title: '역전파 2/5', detail: `∂L/∂w₂ = (∂L/∂ŷ)·h = ${dLoss_dy.toFixed(3)}·${h.toFixed(2)} = ${dLoss_dw2.toFixed(4)}   ⟵ w₂ 가중치 기울기`, color: '#a08bff' },
    { title: '역전파 3/5', detail: `∂L/∂h = (∂L/∂ŷ)·w₂ = ${dLoss_dy.toFixed(3)}·${w2.toFixed(2)} = ${dLoss_dh.toFixed(3)}   (곱셈의 다른 쪽으로 전달)`, color: '#a08bff' },
    { title: '역전파 4/5', detail: `∂L/∂zh = (∂L/∂h)·σ'(zh) = ${dLoss_dh.toFixed(3)}·${dSigmoid(zh).toFixed(3)} = ${dLoss_dzh.toFixed(4)}   (σ의 국소 미분)`, color: '#a08bff' },
    { title: '역전파 5/5', detail: `∂L/∂w₁ = (∂L/∂zh)·x = ${dLoss_dzh.toFixed(3)}·${x.toFixed(2)} = ${dLoss_dw1.toFixed(4)}   ⟵ w₁ 가중치 기울기 (여러 미분이 곱해진 결과)`, color: '#a08bff' },
    { title: '가중치 갱신', detail: `w₁: ${w1.toFixed(3)} → ${nextW1.toFixed(3)}   ·   w₂: ${w2.toFixed(3)} → ${nextW2.toFixed(3)}   (Apply 전까지는 미적용)`, color: 'var(--warn)' },
  ]

  // 노드 좌표 (viewBox 720×260)
  const N = {
    x:  { cx: 60,  cy: 170, r: 22, label: 'x',  val: x.toFixed(2) },
    zh: { cx: 200, cy: 170, r: 22, label: 'zh', val: zh.toFixed(2) },
    h:  { cx: 340, cy: 170, r: 22, label: 'h',  val: h.toFixed(2) },
    yp: { cx: 480, cy: 170, r: 22, label: 'ŷ',  val: y.toFixed(2) },
    L:  { cx: 620, cy: 170, r: 26, label: 'L',  val: loss.toFixed(3) },
    w1: { cx: 130, cy: 50,  r: 22, label: 'w₁', val: w1.toFixed(2) },
    w2: { cx: 410, cy: 50,  r: 22, label: 'w₂', val: w2.toFixed(2) },
    t:  { cx: 620, cy: 50,  r: 20, label: 't',  val: target.toFixed(2) },
  } as const

  type EdgeState = 'idle' | 'fwdActive' | 'fwdDone' | 'bwdActive' | 'bwdDone'
  function edgeState(fwdIdx: number | null, bwdIdx: number | null): EdgeState {
    if (bwdIdx !== null) {
      const bwdStep = 4 + bwdIdx
      if (gStep === bwdStep) return 'bwdActive'
      if (gStep > bwdStep) return 'bwdDone'
    }
    if (fwdIdx !== null) {
      if (gStep === fwdIdx) return 'fwdActive'
      if (gStep > fwdIdx) return 'fwdDone'
    }
    return 'idle'
  }
  const strokeFor = (s: EdgeState) =>
    s === 'bwdActive' ? '#a08bff' :
    s === 'bwdDone'   ? '#7c5cff' :
    s === 'fwdActive' ? 'var(--accent)' :
    s === 'fwdDone'   ? '#00ffb066' :
    '#2a2a33'
  const widthFor  = (s: EdgeState) => (s === 'bwdActive' || s === 'fwdActive' ? 3.2 : 1.6)

  // 메인 경로 에지 (수평)
  const mainEdges = [
    { key: 'e_x_zh', from: N.x, to: N.zh, op: '× w₁', fwdIdx: 1, bwdIdx: null, fwdVal: `zh=${zh.toFixed(2)}`, bwdVal: '' },
    { key: 'e_zh_h', from: N.zh, to: N.h, op: 'σ',     fwdIdx: 2, bwdIdx: 4,    fwdVal: `h=${h.toFixed(2)}`,   bwdVal: `∂L/∂zh=${dLoss_dzh.toFixed(3)}` },
    { key: 'e_h_y',  from: N.h,  to: N.yp, op: '× w₂', fwdIdx: 3, bwdIdx: 3,    fwdVal: `ŷ=${y.toFixed(2)}`,   bwdVal: `∂L/∂h=${dLoss_dh.toFixed(3)}` },
    { key: 'e_y_L',  from: N.yp, to: N.L,  op: '½(·−t)²', fwdIdx: 4, bwdIdx: 1, fwdVal: `L=${loss.toFixed(3)}`, bwdVal: `∂L/∂ŷ=${dLoss_dy.toFixed(3)}` },
  ]
  // 세로 입력 에지 (가중치·target)
  const inputEdges = [
    { key: 'in_w1', from: N.w1, to: { cx: 130, cy: 148 }, fwdIdx: 1, bwdIdx: 5, label: `∂L/∂w₁=${dLoss_dw1.toFixed(3)}`, isWeight: true },
    { key: 'in_w2', from: N.w2, to: { cx: 410, cy: 148 }, fwdIdx: 3, bwdIdx: 2, label: `∂L/∂w₂=${dLoss_dw2.toFixed(3)}`, isWeight: true },
    { key: 'in_t',  from: N.t,  to: { cx: 620, cy: 144 }, fwdIdx: 4, bwdIdx: null, label: '', isWeight: false },
  ]

  function nodeFill(kind: 'input' | 'inter' | 'loss' | 'weight' | 'const', updated: boolean) {
    if (updated) return '#3a2a10'
    if (kind === 'loss') return '#0d1512'
    if (kind === 'weight') return '#1a0e14'
    return '#0d0d12'
  }
  function nodeStroke(kind: 'input' | 'inter' | 'loss' | 'weight' | 'const', updated: boolean) {
    if (updated) return 'var(--warn)'
    if (kind === 'loss') return 'var(--accent)'
    if (kind === 'weight') return '#a08bff'
    if (kind === 'const') return '#85858f'
    return 'var(--border-strong)'
  }

  const cur = stepInfo[gStep]

  return (
    <div className="card padded">
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>2층 신경망 계산 그래프</div>
          <div className="dim" style={{ fontSize: 13 }}>
            <span className="mono">h = σ(w₁·x)</span> · <span className="mono">ŷ = w₂·h</span> · <span className="mono">L = ½(ŷ − target)²</span>. 순전파·역전파·갱신을 한 단계씩 따라가 보세요.
          </div>
        </div>
        <div className="hstack" style={{ gap: 6 }}>
          <button onClick={() => setGStep(0)} disabled={gStep === 0}>◀◀</button>
          <button onClick={goPrev} disabled={gStep === 0}>◀ prev</button>
          <button className="primary" onClick={goNext} disabled={gStep === 10}>next ▶</button>
          {gStep === 10 && (
            <button className="primary" onClick={applyUpdate} style={{ background: 'var(--warn)', color: '#1b1103' }}>
              ✔ Apply w 갱신
            </button>
          )}
        </div>
      </div>

      <div className="hstack" style={{ marginBottom: 10, gap: 6, flexWrap: 'wrap' }}>
        <span className="chip" style={{ background: phase === 'forward' ? '#0d1512' : 'transparent', color: phase === 'forward' ? 'var(--accent)' : 'var(--text-dim)' }}>순전파</span>
        <span className="chip" style={{ background: phase === 'backward' ? '#1a1424' : 'transparent', color: phase === 'backward' ? '#a08bff' : 'var(--text-dim)' }}>역전파</span>
        <span className="chip" style={{ background: phase === 'update' ? '#241708' : 'transparent', color: phase === 'update' ? 'var(--warn)' : 'var(--text-dim)' }}>갱신</span>
        <span className="mute" style={{ fontSize: 12 }}>step {gStep} / 10</span>
      </div>

      {/* 관찰 질문 */}
      <div className="callout" style={{ marginBottom: 12 }}>
        <b>먼저 예측해 보세요.</b> w₂의 부호를 뒤집으면 w₁의 기울기 부호는 어떻게 될까요? 그림에서 곱해지는 항을 따라가면 답이 보입니다.
      </div>

      {/* SVG 계산 그래프 */}
      <div className="backprop-graph" role="figure" aria-label="계산 그래프">
        <div className="hscroll-inner diagram-scroll">
          <svg viewBox="0 0 720 260" width="100%" style={{ minWidth: 600, maxWidth: 760, display: 'block' }}>
            <defs>
              <marker id="arr-fwd" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" fill="var(--accent)" />
              </marker>
              <marker id="arr-fwd-dim" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" fill="#00ffb066" />
              </marker>
              <marker id="arr-bwd" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" fill="#a08bff" />
              </marker>
              <marker id="arr-bwd-dim" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" fill="#7c5cff" />
              </marker>
            </defs>
  
            {/* 배경 가이드 */}
            <text x={10} y={16} fill="#85858f" fontSize="10" fontFamily="ui-monospace">forward →</text>
            <text x={10} y={252} fill="#85858f" fontSize="10" fontFamily="ui-monospace">← backward</text>
  
            {/* 입력 에지 (세로) */}
            {inputEdges.map((e) => {
              const st = edgeState(e.fwdIdx, e.bwdIdx)
              const isBwd = st === 'bwdActive' || st === 'bwdDone'
              const marker = isBwd
                ? (st === 'bwdActive' ? 'url(#arr-bwd)' : 'url(#arr-bwd-dim)')
                : (st === 'fwdActive' ? 'url(#arr-fwd)' : st === 'fwdDone' ? 'url(#arr-fwd-dim)' : undefined)
              const y1 = e.from.cy + 22
              const y2 = e.to.cy
              return (
                <g key={e.key}>
                  <line
                    x1={e.from.cx} y1={isBwd ? y2 : y1}
                    x2={e.to.cx}   y2={isBwd ? y1 : y2}
                    stroke={strokeFor(st)} strokeWidth={widthFor(st)}
                    strokeDasharray={e.isWeight ? '4 4' : '2 3'}
                    markerEnd={marker}
                  />
                  {e.label && (st === 'bwdActive' || st === 'bwdDone') && (
                    <text
                      x={e.from.cx + 8} y={(y1 + y2) / 2 + 4}
                      fill={st === 'bwdActive' ? '#c8b8ff' : '#a08bff'}
                      fontSize="10" fontFamily="ui-monospace"
                    >
                      {e.label}
                    </text>
                  )}
                </g>
              )
            })}
  
            {/* 메인 에지 (수평) */}
            {mainEdges.map((e) => {
              const st = edgeState(e.fwdIdx, e.bwdIdx)
              const isBwd = st === 'bwdActive' || st === 'bwdDone'
              const marker = isBwd
                ? (st === 'bwdActive' ? 'url(#arr-bwd)' : 'url(#arr-bwd-dim)')
                : (st === 'fwdActive' ? 'url(#arr-fwd)' : st === 'fwdDone' ? 'url(#arr-fwd-dim)' : undefined)
              const x1 = e.from.cx + e.from.r
              const x2 = e.to.cx - e.to.r
              const yl = 170
              return (
                <g key={e.key}>
                  <line
                    x1={isBwd ? x2 : x1} y1={yl}
                    x2={isBwd ? x1 : x2} y2={yl}
                    stroke={strokeFor(st)} strokeWidth={widthFor(st)}
                    markerEnd={marker}
                  />
                  {/* op 라벨 (에지 위) */}
                  <text
                    x={(x1 + x2) / 2} y={yl - 12}
                    fill={st === 'fwdActive' ? 'var(--accent)' : st === 'fwdDone' ? '#00ffb0aa' : '#85858f'}
                    fontSize="11" fontFamily="ui-monospace" textAnchor="middle"
                  >
                    {e.op}
                  </text>
                  {/* 순전파 값 (에지 위, op 아래) */}
                  {(st === 'fwdActive' || st === 'fwdDone' || st === 'bwdActive' || st === 'bwdDone') && (
                    <text
                      x={(x1 + x2) / 2} y={yl - 2}
                      fill={st === 'fwdActive' ? 'var(--accent)' : '#00ffb088'}
                      fontSize="10" fontFamily="ui-monospace" textAnchor="middle"
                    >
                      {e.fwdVal}
                    </text>
                  )}
                  {/* 역전파 값 (에지 아래) */}
                  {e.bwdVal && (st === 'bwdActive' || st === 'bwdDone') && (
                    <text
                      x={(x1 + x2) / 2} y={yl + 20}
                      fill={st === 'bwdActive' ? '#c8b8ff' : '#a08bff'}
                      fontSize="10" fontFamily="ui-monospace" textAnchor="middle"
                    >
                      {e.bwdVal}
                    </text>
                  )}
                </g>
              )
            })}
  
            {/* 노드 렌더 */}
            {([
              ['input', N.x, false, x.toFixed(2)],
              ['inter', N.zh, false, zh.toFixed(2)],
              ['inter', N.h, false, h.toFixed(2)],
              ['inter', N.yp, false, y.toFixed(2)],
              ['loss', N.L, false, loss.toFixed(3)],
              ['weight', N.w1, gStep === 10, w1.toFixed(2)],
              ['weight', N.w2, gStep === 10, w2.toFixed(2)],
              ['const', N.t, false, target.toFixed(2)],
            ] as const).map(([kind, n, upd, val], idx) => (
              <g key={idx}>
                <circle cx={n.cx} cy={n.cy} r={n.r} fill={nodeFill(kind, upd)} stroke={nodeStroke(kind, upd)} strokeWidth={1.5} />
                <text x={n.cx} y={n.cy - 2} fill="var(--text)" fontSize="12" fontFamily="ui-monospace" textAnchor="middle">{n.label}</text>
                <text x={n.cx} y={n.cy + 12} fill="var(--text-dim)" fontSize="10" fontFamily="ui-monospace" textAnchor="middle">{val}</text>
                {upd && (
                  <text x={n.cx} y={n.cy + n.r + 12} fill="var(--warn)" fontSize="10" fontFamily="ui-monospace" textAnchor="middle">
                    → {kind === 'weight' && n === N.w1 ? nextW1.toFixed(3) : kind === 'weight' && n === N.w2 ? nextW2.toFixed(3) : val}
                  </text>
                )}
              </g>
            ))}
          </svg>
        </div>
      </div>

      {/* 현재 단계 설명 */}
      <div
        className="mono"
        role="status"
        aria-live="polite"
        style={{
          marginTop: 8,
          padding: '10px 12px',
          borderLeft: `3px solid ${cur.color}`,
          background: '#0a0a0f',
          borderRadius: 6,
          fontSize: 12,
          lineHeight: 1.7,
        }}
      >
        <b style={{ color: cur.color }}>[{cur.title}]</b> {cur.detail}
      </div>

      {/* 슬라이더 (그래프와 함께 즉시 반응) */}
      <div className="grid-2" style={{ gap: 16, marginTop: 14 }}>
        <div>
          <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>파라미터·입력 (변경 시 그래프 즉시 갱신)</div>
          <SliderRow label="x" val={x} onChange={(v) => { setX(v); setGStep(0) }} min={-2} max={2} step={0.05} />
          <SliderRow label="w1" val={w1} onChange={(v) => { setW1(v); setGStep(0) }} min={-3} max={3} step={0.05} />
          <SliderRow label="w2" val={w2} onChange={(v) => { setW2(v); setGStep(0) }} min={-3} max={3} step={0.05} />
          <SliderRow label="target" val={target} onChange={(v) => { setTarget(v); setGStep(0) }} min={-1} max={2} step={0.05} />
          <div className="hstack" style={{ marginTop: 10, gap: 6, flexWrap: 'wrap' }}>
            <button onClick={stepMany}>▶▶ 50 steps 자동 학습</button>
            <button onClick={resetAll}>reset</button>
          </div>
        </div>
        <div>
          <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>모든 수치 (그래프 뒤 계산 값)</div>
          <div className="mono" style={{ fontSize: 12, lineHeight: 1.85 }}>
            <div>zh = w1·x = <b>{zh.toFixed(3)}</b></div>
            <div>h  = σ(zh) = <b>{h.toFixed(3)}</b></div>
            <div>ŷ  = w2·h = <b>{y.toFixed(3)}</b></div>
            <div className="accent">L = ½(ŷ−t)² = <b>{loss.toFixed(4)}</b></div>
            <div style={{ marginTop: 6, color: 'var(--text-dim)' }}>∂L/∂ŷ = <b>{dLoss_dy.toFixed(3)}</b></div>
            <div style={{ color: 'var(--text-dim)' }}>∂L/∂w₂ = <b style={{ color: '#c8b8ff' }}>{dLoss_dw2.toFixed(4)}</b></div>
            <div style={{ color: 'var(--text-dim)' }}>∂L/∂h  = <b>{dLoss_dh.toFixed(3)}</b></div>
            <div style={{ color: 'var(--text-dim)' }}>∂L/∂zh = <b>{dLoss_dzh.toFixed(4)}</b></div>
            <div style={{ color: 'var(--text-dim)' }}>∂L/∂w₁ = <b style={{ color: '#c8b8ff' }}>{dLoss_dw1.toFixed(4)}</b></div>
          </div>
        </div>
      </div>

      {/* 확인 문제 */}
      <div className="callout" style={{ marginTop: 12 }}>
        <b>이 노드에서 왜 이 값을 곱하는가?</b> ∂L/∂w₁을 계산할 때 σ'(zh), w₂, x, (ŷ−t)가 모두 곱해집니다.
        하나라도 0에 가까우면 그 경로의 기울기는 사라져요. 역전파 5단계까지 지나야 w₁의 값이 바뀌기 시작한다는 점,
        갱신 단계 전까지는 <b>가중치가 아직 바뀌지 않았다는 것</b>도 확인하세요.
      </div>
    </div>
  )
}

function SliderRow({ label, val, onChange, min, max, step }: { label: string; val: number; onChange: (v: number) => void; min: number; max: number; step: number }) {
  return (
    <div className="hstack" style={{ marginBottom: 6 }}>
      <span className="mono dim" style={{ width: 60, fontSize: 12 }}>{label}</span>
      <input aria-label={label} type="range" min={min} max={max} step={step} value={val} onChange={(e) => onChange(Number(e.target.value))} style={{ width: 160 }} />
      <span className="mono" style={{ width: 60, fontSize: 12 }}>{val.toFixed(2)}</span>
    </div>
  )
}

function TeacherForceVsGen() {
  const [pos, setPos] = useState(2)
  const [maskOn, setMaskOn] = useState(true)
  const [genFlipAt, setGenFlipAt] = useState<number | null>(null)

  const sentence = ['The', 'cat', 'sat', 'on', 'the', 'mat']
  const tfInputs = sentence.slice(0, -1)          // ['The','cat','sat','on','the']
  const tfTargets = sentence.slice(1)             // ['cat','sat','on','the','mat']
  const wrongAlt = ['dog', 'ran', 'in', 'a', 'hat']
  const N = tfInputs.length

  const gen = (() => {
    const out: { input: string; predicted: string; wasCorrect: boolean }[] = []
    let cur = sentence[0]
    for (let i = 0; i < N; i++) {
      const target = tfTargets[i]
      const isWrong = genFlipAt !== null && i >= genFlipAt
      const predicted = isWrong ? wrongAlt[i] : target
      out.push({ input: cur, predicted, wasCorrect: !isWrong })
      cur = predicted
    }
    return out
  })()

  // 예시 손실 (실제 재학습은 하지 않음)
  const tfLosses = tfInputs.map((_, i) => 0.5 - i * 0.06)

  return (
    <div className="card padded" style={{ marginTop: 14 }}>
      <div className="hstack" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>학습(teacher forcing) vs 생성 — 같은 문장 두 방식</div>
          <div className="dim" style={{ fontSize: 13 }}>
            학습은 정답을 다음 입력으로 씁니다. 생성은 <b>모델이 뽑은 토큰</b>이 다음 입력이 돼요.
          </div>
        </div>
        <div className="hstack" style={{ gap: 8, flexWrap: 'wrap' }}>
          <label className="hstack" style={{ gap: 6, fontSize: 12 }}>
            <input
              type="checkbox"
              checked={maskOn}
              onChange={(e) => setMaskOn(e.target.checked)}
              aria-label="causal mask 사용"
            />
            causal mask ON
          </label>
        </div>
      </div>

      <div className="callout" style={{ fontSize: 12, marginBottom: 12 }}>
        <b>교육용 축소 모형입니다.</b> 실제 LLM은 수천~수백만 토큰·수천 차원 벡터에서 같은 원리를 병렬로 적용합니다.
        여기서 <span className="mono">위치별 손실</span>과 <span className="mono">잘못된 예측</span>은 사전 작성한 값이며 실제 재학습 결과가 아닙니다.
      </div>

      {/* ── 학습 줄 (teacher forcing) ── */}
      <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>학습 (teacher forcing) · 입력 = 데이터셋 정답 · 위치를 눌러 선택하세요</div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${N}, minmax(0, 1fr))`, gap: 6, marginBottom: 6 }}>
        {tfInputs.map((tok, i) => {
          const active = pos === i
          const visible = maskOn ? i <= pos : true
          const leakSrc = !maskOn && i === pos + 1     // 위치 pos가 이 입력을 보면 정답 커닝
          return (
            <button
              key={i}
              onClick={() => setPos(i)}
              style={{
                padding: '6px 4px', fontSize: 12,
                border: '1px solid',
                borderColor: leakSrc ? 'var(--danger)' : active ? 'var(--accent)' : visible ? 'var(--border-strong)' : 'var(--border)',
                background: leakSrc ? '#2a1018' : active ? '#0d1512' : visible ? '#0a0a0f' : '#050508',
                color: visible ? 'var(--text)' : 'var(--text-mute)',
                borderRadius: 6,
                textAlign: 'center',
              }}
              aria-pressed={active}
              aria-label={`위치 ${i}: 입력 ${tok}`}
            >
              <div className="mono" style={{ fontWeight: active ? 700 : 400 }}>{tok}</div>
              <div className="mono mute" style={{ fontSize: 11 }}>pos {i}</div>
            </button>
          )
        })}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${N}, minmax(0, 1fr))`, gap: 6, marginBottom: 6 }}>
        {tfTargets.map((tg, i) => (
          <div
            key={i}
            className="mono"
            style={{
              padding: '6px 4px', fontSize: 12, textAlign: 'center',
              color: pos === i ? 'var(--accent)' : 'var(--text-dim)',
              background: pos === i ? '#0d1512' : 'transparent',
              border: '1px solid var(--border)', borderRadius: 6,
            }}
          >
            → {tg}
          </div>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${N}, minmax(0, 1fr))`, gap: 6, marginBottom: 4 }}>
        {tfLosses.map((l, i) => (
          <div key={i} style={{ position: 'relative', height: 8, background: '#0a0a0a', borderRadius: 3, overflow: 'hidden' }} title={`위치 ${i} 손실 ${l.toFixed(2)}`}>
            <div style={{
              width: `${Math.min(100, l * 140)}%`, height: '100%',
              background: pos === i ? 'var(--accent)' : '#7c5cff88',
            }} />
          </div>
        ))}
      </div>
      <div className="mute mono" style={{ fontSize: 11, textAlign: 'right', marginBottom: 4 }}>
        위치별 손실 (예시 값)
      </div>

      {/* mask 상태 요약 */}
      <div className="mono" style={{ fontSize: 11, marginTop: 8, padding: '8px 10px', background: '#0a0a0f', borderRadius: 6, borderLeft: `3px solid ${maskOn ? 'var(--accent)' : 'var(--danger)'}` }}>
        위치 {pos}에서 볼 수 있는 과거 입력: {tfInputs.slice(0, pos + 1).map((t, i) => (
          <span key={i} className="chip" style={{ padding: '1px 6px', fontSize: 11, marginRight: 3 }}>{t}</span>
        ))}
        <br />
        가려진 미래 입력: {tfInputs.slice(pos + 1).map((t, i) => {
          const globalIdx = pos + 1 + i
          const isLeak = !maskOn && globalIdx === pos + 1
          return (
            <span
              key={i}
              className="chip"
              style={{
                padding: '1px 6px', fontSize: 11, marginRight: 3,
                color: maskOn ? 'var(--text-mute)' : isLeak ? 'var(--danger)' : 'var(--text-dim)',
                borderColor: isLeak ? 'var(--danger)' : 'var(--border)',
                textDecoration: maskOn ? 'line-through' : 'none',
              }}
            >
              {t}{isLeak ? ' = 정답!' : ''}
            </span>
          )
        })}
      </div>
      {!maskOn && (
        <div className="callout warn" style={{ fontSize: 12, marginTop: 8 }}>
          <b>Mask OFF.</b> 위치 {pos}가 다음 입력 "{tfInputs[pos + 1] ?? '(문장 끝)'}"을 볼 수 있습니다.
          그런데 그 입력은 <b>바로 이 위치의 정답</b>이라, 모델이 답을 미리 보고 손실을 낮춥니다. 학습·추론 분포가 무너지는 지점이에요.
          <br /><span className="mute" style={{ fontSize: 11 }}>이 데모는 실제 재학습을 돌리지 않습니다.</span>
        </div>
      )}

      {/* ── 생성 줄 ── */}
      <div className="mono dim" style={{ fontSize: 11, marginTop: 18, marginBottom: 6 }}>생성 (inference) · 모델이 뽑은 토큰이 다음 입력이 됩니다</div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${N}, minmax(0, 1fr))`, gap: 6, marginBottom: 6 }}>
        {gen.map((g, i) => {
          const inputFromFlip = genFlipAt !== null && i > genFlipAt
          return (
            <div
              key={i}
              style={{
                padding: '6px 4px', fontSize: 12, textAlign: 'center',
                border: '1px solid',
                borderColor: inputFromFlip ? 'var(--danger)' : 'var(--border-strong)',
                background: inputFromFlip ? '#1e0a12' : '#0a0a0f',
                borderRadius: 6,
              }}
            >
              <div className="mono" style={{ color: inputFromFlip ? 'var(--danger)' : 'var(--text)' }}>{g.input}</div>
              <div className="mono mute" style={{ fontSize: 11 }}>pos {i}</div>
            </div>
          )
        })}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${N}, minmax(0, 1fr))`, gap: 6, marginBottom: 6 }}>
        {gen.map((g, i) => (
          <div
            key={i}
            className="mono"
            style={{
              padding: '6px 4px', fontSize: 12, textAlign: 'center',
              color: g.wasCorrect ? 'var(--accent)' : 'var(--danger)',
              border: '1px solid', borderColor: g.wasCorrect ? 'var(--border)' : 'var(--danger)',
              borderRadius: 6,
            }}
          >
            {g.wasCorrect ? '✓ ' : '✗ '}{g.predicted}
          </div>
        ))}
      </div>
      {/* 되먹임 화살표 */}
      <svg viewBox={`0 0 ${N * 100} 30`} width="100%" style={{ maxWidth: 640, display: 'block', margin: '2px 0 8px' }} aria-hidden="true">
        <defs>
          <marker id="tfg-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill="var(--text-mute)" />
          </marker>
          <marker id="tfg-arr-r" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill="var(--danger)" />
          </marker>
        </defs>
        {gen.slice(0, -1).map((_, i) => {
          const x1 = 50 + i * 100
          const x2 = 50 + (i + 1) * 100
          const isRed = genFlipAt !== null && i + 1 > genFlipAt
          return (
            <path
              key={i}
              d={`M${x1} 4 Q ${(x1 + x2) / 2} 26 ${x2} 4`}
              stroke={isRed ? 'var(--danger)' : 'var(--text-mute)'}
              strokeWidth="1.2" fill="none"
              markerEnd={isRed ? 'url(#tfg-arr-r)' : 'url(#tfg-arr)'}
            />
          )
        })}
      </svg>

      <div className="hstack" style={{ gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
        <span className="dim mono" style={{ fontSize: 12 }}>생성 오답 삽입 위치:</span>
        {Array.from({ length: N - 1 }, (_, i) => i + 1).map((i) => (
          <button
            key={i}
            className={genFlipAt === i ? 'primary' : ''}
            onClick={() => setGenFlipAt(i)}
          >
            pos {i}
          </button>
        ))}
        <button onClick={() => setGenFlipAt(null)}>정상 생성</button>
      </div>

      <div className="callout" style={{ fontSize: 12 }}>
        <b>먼저 예측해 보세요.</b> 생성 줄에서 pos {genFlipAt ?? 2}를 틀리게 하면, 이후 위치의 <b>입력</b>은 왜 학습 줄과 달라질까요?
        학습 줄은 어떤 위치가 틀려도 다음 입력이 데이터셋의 정답이라 그대로예요 — 이것이 학습·추론 분포 차이(exposure bias)의 씨앗입니다.
      </div>

      <div className="dim" style={{ fontSize: 12, marginTop: 8, lineHeight: 1.7 }}>
        Q1. 학습에서 이전 예측이 틀려도 다음 위치의 입력은? → <b>데이터셋의 정답 토큰</b>.<br />
        Q2. 정답이 이미 문장 안에 있는데도 mask가 필요한 이유는? → 위치 i+1의 <b>입력 자체</b>가 위치 i의 정답이라 mask 없으면 커닝.
      </div>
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
