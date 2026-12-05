import { useEffect, useMemo, useRef, useState } from 'react'
import { AdvancedSection } from '../components/AdvancedSection'
import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterRef } from '../components/ChapterRef'
import { ChapterTerms } from '../components/ChapterTerms'
import { LabShortcut } from '../components/LabShortcut'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'
import { Term } from '../components/Term'
import { SentenceTrace } from '../viz/SentenceTrace'

type Stage = {
  id: string
  title: string
  where: string
  detail: string
  color: string
}

const stages: Stage[] = [
  {
    id: 'input',
    title: '프롬프트 입력',
    where: 'CPU (일반 메모리)',
    detail: '"오늘 날씨는"이라는 글자가 컴퓨터의 일반 메모리에 들어옵니다.',
    color: '#b6bfc4',
  },
  {
    id: 'tokenize',
    title: '① 토크나이저',
    where: 'CPU',
    detail: '글자를 조각으로 자르고 조각마다 번호를 붙입니다. [12034, 5821, 12] 같은 정수 목록이 됩니다.',
    color: '#b8b2fc',
  },
  {
    id: 'copy',
    title: 'GPU로 전송 (PCIe)',
    where: 'CPU → GPU',
    detail: '토큰 번호 몇 개(수십~수천 바이트)를 GPU 메모리(HBM)로 복사합니다. 데이터가 아주 작아서 여기는 느려지는 지점이 아닙니다. 느려지는 곳은 GPU 안에 있습니다.',
    color: '#fda581',
  },
  {
    id: 'embed',
    title: '② 임베딩: 표에서 꺼내기',
    where: 'GPU 메모리 (HBM)',
    detail: '임베딩 표에서 번호에 해당하는 행을 꺼내, 토큰마다 벡터 하나씩을 만듭니다.',
    color: '#f2af55',
  },
  {
    id: 'attn',
    title: '③ 어텐션',
    where: 'GPU 텐서 코어',
    detail: '각 토큰이 앞 토큰들과 점수를 매기고(Q·K), 그 비율대로 내용(V)을 섞습니다. 여러 헤드가 동시에 돕니다. 만든 K, V는 KV 캐시에 저장합니다.',
    color: '#00ffb0',
  },
  {
    id: 'ffn',
    title: '④ MLP / FFN',
    where: 'GPU 텐서 코어',
    detail: '토큰 벡터를 하나씩 넓게 펼치고, 걸러내고, 다시 접습니다. 파라미터의 대부분이 이 층에 있습니다.',
    color: '#51cff3',
  },
  {
    id: 'stack',
    title: '× N 블록 반복',
    where: 'GPU',
    detail: '위 두 단계를 층 수만큼(Llama 3 8B는 32번, 70B는 80번) 반복합니다. 반복할 때마다 그 층의 가중치를 GPU 메모리에서 읽어 옵니다.',
    color: '#00ffb0',
  },
  {
    id: 'logits',
    title: '⑤ 로짓 계산',
    where: 'GPU',
    detail: '마지막 벡터와 출력 층을 곱해 어휘 전체(Llama 3는 약 12만 8천 개)의 토큰마다 점수(로짓)를 하나씩 냅니다.',
    color: '#ff9fa9',
  },
  {
    id: 'sample',
    title: '확률로 바꿔 하나 뽑기',
    where: 'GPU (또는 CPU)',
    detail: '점수를 온도로 조절해 확률로 바꾸고(softmax), 상위 후보만 남긴 뒤(top-p) 하나를 뽑습니다. 이 순서는 도구마다 조금씩 다릅니다.',
    color: '#f2af55',
  },
  {
    id: 'append',
    title: '토큰 내보내기 · 다음 토큰으로',
    where: 'CPU + GPU',
    detail: '뽑은 토큰 번호를 글자로 되돌려 사용자에게 보냅니다. 그 토큰을 입력 끝에 붙이고, 새 토큰 하나의 K, V만 계산해 KV 캐시에 추가합니다. 앞부분은 다시 계산하지 않고, 이 한 토큰짜리 단계(decode)만 반복합니다.',
    color: '#00ffb0',
  },
]

