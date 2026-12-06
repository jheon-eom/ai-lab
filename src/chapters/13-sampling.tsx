import { LabShortcut } from '../components/LabShortcut'
import { useMemo, useState } from 'react'
import { AdvancedSection } from '../components/AdvancedSection'
import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterRef } from '../components/ChapterRef'
import { ChapterTerms } from '../components/ChapterTerms'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'
import { Term } from '../components/Term'
import { PracticeFigure } from '../viz/PracticeFigures'

export function SamplingChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="13 · LLM 파이프라인 ⑤"
        title="로짓과 샘플링: 다음 토큰은 어떻게 골라지나"
        lead="마지막 층은 어휘 전체(수만~수십만 개)에 점수(로짓)를 하나씩 매깁니다. 이 점수를 softmax로 확률로 바꾸고, 그 분포에서 하나를 뽑습니다. 이 '뽑는 방식'이 답의 성격을 정합니다."
      />

      <LabShortcut anchor="sampling-softmax" label="직접 살펴보기" />

      <LearningObjectives items={[
        '로짓이 마지막 벡터와 출력 층의 내적이라는 것과 로짓 · softmax · 온도의 관계를 이해하고, T=0(greedy)이 왜 softmax와 다른지 안다.',
        'top-k / top-p 필터가 어떤 컷오프를 쓰는지 구분하고, 필터 후 재정규화가 왜 필요한지 설명한다.',
        '반복 페널티(repetition penalty)를 왜 후보 자르기보다 먼저, 로짓 단계에서 거는지 안다.',
        '샘플링 난수와 수치 연산의 차이를 구분하고, 낮은 온도가 사실 정확도를 보장하지 않는 이유를 설명한다.',
      ]} />

      <ChapterTerms ids={['logits', 'softmax', 'temperature', 'sampling', 'reasoning-tokens']} />

      <section id="sampling-logits" className="section">
        <h2>로짓은 어디서 오나</h2>
        <p>
          블록을 모두 지난 마지막 토큰의 벡터(숫자 d개)가 출발점입니다. 모델의 맨 끝에는 <b>출력 층</b>이라는 행렬이 하나 더 있고,
          어휘에 있는 토큰마다 행이 하나씩 있습니다. 마지막 벡터와 각 행을 <Term id="dot-product">내적</Term>하면 토큰마다 점수가 하나씩 나옵니다.
          이 점수 묶음이 <Term id="logits">로짓(logits)</Term>입니다. <ChapterRef id="attention" />에서 Q와 K로 점수를 매기던 것과 같은 계산을,
          이번에는 어휘 전체를 상대로 하는 셈입니다.
        </p>
        <PracticeFigure id="logits" />
        <p>
          출력 층은 <ChapterRef id="embedding" />의 임베딩 표와 크기가 같습니다. Llama 3 8B라면 128,256 × 4,096 ≈ 5억 2천만 개, 16비트로 약 1 GB입니다.
          임베딩 표는 토큰마다 한 행만 꺼내지만, 출력 층은 모든 후보에 점수를 매겨야 하므로 <b>토큰 하나를 만들 때마다 통째로</b> 읽습니다.
          GPT-2처럼 작은 모델은 임베딩 표를 출력 층으로 함께 쓰기도 합니다.
        </p>
        <p>
          로짓은 아직 확률이 아닙니다. 음수도 있고 합도 1이 아닙니다. 그래서 <Term id="softmax">softmax</Term>로 합이 1인 확률로 바꿉니다.
          어텐션 장에서 점수를 비율로 바꿀 때 쓴 바로 그 계산입니다. 그 확률에서 실제로 하나를 고르는 일이 <Term id="sampling">샘플링</Term>입니다.
        </p>
      </section>

      <section id="sampling-softmax" className="section">
        <h2>온도: 분포를 뾰족하게, 평탄하게</h2>
        <p>
          softmax에 넣기 전에 로짓을 <Term id="temperature">온도(temperature)</Term> T로 나눕니다: <span className="mono">softmax(logits / T)</span>.
          T가 낮을수록 <b>상위 후보에 집중된(뾰족한)</b> 분포, T가 높을수록 <b>다양한(평탄한)</b> 분포가 됩니다.
        </p>
        <div className="callout" style={{ marginBottom: 12 }}>
          <b>먼저 예측해 보세요.</b> T=1에서 1위 후보 '맛있다'의 확률은 37.3%입니다. T를 0.1로 낮추면 이 값은 얼마쯤이 될까요?
          반대로 T=3으로 올리면요? 슬라이더로 확인하세요.
        </div>
        <SamplingDemo />
        <details className="dim" style={{ fontSize: 13, marginTop: 12 }}>
          <summary style={{ cursor: 'pointer' }}>예측의 답 보기</summary>
          <p style={{ margin: '8px 0 0' }}>
            T=0.1이면 '맛있다'가 약 98%를 차지하고, T=3이면 약 20%로 내려가 2위 '먹었다'(약 17.5%)와 비슷해집니다.
            순위는 바뀌지 않고 격차만 달라집니다.
          </p>
        </details>
        <div className="callout">
          <b>토큰 확률은 사실일 확률이 아닙니다.</b> ‘서울’ 토큰의 확률이 90%라는 말은 이 문맥에서
          그 토큰을 고를 비율이지, 문장 전체가 사실일 확률이 90%라는 뜻이 아닙니다.
          온도를 낮춰도 새로운 근거가 생기지 않습니다. 잘못된 후보가 1등이면 더 자주 같은 오류를 고를 수 있습니다.
        </div>
      </section>

      <section id="sampling-greedy" className="section">
        <h2>탐욕(greedy) vs 샘플링</h2>
        <div className="grid-2">
          <div className="card">
            <div className="chip" style={{ marginBottom: 8 }}>탐욕(greedy) · T=0</div>
            <div className="dim" style={{ fontSize: 13 }}>
              매 단계에서 점수가 가장 높은 후보를 고릅니다. 동일한 점수와 동점 처리 규칙이면 같은 후보를 선택합니다.
              문장 전체의 최적 결과나 사실 정확도를 보장하지는 않습니다.
            </div>
          </div>
          <div className="card">
            <div className="chip accent" style={{ marginBottom: 8 }}>샘플링 · T&gt;0</div>
            <div className="dim" style={{ fontSize: 13 }}>
              확률 분포에 따라 후보를 뽑습니다. 표현의 다양성이 생기지만, 다양성 자체가 창의성이나 품질을 뜻하지는 않습니다.
              보통 <b>top-k</b> 또는 <b>top-p (nucleus)</b>와 함께 씁니다.
            </div>
          </div>
        </div>
        <div className="callout">
          <b>구현 노트</b>: <span className="mono">T=0</span>은 수식상 <span className="mono">logits / T</span>가 0으로 나누기가 되는 값이라, 이를 지원하는 서빙 구현에서는 대개
          <b> softmax를 건너뛰고 argmax</b>로 처리합니다. 즉 T=0은 "온도 0인 softmax"라기보다 "<b>greedy 모드</b>로 전환"에 가까워요.
          그래서 슬라이더로 T→0 근처를 다뤄도 실제 API의 <span className="mono">temperature: 0</span>과는 미묘하게 다릅니다.
        </div>
      </section>

      <section id="sampling-topk-topp" className="section">
        <h2>후보 자르기(top-k · top-p)와 다른 설정값</h2>
        <p>
          랜덤성을 다루는 도구는 temperature 하나가 아닙니다. 서빙 API나 로컬 실행기가 흔히 함께 제공하는 파라미터들입니다.
          서비스와 모델에 따라 일부만 열어 두거나 값을 고정해 두기도 하므로, 실제로 쓸 수 있는 항목은 쓰려는 곳의 문서에서 확인하세요.
        </p>
        <div className="card padded">
          <ul className="dim" style={{ margin: 0, paddingLeft: 20, lineHeight: 1.9 }}>
            <li><b>top-k</b> — 확률 상위 k개 토큰만 남기고 나머지는 버립니다. 단순하지만 분포 모양을 보지 않습니다.</li>
            <li><b>top-p (nucleus)</b> — 확률을 큰 순서로 더해 <b>누적 확률이 p가 될 때까지</b>의 토큰만 남깁니다.
              분포가 뾰족하면 몇 개만, 평탄하면 많이 살아남아 문맥에 따라 적응합니다.</li>
            <li><b>반복 페널티(repetition / frequency penalty)</b> — 최근에 나온 토큰의 로짓을 깎아 같은 말을 반복하는 것을 줄입니다.</li>
            <li><b>시드(seed)</b> — 같은 시드·같은 서빙 스택에서 무작위 선택을 재현하는 값입니다.
              배치 구성이나 커널 스케줄이 달라지면 미세한 부동소수점 차이로 완전한 재현이 어려울 수도 있습니다.</li>
            <li><b>min-p</b>, <b>typical-p</b> 같은 변형도 로컬 서빙 스택에서 자주 보입니다.</li>
          </ul>
        </div>
        <TopKPDemo />
      </section>

      <section id="sampling-determinism" className="section">
        <h2>왜 같은 프롬프트인데 답이 매번 다른가</h2>
        <p>
          모델의 계산(forward)은 같은 하드웨어·같은 배치 구성이면 대체로 결정적입니다. 같은 입력에 거의 같은 로짓을 냅니다.
          무작위 선택은 <b>샘플링 단계에서</b> 발생합니다. Greedy는 후보를 고를 때 난수를 쓰지 않으므로 그 선택에는 seed가 필요하지 않습니다.
          샘플링을 재현하려면 난수 상태뿐 아니라 모델 버전·입력 토큰·정밀도·실행 환경을 맞춰야 합니다.
          비결정적 연산이나 배치·커널 변경으로 미세한 수치 차이가 생기면 greedy에서도 답이 갈릴 수 있습니다.
        </p>
        <PracticeFigure id="randomness" />
        <pre>{`# 한 번의 토큰 생성 (개념 코드) — 순서는 아래 '순서가 결과를 바꾼다' 참고
logits = model(input_ids)                            # [vocab]

# 1) 이 예시는 반복 페널티를 먼저 적용해 top-p 후보 선택에도 반영한다
logits = apply_repetition_penalty(logits, history)   # 이전에 나온 토큰의 logit을 깎음

if temperature == 0:
    next_id = argmax(logits)                         # greedy — softmax 안 씀
else:
    probs = softmax(logits / temperature)            # 확률화
    probs = top_p_filter(probs, p=0.9)               # 상위 누적 90% 남기고 나머지 0
    probs = probs / probs.sum()                      # ★ 필터 후 재정규화 (합=1)
    next_id = sample(probs, rng)                     # 요청 시작 때 만든 난수 상태를 이어서 사용

input_ids = input_ids + [next_id]                    # 다음 스텝: 새 토큰의 Q/K/V만 계산, KV 캐시에 append`}</pre>
        <p className="dim">
          이 코드는 확률 합이 1인 입력을 받는 sample 함수를 가정합니다. 라이브러리에 따라 정규화하지 않은 가중치도 허용하며,
          필터·페널티의 종류와 순서 역시 구현에서 확인해야 합니다.
          {' '}<a href="https://docs.pytorch.org/docs/stable/notes/randomness.html" target="_blank" rel="noreferrer">PyTorch · 재현성의 조건</a>.
        </p>
      </section>

      <section id="sampling-order" className="section">
        <h2>순서가 결과를 바꾼다</h2>
        <p>
          <b>페널티는 필터보다 먼저.</b> top-p와 top-k는 "지금 분포에서 누구를 후보로 남길지"를 정합니다.
          페널티를 그 뒤에 걸면 후보 집합은 이미 페널티가 반영되지 않은 분포로 정해진 뒤입니다.
          반복 토큰은 후보 자리를 그대로 차지하고, 페널티 덕분에 후보에 들어올 수 있었던 다른 토큰은 이미 잘려 나가 있습니다.
        </p>
        <div className="card padded">
          <div className="dim" style={{ fontSize: 13, lineHeight: 1.8 }}>
            위 실습의 분포에서 <span className="mono">top-p = 0.3</span>이면 1위 '맛있다'(37.3%) 하나만 남습니다. '맛있다'가 방금 나온 단어라고 합시다.
            <ul style={{ margin: '6px 0 0', paddingLeft: 20 }}>
              <li><b>필터 → 페널티</b>: 후보가 '맛있다' 하나뿐이라, 확률을 아무리 깎아도 재정규화하면 다시 100%입니다. 반복을 막지 못합니다.</li>
              <li><b>페널티 → 필터</b>: '맛있다'의 logit을 4.2에서 3.2로만 깎아도 '먹었다'(32.8%)가 1위가 되어, 남는 후보가 '먹었다'로 바뀝니다.</li>
            </ul>
          </div>
        </div>
        <p>
          <b>temperature와 필터의 순서는 구현마다 다릅니다.</b> 페널티를 먼저 거는 구현이 흔하지만, 그다음 순서는 갈립니다.
          위 개념 코드는 temperature를 먼저 적용한 뒤 top-p로 자릅니다. 반면 로컬 LLM 구축 장에서 쓰는 llama.cpp의 기본 순서는
          <span className="mono"> penalties → … → top_k → typ_p → top_p → min_p → … → temperature</span>로, temperature가 맨 뒤입니다.
        </p>
        <ul className="dim" style={{ margin: '0 0 10px', paddingLeft: 20, lineHeight: 1.8 }}>
          <li><b>temperature → 필터</b>: T를 올리면 분포가 평탄해져 top-p 후보가 늘어납니다. 이 장의 분포에서 T=1.5, p=0.9이면 6개가 남습니다.</li>
          <li><b>필터 → temperature</b>: 후보는 T=1 분포로 먼저 정해져 T와 무관합니다(같은 설정에서 5개). T는 남은 후보 사이의 비율만 바꿉니다.</li>
        </ul>
        <p className="dim" style={{ fontSize: 12 }}>
          그래서 같은 temperature·top-p 값이라도 도구를 바꾸면 결과 분포가 달라질 수 있습니다.
          llama.cpp의 순서는 2026-11-28에 llama-server 문서의 <span className="mono">--samplers</span> 기본값으로 확인했고, 옵션으로 바꿀 수 있습니다.
          쓰는 도구의 순서는 그 도구의 문서에서 확인하세요.
        </p>
      </section>

      <AdvancedSection
        id="sampling-reasoning"
        title="추론 토큰 — 답하기 전에 먼저 풀어 쓰기"
        summary="'추론(사고) 모드'는 새 계산 장치가 아닙니다. 위의 토큰 생성 루프가 답 앞에서 더 오래 도는 것입니다."
        prereq="위 '한 번의 토큰 생성' 개념 코드를 읽고 오면 바로 이어집니다."
      >
        <section className="section">
          <p>
            요즘 모델 다수는 답을 쓰기 전에 <b>중간 풀이를 먼저 생성</b>하도록 학습되어 있습니다.
            이 풀이가 <Term id="reasoning-tokens">추론 토큰</Term>입니다. 기계적으로는 위 개념 코드가 그대로 돕니다.
            풀이 토큰도 logits에서 하나씩 뽑혀 <span className="mono">input_ids</span> 끝에 붙고,
            답의 첫 토큰을 뽑을 때는 <b>풀이 전체가 이미 컨텍스트에 있습니다</b>. 그래서 같은 질문이라도 답 토큰의 확률 분포가 달라집니다.
          </p>
          <ReasoningDemo />
          <div className="callout">
            <b>왜 도움이 되나.</b> 토큰 하나를 뽑는 forward 한 번은 층 수가 정해진, 길이가 고정된 계산입니다.
            여러 단계를 거쳐야 하는 문제를 그 한 번에 끝내기는 어렵습니다. 중간 결과를 토큰으로 써 두면 다음 forward가 그것을 읽고 이어 갈 수 있어,
            계산이 <b>여러 스텝으로 펼쳐집니다</b>.
          </div>
          <div className="card padded">
            <ul className="dim" style={{ margin: 0, paddingLeft: 20, lineHeight: 1.9 }}>
              <li><b>대가</b> — 추론 토큰도 출력 토큰입니다. 토큰마다 decode 한 스텝이 들므로 길수록 응답이 늦고 비용이 늘며, 컨텍스트 윈도우도 그만큼 씁니다.</li>
              <li><b>길다고 맞는 것은 아닙니다</b> — 풀이도 샘플링으로 뽑히므로 중간에 틀린 값이 들어가면 답이 그 값을 따라갑니다.</li>
              <li><b>보이는 풀이 = 내부 계산은 아닙니다</b> — 화면의 풀이가 모델 안에서 실제로 일어난 계산을 그대로 옮긴 것이라는 보장은 없습니다.
                서비스에 따라 풀이를 요약해서 보여 주거나 숨기기도 합니다.</li>
            </ul>
          </div>
        </section>
      </AdvancedSection>

      <Quiz
        chapterId="sampling"
        questions={[
          {
            q: 'API의 temperature=0 옵션은 실제 구현에서 대개 어떻게 처리되는가?',
            options: [
              'logits를 0으로 나눈 값을 그대로 softmax에 넣어 계산한다',
              'softmax를 건너뛰고 logit이 가장 큰 토큰을 고른다',
              'logits를 아주 큰 값으로 나눠 균등 분포에 가깝게 만든다',
              'temperature 설정만 무시하고 T=1 분포에서 그대로 샘플링한다',
            ],
            answer: 1,
            explain: '0으로 나누기를 피하려고 서빙 라이브러리는 T=0을 greedy(argmax)로 따로 처리합니다. 균등 분포에 가까워지는 것은 반대로 T가 아주 클 때입니다.',
            review: { label: '탐욕 vs 샘플링 · 구현 노트', href: 'sampling-greedy' },
          },
          {
            q: '이 개념 코드에서 합이 1인 확률 분포를 요구하는 sample 함수에, top-p로 자른 값을 그대로 넣으면?',
            options: [
              '필터가 이미 합을 1로 맞춰 두므로 샘플링 결과는 전혀 달라지지 않는다',
              '남은 확률의 합이 1보다 작아, 합이 1이라 가정한 샘플링이 어긋난다',
              '확률이 가장 높은 후보 하나만 매번 뽑혀 greedy와 같아진다',
              '잘라 낸 후보들이 원래 확률을 되찾아 다시 뽑힐 수 있는 상태가 된다',
            ],
            answer: 1,
            explain: '후보를 자르면 남은 확률의 합이 1보다 작아질 수 있습니다. 이 코드의 sample 입력 조건에 맞추려면 재정규화해야 합니다. 정규화하지 않은 가중치를 받는 라이브러리 함수도 있으므로 실제 API 계약을 확인하세요.',
            review: { label: '한 번의 토큰 생성 · 개념 코드', href: 'sampling-determinism' },
          },
          {
            q: 'repetition penalty를 top-p 필터 이후에 걸면 생기는 문제는?',
            options: [
              '순서와 상관없이 최종 확률 분포가 같아서 아무 문제도 생기지 않는다',
              '후보가 페널티 반영 전 분포로 이미 정해져, 반복 토큰이 그대로 남는다',
              '페널티가 필터 전후로 두 번 적용되어 반복 토큰의 확률이 지나치게 낮아진다',
              '재정규화가 생략되어 남은 후보들의 확률 합이 1을 넘어 샘플링이 실패한다',
            ],
            answer: 1,
            explain: '필터는 지금 분포로 후보를 정합니다. 페널티가 그 뒤에 오면 반복 토큰은 후보 자리를 차지한 채 남고, 페널티 덕에 들어올 수 있었던 다른 후보는 이미 잘려 있습니다. 극단적으로 반복 토큰 하나만 남았다면 확률을 깎아도 재정규화 후 다시 100%가 됩니다. 그래서 페널티는 필터보다 먼저 로짓에 겁니다.',
            review: { label: '순서가 결과를 바꾼다', href: 'sampling-order' },
          },
        ]}
      />
    </>
  )
}

