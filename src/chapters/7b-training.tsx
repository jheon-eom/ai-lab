import { useMemo, useState } from 'react'
import { AdvancedSection } from '../components/AdvancedSection'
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
        lead="추론은 가중치를 그대로 쓰는 계산이고, 학습은 그 가중치를 고쳐 가는 과정입니다. 방법은 단순합니다. 문제를 풀게 하고, 틀린 만큼 가중치를 조금 고치고, 이것을 셀 수 없이 반복합니다(큰 LLM은 수조 개가 넘는 토큰을 읽으며 수십만~수백만 번 고칩니다). 이 장에서는 텍스트 생성 모델의 기본 사전학습인 '다음 토큰 예측'부터 살펴봅니다."
      />

      <LabShortcut anchor="training-vs-inference" label="학습 vs 추론 실습으로 바로가기" />

      <LearningObjectives items={[
        '학습을 "예측 → 손실 → 기울기 → 가중치 수정"의 반복으로 설명하고, 추론과 무엇이 다른지 말한다.',
        '손실 · 기울기 · 학습률이 각각 무엇인지, 학습률이 너무 크거나 작으면 어떻게 되는지 설명한다.',
        '역전파가 왜 필요한지 말한다: 가중치 수십억 개의 기울기를 한 번에 구하기 위해서다.',
        'LLM의 손실이 "정답 토큰에 준 확률의 −log"임을 알고, 학습 때 뒤 토큰을 가려야 하는 이유를 설명한다.',
        '사전학습 · 지시 튜닝 · 선호 정렬이 각각 무엇을 보고 무엇을 얻는지 구분한다.',
        '(심화) 학습 손실과 검증 손실을 비교해 과적합을 알아보고, 데이터 누수가 평가를 왜곡하는 이유를 설명한다.',
      ]} />

      <ChapterTerms ids={['training', 'loss', 'gradient', 'lr', 'backprop']} />

      <section id="training-idea" className="section">
        <h2>학습이란: 틀린 만큼 조금씩 고치는 일</h2>
        <p>
          뉴런 장에서 <Term id="weight">가중치</Term>를 음향 믹서의 손잡이에 비유했습니다. 손잡이 배치가 바뀌면 같은 입력에도 다른 결과가 나옵니다.
          그런데 LLM에는 손잡이가 수십억 개 있어서 사람이 하나씩 맞출 수 없습니다.
          <Term id="training">학습</Term>은 이 손잡이를 <b>자동으로</b> 맞추는 방법이고, 네 단계를 반복합니다.
        </p>
        <ol style={{ color: 'var(--text-dim)', lineHeight: 1.9, paddingLeft: 20, maxWidth: 780 }}>
          <li><b>예측.</b> 지금 가중치로 문제를 풀어 봅니다.</li>
          <li><b>손실.</b> 정답과 비교해 얼마나 틀렸는지를 숫자 하나로 잽니다. 이 숫자가 <Term id="loss">손실</Term>입니다.</li>
          <li><b>기울기.</b> 가중치마다 "이것을 어느 쪽으로 돌려야 손실이 줄어드는가"를 알아냅니다. 이 정보가 <Term id="gradient">기울기</Term>입니다.</li>
          <li><b>가중치 수정.</b> 모든 가중치를 그 방향으로 아주 조금 옮깁니다.</li>
        </ol>
        <p>
          한 번 고쳐서는 거의 달라지지 않습니다. 문제를 바꿔 가며 이 네 단계를 수없이 반복하면 손실이 서서히 줄어듭니다.
          이 장은 네 단계를 하나씩 풀어 봅니다.
        </p>
      </section>

      <section id="training-data" className="section">
        <h2>문제와 정답은 어디서 오나: 학습 데이터</h2>
        <p>
          텍스트 생성 모델의 기본 사전학습 문제는 <b>앞의 글을 보고 다음에 올 토큰을 맞히는 것</b>입니다.
          "오늘 날씨가"까지 보여 주고 다음 토큰을 묻는 식입니다. 이 문제는 정답을 따로 만들 필요가 없습니다.
          <b> 사람이 이미 써 놓은 글</b>에 다음 토큰이 그대로 있기 때문입니다.
          학습에 쓰는 이 방대한 글 묶음을 <b>학습 데이터</b>라고 부릅니다. 사람에게 책과 수업 자료가 하는 역할을 LLM에게는 이 글이 합니다.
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

      <section id="training-sgd" className="section">
        <h2>손실 → 기울기 → 경사하강</h2>
        <p>
          가중치가 하나뿐인 가장 단순한 경우부터 봅니다. 가중치를 w라 하고, <Term id="loss">손실</Term>이
          <span className="mono"> (w − 3)²</span>이라고 합시다. w가 3일 때 손실이 0으로 가장 작고, 3에서 멀어질수록 커집니다.
          우리는 답이 3인 것을 알지만 컴퓨터는 모릅니다. 컴퓨터가 쓸 수 있는 것은 <b>지금 서 있는 자리의 경사</b>뿐입니다.
        </p>
        <p>
          <Term id="gradient">기울기</Term>는 "w를 아주 조금 늘리면 손실이 얼마나 늘어나는가"입니다. 그래프에서는 그 지점의 경사입니다.
          기울기가 양수면 w를 늘릴 때 손실이 커진다는 뜻이므로 w를 <b>줄여야</b> 하고, 음수면 <b>늘려야</b> 합니다.
          이 예에서 기울기는 <span className="mono">2 × (w − 3)</span>입니다(미분으로 구한 값이고, 여기서는 결과만 쓰면 됩니다).
        </p>
        <p>
          그래서 규칙은 한 줄입니다. <span className="mono">새 w = w − 학습률 × 기울기</span>.
          안개 낀 산에서 발밑의 경사만 보고 내리막 쪽으로 한 걸음씩 내려가는 것과 같아서 <b>경사하강</b>이라고 부릅니다.
          <Term id="lr">학습률</Term>은 보폭입니다. 너무 크면 골짜기를 건너뛰어 양쪽을 오가거나 점점 멀어지고, 너무 작으면 한참 걸립니다.
          아래에서 학습률을 바꿔 보세요.
        </p>
        <SGDDemo />
      </section>

      <section id="training-backprop" className="section">
        <h2>가중치가 수십억 개일 때: 역전파</h2>
        <p>
          실제 모델은 가중치가 수십억 개이고 여러 층으로 쌓여 있습니다. 가중치마다 기울기가 하나씩 필요합니다.
          가중치를 하나씩 조금 바꿔 보며 손실의 변화를 재는 방법은 계산을 수십억 번 해야 해서 쓸 수 없습니다.
        </p>
        <p>
          <Term id="backprop">역전파</Term>는 이것을 한 번에 해결합니다. 손실에서 출발해 <b>출력 쪽에서 입력 쪽으로 거슬러 올라가며</b>,
          뒤쪽 층에서 이미 구한 값을 앞쪽 층 계산에 다시 씁니다. 결과가 나빴을 때 책임을 마지막 단계부터 앞 단계로 차례로 나눠 묻는 것과 비슷합니다.
          수학에서는 이 계산 규칙을 <b>연쇄 법칙</b>이라고 합니다. 여러 단계를 거친 변화의 비율은 각 단계의 비율을 곱한 것과 같다는 규칙입니다.
        </p>
        <p>
          아래는 가중치가 두 개인 아주 작은 신경망입니다. 화면의 <span className="mono">∂L/∂w</span>는
          "w를 조금 바꾸면 손실 L이 얼마나 바뀌는가", 곧 w의 기울기로 읽으면 됩니다.
        </p>
        <BackpropTiny />
      </section>

      <section id="training-loss" className="section">
        <h2>LLM의 손실: 정답 토큰에 준 확률</h2>
        <p>
          LLM은 다음 토큰을 하나로 찍지 않고, 가능한 모든 토큰에 확률을 나눠 줍니다. 손실은 그중 <b>정답 토큰에 준 확률 p</b>만 봅니다.
          손실은 <span className="mono">−log p</span>입니다. p가 1이면 0, 0.5면 약 0.69, 0.01이면 약 4.6입니다.
          정답에 낮은 확률을 줄수록 손실이 가파르게 커집니다. <b>자신 있게 틀릴수록 크게 벌하는</b> 셈입니다.
          이 손실의 이름이 교차 엔트로피(cross-entropy)입니다.
        </p>
        <p>
          문장 하나는 문제 하나가 아니라 <b>여러 문제</b>입니다. "The cat sat"에서는 "The" 다음, "The cat" 다음, "The cat sat" 다음이 각각 문제입니다.
          학습은 이 문제들의 손실을 한꺼번에 구해 평균을 냅니다.
        </p>
        <div className="callout">
          <b>여기서 ‘정답’은 원문에 실제로 나온 토큰입니다.</b> 원문의 주장이 사실이라는 뜻은 아닙니다.
          다음 토큰을 잘 예측하는 능력과 사실을 확인하는 능력을 구분해야 합니다.
          학습 자료에 오류나 편향이 있으면 그 패턴도 학습할 수 있습니다.
        </div>
        <NextTokenLoss />
      </section>

      <section id="training-vs-inference" className="section">
        <h2>정리 실습: 학습 vs 추론, 무엇이 다른가</h2>
        <p>
          앞에서 본 예측 → 손실 → 기울기 → 가중치 수정을 한 번에 돌려 볼 차례입니다.
          같은 모형·같은 입력으로 <b>추론</b>과 <b>학습</b>이 각각 무엇을 바꾸는지 나란히 확인해 보세요.
          왼쪽 패널은 입력만 바꿉니다(가중치는 그대로). 오른쪽 패널은 정답 토큰을 정해 한 번 학습시키면
          가중치가 옮겨지고, 그 결과 정답의 확률이 오르고 다른 확률이 내려갑니다.
        </p>
        <TrainingVsInferenceLab />

        <div className="grid-2" style={{ marginTop: 24 }}>
          <div className="card">
            <div className="chip" style={{ marginBottom: 8 }}>학습</div>
            <ul className="dim" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
              <li>예측 → <b>손실</b> → 기울기 → <b>가중치 수정</b>을 반복합니다.</li>
              <li>가중치가 <b>바뀝니다</b>.</li>
              <li>기울기를 구하려면 중간 계산값을 버리지 못하고 <b>보관</b>해야 해서 메모리가 많이 듭니다.</li>
            </ul>
          </div>
          <div className="card">
            <div className="chip accent" style={{ marginBottom: 8 }}>추론</div>
            <ul className="dim" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
              <li>예측만 합니다.</li>
              <li>가중치는 <b>고정</b>이고 읽기만 합니다.</li>
              <li>역전파용 중간값은 보관하지 않습니다. 다음 토큰에서 다시 쓸 <b>KV 캐시</b> 등은 따로 남깁니다.</li>
            </ul>
          </div>
        </div>
      </section>

      <section id="training-causal-mask" className="section">
        <h2>답을 미리 못 보게 가린다 (causal mask)</h2>
        <p>
          한 문장의 모든 위치를 한꺼번에 채점하려면 문장 전체를 모델에 넣어야 합니다. 그러면 문제가 하나 생깁니다.
          "The cat" 다음을 맞혀야 하는데, 정답 "sat"이 입력에 이미 들어 있습니다.
          모델이 뒤 토큰을 볼 수 있다면 <b>답을 보고 베끼는 법</b>만 배웁니다. 학습 중에는 손실이 낮게 나오지만,
          실제로 글을 쓸 때는 뒤 토큰이 아직 없으므로 완전히 무너집니다.
        </p>
        <p>
          그래서 각 위치가 <b>자기 자신과 앞의 토큰만</b> 보도록 뒤를 가립니다. 이 가림막이 causal mask이고, 어텐션 장에서 어떻게 계산되는지 다룹니다.
          가림막을 끄면 무슨 일이 생기는지는 아래 심화 실습에서 직접 해 볼 수 있습니다.
        </p>
      </section>

      <section id="training-stages" className="section">
        <h2>사전학습 · 지시 튜닝 · 선호 정렬 — 단계별 학습</h2>
        <p>
          우리가 쓰는 채팅 모델은 한 번의 학습으로 만들어지지 않습니다. 먼저 방대한 글로 언어 자체를 익히고,
          그다음 질문에 답하는 형식과 사람이 좋다고 여기는 답의 방향을 차례로 익힙니다.
        </p>
        <div className="grid-2">
          <Stage
            name="사전학습 (pretraining)"
            what="웹·책·코드 등 방대한 글로 다음 토큰 맞히기만 반복합니다."
            data="수조 토큰"
            loss="다음 토큰 맞히기 (교차 엔트로피)"
            outcome="언어와 지식이 파라미터에 스며듦. 아직 질문에 답하는 형식은 모름."
            color="#b8b2fc"
          />
          <Stage
            name="지시 튜닝 (SFT · instruction tuning)"
            what="(지시, 답변) 쌍을 보여 주고, 답변 부분만 채점합니다."
            data="수만~수십만 예시"
            loss="같은 손실을 답변 부분에만"
            outcome="user/assistant 대화 형식을 지키고 지시를 따르는 습관."
            color="#00ffb0"
          />
          <Stage
            name="선호 정렬 (RLHF · DPO 등)"
            what="선호 데이터로 응답을 조정합니다. RLHF는 보상 모델 등을 이용한 강화학습, DPO는 선호 쌍을 이용한 직접 최적화입니다."
            data="수만~수십만 쌍"
            loss="보상 기반 정책 최적화 또는 선호 비교 손실"
            outcome="안전성·유용성·말투 같은 사람의 판단을 반영."
            color="#f2af55"
          />
          <Stage
            name="추가 학습 (파인튜닝)"
            what="특정 업무나 분야에 맞게 조금 더 학습합니다. 원하는 입력과 바람직한 출력의 예시로 행동을 바꾸는 경우가 많고, 분야 글을 이어서 학습하기도 합니다. 원래 가중치는 그대로 두고 작은 보조 행렬만 학습하는 방법(LoRA 등)도 씁니다."
            data="목적에 따라 수천 개 예시(행동 바꾸기)부터 수십억 토큰(분야 글 이어 학습)까지"
            loss="위 손실 중 하나"
            outcome="분야 전문성과 문체. 설정에 따라 결과가 크게 흔들릴 수 있음."
            color="#fda581"
          />
        </div>
      </section>

      <section id="training-cost" className="section">
        <h2>왜 학습은 추론보다 훨씬 무거운가</h2>
        <ul style={{ color: 'var(--text-dim)', lineHeight: 1.9, paddingLeft: 20, maxWidth: 780 }}>
          <li><b>기울기도 저장해야 합니다.</b> 가중치마다 기울기가 하나씩 있으므로, 가중치와 같은 개수의 숫자가 더 필요합니다.</li>
          <li><b>가중치를 얼마나 옮길지 정하는 보조 값도 둡니다.</b> 널리 쓰는 Adam은 가중치마다 숫자 두 개(m, v)를 더 기억합니다.</li>
          <li><b>중간 계산값을 버리지 못합니다.</b> 역전파가 거슬러 올라갈 때 각 층의 중간값을 다시 쓰기 때문에, 보관하거나, 메모리를 아끼기 위해 일부를 나중에 재계산합니다.</li>
          <li><b>반복 횟수가 많습니다.</b> 추론은 질문 하나에 답 하나를 만들면 끝나지만, 대규모 사전학습은 방대한 토큰을 처리하며, 규모와 반복 횟수는 학습 계획에 따라 달라집니다.</li>
        </ul>
        <p>
          그래서 같은 모델이라도 학습에는 추론의 몇 배에서 십수 배의 메모리가 들고, 여러 대의 GPU를 묶어야 합니다.
          우리가 모델을 쓸 때는 이 부담이 없습니다. 이미 만들어진 가중치를 읽기만 하기 때문입니다.
        </p>
      </section>

      <AdvancedSection
        id="training-generalization"
        title="많이 외웠는가, 처음 보는 문제도 푸는가: 일반화와 과적합"
        summary="학습용 · 검증용 · 시험용으로 자료를 나누는 이유, 저장 시점 고르기 연습, 데이터 누수 점검."
        prereq="평가 이야기는 프롬프트 평가 장과 프롬프트·RAG·파인튜닝 선택 장에서 업무 관점으로 다시 나옵니다."
      >
        <section className="section">
          <p>
            연습 문제의 손실만 계속 낮아진다고 좋은 모델이 된 것은 아닙니다.
            <b>처음 보는 자료에서도 잘 작동하는 능력</b>을 일반화라고 합니다.
            연습 자료에는 잘 맞지만 새 자료에서는 성능이 나빠지는 현상이 <b><Term id="overfitting">과적합</Term></b>입니다.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: 16 }}>
            <div className="card">
              <h3>학습용 · 가중치 수정</h3>
              <p>이 자료의 손실로 역전파하고 가중치를 바꿉니다.</p>
            </div>
            <div className="card">
              <h3>검증용 · 방법 선택</h3>
              <p>학습률·학습 횟수·저장 시점을 고릅니다. 이 자료로 역전파하지 않습니다.</p>
            </div>
            <div className="card">
              <h3>시험용 · 마지막 확인</h3>
              <p>선택을 마친 뒤 한 번 평가합니다. 점수를 보고 계속 고치면 시험용도 검증용이 됩니다.</p>
            </div>
          </div>
          <GeneralizationDecision />
          <div className="callout">
            <b>데이터 누수 점검:</b> 같은 문서의 복사본을 학습용과 검증용에 나누면 ‘처음 보는 자료’가 아닙니다.
            고객별 대화라면 같은 고객을 묶고, 미래를 예측하는 업무라면 시간 순서로 나눠야 할 수 있습니다.
            중복·유사 문서와 전처리 과정까지 확인한 뒤, 실제 사용 환경과 닮은 자료로 평가하세요.
          </div>
          <p className="dim">
            더 읽기: <a href="https://developers.google.com/machine-learning/crash-course/overfitting/dividing-datasets" target="_blank" rel="noreferrer">Google ML Crash Course · 데이터 분리</a>,{' '}
            <a href="https://en.d2l.ai/chapter_linear-regression/generalization.html" target="_blank" rel="noreferrer">Dive into Deep Learning · 일반화</a>.
          </p>
        </section>
      </AdvancedSection>

      <AdvancedSection
        id="training-causal-lab"
        title="실습: 가림막을 끄면 무슨 일이 생기나 · 학습과 생성의 입력 차이"
        summary="causal mask를 켜고 끄며 각 위치가 무엇을 보는지, 학습 줄과 생성 줄의 입력이 어떻게 다른지 봅니다."
        prereq="어텐션 장을 읽고 오면 실습 화면이 잘 읽힙니다."
      >
        <section className="section">
          <TeacherForceVsGen />
        </section>
      </AdvancedSection>

      <AdvancedSection
        id="training-memory-detail"
        title="학습 메모리 계산: 기울기 · optimizer state · 활성값"
        summary="'몇 배에서 십수 배'가 어디서 나오는지 항목별 바이트 수로 따져 봅니다."
        prereq="정밀도 장(fp16, fp32)과 메모리 계층 장을 보고 오면 숫자가 읽힙니다."
      >
        <section className="section">
          <div className="callout warn">
            <b>메모리 부담 감각</b> (fp16 기준):
            <ul style={{ margin: '8px 0 0', paddingLeft: 18, lineHeight: 1.8 }}>
              <li>가중치: params × 2 bytes</li>
              <li>기울기: params × 2~4 bytes (저장 정밀도에 따라 다름)</li>
              <li>fp32 원본 가중치를 별도로 유지하는 구성: params × 4 bytes 추가</li>
              <li>Adam optimizer state: params × 8 bytes (fp32 m, v 두 개). 가중치를 얼마나 옮길지 정하는 데 쓰는, 파라미터마다 따로 기억하는 값입니다.</li>
              <li>활성값(역전파에 쓰려고 보관): 시퀀스·배치·층 수에 비례해 <b>수십~수백 GB</b></li>
            </ul>
            <b>위 예시 구성은 파라미터당 12~18 bytes에 활성값·작업 공간이 추가</b>됩니다. 파라미터 개수에 바이트를 곱하는 계산이며, fp16 가중치 메모리의 12~18배라는 뜻은 아닙니다. 그래서 대형 모델 학습은 곧바로 멀티 GPU/노드 · ZeRO/FSDP · activation checkpointing 등의 이야기로 갑니다.
            추론에서는 역전파용 기울기와 optimizer state가 필요하지 않습니다. 실제 메모리는 배치·문맥 길이·분산 방식까지 함께 봐야 합니다.
            {' '}<a href="https://huggingface.co/docs/transformers/v4.33.2/model_memory_anatomy" target="_blank" rel="noreferrer">계산 근거: Hugging Face · 학습 메모리 구성</a>.
          </div>
          <p>
            결과의 재현성도 다릅니다. 학습은 배치·시퀀스 길이·데이터를 섞는 순서가 결과에 영향을 줍니다.
            추론에서도 샘플링의 난수, 비결정적 연산, 하드웨어·정밀도·배치 구성 차이가 결과에 영향을 줄 수 있습니다. 같은 시드만으로 모든 환경의 결과가 같아지지는 않습니다.
          </p>
        </section>
      </AdvancedSection>

      <AdvancedSection
        id="training-exposure"
        title="Teacher forcing과 exposure bias, 그리고 SFT/RLHF에 대한 오해"
        summary="학습 때는 원문을, 생성 때는 자기 출력을 입력으로 쓴다는 차이와, 그것이 지시 튜닝·선호 정렬과 무슨 관계인지."
        prereq="위 심화 실습(가림막 켜고 끄기, 학습 줄 vs 생성 줄)을 해 보고 오면 바로 이어집니다."
      >
        <section className="section">
          <div className="callout">
            <b>Teacher forcing</b>: 학습 중에는 매 위치의 입력으로 모델이 방금 뽑은 토큰이 아니라 <b>데이터셋의 정답 토큰</b>을 씁니다.
            이렇게 하면 causal mask 아래에서 모든 위치의 손실을 <b>한 번의 forward로 병렬 계산</b>할 수 있어 한 스텝이 훨씬 저렴해집니다.
            각 위치의 손실에 대한 기울기는 <b>정상적으로 역전파</b>되어 여러 위치에서 공유하는 가중치에 합쳐집니다 — 뒤로 전파가 없다는 뜻이 아니에요.
            다만 학습 때는 <b>이전 예측 오류가 뒤 입력에 누적</b>되지 않지만 실제 추론에서는 누적되므로 학습·추론 분포 차이(<b>exposure bias</b>)가 생깁니다.
          </div>
          <div className="callout warn">
            <b>SFT/RLHF는 exposure bias 해소용이 아닙니다.</b>
            <ul style={{ margin: '6px 0 0', paddingLeft: 18, lineHeight: 1.75 }}>
              <li><b>Instruction tuning (SFT)</b>: 사람이 만든 (지시, 답변) 쌍으로 <b>다음 토큰 예측을 계속</b>하되, 손실을 <b>답변 부분에만</b> 걸어 <b>지시를 따르는 습관과 채팅 형식</b>을 학습시킵니다. 여전히 teacher forcing 방식으로 훈련합니다.</li>
              <li><b>RLHF / DPO</b>: (좋은 답, 나쁜 답) 비교 데이터로 <b>사람 선호에 가까운 응답을 더 자주 만들도록 정렬</b>합니다. 안전성·유용성·톤 같은 사람 판단을 반영하는 것이 목적이고, exposure bias 해소는 부수적 효과에 가깝습니다. RLHF의 보상 모델은 선호 비교로 학습할 수 있지만, 응답 모델은 그 보상을 이용해 별도로 최적화합니다. DPO는 선호 쌍에서 응답 모델을 직접 최적화합니다.</li>
              <li>노출 편향 자체를 완화하려는 별도 기법(scheduled sampling, minimum-risk training 등)은 존재하지만, SFT와 선호 정렬을 그 목적만으로 설명할 수는 없습니다.</li>
            </ul>
          </div>
          <p className="dim">
            원 논문: <a href="https://arxiv.org/abs/2203.02155" target="_blank" rel="noreferrer">InstructGPT · RLHF 학습 절차</a>,{' '}
            <a href="https://arxiv.org/abs/2305.18290" target="_blank" rel="noreferrer">DPO · 직접 선호 최적화</a>.
          </p>
        </section>
      </AdvancedSection>

      <Quiz
        chapterId="training"
        questions={[
          {
            q: '손실이 (w−3)²이고 기울기가 2(w−3)일 때, w=7에서 학습률 1.0으로 경사하강을 돌리면?',
            options: ['한 스텝 만에 w=3에 도달해 멈춘다', 'w=−1과 w=7 사이를 계속 오간다', '스텝마다 3에서 더 멀어지며 발산한다', '조금씩 줄어들며 w=3으로 수렴한다'],
            answer: 1,
            explain: '새 w = w − 학습률 × 기울기. w=7 → 기울기 8 → 7 − 8 = −1 → 기울기 −8 → −1 + 8 = 7. 보폭이 너무 커서 골짜기 양쪽을 오갑니다. 한 스텝에 도달하는 것은 학습률 0.5, 발산은 1보다 클 때예요.',
            review: { label: '손실 → 기울기 → 경사하강', href: 'training-sgd' },
          },
          {
            q: 'LLM의 손실을 정답 토큰의 확률 p에 대해 −log p로 잡으면 어떤 성질이 생기는가?',
            options: [
              '−log를 씌워야만 확률을 미분할 수 있게 되어, 그때부터 기울기가 생긴다',
              '정답에 낮은 확률을 줄수록, 곧 자신 있게 틀릴수록 손실이 가파르게 커진다',
              '위치마다 손실 크기가 같아져, 평균을 내기 쉬워진다',
              '손실이 항상 0과 1 사이에 들어와 학습이 안정된다',
            ],
            answer: 1,
            explain: 'p가 1이면 손실 0, p가 0에 가까워지면 손실이 한없이 커집니다. 다만 실제 가중치 변화량은 손실값 자체가 아니라 기울기·학습률·최적화 방식에 의해 정해집니다.',
            review: { label: 'LLM의 손실: 정답 토큰에 준 확률', href: 'training-loss' },
          },
          {
            q: 'causal mask 없이 학습하면 어떻게 되는가?',
            options: [
              '학습 손실이 빨리 줄고, 그만큼 추론 품질도 함께 좋아진다',
              '학습 중 손실은 낮아 보이지만, 실제로 글을 쓸 때 무너진다 (답을 보고 베끼는 법만 배움)',
              '모든 위치를 한꺼번에 보느라 기울기가 폭발해 학습이 멈춘다',
              '차이가 없다. mask는 생성(추론)할 때만 필요한 장치다',
            ],
            answer: 1,
            explain: '학습 때는 문장 전체가 입력에 들어 있어서, 가리지 않으면 각 위치가 바로 뒤의 정답을 볼 수 있습니다. 실제 생성에서는 뒤 토큰이 아직 없습니다.',
            review: { label: '답을 미리 못 보게 가린다 (causal mask)', href: 'training-causal-mask' },
          },
          {
            q: '같은 모델인데 학습이 추론보다 메모리를 훨씬 많이 쓰는 주된 이유는?',
            options: [
              '학습 데이터 전체를 GPU 메모리에 한꺼번에 올려 두어야 하기 때문',
              '학습 때는 KV 캐시를 모든 층에서 훨씬 길게 유지해야 하기 때문',
              '가중치 외에 기울기·optimizer 상태와 역전파용 활성값까지 들고 있기 때문',
              '학습 때는 가중치를 층마다 여러 벌 복사해 두고 번갈아 쓰기 때문',
            ],
            answer: 2,
            explain: '학습은 파라미터마다 기울기와 Adam의 m·v를 더 두고, backward를 위해 층별 활성값도 저장합니다. 추론은 가중치를 읽기만 하고 활성값은 흘려보내요.',
            review: { label: '왜 학습은 추론보다 훨씬 무거운가', href: 'training-cost' },
          },
          {
            q: '지시튜닝(SFT)이 사전학습과 다른 점으로 알맞은 것은?',
            options: [
              '(지시, 답변) 쌍을 쓰고, 다음 토큰 손실을 답변 부분에만 건다',
              '좋은 답과 나쁜 답을 비교하는 선호 손실로 손실 자체를 바꾼다',
              '가중치는 그대로 두고 채팅 템플릿만 토크나이저에 추가한다',
              '수조 토큰의 웹 문서로 다음 토큰 예측을 처음부터 다시 한다',
            ],
            answer: 0,
            explain: 'SFT도 여전히 다음 토큰 예측(교차 엔트로피 손실)이지만, 데이터가 (지시, 답변) 쌍이고 손실을 답변 부분에만 겁니다. 좋은 답·나쁜 답 비교는 선호 정렬(RLHF·DPO) 단계의 일입니다.',
            review: { label: '사전학습 · 지시 튜닝 · 선호 정렬', href: 'training-stages' },
          },
        ]}
      />
    </>
  )
}