export function FullPipelineChapter() {
  const [idx, setIdx] = useState(0)
  const [running, setRunning] = useState(false)
  const timer = useRef<number | null>(null)

  useEffect(() => {
    if (!running) return
    timer.current = window.setInterval(() => {
      setIdx((i) => {
        if (i >= stages.length - 1) {
          setRunning(false)
          return i
        }
        return i + 1
      })
    }, 1200)
    return () => {
      if (timer.current) window.clearInterval(timer.current)
    }
  }, [running])

  return (
    <>
      <ChapterHeader
        eyebrow="14 · 통합"
        title="프롬프트 하나가 다음 토큰이 되기까지"
        lead="지금까지의 모든 조각을 한 줄로 이어 봅니다. '오늘 날씨는'이라는 글자가 어떤 단계를 거쳐 '맑음'이라는 다음 토큰이 되어 돌아오는지, 그리고 그 과정에서 시간이 실제로 어디에 쓰이는지를 따라갑니다."
      />

      <LabShortcut anchor="tiny-transformer" label="초소형 트랜스포머 실습으로 바로가기" />

      <LearningObjectives items={[
        '"토큰 → 벡터 → 블록 × N → 후보 점수 → 하나 뽑기 → 붙이고 반복"의 흐름을 한 예제로 직접 실행해 본다.',
        '프롬프트를 읽는 단계(prefill)와 한 토큰씩 쓰는 단계(decode)가 왜 서로 다르게 느려지는지 설명한다.',
        'KV 캐시를 쓰든 안 쓰든 결과가 같은 이유를 안다.',
        '응답이 느려질 때 시간이 실제로 쓰이는 곳(가중치 읽기 · KV 캐시 · 프롬프트 계산)을 짚는다.',
      ]} />

      <ChapterTerms ids={['prefill', 'decode', 'kv-cache', 'batch', 'latency']} />

      <section id="full-steps" className="section">
        <h2>열 단계로 보는 한 번의 여정</h2>
        <p>
          프롬프트가 들어와서 다음 토큰 하나가 나갈 때까지를 열 단계로 나눴습니다. 재생을 누르거나 단계를 직접 눌러 보세요.
          단계마다 그 일이 <b>어디서</b>(CPU인지 GPU인지) 일어나는지와 <b>무엇을</b> 하는지가 적혀 있습니다.
          ①~⑤는 앞의 다섯 장과 같은 번호입니다.
        </p>
        <div className="hstack">
          <button className={running ? '' : 'primary'} onClick={() => setRunning((r) => !r)}>
            {running ? '⏸ 멈춤' : '▶ 재생'}
          </button>
          <button
            onClick={() => {
              setRunning(false)
              setIdx(0)
            }}
          >
            처음으로
          </button>
          <span className="chip">단계 {idx + 1}/{stages.length}</span>
        </div>

        <div className="card padded pipeline-stages" style={{ marginTop: 20 }}>
          {stages.map((s, i) => {
            const active = i === idx
            const done = i < idx
            return (
              <button
                type="button"
                key={s.id}
                onClick={() => setIdx(i)}
                className={`pipeline-stage${active ? ' active' : ''}${done ? ' done' : ''}`}
                aria-current={active ? 'step' : undefined}
                style={{
                  background: active ? '#050a08' : 'transparent',
                  borderColor: active ? s.color + '77' : 'transparent',
                }}
              >
                <div
                  className="mono pipeline-stage-num"
                  style={{
                    background: active ? s.color : '#040907',
                    color: active ? '#03121a' : 'var(--text-mute)',
                  }}
                >
                  {String(i + 1).padStart(2, '0')}
                </div>
                <div className="pipeline-stage-head">
                  <div className="pipeline-stage-title" style={{ color: active ? s.color : 'var(--text)' }}>
                    {s.title}
                  </div>
                  <div className="mono dim pipeline-stage-where">{s.where}</div>
                </div>
                <div className="dim pipeline-stage-detail">{s.detail}</div>
              </button>
            )
          })}
        </div>
      </section>

      <section id="sentence-trace" className="section">
        <h2>한 문장을 끝까지 따라가기</h2>
        <p>
          지금까지 본 개별 실습(가중치·어텐션·초소형 트랜스포머)은 <b>같은 그림의 서로 다른 확대</b>입니다.
          이 섹션은 한 입력을 골라 <b>토큰 → 임베딩 → 어텐션 → MLP → 로짓 → 확률</b>까지의 모든 값을 하나의
          흐름으로 잇습니다. 입력을 바꾸면 각 단계의 숫자와 마지막 확률 분포가 어떻게 함께 움직이는지 눈으로 확인해 보세요.
          "졸린 아기가"와 "배고픈 아기가"는 마지막 토큰이 같습니다. 예측이 달라진다면, 마지막 토큰의 숫자는 몇 번째 단계부터 달라질까요?
        </p>
        <SentenceTrace />
      </section>

      <section id="tiny-transformer" className="section">
        <h2>실제로 돌려보는 초소형 트랜스포머</h2>
        <p>
          그림만으로는 감이 잘 오지 않습니다. 아주 작은 트랜스포머를 <b>브라우저에서 실제로 계산</b>해 봅니다.
          임베딩 → 어텐션 블록 1개 → MLP → 후보 점수 → 하나 뽑기 → KV 캐시에 추가 → 다음 토큰의 순서로 돕니다.
          학습된 모델이 아니라 임의로 정한 가중치라서 나오는 글은 의미가 없지만, <b>계산의 흐름과 KV 캐시의 동작</b>은 실제와 같습니다.
        </p>
        <div className="callout" style={{ marginBottom: 12 }}>
          <b>먼저 예측해 보세요.</b> 기본 프롬프트는 "the cat" 2토큰입니다. 프롬프트 읽기가 끝났을 때 KV 캐시 크기(KV cache size)는 얼마이고,
          한 토큰을 쓸 때마다 얼마씩 늘까요? 그리고 캐시를 쓴 계산과 캐시 없이 전체를 다시 계산한 결과의 차이는 얼마나 될까요?
          <b> ▶ 프롬프트 읽기 + 끝까지 쓰기</b>를 눌러 확인하세요.
        </div>
        <TinyModelDemo />
      </section>

      <section id="full-prefill-decode" className="section">
        <h2>프롬프트 읽기(prefill)와 한 토큰씩 쓰기(decode) 비교</h2>
        <p>
          응답 하나는 두 단계로 만들어집니다. <b>프롬프트 읽기(prefill)</b>는 프롬프트 전체를 한꺼번에 처리하는 단계이고, 첫 토큰이 나올 때까지의 시간(TTFT)을 정합니다.
          <b> 한 토큰씩 쓰기(decode)</b>는 그 뒤 토큰을 하나씩 만드는 단계이고, 토큰 사이의 간격(TPOT)을 정합니다. 두 단계는 서로 다른 이유로 느려집니다.
        </p>
        <PrefillDecodeCompare />
      </section>

      <section id="kv-reuse" className="section">
        <h2>KV 캐시: 다시 쓰기 · 추가 · 다시 계산</h2>
        <p>
          프롬프트 읽기(prefill)가 끝나면 토큰마다의 <b>K, V 벡터</b>가 칸칸이 저장돼 있습니다. 한 토큰씩 쓰기(decode)는 새 토큰 하나의 K, V만 <b>추가</b>하고,
          이미 있는 칸은 그대로 <b>다시 씁니다</b>. 앞 토큰은 뒤를 보지 않으므로 새 토큰이 붙어도 앞 토큰의 K, V는 달라지지 않습니다.
          그래서 캐시를 쓰든 안 쓰든 결과가 같습니다. 캐시가 없다면 토큰을 하나 만들 때마다 모든 칸을 <b>다시 계산</b>해야 합니다.
          아래에서 어느 칸이 어떤 상태인지 확인해 보세요.
        </p>
        <KvCacheReuseDiagram />
      </section>

      <section id="full-bottleneck" className="section">
        <h2>실제 병목은 어디에 있는가</h2>
        <p>
          병목은 전체 속도를 정하는 가장 느린 지점입니다. 맨 위의 10단계 그림은 순서를 보여 줄 뿐, 각 단계에 걸리는 시간을 나타내지 않습니다.
          예를 들어 토큰 번호를 GPU로 보내는 단계는 데이터가 몇 KB뿐이라 거의 시간이 들지 않습니다. 시간은 아래 세 곳에서 쓰입니다.
        </p>
        <div className="card padded">
          <div style={{ fontWeight: 600, marginBottom: 8 }}>진짜로 시간을 잡아먹는 곳</div>
          <ul className="dim" style={{ margin: 0, paddingLeft: 20, lineHeight: 1.9 }}>
            <li><b>토큰마다 가중치 읽기 (decode)</b> — 토큰 하나를 만들 때마다 모델 가중치 전체를 GPU 메모리(<Term id="hbm">HBM</Term>)에서 다시 읽습니다.
              16 GB인 Llama 3 8B를 H100 한 대(초당 3.35 TB를 읽음)에서 요청 하나만 처리하면, 읽는 것만으로 토큰당 약 <b>4.8 ms</b>가 듭니다(<ChapterRef id="memory" />).
              그중 약 3.4 ms가 MLP 가중치(<ChapterRef id="mlp" />), 약 0.3 ms가 출력 층(<ChapterRef id="sampling" />)입니다.
              140 GB인 70B는 한 대에 들어가지 않아 여러 대에 나눠 올리는데, 토큰이 층을 차례로 지나가므로 읽을 총량은 그대로라 약 42 ms가 듭니다.
              요청을 여러 개 묶으면 한 번 읽은 가중치를 함께 쓰므로 이 부담이 나뉩니다.</li>
            <li><b>커지는 KV 캐시 (decode)</b> — 대화가 길어질수록 KV 캐시가 커지고, 토큰마다 읽어야 할 양이 늘어납니다.
              긴 대화의 뒤쪽으로 갈수록 초당 토큰 수가 조금씩 줄어드는 주된 원인입니다.</li>
            <li><b>프롬프트 계산 (prefill)</b> — 프롬프트가 길면 큰 행렬 곱이 대량으로 필요합니다.
              이 단계는 메모리 읽기보다 GPU가 초당 할 수 있는 계산량(<Term id="flops">FLOPS</Term>)이 속도를 정합니다.</li>
          </ul>
        </div>
      </section>

      <section id="full-why" className="section">
        <h2>정리: 왜 이런 구조인가</h2>
        <p>앞에서 따라간 흐름을 자주 받는 질문 여섯 개로 정리합니다.</p>
        <div className="grid-2">
          <Q q="왜 첫 토큰이 오래 걸리나?" a="프롬프트 전체를 한꺼번에 읽는 단계(prefill)에서 모든 토큰을 모든 층에 통과시켜 K, V를 처음부터 계산해야 합니다. 계산량은 대체로 프롬프트 길이에 비례하고, 토큰 쌍에 점수를 매기는 부분은 길이의 제곱으로 늘어나 아주 긴 프롬프트에서는 그보다 가파르게 늘어납니다." />
          <Q q="왜 요청을 묶어서(배치) 처리하면 싸지나?" a="가중치를 메모리에서 한 번 읽어 여러 요청의 계산에 함께 씁니다. 한 토큰씩 쓰는 단계(decode)는 계산보다 메모리 읽기가 속도를 정하므로, 묶는 요청 수만큼 처리량이 거의 그대로 늘어납니다." />
          <Q q="왜 GPU가 없으면 느린가?" a="CPU에는 텐서 코어처럼 곱하고 더하기를 대량으로 동시에 하는 회로가 없습니다. 곱셈 하나가 느린 것이 아니라, 동시에 할 수 있는 양과 메모리를 읽는 속도(대역폭)가 모자랍니다." />
          <Q q="왜 컨텍스트를 늘리면 느려지나?" a="프롬프트를 읽을 때는 늘어난 토큰만큼 계산이 늘고(토큰 쌍에 점수를 매기는 부분은 제곱으로), 생성 중에는 커진 KV 캐시를 토큰마다 더 읽어야 합니다. 수천 토큰에서는 대체로 길이에 비례하고, 수만 토큰을 넘으면 제곱으로 느는 부분이 눈에 띕니다. 전체 지연은 캐시·배치 구성에도 달려 있습니다." />
          <Q q="왜 양자화가 도움 되나?" a="가중치 읽기가 병목인 상황에서는 바이트 수를 줄이면 읽을 양이 줄어듭니다. 4비트의 기본 저장량은 16비트의 1/4이지만, 부가 정보와 계산 비용이 있어 실제 메모리와 속도가 정확히 4배 좋아지는 것은 아닙니다." />
          <Q q="왜 답이 매번 다를 수 있나?" a="모델의 계산 자체는 같은 조건이면 같은 점수를 냅니다. 답이 달라지는 것은 마지막에 확률에 따라 하나를 뽑는 단계가 무작위이기 때문입니다. 실제 서비스에서는 요청을 묶는 방식에 따라 소수 계산에 아주 작은 차이가 생겨, 완전히 같은 답을 재현하기 어려울 수도 있습니다." />
        </div>
      </section>

      <AdvancedSection
        id="full-serving"
        title="여러 대의 GPU와 여러 요청: 서비스 규모의 병목"
        summary="모델이 GPU 한 대에 들어가지 않을 때, 그리고 길이가 다른 요청이 섞여 들어올 때 생기는 일."
        prereq="위 세 가지 병목을 읽고 오면 됩니다. 실제 서비스를 운영할 때 필요한 내용입니다."
      >
        <section className="section">
          <ul style={{ color: 'var(--text-dim)', lineHeight: 1.9, paddingLeft: 20, maxWidth: 780 }}>
            <li><b>여러 GPU 사이의 통신</b> — 모델이 GPU 한 대에 들어가지 않으면 행렬을 나누거나(tensor parallel) 층을 나눠(pipeline parallel) 여러 대에 올립니다.
              그러면 NVLink/NVSwitch · InfiniBand로 결과를 모으고 나누는 통신(all-reduce/all-gather)이 스텝마다 더해집니다. 여기가 병목이면 GPU가 놀고 있어도 답이 늦게 나옵니다.</li>
            <li><b>배치 구성과 스케줄링</b> — 요청마다 프롬프트 길이와 생성 길이가 다르면 GPU가 노는 시간이 생깁니다.
              vLLM 등이 <b>continuous batching</b>(끝난 요청 자리에 새 요청을 바로 넣기)과 <b>PagedAttention</b>(KV 캐시를 작은 칸으로 나눠 관리)으로 이 낭비를 줄입니다.</li>
            <li><b>계산이 한계인 경우와 메모리가 한계인 경우</b> — prefill처럼 계산량이 속도를 정하는 상태를 compute-bound,
              decode처럼 메모리 읽기가 속도를 정하는 상태를 memory-bound라고 부릅니다. 메모리 계층 장의 Roofline 심화가 이 구분을 다룹니다.</li>
          </ul>
        </section>
      </AdvancedSection>

      <section className="section">
        <div className="callout">
          <b>여기까지 오셨다면</b> — 이제 프롬프트 한 개를 던졌을 때 실리콘 위에서 무엇이 실제로 일어나는지
          층별로 그릴 수 있게 된 겁니다. 다음 장(<ChapterRef id="local-llm" />)에서는 이 계산을 <b>내 컴퓨터에서 직접 돌려 봅니다</b>.
          메모리 장과 정밀도 장의 공식이 "이 모델이 내 장치에 올라가는가"라는 질문에 그대로 쓰입니다.
          더 깊이 들어가고 싶다면 작은 구현체(nanoGPT, llama.cpp)의 코드를 읽어 보는 것도 좋은 다음 걸음입니다.
        </div>
      </section>

      <Quiz
        chapterId="full"
        questions={[
          {
            q: '이 챕터의 Tiny 모델에서 "KV 캐시 정합성 체크"의 최대 차이가 매우 작은(≈0) 이유는?',
            options: [
              '캐시는 K, V를 근사해 저장하지만 그 오차가 평균적으로 서로 상쇄되기 때문',
              '이전 위치의 K, V는 뒤에 토큰이 붙어도 바뀌지 않아, 다시 써도 같은 계산이기 때문',
              'RMSNorm이 층을 지날 때마다 캐시 때문에 생긴 수치 오차를 0으로 되돌리기 때문',
              '시드를 고정해 샘플링이 결정적이라, 어떻게 계산해도 같은 토큰이 뽑히기 때문',
            ],
            answer: 1,
            explain: '미래 가리기(causal mask) 때문에 앞 위치는 뒤 토큰을 보지 못합니다. 그래서 이전 위치의 K, V는 뒤에 무엇이 오든 같은 값이고, 한 번 계산해 저장한 것을 다시 쓰는 것과 전체를 다시 계산하는 것은 같은 식입니다. 캐시는 근사가 아니라 같은 값을 다시 쓰는 것입니다.',
            review: { label: '실제로 돌려보는 초소형 트랜스포머', href: 'tiny-transformer' },
          },
          {
            q: '실제 서비스에서 첫 토큰이 나올 때까지의 시간(TTFT)이 유독 긴 이유로 가장 적절한 것은?',
            options: [
              'CPU에서 GPU로 토큰 id를 PCIe로 보내는 전송이 가장 오래 걸려서',
              '프롬프트의 모든 토큰을 전 층에 통과시켜 KV 캐시를 처음 채워야 해서',
              '첫 토큰을 뽑을 때만 어휘 전체에 대한 softmax와 샘플링을 수행해서',
              '답 전체의 길이를 먼저 정한 뒤에야 첫 토큰을 내보낼 수 있어서',
            ],
            answer: 1,
            explain: '토큰 id 전송은 KB 규모라 병목이 아닙니다. 프롬프트 읽기(prefill)는 프롬프트 토큰 수만큼의 큰 행렬 곱이라 길이를 따라 늘고, 그중 어텐션 점수 항(O(N²))은 아주 긴 프롬프트에서 비중이 커집니다. softmax와 샘플링은 토큰마다 하는 가벼운 일입니다.',
            review: { label: '프롬프트 읽기와 한 토큰씩 쓰기 비교', href: 'full-prefill-decode' },
          },
          {
            q: '요청을 여러 개 묶으면(batch) decode 처리량이 크게 늘어나는 근본 이유는?',
            options: [
              '배치가 커지면 텐서 코어의 피크 FLOPs 자체가 배치 크기만큼 올라가서',
              '한 번 읽은 가중치를 여러 시퀀스가 함께 써서, 바이트당 나오는 토큰이 늘어서',
              'KV 캐시를 시퀀스들이 공유하게 되어 스텝마다 읽어야 할 양이 줄어들어서',
              '요청 하나의 토큰 간 지연(TPOT)이 배치 크기에 반비례해 짧아져서',
            ],
            answer: 1,
            explain: '한 토큰씩 쓰기(decode)는 메모리 읽기가 속도를 정합니다(memory-bound). 한 번 읽은 가중치를 여러 요청이 함께 쓰면 읽은 바이트당 만드는 토큰 수가 늘어 전체 처리량이 좋아집니다. KV 캐시는 요청마다 따로이고, 요청 하나의 TPOT는 줄지 않습니다.',
            review: { label: '실제 병목은 어디에 있는가', href: 'full-bottleneck' },
          },
        ]}
      />
    </>
  )
}