const vocab = ['맛있다', '먹었다', '갔다', '봤다', '샀다', '만들었다', '고쳤다', '읽었다']
const baseLogits = [4.2, 3.8, 2.1, 2.9, 1.4, 3.1, 0.9, 2.5]

function TopKPDemo() {
  const [mode, setMode] = useState<'topk' | 'topp'>('topp')
  const [k, setK] = useState(3)
  const [p, setP] = useState(0.9)

  const probs = useMemo(() => {
    const max = Math.max(...baseLogits)
    const exp = baseLogits.map((v) => Math.exp(v - max))
    const sum = exp.reduce((a, b) => a + b, 0)
    return exp.map((v) => v / sum)
  }, [])

  // sort by probability descending, remember original index
  const sorted = useMemo(
    () => probs.map((pr, i) => ({ i, w: vocab[i], p: pr })).sort((a, b) => b.p - a.p),
    [probs],
  )

  // compute which are kept
  const kept = useMemo(() => {
    const set = new Set<number>()
    if (mode === 'topk') {
      for (let idx = 0; idx < Math.min(k, sorted.length); idx++) set.add(sorted[idx].i)
    } else {
      let cum = 0
      for (const s of sorted) {
        set.add(s.i)
        cum += s.p
        if (cum >= p) break
      }
    }
    return set
  }, [mode, k, p, sorted])

  // renormalize kept probs
  const keptSum = sorted.filter((s) => kept.has(s.i)).reduce((a, b) => a + b.p, 0)
  const finalProbs = sorted.map((s) => ({ ...s, finalP: kept.has(s.i) ? s.p / keptSum : 0 }))

  const maxP = Math.max(...probs)

  return (
    <div className="card padded" style={{ marginTop: 16 }}>
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>top-k / top-p로 후보 자르기</div>
          <div className="dim" style={{ fontSize: 13 }}>
            확률을 큰 순서로 나열하고, 컷오프 이상의 토큰만 남긴 뒤 다시 정규화합니다.
          </div>
        </div>
        <div className="hstack">
          <button className={mode === 'topk' ? 'primary' : ''} aria-pressed={mode === 'topk'} onClick={() => setMode('topk')}>top-k</button>
          <button className={mode === 'topp' ? 'primary' : ''} aria-pressed={mode === 'topp'} onClick={() => setMode('topp')}>top-p</button>
        </div>
      </div>

      <div className="hstack" style={{ marginBottom: 12 }}>
        {mode === 'topk' ? (
          <>
            <span className="dim">k =</span>
            <input aria-label="top-k의 k" type="range" min="1" max="8" value={k} onChange={(e) => setK(Number(e.target.value))} style={{ width: 180 }} />
            <span className="chip accent">k = {k}</span>
          </>
        ) : (
          <>
            <span className="dim">p =</span>
            <input aria-label="top-p의 p" type="range" min="0.1" max="1" step="0.05" value={p} onChange={(e) => setP(Number(e.target.value))} style={{ width: 180 }} />
            <span className="chip accent">p = {p.toFixed(2)}</span>
          </>
        )}
        <span className="chip">살아남은 토큰: {kept.size} / {vocab.length}</span>
      </div>

      <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>정렬된 확률 (큰 → 작음) · 컷오프 이하는 회색</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {finalProbs.map((s) => {
          const isKept = kept.has(s.i)
          const width = (s.p / maxP) * 100
          return (
            <div key={s.i} style={{ display: 'grid', gridTemplateColumns: '80px 1fr 60px 60px', gap: 10, alignItems: 'center' }}>
              <span className="mono" style={{ fontSize: 13, color: isKept ? 'var(--text)' : 'var(--text-mute)' }}>
                {s.w}
              </span>
              <div style={{ position: 'relative', height: 18, background: '#13202a', borderRadius: 4, overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${width}%`,
                    height: '100%',
                    background: isKept
                      ? 'linear-gradient(90deg, #00ffb0aa, #00ffb055)'
                      : 'linear-gradient(90deg, #1b242a55, #1b242a22)',
                    transition: 'width 200ms ease',
                  }}
                />
                {isKept && s.finalP !== s.p && (
                  <div
                    style={{
                      position: 'absolute',
                      left: `${width}%`,
                      top: 0,
                      bottom: 0,
                      width: `${((s.finalP - s.p) / maxP) * 100}%`,
                      background: 'linear-gradient(90deg, #b8b2fc88, #b8b2fc44)',
                      borderLeft: '1px dashed #b8b2fc',
                    }}
                  />
                )}
              </div>
              <span className="mono mute" style={{ fontSize: 11, textAlign: 'right' }}>
                {(s.p * 100).toFixed(1)}%
              </span>
              <span className="mono" style={{ fontSize: 11, textAlign: 'right', color: isKept ? 'var(--accent)' : 'var(--text-mute)' }}>
                → {(s.finalP * 100).toFixed(1)}%
              </span>
            </div>
          )
        })}
      </div>

      <div className="dim" style={{ fontSize: 12, marginTop: 14 }}>
        {mode === 'topk' ? (
          <>상위 <b>{k}</b>개만 남기고 나머지는 확률 0으로 만든 뒤, 남은 것들의 합이 1이 되도록 다시 나눕니다(재정규화).</>
        ) : (
          <>누적 확률 <b>{(p * 100).toFixed(0)}%</b>가 될 때까지의 토큰만 유지. 뾰족한 분포에서는 <b>더 적은 토큰</b>이 후보로 남습니다. 사실 확인이나 안전성 검사는 별도로 필요합니다.</>
        )}
      </div>

      <div className="callout" style={{ marginTop: 14 }}>
        <b>top-k와 top-p의 차이</b>: top-k는 늘 k개를 남깁니다. top-p는 분포에 따라 <b>남는 개수가 달라집니다</b>. 분포가 뾰족하면 1~2개,
        평탄하면 수십 개까지 남습니다. 둘을 함께 적용하기도 하고, min-p · typical-p 같은 변형도 있습니다.
      </div>
    </div>
  )
}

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
        <span className="dim">온도 T</span>
        <input aria-label="온도 T"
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
          <button onClick={() => setT(0.1)}>T 0.1</button>
          <button onClick={() => setT(0.7)} style={{ marginLeft: 6 }}>T 0.7</button>
          <button onClick={() => setT(1.5)} style={{ marginLeft: 6 }}>T 1.5</button>
        </div>
      </div>

      <div style={{ marginTop: 22 }}>
        {vocab.map((w, i) => {
          const p = probs[i]
          const width = (p / max) * 100
          return (
            <div key={w} style={{ display: 'grid', gridTemplateColumns: '100px 1fr 70px', gap: 12, alignItems: 'center', margin: '6px 0' }}>
              <span className="mono" style={{ fontSize: 13 }}>{w}</span>
              <div style={{ height: 18, background: '#13202a', borderRadius: 6, overflow: 'hidden' }}>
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
        T&lt;1 → 뾰족 (1위가 지배) · T=1 → 원래 확률 · T&gt;1 → 평탄 (드문 단어도 뽑힐 가능성이 커짐).
        T=0.1도 여전히 확률로 뽑는 샘플링이고, 늘 같은 답을 내는 T=0(greedy)과는 다릅니다.
      </div>
    </div>
  )
}

// 개념 예시: 실제 토크나이저의 분할과는 다르다. "풀이가 답보다 먼저 생성되어 컨텍스트가 된다"는 구조만 보여준다.
const REASONING_PROMPT = ['17', '×', '24', '는', '?']
const REASONING_STEPS = ['17×20', '=', '340', ',', '17×4', '=', '68', ',', '340+68', '=', '408']
const REASONING_ANSWER = ['답', ':', '408']

function ReasoningDemo() {
  const total = REASONING_STEPS.length + REASONING_ANSWER.length
  const [step, setStep] = useState(0)
  const generated = [...REASONING_STEPS, ...REASONING_ANSWER].slice(0, step)
  const nextIsAnswer = step >= REASONING_STEPS.length
  const done = step >= total

  return (
    <div className="card padded">
      <div className="hstack" style={{ flexWrap: 'wrap' }}>
        <span className="dim">생성 스텝</span>
        <input
          type="range"
          min={0}
          max={total}
          step={1}
          value={step}
          onChange={(e) => setStep(Number(e.target.value))}
          aria-label="생성 스텝"
          style={{ flex: '1 1 160px' }}
        />
        <span className="mono" style={{ fontSize: 12 }}>{step} / {total}</span>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 12 }} aria-label="지금까지의 컨텍스트">
        {REASONING_PROMPT.map((t, i) => (
          <span key={`p${i}`} className="chip mono">{t}</span>
        ))}
        {generated.map((t, i) => {
          const isAnswer = i >= REASONING_STEPS.length
          return (
            <span
              key={`g${i}`}
              className="chip mono"
              style={isAnswer ? { borderColor: 'var(--accent)', color: 'var(--accent)' } : { borderColor: '#b8b2fc77', color: '#bbaffd' }}
            >
              {t}
            </span>
          )
        })}
        {!done && (
          <span className="chip mono" style={{ borderStyle: 'dashed', color: 'var(--text-mute)' }}>
            {nextIsAnswer ? '다음: 답 토큰' : '다음: 풀이 토큰'}
          </span>
        )}
      </div>

      <div className="dim" style={{ fontSize: 12, marginTop: 12, lineHeight: 1.7 }}>
        회색은 프롬프트, <span style={{ color: '#bbaffd' }}>보라색은 추론 토큰(풀이)</span>, <span style={{ color: 'var(--accent)' }}>초록색은 답</span>입니다.{' '}
        {done ? (
          <>출력 {total}토큰 중 풀이가 {REASONING_STEPS.length}토큰입니다. 바로 답했다면 {REASONING_ANSWER.length}토큰이면 됐을 출력이 {total}토큰이 됐고, 그만큼 decode 스텝이 늘었습니다.</>
        ) : (
          <>다음 토큰을 뽑을 때의 입력은 프롬프트 {REASONING_PROMPT.length}개와 지금까지 생성한 {step}개 전부입니다.
            {nextIsAnswer ? ' 풀이가 모두 컨텍스트에 들어간 상태에서 답을 고릅니다.' : ''}</>
        )}
      </div>
      <div className="mono mute" style={{ fontSize: 11, marginTop: 8 }}>
        개념 예시 · 실제 토큰 분할과 풀이 내용은 모델마다 다릅니다.
      </div>
    </div>
  )
}