// 판단 연습을 위한 고정 예시. 실제 모델을 학습하거나 측정한 결과가 아닙니다.
function GeneralizationDecision() {
  const [selected, setSelected] = useState<number | null>(null)
  const checkpoints = [
    { step: '1차 저장', train: '1.80', validation: '1.90', feedback: '학습용과 검증용 모두 손실이 높습니다. 2차에서는 두 손실이 함께 낮아지므로 더 나은 후보가 있습니다.' },
    { step: '2차 저장', train: '0.90', validation: '1.10', feedback: '이 세 후보 중에서는 2차가 적절합니다. 검증 손실이 가장 낮습니다. 선택한 모델은 따로 남긴 시험 자료와 실제 업무 지표로 마지막에 확인합니다.' },
    { step: '3차 저장', train: '0.40', validation: '1.50', feedback: '학습 손실은 더 낮지만 검증 손실은 다시 올랐습니다. 과적합을 의심할 신호입니다. 이 예시에서는 검증 손실이 더 낮은 2차를 선택합니다.' },
  ]
  return (
    <div className="card padded" style={{ marginTop: 20 }}>
      <h3>판단 연습 · 어느 시점의 모델을 고를까요?</h3>
      <p className="dim">같은 검증 자료로 비교한 교육용 예시입니다. 두 손실 모두 낮을수록 좋습니다.</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: 16 }} role="group" aria-label="검증 손실로 저장 시점 선택">
        {checkpoints.map((checkpoint, index) => (
          <button key={checkpoint.step} type="button" aria-pressed={selected === index}
            onClick={() => setSelected(index)} className={selected === index ? 'primary' : ''}
            style={{ display: 'grid', gap: 6, padding: 16, textAlign: 'left', whiteSpace: 'normal' }}>
            <b>{checkpoint.step}</b>
            <span>학습 손실 {checkpoint.train}</span>
            <span>검증 손실 {checkpoint.validation}</span>
          </button>
        ))}
      </div>
      <div role="status" aria-live="polite" aria-atomic="true" style={{ marginTop: 16 }}>
        {selected === null ? '손실을 비교하고 저장 시점을 선택해 보세요.' : checkpoints[selected].feedback}
      </div>
    </div>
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
        <div>손실</div><b>{loss}</b>
        <div>얻는 것</div><b>{outcome}</b>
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
          <button className="primary" onClick={step}>▶ 한 걸음</button>
          <button onClick={() => reset(-1)}>처음부터 (w=−1)</button>
          <button onClick={() => reset(7)}>w=7에서 시작</button>
        </div>
      </div>

      <div className="hstack" style={{ marginBottom: 10 }}>
        <span className="dim">학습률</span>
        <input aria-label="학습률" type="range" min="0.02" max="1.1" step="0.02" value={lr} onChange={(e) => setLr(Number(e.target.value))} style={{ width: 240 }} />
        <span className="chip accent">lr = {lr.toFixed(2)}</span>
        {lr > 1 && <span className="chip" style={{ color: 'var(--danger)' }}>발산 (이 함수에서는 lr &gt; 1이면 항상)</span>}
      </div>

      <div className="hscroll-inner diagram-scroll">
        <svg role="img" aria-label="손실 곡선 위에서 가중치가 최솟값 쪽으로 이동하는 경로" viewBox={`0 0 ${W} ${H}`} style={{ minWidth: 540, width: '100%', maxWidth: 720 }}>
          <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke="#1a4434" />
          <line x1={toX(3)} y1={padT} x2={toX(3)} y2={H - padB} stroke="#b8b2fc44" strokeDasharray="3 4" />
          <text x={toX(3) + 4} y={padT + 12} fill="#bbaffd" fontSize="10" fontFamily="ui-monospace">min at w=3</text>
          <path d={curve} fill="none" stroke="#00ffb0" strokeWidth="2" />
          {history.map((h, i) => (
            <g key={i}>
              <circle cx={toX(h)} cy={toY(f(h))} r={i === history.length - 1 ? 6 : 3} fill={i === history.length - 1 ? '#f2af55' : '#00ffb0'} />
              {i > 0 && (
                <line
                  x1={toX(history[i - 1])} y1={toY(f(history[i - 1]))}
                  x2={toX(h)} y2={toY(f(h))}
                  stroke="#00ffb066" strokeWidth="1"
                />
              )}
            </g>
          ))}
          {/* axis labels */}
          <text x={W - padR - 4} y={H - padB + 14} fill="#b0b8bd" fontSize="10" textAnchor="end" fontFamily="ui-monospace">w</text>
          <text x={padL + 4} y={padT + 10} fill="#b0b8bd" fontSize="10" fontFamily="ui-monospace">손실</text>
        </svg>
      </div>

      <div className="hstack" style={{ marginTop: 10 }}>
        <span className="chip">step {history.length - 1}</span>
        <span className="chip">w = {w.toFixed(3)}</span>
        <span className="chip">loss = {f(w).toFixed(4)}</span>
        <span className="chip">|w − 3| = {Math.abs(w - 3).toFixed(3)}</span>
      </div>
      <div className="dim" style={{ fontSize: 12, marginTop: 8 }}>
        매 스텝 (w − 3)이 (1 − 2·lr)배가 됩니다. 그래서 lr ≈ 0.2 → 부드럽게 수렴 · lr = 0.5 → 한 스텝에 도달 · lr = 1.0 → 두 점 사이 진동 · lr &gt; 1 → 발산.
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
    { title: '역전파 1/5', detail: `∂L/∂ŷ = ŷ − target = ${dLoss_dy.toFixed(3)}   (손실 노드에서 출발)`, color: '#bbaffd' },
    { title: '역전파 2/5', detail: `∂L/∂w₂ = (∂L/∂ŷ)·h = ${dLoss_dy.toFixed(3)}·${h.toFixed(2)} = ${dLoss_dw2.toFixed(4)}   ⟵ w₂ 가중치 기울기`, color: '#bbaffd' },
    { title: '역전파 3/5', detail: `∂L/∂h = (∂L/∂ŷ)·w₂ = ${dLoss_dy.toFixed(3)}·${w2.toFixed(2)} = ${dLoss_dh.toFixed(3)}   (곱셈의 다른 쪽으로 전달)`, color: '#bbaffd' },
    { title: '역전파 4/5', detail: `∂L/∂zh = (∂L/∂h)·σ'(zh) = ${dLoss_dh.toFixed(3)}·${dSigmoid(zh).toFixed(3)} = ${dLoss_dzh.toFixed(4)}   (σ의 국소 미분)`, color: '#bbaffd' },
    { title: '역전파 5/5', detail: `∂L/∂w₁ = (∂L/∂zh)·x = ${dLoss_dzh.toFixed(3)}·${x.toFixed(2)} = ${dLoss_dw1.toFixed(4)}   ⟵ w₁ 가중치 기울기 (여러 미분이 곱해진 결과)`, color: '#bbaffd' },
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
    s === 'bwdActive' ? '#bbaffd' :
    s === 'bwdDone'   ? '#b8b2fc' :
    s === 'fwdActive' ? 'var(--accent)' :
    s === 'fwdDone'   ? '#00ffb066' :
    '#1a4434'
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
    if (updated) return '#281e08'
    if (kind === 'loss') return '#050a08'
    if (kind === 'weight') return '#040907'
    return '#040907'
  }
  function nodeStroke(kind: 'input' | 'inter' | 'loss' | 'weight' | 'const', updated: boolean) {
    if (updated) return 'var(--warn)'
    if (kind === 'loss') return 'var(--accent)'
    if (kind === 'weight') return '#bbaffd'
    if (kind === 'const') return '#b0b8bd'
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
          <button aria-label="처음 단계로" onClick={() => setGStep(0)} disabled={gStep === 0}>◀◀</button>
          <button onClick={goPrev} disabled={gStep === 0}>◀ 이전</button>
          <button className="primary" onClick={goNext} disabled={gStep === 10}>다음 ▶</button>
          {gStep === 10 && (
            <button className="primary" onClick={applyUpdate} style={{ background: 'var(--warn)', color: '#050a08' }}>
              ✔ Apply w 갱신
            </button>
          )}
        </div>
      </div>

      <div className="hstack" style={{ marginBottom: 10, gap: 6, flexWrap: 'wrap' }}>
        <span className="chip" style={{ background: phase === 'forward' ? '#050a08' : 'transparent', color: phase === 'forward' ? 'var(--accent)' : 'var(--text-dim)' }}>순전파</span>
        <span className="chip" style={{ background: phase === 'backward' ? '#261c33' : 'transparent', color: phase === 'backward' ? '#bbaffd' : 'var(--text-dim)' }}>역전파</span>
        <span className="chip" style={{ background: phase === 'update' ? '#080f14' : 'transparent', color: phase === 'update' ? 'var(--warn)' : 'var(--text-dim)' }}>갱신</span>
        <span className="mute" style={{ fontSize: 12 }}>step {gStep} / 10</span>
      </div>

      {/* 관찰 질문 */}
      <div className="callout" style={{ marginBottom: 12 }}>
        <b>먼저 예측해 보세요.</b> 기본값에서 w₂만 −1.2 → +1.2로 뒤집으면 ∂L/∂w₁의 부호도 뒤집힐까요?
        힌트: w₂는 ∂L/∂w₁에 곱해지는 항이면서, ŷ = w₂·h를 거쳐 (ŷ − t)도 함께 바꿉니다. 슬라이더로 확인한 뒤 아래 답과 비교해 보세요.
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
                <path d="M0,0 L10,5 L0,10 z" fill="#bbaffd" />
              </marker>
              <marker id="arr-bwd-dim" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" fill="#b8b2fc" />
              </marker>
            </defs>
  
            {/* 배경 가이드 */}
            <text x={10} y={16} fill="#b0b8bd" fontSize="10" fontFamily="ui-monospace">순전파 →</text>
            <text x={10} y={252} fill="#b0b8bd" fontSize="10" fontFamily="ui-monospace">← 역전파</text>
  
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
                      fill={st === 'bwdActive' ? '#bbaffd' : '#bbaffd'}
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
                    fill={st === 'fwdActive' ? 'var(--accent)' : st === 'fwdDone' ? '#00ffb0aa' : '#b0b8bd'}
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
                      fill={st === 'bwdActive' ? '#bbaffd' : '#bbaffd'}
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
          background: '#040907',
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
            <button onClick={stepMany}>▶▶ 50걸음 자동 학습</button>
            <button onClick={resetAll}>처음으로</button>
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
            <div style={{ color: 'var(--text-dim)' }}>∂L/∂w₂ = <b style={{ color: '#bbaffd' }}>{dLoss_dw2.toFixed(4)}</b></div>
            <div style={{ color: 'var(--text-dim)' }}>∂L/∂h  = <b>{dLoss_dh.toFixed(3)}</b></div>
            <div style={{ color: 'var(--text-dim)' }}>∂L/∂zh = <b>{dLoss_dzh.toFixed(4)}</b></div>
            <div style={{ color: 'var(--text-dim)' }}>∂L/∂w₁ = <b style={{ color: '#bbaffd' }}>{dLoss_dw1.toFixed(4)}</b></div>
          </div>
        </div>
      </div>

      {/* 확인 문제 */}
      <div className="callout" style={{ marginTop: 12 }}>
        <b>이 노드에서 왜 이 값을 곱하는가?</b> ∂L/∂w₁을 계산할 때 σ'(zh), w₂, x, (ŷ−t)가 모두 곱해집니다.
        하나라도 0에 가까우면 그 경로의 기울기는 사라져요. 역전파 5단계까지 지나야 w₁의 기울기가 구해진다는 점,
        갱신 단계 전까지는 <b>가중치가 아직 바뀌지 않았다는 것</b>도 확인하세요.
        <br />
        <b>예측의 답.</b> 기본값(x = 1, w₁ = 0.7, target = 0.5)에서는 뒤집히지 않습니다. w₂ = −1.2일 때 (ŷ − t) = −1.302, w₂ = +1.2일 때 (ŷ − t) = +0.302로
        두 항의 부호가 함께 바뀌어, ∂L/∂w₁은 +0.3464 → +0.0803으로 크기만 줄어요. (ŷ − t)의 부호가 그대로일 때만 w₂의 부호를 따라 뒤집힙니다.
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
              aria-label="가림막(causal mask) 사용"
            />
            가림막(causal mask) 켜기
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
                background: leakSrc ? '#311921' : active ? '#050a08' : visible ? '#040907' : '#040907',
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
              background: pos === i ? '#050a08' : 'transparent',
              border: '1px solid var(--border)', borderRadius: 6,
            }}
          >
            → {tg}
          </div>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${N}, minmax(0, 1fr))`, gap: 6, marginBottom: 4 }}>
        {tfLosses.map((l, i) => (
          <div key={i} style={{ position: 'relative', height: 8, background: '#13202a', borderRadius: 3, overflow: 'hidden' }} title={`위치 ${i} 손실 ${l.toFixed(2)}`}>
            <div style={{
              width: `${Math.min(100, l * 140)}%`, height: '100%',
              background: pos === i ? 'var(--accent)' : '#b8b2fc88',
            }} />
          </div>
        ))}
      </div>
      <div className="mute mono" style={{ fontSize: 11, textAlign: 'right', marginBottom: 4 }}>
        위치별 손실 (예시 값)
      </div>

      {/* mask 상태 요약 */}
      <div className="mono" style={{ fontSize: 11, marginTop: 8, padding: '8px 10px', background: '#040907', borderRadius: 6, borderLeft: `3px solid ${maskOn ? 'var(--accent)' : 'var(--danger)'}` }}>
        위치 {pos}에서 볼 수 있는 과거 입력: {tfInputs.slice(0, pos + 1).map((t, i) => (
          <span key={i} className="chip" style={{ padding: '1px 6px', fontSize: 11, marginRight: 3 }}>{t}</span>
        ))}
        <br />
        {maskOn ? '가려진 미래 입력' : '가려지지 않은 미래 입력'}: {tfInputs.slice(pos + 1).length === 0 && <span className="mute">(없음 · 마지막 위치)</span>}{tfInputs.slice(pos + 1).map((t, i) => {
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
          <b>가림막 꺼짐.</b>{' '}
          {pos + 1 < N ? (
            <>
              위치 {pos}가 다음 입력 "{tfInputs[pos + 1]}"을 볼 수 있습니다.
              그런데 그 입력은 <b>바로 이 위치의 정답</b>이라, 모델이 답을 미리 보고 손실을 낮춥니다. 학습·추론 분포가 무너지는 지점이에요.
            </>
          ) : (
            <>
              위치 {pos}는 마지막 입력이라 뒤에 볼 입력이 없습니다(정답 "{tfTargets[pos]}"는 입력 줄에 없음).
              커닝은 그 앞의 위치들에서 일어나요 — 다른 위치를 눌러 보세요.
            </>
          )}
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
                background: inputFromFlip ? '#040907' : '#040907',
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
            입력은 "The cat sat on the mat", 정답은 같은 문장을 <b>한 칸 앞으로 당긴 것</b>입니다. 각 위치에서 다음 토큰 확률의 −log가 그 위치 손실입니다.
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
              background: pos === i ? '#050a08' : 'transparent',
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
              <div style={{ height: 14, background: '#13202a', borderRadius: 4, overflow: 'hidden' }}>
                <div style={{ width: `${p * 100}%`, height: '100%', background: isTarget ? 'var(--accent)' : '#b8b2fc77' }} />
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
        · 학습은 <b>모든 위치의 손실 평균</b>이 낮아지도록 파라미터를 조금씩 밉니다. 가림막(causal mask) 덕분에 위치 i는 위치 ≤ i만 보고 다음을 예측합니다.
      </div>
    </div>
  )
}