type PdcModel = { label: string; paramsB: number; layers: number; d: number; qHeads: number; kvHeads: number; headDim: number; intermediate: number }
const PDC_MODELS: Record<string, PdcModel> = {
  'Llama 3 8B':  { label: 'Llama 3 8B',  paramsB: 8.03,  layers: 32, d: 4096, qHeads: 32, kvHeads: 8, headDim: 128, intermediate: 14336 },
  'Llama 3 70B': { label: 'Llama 3 70B', paramsB: 70.6,  layers: 80, d: 8192, qHeads: 64, kvHeads: 8, headDim: 128, intermediate: 28672 },
}
type PdcGpu = { name: string; tflops: number; bwTBs: number; memGB: number }
const PDC_GPUS: Record<string, PdcGpu> = {
  'H100 SXM (fp16, dense)': { name: 'H100 SXM', tflops: 989, bwTBs: 3.35, memGB: 80 },
  'H200 (fp16, dense)':     { name: 'H200',     tflops: 989, bwTBs: 4.8,  memGB: 141 },
}

function PrefillDecodeCompare() {
  const [modelName, setModelName] = useState<keyof typeof PDC_MODELS>('Llama 3 8B')
  const [gpuName, setGpuName] = useState<keyof typeof PDC_GPUS>('H100 SXM (fp16, dense)')
  const [precBytes, setPrecBytes] = useState<number>(2)
  const [promptLen, setPromptLen] = useState(2000)
  const [genLen, setGenLen] = useState(200)
  const [batch, setBatch] = useState(1)
  const [efficiency, setEfficiency] = useState(0.5) // achieved FLOP fraction (compute) or BW fraction (memory)

  const model = PDC_MODELS[modelName]
  const gpu = PDC_GPUS[gpuName]

  // FLOPs per token during forward (매우 러프): 2 · params (fwd) — 표준 근사
  const flopsPerToken = 2 * model.paramsB * 1e9

  // Bytes moved per token during memory-bound decode:
  //  weights: params × precBytes (한 스텝에 전 층 W 스트리밍)
  //  + KV: 2 · layers · kv_heads · head_dim · seq · 2 bytes 를 스텝마다 로드
  const weightBytesPerToken = model.paramsB * 1e9 * precBytes
  const kvBytesPerToken = (seq: number) => 2 * model.layers * model.kvHeads * model.headDim * seq * 2

  // Prefill: compute-bound 근사 → time = (선형 항 + 어텐션 항) / (achieved TFLOPS)
  //  선형 항   : batch × T × flops_per_token (사영·FFN — 토큰마다 한 번)
  //  어텐션 항 : 층마다 QKᵀ와 attn·V가 각각 d·T² 곱셈-덧셈 → 4·d·T² FLOPs (T×T 전체를 계산한 뒤 mask 한다고 가정)
  const prefillLinearFlops = batch * promptLen * flopsPerToken
  const prefillAttnFlops = batch * model.layers * 4 * model.d * promptLen * promptLen
  const prefillFlops = prefillLinearFlops + prefillAttnFlops
  const attnShare = prefillAttnFlops / prefillFlops
  const prefillMs = (prefillFlops / (gpu.tflops * 1e12 * efficiency)) * 1000

  // Decode: memory-bound 근사 → 각 새 토큰마다 weight + KV(seq) 로드
  //   avg seq 는 (promptLen + genLen/2) 정도
  const avgSeq = promptLen + genLen / 2
  const bytesPerNewToken = weightBytesPerToken + kvBytesPerToken(avgSeq) * batch
  const decodeMs = (genLen * bytesPerNewToken / (gpu.bwTBs * 1e12 * efficiency)) * 1000

  const totalMs = prefillMs + decodeMs
  const ttft = prefillMs
  const tpot = decodeMs / Math.max(1, genLen)
  // 한 decode 스텝에서 각 시퀀스가 토큰 하나씩 생성: 처리량과 개별 지연을 구분한다.
  const decodeThroughput = batch * 1000 / tpot
  // decode가 실제로 쓰는 연산량을 피크 FLOPs와 비교 (nvidia-smi의 GPU-Util과는 다른 지표)
  const decodeFlopsPct = ((batch * flopsPerToken) / (tpot / 1000) / (gpu.tflops * 1e12)) * 100
  const fmtPct = (v: number) => (v < 1 ? v.toFixed(2) : v.toFixed(1))

  const totalWidth = Math.max(prefillMs, decodeMs, 1)

  const rows: [string, string, string][] = [
    ['입력', `프롬프트 ${promptLen.toLocaleString()}토큰을 한꺼번에`, `저장된 K·V + 새 토큰 하나의 Q·K·V`],
    ['속도를 정하는 것', '계산량에 가까움 (compute-bound)', '메모리 읽기 (memory-bound: 가중치 + KV 캐시)'],
    ['어텐션 점수 항', `O(N²) · 이 설정에서 prefill 연산의 ${(attnShare * 100).toFixed(1)}%`, '새 토큰 하나당 O(N)'],
    ['주 병목', '텐서 코어의 계산 속도(FLOPS)', 'HBM 대역폭'],
    ['피크 FLOPs 대비 실제 연산량', `약 ${(efficiency * 100).toFixed(0)}% (위 효율 계수로 가정)`, `약 ${fmtPct(decodeFlopsPct)}% (대역폭이 먼저 막힘)`],
    ['배치로 묶는 이득', '작음 (이미 큰 행렬 곱)', '큼 (여러 요청이 가중치를 함께 씀)'],
    ['KV 캐시', '이 단계에서 처음 계산', '스텝마다 다시 쓰고 한 칸 추가'],
  ]

  return (
    <div className="card padded">
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>같은 요청, 다른 두 단계</div>
          <div className="dim" style={{ fontSize: 13 }}>
            모델 · GPU · 정밀도 · 배치 · 효율을 직접 바꿔 보는 <b>교육용 근사</b>입니다. 실제 시간은 서빙 도구 · 커널 · 통신에 크게 좌우됩니다.
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ gap: 20 }}>
        <div>
          <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>모델</div>
          <div className="hstack">
            {(Object.keys(PDC_MODELS) as (keyof typeof PDC_MODELS)[]).map((m) => (
              <button key={m} className={modelName === m ? 'primary' : ''} aria-pressed={modelName === m} onClick={() => setModelName(m)}>{m}</button>
            ))}
          </div>
          <div className="mono dim" style={{ fontSize: 11, marginTop: 12, marginBottom: 6 }}>GPU</div>
          <div className="hstack">
            {(Object.keys(PDC_GPUS) as (keyof typeof PDC_GPUS)[]).map((g) => (
              <button key={g} className={gpuName === g ? 'primary' : ''} aria-pressed={gpuName === g} onClick={() => setGpuName(g)}>{g}</button>
            ))}
          </div>
          <div className="mono dim" style={{ fontSize: 11, marginTop: 12, marginBottom: 6 }}>가중치 정밀도</div>
          <div className="hstack">
            {[2, 1, 0.5].map((b) => (
              <button key={b} className={precBytes === b ? 'primary' : ''} aria-pressed={precBytes === b} onClick={() => setPrecBytes(b)}>
                {b === 2 ? 'FP16' : b === 1 ? 'FP8' : 'INT4'}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>프롬프트 길이: {promptLen.toLocaleString()}토큰</div>
          <input aria-label="프롬프트 길이(토큰)" type="range" min="100" max="16000" step="100" value={promptLen} onChange={(e) => setPromptLen(Number(e.target.value))} style={{ width: '100%' }} />

          <div className="mono dim" style={{ fontSize: 11, marginTop: 10, marginBottom: 6 }}>생성 길이: {genLen}토큰</div>
          <input aria-label="생성 길이(토큰)" type="range" min="20" max="2000" step="10" value={genLen} onChange={(e) => setGenLen(Number(e.target.value))} style={{ width: '100%' }} />

          <div className="mono dim" style={{ fontSize: 11, marginTop: 10, marginBottom: 6 }}>배치: {batch}</div>
          <input aria-label="배치 크기" type="range" min="1" max="32" value={batch} onChange={(e) => setBatch(Number(e.target.value))} style={{ width: '100%' }} />

          <div className="mono dim" style={{ fontSize: 11, marginTop: 10, marginBottom: 6 }}>피크 대비 효율: {(efficiency * 100).toFixed(0)}%</div>
          <input aria-label="피크 대비 효율(%)" type="range" min="10" max="90" step="5" value={efficiency * 100} onChange={(e) => setEfficiency(Number(e.target.value) / 100)} style={{ width: '100%' }} />
        </div>
      </div>

      <div className="callout warn" style={{ marginTop: 14 }}>
        <b>단일 GPU 적합성</b>: 70B fp16의 가중치만 약 140 GB(약 130 GiB)로, 메모리 80 GB급 GPU 한 장에 들어가지 않습니다. 단일 GPU 예시가 필요하면 8B fp16이나 70B INT4(약 35 GB)를 선택하세요.
        아래 시간 계산은 <b>모델이 이미 이 GPU 한 장에 올라간 상황</b>이라는 가정이며, 실제로는 다중 GPU 통신·오프로드 지연이 추가됩니다.
      </div>

      <div className="mono dim" style={{ fontSize: 11, marginTop: 14, marginBottom: 6 }}>시간 (ms) · 막대 길이가 시간에 비례 · 프롬프트 읽기 막대의 주황 부분 = 어텐션 N² 항</div>
      <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr 90px', gap: 10, rowGap: 6, alignItems: 'center' }}>
        <div className="mono" style={{ fontSize: 12, color: '#ff9fa9' }}>프롬프트 읽기</div>
        <div style={{ height: 22, background: '#13202a', borderRadius: 4, overflow: 'hidden' }}>
          <div style={{ width: `${(prefillMs / totalWidth) * 100}%`, height: '100%', display: 'flex' }}>
            <div style={{ flexGrow: 1 - attnShare, background: 'linear-gradient(90deg, #ff9fa9aa, #ff9fa955)' }} />
            <div style={{ flexGrow: attnShare, background: '#f2af55cc' }} title="어텐션 N² 항" />
          </div>
        </div>
        <div className="mono" style={{ fontSize: 12, textAlign: 'right', color: '#ff9fa9' }}>
          {prefillMs.toFixed(0)} ms
        </div>

        <div className="mono" style={{ fontSize: 12, color: '#00ffb0' }}>한 토큰씩 쓰기</div>
        <div style={{ height: 22, background: '#13202a', borderRadius: 4, overflow: 'hidden' }}>
          <div
            style={{
              width: `${(decodeMs / totalWidth) * 100}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #00ffb0aa, #00ffb055)',
            }}
          />
        </div>
        <div className="mono" style={{ fontSize: 12, textAlign: 'right', color: '#00ffb0' }}>
          {decodeMs.toFixed(0)} ms
        </div>
      </div>

      <div className="hstack" style={{ marginTop: 14 }}>
        <span className="chip" style={{ color: '#ff9fa9', borderColor: '#ff9fa955' }}>
          TTFT = {ttft.toFixed(0)} ms
        </span>
        <span className="chip" style={{ color: '#00ffb0', borderColor: '#00ffb055' }}>
          TPOT = {tpot.toFixed(0)} ms / 토큰 (개별 응답)
        </span>
        <span className="chip" data-testid="decode-throughput">전체 처리량 ≈ {decodeThroughput.toFixed(1)} 토큰/초</span>
        <span className="chip">전체 ≈ {(totalMs / 1000).toFixed(2)}초</span>
        <span className="chip" style={{ color: '#f2af55', borderColor: '#f2af5555' }}>
          prefill 중 어텐션 N² 항 = {(attnShare * 100).toFixed(1)}%
        </span>
      </div>

      <div className="mono dim" style={{ fontSize: 11, marginTop: 20, marginBottom: 8 }}>단계별 특성 비교</div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, minWidth: 560 }}>
          <thead>
            <tr style={{ color: 'var(--text-mute)' }}>
              <th style={cellTh} scope="col">비교 항목</th>
              <th style={{ ...cellTh, color: '#ff9fa9' }} scope="col">프롬프트 읽기 (prefill)</th>
              <th style={{ ...cellTh, color: '#00ffb0' }} scope="col">한 토큰씩 쓰기 (decode)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, prefill, decode]) => (
              <tr key={label}>
                <td style={{ ...cellTd, color: 'var(--text-dim)', fontFamily: 'inherit' }}>{label}</td>
                <td style={cellTd}>{prefill}</td>
                <td style={cellTd}>{decode}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="dim" style={{ fontSize: 12, marginTop: 12 }}>
        · <b>Prefill 시간 ≈ batch · (T · 2·params + layers · 4 · d · T²) / (peak TFLOPS · 효율)</b>. 앞 항은 사영·FFN의 선형 항, 뒤 항은 QKᵀ와 V 가중합(T×T 전체를 계산한 뒤 mask 한다고 가정)입니다. 프롬프트를 늘리면 뒤 항의 비중이 커집니다 — 8B에서 4k → 16k로 늘리면 전체는 16배가 아니라 약 5배입니다.<br />
        · <b>Decode 시간 ≈ (genLen · (weight_bytes + KV_bytes(avg_seq)·batch)) / (HBM · 효율)</b>. KV 크기가 컨텍스트에 비례해 커집니다.<br />
        · 효율 계수는 교육용 가정입니다. 실제 값은 커널·배치·정밀도·통신 등에 따라 달라지며, 이 수치는 측정 결과가 아닙니다.
        표의 "피크 FLOPs 대비 실제 연산량"은 nvidia-smi가 보여 주는 GPU-Util(GPU가 일하고 있던 시간 비율)과는 다른 지표입니다.<br />
        · 배치가 커지면 가중치 읽기를 나눠 쓰므로 <b>전체 처리량(토큰/초)</b>이 좋아집니다. 이 근사에서는 시퀀스마다 KV를 더 읽어서 <b>개별 응답의 TPOT는 오히려 늘어납니다.</b> 처리량 = batch ÷ 스텝 시간이며, 큰 배치에서는 계산 병목도 고려해야 합니다.
        TTFT는 배치 전체를 함께 prefill한다고 가정해 batch에 비례합니다.
      </div>
    </div>
  )
}

const cellTh: React.CSSProperties = {
  textAlign: 'left',
  padding: '8px 10px',
  borderBottom: '1px solid var(--border)',
  fontWeight: 500,
  fontFamily: 'var(--mono)',
  fontSize: 11,
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
}
const cellTd: React.CSSProperties = {
  padding: '8px 10px',
  borderBottom: '1px solid var(--border)',
  fontFamily: 'var(--mono)',
  fontSize: 12,
}

function Q({ q, a }: { q: string; a: string }) {
  return (
    <div className="card">
      <div style={{ fontWeight: 600, marginBottom: 6 }}>{q}</div>
      <div className="dim" style={{ fontSize: 13 }}>{a}</div>
    </div>
  )
}

// ── Tiny end-to-end transformer (deterministic, no learning) ────────────────
type TinyModel = {
  vocab: string[]
  d: number
  nHeads: number
  dHead: number
  inter: number
  eosId: number
  Wemb: number[][]        // [vocab, d]
  gNorm1: number[]        // RMSNorm gain [d]
  Wq: number[][]          // [d, d]
  Wk: number[][]
  Wv: number[][]
  Wo: number[][]
  gNorm2: number[]        // RMSNorm gain [d]
  Wgate: number[][]       // [d, inter]
  Wup: number[][]         // [d, inter]
  Wdown: number[][]       // [inter, d]
  gNormF: number[]        // final norm gain [d]
  Whead: number[][]       // [d, vocab]
}

function seedRand(seed: number) {
  let s = seed | 0
  return () => {
    s = (s * 1664525 + 1013904223) | 0
    return ((s >>> 8) & 0xffffff) / 0xffffff - 0.5
  }
}
function mat(rows: number, cols: number, r: () => number, scale = 0.5) {
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => r() * scale))
}
function vec(n: number, r: () => number, scale = 1) {
  return Array.from({ length: n }, () => r() * scale + 1) // near 1 for gains
}
function matVec(m: number[][], x: number[]): number[] {
  // treat m as [in, out]: out = x @ m
  const out = new Array(m[0].length).fill(0)
  for (let i = 0; i < m.length; i++) {
    const xi = x[i]
    if (xi === 0) continue
    const row = m[i]
    for (let j = 0; j < row.length; j++) out[j] += xi * row[j]
  }
  return out
}
function add(a: number[], b: number[]) { return a.map((v, i) => v + b[i]) }
function rmsNorm(x: number[], g: number[]) {
  const eps = 1e-6
  const ms = x.reduce((s, v) => s + v * v, 0) / x.length
  const r = 1 / Math.sqrt(ms + eps)
  return x.map((v, i) => v * r * g[i])
}
function silu(x: number) { return x / (1 + Math.exp(-x)) }

function buildTinyModel(seed = 42): TinyModel {
  const vocab = ['<pad>', 'the', 'cat', 'sat', 'on', 'mat', '.', '<eos>']
  const d = 8
  const nHeads = 2
  const dHead = 4
  const inter = 16
  const r = seedRand(seed)
  return {
    vocab, d, nHeads, dHead, inter,
    eosId: vocab.indexOf('<eos>'),
    Wemb: mat(vocab.length, d, r, 0.6),
    gNorm1: vec(d, r, 0.05),
    Wq: mat(d, d, r), Wk: mat(d, d, r), Wv: mat(d, d, r), Wo: mat(d, d, r),
    gNorm2: vec(d, r, 0.05),
    Wgate: mat(d, inter, r), Wup: mat(d, inter, r), Wdown: mat(inter, d, r),
    gNormF: vec(d, r, 0.05),
    Whead: mat(d, vocab.length, r),
  }
}

// project [d] → per-head [nHeads, dHead]
function splitHeads(v: number[], nHeads: number, dHead: number) {
  const out: number[][] = []
  for (let h = 0; h < nHeads; h++) {
    out.push(v.slice(h * dHead, (h + 1) * dHead))
  }
  return out
}
function joinHeads(heads: number[][]) {
  return heads.flat()
}
function dot(a: number[], b: number[]) {
  let s = 0
  for (let i = 0; i < a.length; i++) s += a[i] * b[i]
  return s
}

type LayerCache = { K: number[][][]; V: number[][][] } // [head][pos][dHead]

function newCache(nHeads: number): LayerCache {
  return { K: Array.from({ length: nHeads }, () => []), V: Array.from({ length: nHeads }, () => []) }
}

// forward one new token position pos, given previous KV cache. Returns logits over vocab.
function forwardOne(m: TinyModel, tokenId: number, pos: number, cache: LayerCache | null) {
  // 1) embedding lookup
  let x = m.Wemb[tokenId].slice()
  // add simple learned position (fake sinusoidal for demo)
  for (let i = 0; i < m.d; i++) x[i] += 0.02 * Math.sin(pos * (i + 1) / m.d)

  // 2) pre-norm attention
  const xn = rmsNorm(x, m.gNorm1)
  const q = matVec(m.Wq, xn)
  const k = matVec(m.Wk, xn)
  const v = matVec(m.Wv, xn)
  const qh = splitHeads(q, m.nHeads, m.dHead)
  const kh = splitHeads(k, m.nHeads, m.dHead)
  const vh = splitHeads(v, m.nHeads, m.dHead)

  // append to cache
  const workingCache = cache ?? newCache(m.nHeads)
  for (let h = 0; h < m.nHeads; h++) {
    workingCache.K[h].push(kh[h])
    workingCache.V[h].push(vh[h])
  }

  // compute attention: for each head, scores against all previous K
  const outHeads: number[][] = []
  const scale = 1 / Math.sqrt(m.dHead)
  for (let h = 0; h < m.nHeads; h++) {
    const Kh = workingCache.K[h]
    const Vh = workingCache.V[h]
    const scores = Kh.map((kv) => dot(qh[h], kv) * scale)
    // causal by construction (Kh only contains pos ≤ current)
    const maxS = Math.max(...scores)
    const exps = scores.map((s) => Math.exp(s - maxS))
    const sumS = exps.reduce((a, b) => a + b, 0)
    const attn = exps.map((e) => e / sumS)
    const outH = new Array(m.dHead).fill(0)
    for (let j = 0; j < attn.length; j++) {
      const a = attn[j]
      const vv = Vh[j]
      for (let k2 = 0; k2 < m.dHead; k2++) outH[k2] += a * vv[k2]
    }
    outHeads.push(outH)
  }
  const attnOut = matVec(m.Wo, joinHeads(outHeads))
  x = add(x, attnOut)

  // 3) pre-norm SwiGLU FFN
  const xn2 = rmsNorm(x, m.gNorm2)
  const gate = matVec(m.Wgate, xn2)
  const up = matVec(m.Wup, xn2)
  const hid = gate.map((g, i) => silu(g) * up[i])
  const ffnOut = matVec(m.Wdown, hid)
  x = add(x, ffnOut)

  // 4) final norm + head
  const xf = rmsNorm(x, m.gNormF)
  const logits = matVec(m.Whead, xf)
  return { logits, cache: workingCache }
}

function forwardSequence(m: TinyModel, tokens: number[]) {
  const cache = newCache(m.nHeads)
  let last: number[] = []
  tokens.forEach((tok, pos) => {
    const r = forwardOne(m, tok, pos, cache)
    last = r.logits
  })
  return { logits: last, cache }
}

// 캐시 없이 전체 시퀀스를 한 번에 계산하는 독립 구현.
// 모든 위치의 Q, K, V를 먼저 만들고, T×T 점수 행렬에 causal mask(j > i → −∞)를 씌워 어텐션을 구한다.
// forwardOne(토큰을 하나씩 넣으며 캐시에 쌓는 방식)과 코드 경로가 달라, 두 결과가 같은지가 KV 캐시 정합성의 확인이 된다.
function forwardFullMasked(m: TinyModel, tokens: number[]) {
  const T = tokens.length
  const xs = tokens.map((tok, pos) => {
    const x = m.Wemb[tok].slice()
    for (let i = 0; i < m.d; i++) x[i] += 0.02 * Math.sin(pos * (i + 1) / m.d)
    return x
  })
  const xn = xs.map((x) => rmsNorm(x, m.gNorm1))
  const Q = xn.map((x) => splitHeads(matVec(m.Wq, x), m.nHeads, m.dHead)) // [pos][head][dHead]
  const K = xn.map((x) => splitHeads(matVec(m.Wk, x), m.nHeads, m.dHead))
  const V = xn.map((x) => splitHeads(matVec(m.Wv, x), m.nHeads, m.dHead))
  const scale = 1 / Math.sqrt(m.dHead)
  const hidden = xs.map((x, i) => {
    const outHeads: number[][] = []
    for (let h = 0; h < m.nHeads; h++) {
      const scores = Array.from({ length: T }, (_, j) => (j > i ? -Infinity : dot(Q[i][h], K[j][h]) * scale))
      const maxS = Math.max(...scores.filter((v) => Number.isFinite(v)))
      const exps = scores.map((v) => (Number.isFinite(v) ? Math.exp(v - maxS) : 0))
      const sumS = exps.reduce((p, c) => p + c, 0)
      const outH = new Array(m.dHead).fill(0)
      for (let j = 0; j < T; j++) {
        const w = exps[j] / sumS
        for (let c = 0; c < m.dHead; c++) outH[c] += w * V[j][h][c]
      }
      outHeads.push(outH)
    }
    const afterAttn = add(x, matVec(m.Wo, joinHeads(outHeads)))
    const xn2 = rmsNorm(afterAttn, m.gNorm2)
    const gate = matVec(m.Wgate, xn2)
    const up = matVec(m.Wup, xn2)
    return add(afterAttn, matVec(m.Wdown, gate.map((g, k) => silu(g) * up[k])))
  })
  return matVec(m.Whead, rmsNorm(hidden[T - 1], m.gNormF))
}

function softmax(l: number[], T = 1) {
  const scaled = l.map((v) => v / Math.max(0.01, T))
  const max = Math.max(...scaled)
  const exps = scaled.map((v) => Math.exp(v - max))
  const s = exps.reduce((a, b) => a + b)
  return exps.map((v) => v / s)
}

function KvCacheReuseDiagram() {
  const promptLen = 4
  const [step, setStep] = useState(0) // 0 = prefill only; k > 0 = after k decode steps
  const maxDecode = 5
  const totalLen = promptLen + step
  const [showQArrows, setShowQArrows] = useState(true)

  // 각 위치의 상태를 반환. mode가 cache-on이면 초기(prefill)와 append만 fresh, 나머지는 reused
  type CellState = 'unused' | 'fresh-prefill' | 'fresh-append' | 'reused' | 'recompute'
  function cellStateAt(mode: 'on' | 'off', pos: number, stepNow: number): CellState {
    if (pos >= promptLen + stepNow) return 'unused'
    if (mode === 'off') return 'recompute'
    // cache on
    if (stepNow === 0) return pos < promptLen ? 'fresh-prefill' : 'unused'
    if (pos === promptLen + stepNow - 1) return 'fresh-append'
    return 'reused'
  }

  function stateColor(s: CellState) {
    switch (s) {
      case 'unused':        return { fill: '#1b2429', stroke: '#1a4434', label: '·' }
      case 'fresh-prefill': return { fill: '#b8b2fc', stroke: '#bbaffd', label: 'P' } // prefill fresh
      case 'fresh-append':  return { fill: '#00ffb0', stroke: '#00ffb0', label: 'A' } // append
      case 'reused':        return { fill: '#050a08', stroke: '#00ffb055', label: 'R' } // reused
      case 'recompute':     return { fill: '#33191a', stroke: '#ff9fa9', label: 'X' } // recomputed
    }
  }

  // 계산량 요약 (K·V 벡터 계산 횟수)
  const cacheOnCells = promptLen + step // prefill fills promptLen, each step adds 1
  const cacheOffCells = (() => {
    let sum = promptLen // t=0
    for (let s = 1; s <= step; s++) sum += promptLen + s
    return sum
  })()

  return (
    <div className="card padded">
      <div className="hstack" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>K/V 셀 단위 재사용 vs 재계산</div>
          <div className="dim" style={{ fontSize: 13 }}>
            프롬프트 길이 <b>{promptLen}</b> · 한 토큰씩 쓰기 <b>{step}</b>번째 / 최대 {maxDecode}. 칸 하나 = 토큰 위치 하나의 K/V 자리.
          </div>
        </div>
        <div className="hstack" style={{ gap: 6, flexWrap: 'wrap' }}>
          <button onClick={() => setStep(0)} disabled={step === 0}>◀◀ 초기화</button>
          <button onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>◀ 이전</button>
          <button className="primary" onClick={() => setStep((s) => Math.min(maxDecode, s + 1))} disabled={step === maxDecode}>다음 ▶</button>
          <label className="hstack" style={{ gap: 4, fontSize: 11, marginLeft: 8 }}>
            <input type="checkbox" checked={showQArrows} onChange={(e) => setShowQArrows(e.target.checked)} />
            새 Q의 K/V 읽기 표시
          </label>
        </div>
      </div>

      <div className="callout" style={{ fontSize: 12, marginBottom: 12 }}>
        <b>교육용 축소 모형입니다.</b> 실제 LLM은 위치 수천~수만, 층 수십, 헤드 수십, 각 K/V는 헤드당 벡터.
        여기서는 <b>한 층·한 헤드</b>의 슬롯을 한 줄로 그렸습니다. 계산량 비교는 K/V 벡터의 <b>계산 횟수</b>만 세는 근사예요.
      </div>

      <KvLegend />

      {/* Cache ON */}
      <div className="mono dim" style={{ fontSize: 11, margin: '14px 0 6px' }}>캐시 사용 (Cache ON)</div>
      <KvCellRow
        totalLen={promptLen + maxDecode}
        promptLen={promptLen}
        stateOf={(pos) => cellStateAt('on', pos, step)}
        stateColor={stateColor}
        currentPos={step === 0 ? promptLen - 1 : promptLen + step - 1}
        showQArrows={showQArrows && step > 0}
        totalLenNow={totalLen}
      />

      {/* Cache OFF */}
      <div className="mono dim" style={{ fontSize: 11, margin: '14px 0 6px' }}>캐시 미사용 (Cache OFF · 매 스텝 재계산)</div>
      <KvCellRow
        totalLen={promptLen + maxDecode}
        promptLen={promptLen}
        stateOf={(pos) => cellStateAt('off', pos, step)}
        stateColor={stateColor}
        currentPos={step === 0 ? promptLen - 1 : promptLen + step - 1}
        showQArrows={showQArrows && step > 0}
        totalLenNow={totalLen}
      />

      {/* 계산량 비교 */}
      <div className="grid-2" style={{ gap: 10, marginTop: 14 }}>
        <div className="card padded" style={{ padding: '10px 12px', borderColor: 'var(--accent-dim)' }}>
          <div className="mono" style={{ fontSize: 12, color: 'var(--accent)' }}>
            Cache ON: 지금까지 <b>{cacheOnCells}</b>개 슬롯 계산
          </div>
          <div className="dim" style={{ fontSize: 11, marginTop: 4 }}>
            prefill {promptLen} + append {step} = {cacheOnCells}. 이후 스텝마다 <b>+1</b>씩만 늘어납니다.
          </div>
        </div>
        <div className="card padded" style={{ padding: '10px 12px', borderColor: '#ff9fa955' }}>
          <div className="mono" style={{ fontSize: 12, color: '#fd9da9' }}>
            Cache OFF: 지금까지 <b>{cacheOffCells}</b>개 슬롯 계산
          </div>
          <div className="dim" style={{ fontSize: 11, marginTop: 4 }}>
            매 스텝마다 <b>전 위치</b>를 다시 계산 → 스텝 수의 제곱에 가깝게 증가합니다.
          </div>
        </div>
      </div>

      <div className="callout" style={{ marginTop: 12, fontSize: 12 }}>
        <b>생각해 보기.</b> ① 계산을 줄였는데도 결과가 같을 수 있는 이유는? ② 캐시가 있으면 지난 K/V를 <b>읽는</b> 일도 없어질까?
        <details style={{ marginTop: 6 }}>
          <summary style={{ cursor: 'pointer' }}>답 보기</summary>
          <p style={{ margin: '6px 0 0' }}>
            ① K · V는 토큰 위치가 정해지면 값이 바뀌지 않으므로, 한 번 계산해 두고 다시 써도 수학적으로 같습니다.
            ② 아닙니다. 새 Q는 여전히 <b>지난 K/V를 모두 읽어야</b> 어텐션 결과가 나옵니다. 다시 계산하지 않을 뿐입니다.
          </p>
        </details>
      </div>

      <div className="dim" style={{ fontSize: 12, marginTop: 8, lineHeight: 1.7 }}>
        <b>참고.</b> 위 초소형 트랜스포머의 「한 토큰씩」 버튼은 구현을 단순하게 하려고 누를 때마다 프롬프트 읽기부터 다시 계산합니다.
        이 그림은 그와 관계없이 <b>캐시를 쓸 때의 다시 쓰기 · 추가 순서</b>를 보여 줍니다.
      </div>
    </div>
  )
}

function KvLegend() {
  return (
    <div className="hstack" style={{ flexWrap: 'wrap', gap: 8, fontSize: 11 }}>
      <LegendItem color="#b8b2fc" label="prefill 계산 (신규)" />
      <LegendItem color="#00ffb0" label="append (신규)" />
      <LegendItem color="#050a08" label="재사용" stroke="#00ffb055" />
      <LegendItem color="#33191a" label="재계산 (캐시 미사용)" stroke="#ff9fa9" />
      <LegendItem color="#1b2429" label="미사용" stroke="#1a4434" />
    </div>
  )
}
function LegendItem({ color, label, stroke }: { color: string; label: string; stroke?: string }) {
  return (
    <span className="hstack" style={{ gap: 4 }}>
      <span style={{ display: 'inline-block', width: 12, height: 12, background: color, border: `1px solid ${stroke ?? color}`, borderRadius: 3 }} />
      <span className="mute" style={{ fontSize: 11 }}>{label}</span>
    </span>
  )
}

function KvCellRow({
  totalLen,
  promptLen,
  stateOf,
  stateColor,
  currentPos,
  showQArrows,
  totalLenNow,
}: {
  totalLen: number
  promptLen: number
  stateOf: (pos: number) => 'unused' | 'fresh-prefill' | 'fresh-append' | 'reused' | 'recompute'
  stateColor: (s: 'unused' | 'fresh-prefill' | 'fresh-append' | 'reused' | 'recompute') => { fill: string; stroke: string; label: string }
  currentPos: number
  showQArrows: boolean
  totalLenNow: number
}) {
  const cellW = 46
  const cellH = 36
  const gap = 4
  const svgW = totalLen * (cellW + gap) + 40
  const arrowY = cellH + 22
  const svgH = cellH + (showQArrows ? 40 : 8) + 8

  return (
    <div style={{ overflowX: 'auto' }}>
      <svg viewBox={`0 0 ${svgW} ${svgH}`} width="100%" style={{ minWidth: 380, maxWidth: svgW, display: 'block' }}>
        {/* 셀 */}
        {Array.from({ length: totalLen }, (_, pos) => {
          const st = stateOf(pos)
          const { fill, stroke, label } = stateColor(st)
          const x = 20 + pos * (cellW + gap)
          const isCurrent = pos === currentPos && st !== 'unused'
          return (
            <g key={pos}>
              <rect x={x} y={4} width={cellW} height={cellH} rx={4} fill={fill} stroke={isCurrent ? '#d9e2e7' : stroke} strokeWidth={isCurrent ? 2 : 1} />
              <text x={x + cellW / 2} y={cellH / 2 + 8} fill="#d9e2e7" fontSize="11" textAnchor="middle" fontFamily="ui-monospace">
                K/V·{pos}
              </text>
              <text x={x + cellW / 2} y={cellH - 3} fill="#c0c9ce" fontSize="9" textAnchor="middle" fontFamily="ui-monospace">
                {label}
              </text>
              {pos === promptLen - 0.5 && null}
            </g>
          )
        })}
        {/* prompt/decode 구분선 */}
        <line
          x1={20 + promptLen * (cellW + gap) - gap / 2 - 1}
          y1={2}
          x2={20 + promptLen * (cellW + gap) - gap / 2 - 1}
          y2={cellH + 6}
          stroke="#bbaffd"
          strokeDasharray="3 3"
        />
        <text
          x={20 + promptLen * (cellW + gap) - gap / 2 - 1}
          y={cellH + 15}
          fill="#bbaffd"
          fontSize="9"
          textAnchor="middle"
          fontFamily="ui-monospace"
        >
          | prompt | decode
        </text>

        {/* Q read arrows: current Q(pos=currentPos) reads all K·pos for pos in [0..totalLenNow-1] */}
        {showQArrows && (() => {
          const qx = 20 + currentPos * (cellW + gap) + cellW / 2
          return (
            <g>
              <text x={qx} y={arrowY + 14} fill="#00ffb0" fontSize="10" textAnchor="middle" fontFamily="ui-monospace">
                새 Q (pos {currentPos})
              </text>
              {Array.from({ length: totalLenNow }, (_, pos) => {
                const kx = 20 + pos * (cellW + gap) + cellW / 2
                return (
                  <line
                    key={pos}
                    x1={qx} y1={arrowY + 4}
                    x2={kx} y2={cellH + 5}
                    stroke="#00ffb066" strokeWidth={1}
                  />
                )
              })}
            </g>
          )
        })()}
      </svg>
    </div>
  )
}

// 샘플링용 시드. seedRand는 가중치 초기화용이라 [-0.5, 0.5] 범위를 내므로, 샘플링에는 0.5를 더해 [0, 1)로 옮겨 쓴다.
const SAMPLE_SEED = 17
function uniform01(r: () => number) {
  return Math.min(r() + 0.5, 1 - 1e-9)
}

function TinyModelDemo() {
  const model = useMemo(() => buildTinyModel(42), [])
  const [prompt, setPrompt] = useState<number[]>([1, 2]) // ["the", "cat"]
  const [temperature, setTemperature] = useState(0.9)
  const [maxNew, setMaxNew] = useState(6)

  type Step = { kind: 'prefill' | 'decode'; tokenId: number; pos: number; logits: number[]; probs: number[]; sampled?: number; cacheSize: number }
  const [steps, setSteps] = useState<Step[]>([])
  const [running, setRunning] = useState(false)
  const [stopped, setStopped] = useState<string | null>(null)
  const rngRef = useRef(seedRand(SAMPLE_SEED))

  const reset = () => {
    setSteps([])
    setStopped(null)
    setRunning(false)
    rngRef.current = seedRand(SAMPLE_SEED)
  }

  const runPrefill = () => {
    reset()
    const cache = newCache(model.nHeads)
    const newSteps: Step[] = []
    prompt.forEach((tok, pos) => {
      const r = forwardOne(model, tok, pos, cache)
      newSteps.push({ kind: 'prefill', tokenId: tok, pos, logits: r.logits, probs: softmax(r.logits, temperature), cacheSize: pos + 1 })
    })
    setSteps(newSteps)
    return { cache, steps: newSteps }
  }

  const runDecodeOnce = (state?: { cache: LayerCache; steps: Step[] }) => {
    const cur = state ?? (() => {
      // rebuild cache from scratch based on prompt + previously decoded tokens
      const cache = newCache(model.nHeads)
      const toks = prompt.slice()
      steps.filter((s) => s.kind === 'decode' && s.sampled != null).forEach((s) => toks.push(s.sampled!))
      toks.forEach((t, p) => forwardOne(model, t, p, cache))
      return { cache, steps }
    })()
    const nextPos = cur.steps.length
    const genSoFar = cur.steps.filter((s) => s.kind === 'decode' && s.sampled != null).length
    if (genSoFar >= maxNew) { setStopped('max_new_tokens 도달'); return null }
    // 직전 스텝이 낸 확률 분포에서 누적합 방식으로 하나 뽑는다 (r은 [0, 1) 균등 난수)
    const lastStep = cur.steps[cur.steps.length - 1]
    const probs = lastStep.probs
    let sampled = probs.length - 1
    const r = uniform01(rngRef.current)
    let acc = 0
    for (let i = 0; i < probs.length; i++) { acc += probs[i]; if (r < acc) { sampled = i; break } }
    // forward one with sampled token
    const forwardR = forwardOne(model, sampled, nextPos, cur.cache)
    const step: Step = {
      kind: 'decode',
      tokenId: sampled,
      pos: nextPos,
      logits: forwardR.logits,
      probs: softmax(forwardR.logits, temperature),
      sampled,
      cacheSize: nextPos + 1,
    }
    const nextSteps = [...cur.steps, step]
    setSteps(nextSteps)
    if (sampled === model.eosId) { setStopped('EOS 토큰 → 종료'); return null }
    return { cache: cur.cache, steps: nextSteps }
  }

  const runAll = () => {
    reset()
    const { cache, steps: pre } = runPrefill()
    let state: { cache: LayerCache; steps: Step[] } | null = { cache, steps: pre }
    setRunning(true)
    // synchronous batch for demo simplicity
    for (let i = 0; i < maxNew; i++) {
      const next = runDecodeOnce(state)
      if (!next) break
      state = next
    }
    setRunning(false)
  }

  const cacheVsNoCacheDiff = useMemo(() => {
    // sanity: 캐시에 쌓아 가며 계산한 마지막 위치 logits와, 캐시 없이 전체를 mask로 한 번에 계산한 logits가 같아야 한다
    const decoded = steps.filter((s) => s.kind === 'decode' && s.sampled != null).map((s) => s.sampled!)
    const full = prompt.concat(decoded)
    if (full.length === 0) return null
    const withCache = forwardSequence(model, full).logits
    const fullMasked = forwardFullMasked(model, full)
    let maxDiff = 0
    for (let i = 0; i < withCache.length; i++) maxDiff = Math.max(maxDiff, Math.abs(withCache[i] - fullMasked[i]))
    return maxDiff
  }, [steps, prompt, model])

  return (
    <div className="card padded">
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>
            초소형 트랜스포머 · 어휘 {model.vocab.length}개 · d={model.d} · 헤드 {model.nHeads}개 · MLP 폭 {model.inter}
          </div>
          <div className="dim" style={{ fontSize: 13 }}>
            <b>학습되지 않은 임의 시드 가중치</b>입니다. 응답의 의미는 무시하고 <b>흐름과 KV 캐시 동작</b>을 보세요.
          </div>
        </div>
      </div>

      <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>프롬프트 토큰 (클릭해서 추가/제거)</div>
      <div className="hstack" style={{ marginBottom: 6, flexWrap: 'wrap' }}>
        {model.vocab.map((w, i) => (
          <button key={i} className={prompt.includes(i) ? 'primary' : ''} onClick={() => setPrompt((p) => p.includes(i) ? p.filter((x) => x !== i) : [...p, i])}>
            {i}·{w}
          </button>
        ))}
      </div>
      <div className="mono" style={{ fontSize: 13, marginBottom: 12 }}>
        input_ids = <span className="accent">[{prompt.join(', ')}]</span>
        <span className="mute"> → "{prompt.map((i) => model.vocab[i]).join(' ')}"</span>
      </div>

      <div className="grid-2" style={{ gap: 20, marginBottom: 12 }}>
        <div>
          <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>온도 T: {temperature.toFixed(2)}</div>
          <input aria-label="온도 T" type="range" min="0.1" max="2" step="0.05" value={temperature} onChange={(e) => setTemperature(Number(e.target.value))} style={{ width: '100%' }} />
        </div>
        <div>
          <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>최대 생성 토큰 수 (max_new_tokens): {maxNew}</div>
          <input aria-label="최대 생성 토큰 수" type="range" min="1" max="10" value={maxNew} onChange={(e) => setMaxNew(Number(e.target.value))} style={{ width: '100%' }} />
        </div>
      </div>

      <div className="hstack" style={{ marginBottom: 14 }}>
        <button className="primary" onClick={runAll} disabled={running || prompt.length === 0}>▶ 프롬프트 읽기 + 끝까지 쓰기</button>
        <button onClick={() => { const p = runPrefill(); runDecodeOnce(p) }} disabled={running || prompt.length === 0}>▶ 한 토큰씩</button>
        <button onClick={reset}>처음으로</button>
        <span className="chip">시드 {SAMPLE_SEED} (같은 결과 재현)</span>
      </div>

      {steps.length > 0 && (
        <div>
          <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>단계별 진행</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {steps.map((s, i) => (
              <div key={i} className="mono" style={{
                fontSize: 12,
                padding: '6px 10px',
                borderLeft: `3px solid ${s.kind === 'prefill' ? '#b8b2fc' : '#00ffb0'}`,
                background: '#13202a',
                borderRadius: 4,
              }}>
                <span className="chip" style={{ marginRight: 8, color: s.kind === 'prefill' ? '#bbaffd' : '#00ffb0', borderColor: (s.kind === 'prefill' ? '#b8b2fc' : '#00ffb0') + '55' }}>
                  {s.kind}
                </span>
                pos={s.pos} · token={s.tokenId} ({model.vocab[s.tokenId]}) · KV cache size = <b>{s.cacheSize}</b>
                {i + 1 < steps.length && steps[i + 1].kind === 'decode' && (
                  <span> · 이 위치의 분포에서 뽑힌 다음 토큰: <span className="accent">{steps[i + 1].tokenId} ({model.vocab[steps[i + 1].tokenId]})</span></span>
                )}
                {i + 1 < steps.length && steps[i + 1].kind === 'prefill' && (
                  <span className="mute"> · 다음 토큰은 프롬프트에 이미 있음 (뽑지 않음)</span>
                )}
              </div>
            ))}
          </div>

          {(() => {
            // 마지막 토큰을 뽑을 때 실제로 쓴 분포(= 그 직전 스텝이 낸 분포)와, 거기서 뽑힌 토큰을 함께 보여 준다.
            const last = steps[steps.length - 1]
            const drawn = last.kind === 'decode' && steps.length >= 2
            const dist = drawn ? steps[steps.length - 2].probs : last.probs
            const picked = drawn ? last.tokenId : -1
            const max = Math.max(...dist)
            return (
              <>
                <div className="mono dim" style={{ fontSize: 11, marginTop: 14, marginBottom: 6 }}>
                  {drawn
                    ? `마지막 토큰(pos ${last.pos})을 뽑을 때 쓴 확률 분포 · 강조 = 실제로 뽑힌 토큰`
                    : '다음 토큰 확률 분포 (아직 뽑지 않음)'}
                </div>
                {dist.map((p, i) => (
                  <div key={i} style={{ display: 'grid', gridTemplateColumns: '80px 1fr 60px', gap: 8, alignItems: 'center', marginBottom: 3 }}>
                    <span className="mono" style={{ fontSize: 12, color: i === picked ? 'var(--accent)' : 'var(--text)' }}>{i}·{model.vocab[i]}</span>
                    <div style={{ height: 12, background: '#13202a', borderRadius: 3, overflow: 'hidden' }}>
                      <div style={{ width: `${(p / max) * 100}%`, height: '100%', background: i === picked ? 'var(--accent)' : '#b8b2fc77' }} />
                    </div>
                    <span className="mono mute" style={{ fontSize: 11, textAlign: 'right' }}>{(p * 100).toFixed(1)}%</span>
                  </div>
                ))}
                <div className="dim" style={{ fontSize: 12, marginTop: 6 }}>
                  확률이 가장 높은 토큰이 항상 뽑히는 것은 아닙니다. 막대 길이만큼의 비율로 뽑히므로, 낮은 막대의 토큰도 그 확률만큼은 나옵니다.
                </div>
              </>
            )
          })()}

          <div className="mono" style={{ fontSize: 13, marginTop: 14 }}>
            <span className="dim">생성 결과 = </span>
            <span className="accent">"{prompt.map((i) => model.vocab[i]).concat(steps.filter((s) => s.kind === 'decode' && s.sampled != null).map((s) => model.vocab[s.sampled!])).join(' ')}"</span>
          </div>

          {stopped && (
            <div className="chip" style={{ marginTop: 10, color: 'var(--warn)', borderColor: '#f2af5555' }}>
              {stopped}
            </div>
          )}

          {cacheVsNoCacheDiff != null && (
            <div className="callout" style={{ marginTop: 14 }}>
              <b>KV 캐시 정합성 체크</b>: 같은 (prompt + 생성) 시퀀스를 ① 토큰을 하나씩 넣으며 <b>KV 캐시에 쌓는 방식</b>과
              ② 캐시 없이 <b>전체 시퀀스를 한 번에</b> 넣고 causal mask를 씌운 T×T 어텐션으로 계산하는 방식으로 각각 돌렸습니다.
              마지막 위치 logits의 최대 절대차 = <b className="accent"> {cacheVsNoCacheDiff.toExponential(2)}</b> (기대 = 0 · 부동소수 허용오차 내).
            </div>
          )}

          {cacheVsNoCacheDiff != null && (
            <div className="dim" style={{ fontSize: 12, marginTop: 8, lineHeight: 1.7 }}>
              <b>예측 확인.</b> prefill이 끝나면 KV cache size는 프롬프트 토큰 수(기본값 2)이고, decode 한 스텝마다 정확히 1씩 늘어납니다.
              두 계산의 차이가 0인 것은 과거 위치의 K, V가 뒤에 토큰이 붙어도 바뀌지 않기 때문입니다 — 캐시는 근사가 아니라 같은 값의 재사용입니다.
            </div>
          )}
        </div>
      )}
    </div>
  )
}
