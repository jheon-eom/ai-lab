import { LabShortcut } from '../components/LabShortcut'
import { useMemo, useState } from 'react'
import { AdvancedSection } from '../components/AdvancedSection'
import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterTerms } from '../components/ChapterTerms'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'
import { Term } from '../components/Term'

type Layer = {
  name: string
  latencyNs: number
  /** Shown instead of the number when the latency is only known as a range. */
  latencyLabel?: string
  bandwidth: string
  size: string
  color: string
  note: string
}

// CPU computer only, so every column gets faster and smaller going up. GPU memory (HBM) is a
// different machine's main memory and is drawn separately below, not slotted into this order.
const layers: Layer[] = [
  { name: '레지스터', latencyNs: 0.3, bandwidth: '수 TB/s', size: '수 KB', color: '#00ffb0', note: '계산 회로 바로 옆. 지금 계산하는 숫자 몇 개만 둡니다.' },
  { name: 'L1 캐시', latencyNs: 1, bandwidth: '~1 TB/s', size: '32~128 KB', color: '#00ffb0', note: '코어마다 하나씩. 방금 쓴 숫자를 곧바로 다시 쓰려고 둡니다.' },
  { name: 'L2 캐시', latencyNs: 4, bandwidth: '~500 GB/s', size: '수 MB', color: '#b8b2fc', note: '코어마다 하나씩이거나, 코어 몇 개가 함께 씁니다.' },
  { name: 'L3 캐시', latencyNs: 15, bandwidth: '~200 GB/s', size: '수십 MB', color: '#bbaffd', note: '모든 코어가 함께 쓰는 가장 큰 캐시입니다.' },
  { name: 'DRAM (메인 메모리)', latencyNs: 100, bandwidth: '~100 GB/s', size: '수십~수백 GB', color: '#fda581', note: '흔히 말하는 컴퓨터 메모리(RAM). 실행 중인 프로그램과 데이터가 여기 있습니다.' },
  { name: 'SSD', latencyNs: 100_000, bandwidth: '~7 GB/s', size: 'TB급', color: '#ff9fa9', note: '전원을 꺼도 남는 저장 장치. 모델 파일은 여기서 메모리로 한 번 올려 둡니다.' },
]

const gpuMainMemory: Layer = {
  name: 'HBM (GPU 메인 메모리)',
  latencyNs: 300,
  latencyLabel: '수백 ns',
  bandwidth: '3.35 TB/s (H100)',
  size: '80 GB (H100)',
  color: '#f2af55',
  note: 'GPU 칩 바로 옆에 쌓아 올린 메모리. 모델 숫자 전체가 여기 올라가고, GPU는 계산할 때마다 여기서 읽어 옵니다.',
}

export function MemoryChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="04 · 하드웨어"
        title="메모리 계층: 데이터가 있어야 계산이 있다"
        lead="GPU가 아무리 빨라도 계산할 숫자가 도착하지 않으면 기다려야 합니다. 숫자는 어디에 보관되고, 얼마나 빨리 계산 회로까지 올까요? 메모리의 층을 따라 내려가며, LLM이 답을 만드는 속도를 정하는 진짜 한계가 어디 있는지 봅니다."
      />

      <LabShortcut anchor="memory-pyramid" label="직접 살펴보기" />

      <LearningObjectives items={[
        '레지스터→캐시(L1·L2·L3)→메인 메모리(DRAM)→SSD 순서와 각 층의 대략적인 지연·대역폭·용량 감각을 갖고, GPU에서는 HBM이 메인 메모리 자리에 있다는 것을 안다.',
        '왜 위로 갈수록 빠르고 작아지고, 아래로 갈수록 크고 느려지는지 한 문장으로 설명한다.',
        '수 GB 크기의 모델 숫자가 왜 캐시(수십 MB)에 통째로 담기지 않는지 이해한다.',
        '단어(토큰) 하나를 만들 때마다 모델 전체를 메모리에서 읽어야 해서, 계산 속도가 아니라 대역폭이 속도의 한계가 되는 경우를 계산으로 설명한다.',
      ]} />

      <ChapterTerms ids={['bandwidth', 'cache', 'latency', 'hbm', 'kv-cache']} />

      <section id="memory-pyramid" className="section">
        <h2>1) 피라미드: 빠르면 작고, 크면 느리다</h2>
        <p>
          컴퓨터의 메모리는 <b>딱 하나</b>가 아니라, 아주 빠르지만 작은 것부터 아주 크지만 느린 것까지 여러 층이 쌓여 있습니다.
          위쪽은 프로세서 코어에 붙어 있는 <b>레지스터·<Term id="cache">캐시</Term></b>, 아래쪽은 우리가 흔히 아는{' '}
          <b>메모리(DRAM)·SSD</b>입니다. 이렇게 나눈 이유는 한 문장으로 정리됩니다. <b>빠른 저장소는 비싸서 크게 못 만듭니다.</b>
        </p>
        <div className="card padded">
          {layers.map((l, i) => (
            <MemoryBar key={l.name} l={l} i={i} />
          ))}
          <div className="mono mute" style={{ fontSize: 11, marginTop: 6 }}>
            위 여섯 줄은 CPU 컴퓨터 기준입니다. 막대 폭은 용량 순서를 나타낸 개념도입니다(비례 아님). 막대 안의 숫자는
            지연시간 · 대역폭입니다.
          </div>
          <div className="mono dim" style={{ fontSize: 11, margin: '18px 0 0' }}>GPU 쪽 · 메인 메모리 자리</div>
          <MemoryBar l={gpuMainMemory} i={4} />
          <div className="mono mute" style={{ fontSize: 11, marginTop: 6 }}>
            GPU에서는 HBM이 메인 메모리 자리에 있습니다. CPU의 메인 메모리(~100 GB/s)보다 30배 넘게 빠르게 숫자를 보냅니다.
          </div>
        </div>
        <div className="callout">
          <b>왜 GPU에는 HBM이 붙어 있나?</b> LLM은 계산할 때마다 어마어마한 양의 숫자(=<Term id="weight">가중치</Term>)를 읽어야 합니다.
          일반 메모리(~100 GB/s)로는 계산 회로가 숫자를 기다리느라 대부분의 시간을 쉬게 됩니다. 그래서 GPU 칩 바로 옆에{' '}
          <b>초고대역폭 메모리(<Term id="hbm">HBM</Term>)</b>를 붙여, 초당 수 TB로 숫자를 보냅니다. 이 초당 전송량을{' '}
          <Term id="bandwidth">대역폭</Term>이라 부릅니다. HBM도 DRAM의 한 종류입니다. 메모리 칩을 수직으로 쌓고 GPU와 잇는
          통로를 아주 넓게 내어 대역폭을 키운 것입니다.
        </div>
      </section>

      <section id="memory-scale" className="section">
        <h2>2) 왜 큰 모델은 캐시에 안 들어가는가</h2>
        <p>
          여기서 처음으로 <b>"모델의 크기"</b>가 이야기에 등장합니다. 지금은 <Term id="weight">가중치</Term>가 무엇인지 정확히
          몰라도 좋습니다. <b>모델이 담고 있는 숫자들의 총합</b>이라고만 생각하면 됩니다. 뉴런 장에서 곧 자세히 배웁니다.
        </p>
        <p>
          위 피라미드에서 캐시는 크게 잡아도 <b>수십 MB</b> 수준입니다. 그런데 요즘 공개 LLM 하나의 크기는 <b>수 GB에서 수백 GB</b>입니다.
          <b> 모델 전체는커녕 한 층의 숫자도 캐시에 안 들어갑니다.</b> 그래서 GPU는 필요한 조각만 HBM에서 차례로 읽어 와
          계산 회로에 흘려보내고, 다 쓰면 버리고 다음 조각을 또 읽어 옵니다.
        </p>
        <div className="callout">
          <b>먼저 예측해 보세요.</b> 16 GB짜리 모델의 한 층(약 500 MB)은 50 MB짜리 GPU L2 캐시에 통째로 들어갈까요?
          아래 막대에서 두 줄의 값을 비교해 확인해 보세요.
        </div>
        <CacheVsWeightsVisual />
      </section>

      <section id="memory-per-token" className="section">
        <h2>3) 단어 하나에 모델 전체를 한 번 읽는다</h2>
        <p>
          LLM은 답을 단어 하나(정확히는 토큰 하나)씩 만듭니다. 그리고 단어 하나를 만들 때마다 모델의 숫자를{' '}
          <b>처음부터 끝까지 한 번씩</b> 다 씁니다. 위에서 봤듯 이 숫자들은 캐시에 남아 있을 수 없으니, 단어마다 HBM에서{' '}
          <b>모델 전체를 다시 읽어 옵니다.</b> 그러면 계산이 아무리 빨라도 넘을 수 없는 한계가 생깁니다.
        </p>
        <div className="callout">
          <b>먼저 예측해 보세요.</b> 아래 계산에서 GPU의 계산 회로를 두 배로 늘리면, 단어 하나에 걸리는 최소 시간은 어떻게 될까요?
        </div>
        <pre>{`단어 하나의 최소 시간 ≈ 읽어야 할 숫자의 양 ÷ 메모리 대역폭
                     ≈ 16 GB (8B 모델, 16비트) ÷ 3.35 TB/s (H100)
                     ≈ 4.8 ms   → 1초에 많아야 약 200단어(토큰)`}</pre>
        <p>
          이 식에는 계산 속도가 들어 있지 않습니다. 계산 회로를 두 배로 늘려도 숫자가 도착하는 속도가 그대로면 이 한계도
          그대로입니다. 그래서 LLM이 답을 만드는 속도는 계산보다 <b>메모리 <Term id="bandwidth">대역폭</Term></b>에 더 자주
          묶입니다. 이것은 한 사람의 질문에 단어를 하나씩 만드는 상황 기준이고, 여러 질문을 묶어 처리하면 한 번 읽은 숫자를
          함께 쓸 수 있습니다. 자세한 계산은 아래 심화에 있습니다.
        </p>
        <p>
          대화가 길어지면 읽을 것이 하나 더 늘어납니다. 모델은 앞에서 나온 단어들의 정보를 메모리에 적어 두고(
          <Term id="kv-cache">KV 캐시</Term>), 새 단어를 만들 때마다 그것도 함께 읽습니다. Llama 3 8B 기준으로 대화가
          4천 토큰이면 약 0.5 GB지만, 13만 토큰이면 약 16 GB로 <b>모델 크기만큼</b> 커집니다. 대화가 길수록 답이 느려지고
          메모리를 더 쓰는 이유입니다. (이름에 「캐시」가 들어가지만 위의 하드웨어 캐시와는 다른 것으로, 보통 HBM에
          있습니다.)
        </p>
        <div className="callout">
          <b>정리</b>: GPU가 빨라지려면 계산 회로만이 아니라 <b>숫자를 가져오는 길</b>도 넓어야 합니다. 그래서 GPU 세대가
          바뀔 때마다 HBM 대역폭도 함께 커집니다(H100 3.35 TB/s → B200 8 TB/s).
        </div>
      </section>

      <Quiz
        chapterId="memory"
        questions={[
          {
            q: '메모리 계층에서 "위로 갈수록 어떤 특성"인가?',
            options: ['빠르고 크고 비싸다', '빠르고 작고 비싸다', '느리고 크고 싸다', '빠르고 크고 싸다'],
            answer: 1,
            explain: '위쪽(레지스터·캐시)은 코어에 붙어 지연이 짧고 대역폭이 크지만, 칩 면적을 많이 차지해 용량은 작습니다.',
            review: { label: '피라미드', href: 'memory-pyramid' },
          },
          {
            q: 'GPU에 HBM이 붙어 있는 주된 이유는?',
            options: [
              '같은 용량이면 일반 DRAM보다 값이 싸기 때문에',
              '계산 회로가 놀지 않게 초당 수 TB의 숫자를 대기 위해',
              'SSD보다 용량이 커서 모델을 오래 보관하기 좋아서',
              'CPU가 PCIe 없이 가중치를 바로 읽게 하기 위해',
            ],
            answer: 1,
            explain: 'GPU의 계산 처리량이 워낙 커서, 일반 메모리 대역폭(~100 GB/s)으로는 숫자를 대주지 못합니다. HBM은 GPU 칩 바로 옆에 붙어 초당 수 TB로 공급합니다. 값은 오히려 비싸고, 용량은 SSD보다 훨씬 작습니다.',
            review: { label: '피라미드', href: 'memory-pyramid' },
          },
          {
            q: '16 GB짜리 LLM 가중치를 GPU L2 캐시(수십 MB)에 통째로 담을 수 있을까?',
            options: [
              '가능하다 — 압축해서 넣으면 전부 캐시에 상주시킬 수 있다',
              '불가능하다 — 캐시가 수백 배 작아 작은 조각만 잠깐 머문다',
              '가능하다 — 자주 쓰는 층부터 올리면 결국 전부 캐시에 남는다',
              '불가능하다 — 캐시는 가중치가 아니라 명령어만 담을 수 있다',
            ],
            answer: 1,
            explain: 'L2가 수십 MB 수준이라 16 GB는 통째로 못 담습니다(50 MB 기준 약 320배 차이). 한 층(약 500 MB)도 넘칩니다. 대신 "지금 곱하고 있는 작은 조각"만 잠깐 캐시에 머무를 수 있습니다.',
            review: { label: '왜 큰 모델은 캐시에 안 들어가는가', href: 'memory-scale' },
          },
          {
            q: 'H100(HBM 3.35 TB/s)에서 16 GB 모델이 한 사람의 질문에 단어를 하나씩 만들 때, 계산 회로만 두 배로 늘리면 단어 하나의 최소 시간은?',
            options: [
              '약 절반(2.4 ms)으로 준다',
              '거의 그대로(약 4.8 ms)다 — 모델 전체를 읽는 시간이 한계라서',
              '두 배(9.6 ms)로 늘어난다',
              '0에 가까워진다 — 계산이 빨라지면 다시 읽을 필요가 없어서',
            ],
            answer: 1,
            explain: '단어 하나마다 모델 숫자 16 GB를 HBM에서 읽어야 하고, 3.35 TB/s로는 약 4.8 ms가 걸립니다. 이 시간은 계산 속도와 상관없어서, 계산을 두 배로 빠르게 해도 한계는 그대로입니다. 줄이려면 대역폭을 늘리거나 읽을 양을 줄여야 합니다(정밀도 장의 양자화).',
            review: { label: '단어 하나에 모델 전체를 한 번 읽는다', href: 'memory-per-token' },
          },
        ]}
      />

      <p className="dim" style={{ fontSize: 13, marginTop: 32 }}>
        아래 심화 네 개는 뉴런·어텐션·트랜스포머 장을 읽은 뒤 다시 와도 됩니다. 이 장을 마치는 데 꼭 필요하지는 않습니다.
      </p>

      <AdvancedSection
        id="memory-contents"
        title="메모리에는 정확히 뭐가 살고 있는가 (가중치·KV 캐시·활성값)"
        summary="'LLM이 메모리를 많이 쓴다'의 실체를 세 가지 데이터로 쪼개서 봅니다."
        prereq="뉴런(가중치) · 어텐션(KV 캐시) 챕터를 먼저 보고 오면 훨씬 잘 읽힙니다."
      >
        <section className="section">
          <p>
            LLM <Term id="inference">추론</Term> 중 HBM을 차지하는 데이터는 크게 <b>딱 세 가지</b>입니다 —
            학습된 <Term id="weight">가중치</Term>, 이어지는 대화 상태인 <Term id="kv-cache">KV 캐시</Term>, 그리고 계산 중간값인 <Term id="activation">활성값</Term>이에요.
            각각이 어떤 역할이고, 어디에 살고, 얼마나 큰지 짚어봅시다. 이 세 가지가 <b>HBM을 얼마나 차지하는지</b>가
            곧 "이 GPU에 이 모델이 들어가느냐"를 결정합니다.
          </p>
          <MemoryContentsCards />
          <MemoryBreakdownExample />
        </section>
      </AdvancedSection>

      <AdvancedSection
        id="memory-decode"
        title="Decode에서 왜 매 스텝 HBM을 다시 읽는가"
        summary="한 토큰을 만들기 위해 모델의 모든 층 숫자를 HBM에서 흘려보내는 이유와 시각화."
        prereq="트랜스포머 · 어텐션 챕터 후에 오면 '왜 이렇게까지?'가 잡힙니다."
      >
        <section className="section">
          <p>
            트랜스포머는 여러 층(예: 32~80층)이 순서대로 계산됩니다. 각 층의 가중치가 이미 캐시에 안 들어간다고 위에서 봤죠?
            그래서 <Term id="decode">Decode</Term> 스텝에서 <b>토큰 하나</b>를 만드는 데도 각 층의 가중치를 HBM → 캐시 → 레지스터로 <b>다시</b> 흘려보내야 합니다.
            아래 시각화의 "▶ 다음 층" 버튼을 눌러 보세요.
          </p>
          <WeightStreamingFlow />
        </section>

        <section className="section">
          <h3>Prefill · Decode · KV 캐시 · Batch</h3>
          <p>
            같은 "메모리 대역폭 병목"이라도 실제 서빙에서는 세 가지 상황이 겹쳐서 나타납니다.
          </p>
          <div className="card padded">
            <ul className="dim" style={{ margin: 0, paddingLeft: 20, lineHeight: 1.9 }}>
              <li><b>Prefill</b>은 프롬프트 전체 토큰을 한꺼번에 처리하는 큰 MatMul 덩어리 → compute-bound에 가까움.
                여기서는 오히려 <b>Tensor Core FLOPs</b>가 병목이 될 수 있습니다.</li>
              <li><b>Decode</b>는 한 토큰씩 뽑는 memory-bound 상황 → 매 스텝 <b>가중치 + KV 캐시</b>를 HBM에서 읽습니다.</li>
              <li><b>KV 캐시</b>는 컨텍스트가 길수록 커집니다(레이어 수 × 2 × KV head 수 × head 차원 × 시퀀스 길이).
                긴 컨텍스트 decode에서 KV 캐시 로드가 가중치 로드에 맞먹거나 넘어서기도 합니다.</li>
              <li><b>Batch</b>가 커지면 같은 가중치 로드를 여러 시퀀스가 공유하므로 <b>처리량이 거의 배수로</b> 뜁니다.
                단, 각 시퀀스의 KV 캐시는 공유되지 않아 메모리 소비는 그대로 늘어납니다.</li>
            </ul>
          </div>
        </section>

        <section className="section">
          <h3>왜 이게 중요한가 — batch=1 decode 예시</h3>
          <p>
            <b>전제</b>: batch=1로 토큰 한 개를 decode하는 상황에서, 캐시에 못 담기는 <b>모델 가중치</b>는
            매 스텝 HBM에서 다시 읽어야 합니다. Llama 3 8B fp16이면 그 무게가 <b>약 16 GB</b>.
            H100 SXM(HBM3, 3.35 TB/s)으로 나누면 이론 하한이 대략 <b>4.8 ms/token</b> 수준입니다.
            계산량이 아니라 <b>메모리를 읽어오는 속도</b>가 답을 결정하는 순간입니다.
          </p>
          <pre>{`토큰당 이론 하한 ≈ (모델 파라미터 바이트) / (HBM 대역폭)
                ≈ 16 GB / 3.35 TB/s
                ≈ ~4.8 ms   ← batch=1, decode, 가중치만 고려한 매우 단순화된 계산`}</pre>
          <p>
            70B fp16(약 140 GB)은 80 GB인 H100 한 장에 들어가지 않습니다. 층을 순서대로 여러 GPU에 나눠 올리는 단순한 구성이라면
            토큰 하나가 모든 층을 차례로 지나가므로 읽어야 할 총량은 그대로 140 GB이고, 같은 대역폭 기준 하한은 약 <b>42 ms/token</b>입니다.
            모델이 약 9배 커지면 이 하한도 약 9배가 됩니다.
          </p>
          <div className="callout warn">
            위 수식은 <b>배치=1, decode 스텝, 활성화·KV 캐시·오버헤드 무시</b>라는 강한 전제 아래의 감각용 근사입니다.
            실제로는 KV 캐시 로드, 커널 오버헤드, 커널 fusion, 통신, 정밀도 등에 따라 결과가 달라져요.
            그래도 이 수식이 유용한 이유는, <b>"왜 GPU가 아무리 빨라도 batch=1 decode가 이 이상 못 빨라지는지"</b>를
            한 줄로 설명해 주기 때문입니다.
          </div>
          <div className="callout">
            <b>HBM은 세대마다 대역폭이 크게 달라집니다.</b>
            <ul style={{ margin: '8px 0 0', paddingLeft: 18, lineHeight: 1.8 }}>
              <li>H100 SXM · HBM3 80 GB · <b>3.35 TB/s</b></li>
              <li>H200 · HBM3e 141 GB · <b>4.8 TB/s</b></li>
              <li>B200 · HBM3e · <b>8 TB/s</b> (용량은 발표 스펙 기준 최대 192 GB. 실제 출하 구성의 값은 스펙 시트로 확인하세요)</li>
            </ul>
            같은 모델이라도 어느 세대 GPU에서 돌리느냐에 따라 이 하한이 달라지는 이유입니다(3.35 → 8 TB/s면 약 2.4배).
            위 목록은 2025년까지 공개된 세대 기준이고, 뒤 세대는 다음 규격의 HBM으로 대역폭을 더 키우는 방향입니다.
          </div>
        </section>
      </AdvancedSection>

      <AdvancedSection
        id="memory-budget"
        title="메모리 예산 계산기"
        summary="모델·정밀도·컨텍스트·배치를 바꿔가며 HBM 어디에 몇 GB가 쌓이는지 눈으로 확인합니다."
        prereq="정밀도(FP16/FP8/INT4) · 어텐션 챕터 후에 각 항목의 의미가 잡힙니다."
      >
        <section className="section">
          <p>
            GPU 용량 선을 넘으면 그 조합은 <b>한 GPU에 안 들어가는</b> 상황입니다 (실제로는 멀티-GPU로 나누거나 오프로드하죠).
          </p>
          <div className="callout">
            <b>먼저 예측해 보세요.</b> Llama 3 8B · FP16 · Decode에서 컨텍스트 길이를 끝(131,072 토큰)까지 올리면,
            KV 캐시와 가중치 중 어느 쪽이 더 커질까요? 슬라이더를 끝까지 밀어 두 칩의 GiB 값을 비교해 보세요.
          </div>
          <MemoryBudgetCalc />
        </section>
      </AdvancedSection>

      <AdvancedSection
        id="memory-roofline"
        title="Roofline — 연산/메모리 비율"
        summary="커널이 memory-bound인지 compute-bound인지 판단하는 표준 시각화."
        prereq="행렬 곱 · 트랜스포머 챕터를 먼저 보면 커널 이름들이 익숙해집니다."
      >
        <section className="section">
          <p>
            H100 기준 <b>fp16 Tensor 코어 ~989 TFLOPS(dense)</b>, HBM3 <b>3.35 TB/s</b>.
            둘의 비율은 대략 <b>~300 <Term id="flops">FLOP</Term>/byte</b>입니다. 메모리에서 1바이트를 읽어 올 때마다 연산을 이만큼 해야
            연산기가 놀지 않는다는 뜻이에요. 그래프에서 경사면과 평평한 지붕을 합친 선 전체가 <b>roofline</b>이고,
            둘이 만나 꺾이는 이 지점을 <b>knee</b>(ridge point)라고 부릅니다.
            knee보다 연산 밀도(FLOP/byte)가 낮은 커널은 무조건 <b>메모리 바운드</b>입니다.
            Attention의 softmax, LayerNorm, 그리고 batch=1 decode의 대부분이 여기 걸립니다.
          </p>
          <RooflinePlot />
        </section>
      </AdvancedSection>
    </>
  )
}

function MemoryContentsCards() {
  const items = [
    {
      title: '① 모델 가중치 (Weights)',
      tag: '장기 기억',
      color: '#00ffb0',
      role: '모델이 학습으로 배운 지식. 임베딩 테이블, 각 층의 Q/K/V/O 행렬, FFN 행렬, LayerNorm, 마지막 출력 head까지 전부.',
      where: 'HBM에 상주 (모델 로딩 시 한 번 올림)',
      size: 'Llama 3 8B fp16 → 16 GB · 70B fp16 → 140 GB',
      access: '매 토큰 · 매 층마다 다시 읽음 → HBM 대역폭이 병목이 되는 주범',
    },
    {
      title: '② KV 캐시 (KV Cache)',
      tag: '단기 기억',
      color: '#b8b2fc',
      role: '지금까지 본 토큰들의 Key/Value 벡터. Attention에서 새 토큰의 Q가 이걸 조회해 "어떤 과거 토큰에 얼마나 주의할지" 결정.',
      where: 'HBM (컨텍스트가 이어지는 동안 계속 남음)',
      size: 'Llama 3 8B · 4k ctx · batch 1 → ~0.5 GB · 128k ctx → ~16 GB',
      access: '매 토큰마다 <b>전체를 다시 읽음</b>. 컨텍스트가 길수록 로드 시간이 늘어남.',
    },
    {
      title: '③ 활성값 (Activations)',
      tag: '지금 이 순간',
      color: '#f2af55',
      role: '한 층에서 계산된 중간 결과 (임베딩 벡터, attention 출력, FFN 중간 h 등). 다음 층으로 흘러가면 곧 사라짐.',
      where: 'HBM + 캐시/레지스터 (계산 중인 타일)',
      size: 'decode(새 토큰 1개)는 MB 이하 · prefill·큰 배치는 수백 MB~수 GB',
      access: '한 스텝의 forward가 끝나면 <b>버려짐</b>. 학습 때는 backward를 위해 남기지만 추론은 안 남김.',
    },
  ]

  return (
    <div className="grid-2" style={{ gap: 14 }}>
      {items.map((it) => (
        <div key={it.title} className="card" style={{ borderColor: it.color + '55' }}>
          <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
            <div style={{ fontWeight: 600, fontSize: 15 }}>{it.title}</div>
            <span className="chip" style={{ color: it.color, borderColor: it.color + '55' }}>{it.tag}</span>
          </div>
          <div className="dim" style={{ fontSize: 13, marginBottom: 12 }}>{it.role}</div>
          <div className="kv" style={{ gridTemplateColumns: '90px 1fr' }}>
            <div>어디에</div><b>{it.where}</b>
            <div>크기</div><b className="mono" style={{ fontSize: 12 }}>{it.size}</b>
            <div>접근 패턴</div>
            <b dangerouslySetInnerHTML={{ __html: it.access }} />
          </div>
        </div>
      ))}
    </div>
  )
}

function MemoryBreakdownExample() {
  // Llama 3 8B example, ctx=4k, batch=1, fp16
  const weightsGB = 16
  const kvGB = 0.5
  // decode(T=1)의 활성값은 벡터 몇 개와 logits 정도라 MB 단위다 → GB로는 0.0
  const actGB = 0.001
  const overheadGB = 1.5
  const totalGB = weightsGB + kvGB + actGB + overheadGB
  const items = [
    { label: '모델 가중치', gb: weightsGB, color: '#00ffb0' },
    { label: 'KV 캐시', gb: kvGB, color: '#b8b2fc' },
    { label: '활성값', gb: actGB, color: '#f2af55' },
    { label: 'CUDA/버퍼', gb: overheadGB, color: '#b0b8bd' },
  ]
  const fmtGB = (gb: number) => (gb > 0 && gb < 0.05 ? '<0.1' : gb.toFixed(1))

  return (
    <div className="card padded" style={{ marginTop: 16 }}>
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
        <div style={{ fontSize: 15, fontWeight: 600 }}>H100 80GB에 Llama 3 8B를 올렸을 때 HBM 사용 예 (fp16 · 4k ctx · batch 1 · decode)</div>
      </div>
      <div className="dim" style={{ fontSize: 12, marginBottom: 12 }}>
        16 GB짜리 모델 하나를 로딩했을 뿐인데도, KV 캐시·CUDA 오버헤드가 합쳐지면 <b>~18 GB</b>를 씁니다.
        decode 한 스텝의 활성값은 MB 단위라 거의 보이지 않지만, 컨텍스트나 배치가 커지면 KV 캐시가 급격히 부풀어 오릅니다.
      </div>

      <div style={{ display: 'flex', height: 40, borderRadius: 8, overflow: 'hidden', border: '1px solid var(--border)' }}>
        {items.map((it) => (
          <div
            key={it.label}
            title={`${it.label}: ${fmtGB(it.gb)} GB`}
            style={{
              width: `${(it.gb / totalGB) * 100}%`,
              background: `linear-gradient(180deg, ${it.color}dd, ${it.color}88)`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#001',
              fontSize: 11,
              fontFamily: 'var(--mono)',
              fontWeight: 600,
            }}
          >
            {it.gb >= 1 ? `${it.gb.toFixed(1)}` : ''}
          </div>
        ))}
      </div>
      <div className="hstack" style={{ marginTop: 10 }}>
        {items.map((it) => (
          <span key={it.label} className="chip" style={{ color: it.color, borderColor: it.color + '55' }}>
            {it.label} · {fmtGB(it.gb)} GB
          </span>
        ))}
        <span className="chip">합계 ≈ {totalGB.toFixed(1)} GB / 80 GB</span>
      </div>
    </div>
  )
}

function CacheVsWeightsVisual() {
  // bytes 단위는 MB. L1은 세대·집계 방식에 따라 달라 "수백 KB급"으로만 표시한다(막대 위치는 0.25 MB).
  const items: { label: string; bytes: number; color: string; display?: string }[] = [
    { label: 'GPU L1 캐시 (연산 블록당)', bytes: 0.25, color: '#00ffb0', display: '수백 KB' },
    { label: 'GPU L2 캐시', bytes: 50, color: '#b8b2fc' },
    { label: 'Llama 3 8B 한 층 숫자', bytes: 500, color: '#f2af55' },
    { label: 'Llama 3 8B 전체', bytes: 16_000, color: '#fda581' },
    { label: 'Llama 3 70B 전체', bytes: 140_000, color: '#ff9fa9' },
  ]
  const maxLog = Math.log10(Math.max(...items.map((i) => i.bytes)))
  const minLog = Math.log10(0.1)

  return (
    <div className="card padded">
      <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>모델 크기 vs 캐시 크기 (로그 스케일)</div>
      <div className="dim" style={{ fontSize: 13, marginBottom: 12 }}>
        LLM의 숫자 뭉치는 L2 캐시와 비교해도 <b>수백~수천 배</b>, L1과 비교하면 <b>수만 배 이상</b> 큽니다.
        캐시 히트로 통째 재사용할 수 있는 크기가 아니에요. (Llama 3는 2024년 공개 모델로, 크기 감각을 위한 예시입니다.)
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {items.map((it) => {
          const w = ((Math.log10(it.bytes) - minLog) / (maxLog - minLog)) * 100
          const display = it.display ?? (it.bytes < 1 ? `${(it.bytes * 1000).toFixed(0)} KB` : it.bytes < 1000 ? `${it.bytes.toFixed(0)} MB` : `${(it.bytes / 1000).toFixed(0)} GB`)
          return (
            <div key={it.label} className="memory-size-row">
              <span style={{ fontSize: 13 }}>{it.label}</span>
              <div style={{ height: 16, background: '#13202a', borderRadius: 4, overflow: 'hidden' }}>
                <div style={{
                  width: `${w}%`,
                  height: '100%',
                  background: `linear-gradient(90deg, ${it.color}, ${it.color}55)`,
                }} />
              </div>
              <span className="mono" style={{ fontSize: 12, color: it.color, textAlign: 'right' }}>{display}</span>
            </div>
          )
        })}
      </div>
      <div className="callout" style={{ marginTop: 14 }}>
        <b>CPU 상식</b>: "자주 쓰는 데이터는 캐시에 담으면 빨라진다."<br />
        <b>LLM에서 캐시가 여전히 하는 일</b>: 지금 곱하는 <b>작은 조각(타일)</b>은 캐시에 잠깐 머물러 여러 번 재사용됩니다.
        하지만 <b>모델 전체나 한 층의 숫자 전부</b>가 캐시에 남지는 못해요 — 너무 크니까요.
        그래서 GPU는 캐시를 키우기보다 <b>HBM 대역폭을 극단적으로 늘리는 방향</b>으로 진화했습니다 (H100 3.35 TB/s, B200 8 TB/s).
      </div>
    </div>
  )
}

function WeightStreamingFlow() {
  const [tick, setTick] = useState(0)
  const totalLayers = 32
  const currentLayer = tick % totalLayers
  const cumulativeGB = ((tick + 1) * (16 / 32)).toFixed(2)

  return (
    <div className="card padded" style={{ marginTop: 16 }}>
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>한 토큰을 만들기 위한 가중치 스트리밍</div>
          <div className="dim" style={{ fontSize: 13 }}>
            Llama 3 8B, 32개 층. 층마다 <b>~500 MB의 가중치</b>를 HBM에서 읽어 텐서 코어로 흘려보냅니다.
            한 토큰당 <b>총 16 GB 가까이</b>가 HBM → 캐시 → 레지스터를 거쳐 흐르고, 곧바로 <b>버려집니다</b> (다음 토큰에서 또 읽어야 함).
            입력 임베딩 표처럼 한 줄만 읽는 부분이 있어 실제로 읽는 양은 이보다 조금 적습니다.
          </div>
        </div>
        <div className="hstack">
          <button aria-label="이전 층" onClick={() => setTick((t) => Math.max(0, t - 1))}>◀</button>
          <button className="primary" onClick={() => setTick((t) => (t + 1) % totalLayers)}>▶ 다음 층</button>
          <button onClick={() => setTick(0)}>처음으로</button>
        </div>
      </div>

      <div className="hscroll-inner diagram-scroll">
        <svg role="img" aria-label="가중치 스트리밍: HBM의 가중치와 KV 캐시가 캐시를 거쳐 연산기로 흐르는 경로" viewBox="0 0 720 260" style={{ minWidth: 600, width: '100%', maxWidth: 800 }}>
          <defs>
            <marker id="ma" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="8" markerHeight="8" orient="auto">
              <path d="M0,0 L10,5 L0,10 z" fill="#00ffb0" />
            </marker>
          </defs>
  
          {/* HBM box */}
          <rect x={20} y={40} width={200} height={180} rx={10} fill="#040907" stroke="#f2af55" strokeWidth={1.5} />
          <text x={120} y={30} textAnchor="middle" fill="#f2af55" fontSize="12" fontFamily="ui-monospace">HBM · 80 GB</text>
  
          {/* 32 layer weight blocks */}
          <text x={120} y={58} textAnchor="middle" fill="#b0b8bd" fontSize="10" fontFamily="ui-monospace">0~31층 가중치 (16 GB)</text>
          {Array.from({ length: totalLayers }, (_, i) => {
            const col = i % 8
            const row = Math.floor(i / 8)
            const x = 30 + col * 22
            const y = 70 + row * 18
            const isRead = i <= tick
            const isCurrent = i === currentLayer
            return (
              <g key={i}>
                <rect
                  x={x} y={y} width={18} height={14} rx={3}
                  fill={isCurrent ? '#00ffb0' : isRead ? '#00261a' : '#040907'}
                  stroke={isCurrent ? '#00ffb0' : isRead ? '#00ffb055' : '#1a4434'}
                />
                <text x={x + 9} y={y + 10} textAnchor="middle" fontSize="7" fill={isCurrent ? '#001' : '#b0b8bd'} fontFamily="ui-monospace">
                  L{i}
                </text>
              </g>
            )
          })}
  
          {/* KV cache below in HBM */}
          <rect x={30} y={170} width={180} height={38} rx={4} fill="#b8b2fc22" stroke="#b8b2fc77" />
          <text x={120} y={186} textAnchor="middle" fill="#bbaffd" fontSize="10" fontFamily="ui-monospace">KV 캐시</text>
          <text x={120} y={200} textAnchor="middle" fill="#b0b8bd" fontSize="9" fontFamily="ui-monospace">(매 단계 함께 읽음)</text>
  
          {/* arrow to L2/L1 */}
          <line x1={230} y1={130} x2={310} y2={130} stroke="#00ffb0" strokeWidth={2} markerEnd="url(#ma)" strokeDasharray="4 4">
            <animate attributeName="stroke-dashoffset" from="0" to="16" dur="1s" repeatCount="indefinite" />
          </line>
          <text x={270} y={122} textAnchor="middle" fill="#00ffb0" fontSize="10" fontFamily="ui-monospace">조각씩 전송</text>
  
          {/* L2/L1 cache */}
          <rect x={320} y={90} width={140} height={80} rx={10} fill="#040907" stroke="#b8b2fc" strokeWidth={1.5} />
          <text x={390} y={82} textAnchor="middle" fill="#bbaffd" fontSize="12" fontFamily="ui-monospace">L2/L1 캐시 · 수 MB</text>
          <rect x={340} y={110} width={100} height={40} rx={4} fill="#00ffb022" stroke="#00ffb0" />
          <text x={390} y={128} textAnchor="middle" fill="#00ffb0" fontSize="10" fontFamily="ui-monospace">
            가중치 조각 (L{currentLayer})
          </text>
          <text x={390} y={142} textAnchor="middle" fill="#b0b8bd" fontSize="9" fontFamily="ui-monospace">
            128×128 · ~32 KB
          </text>
  
          {/* arrow to Tensor Core */}
          <line x1={470} y1={130} x2={550} y2={130} stroke="#00ffb0" strokeWidth={2} markerEnd="url(#ma)" />
          <text x={510} y={122} textAnchor="middle" fill="#00ffb0" fontSize="10" fontFamily="ui-monospace">행렬 곱</text>
  
          {/* Tensor Core */}
          <rect x={560} y={90} width={140} height={80} rx={10} fill="#050a08" stroke="#00ffb0" strokeWidth={1.5} />
          <text x={630} y={82} textAnchor="middle" fill="#00ffb0" fontSize="12" fontFamily="ui-monospace">텐서 코어</text>
          <text x={630} y={128} textAnchor="middle" fill="#00ffb0" fontSize="18" fontWeight="700">× 곱셈</text>
          <text x={630} y={148} textAnchor="middle" fill="#b0b8bd" fontSize="9" fontFamily="ui-monospace">
            결과만 남기고 조각은 버림
          </text>
  
          {/* status */}
          <text x={20} y={244} fill="#b6bfc4" fontSize="11" fontFamily="ui-monospace">
            층 {currentLayer + 1} / {totalLayers}
          </text>
          <text x={200} y={244} fill="#00ffb0" fontSize="11" fontFamily="ui-monospace">
            누적 HBM 읽기: {cumulativeGB} GB
          </text>
          <text x={420} y={244} fill="#f2af55" fontSize="11" fontFamily="ui-monospace">
            H100 3.35 TB/s → 이론 하한 ≈ {((tick + 1) * (16 / 32) / 3350 * 1000).toFixed(1)} ms
          </text>
        </svg>
      </div>

      <div className="dim" style={{ fontSize: 12, marginTop: 10 }}>
        핵심: batch=1 decode에서는 한 스텝 안에서 각 층의 W가 사실상 1회만 쓰이고, 다음 토큰 스텝에서 <b>다시 HBM에서 읽어야</b> 합니다.
        캐시는 무의미한 게 아니라 <b>층 안의 타일 재사용</b>에는 여전히 유효해요 (한 W 타일이 여러 출력 타일에 재사용). 다만 층 전체 W가 캐시에 남을 수 없어
        스텝 간 재사용이 안 될 뿐입니다. 배치가 크거나 prefill이면 같은 W를 여러 토큰이 공유해 <b>L2 히트가 살아나고 HBM 부담이 줄어듭니다</b>.
      </div>
    </div>
  )
}

// 근거: Meta Llama 3 official model configs (config.json in huggingface repos).
// vocab=128,256, RMSNorm, GQA(kv_heads=8), SwiGLU, tied lm_head=false.
type ModelSpec = {
  params: number
  layers: number
  dModel: number
  qHeads: number
  kvHeads: number
  headDim: number
  intermediate: number
  vocab: number
}
const MODELS: Record<string, ModelSpec> = {
  'Llama 3 8B':   { params: 8.03e9,  layers: 32,  dModel: 4096,  qHeads: 32,  kvHeads: 8, headDim: 128, intermediate: 14336, vocab: 128256 },
  'Llama 3 70B':  { params: 70.6e9,  layers: 80,  dModel: 8192,  qHeads: 64,  kvHeads: 8, headDim: 128, intermediate: 28672, vocab: 128256 },
  'Llama 3.1 405B': { params: 405e9,  layers: 126, dModel: 16384, qHeads: 128, kvHeads: 8, headDim: 128, intermediate: 53248, vocab: 128256 },
}

const PRECISION: Record<string, { bytes: number; note: string }> = {
  'FP16 / BF16': { bytes: 2, note: '학습·서빙 표준' },
  'FP8':         { bytes: 1, note: 'H100/H200 하드웨어 지원' },
  'INT4':        { bytes: 0.5, note: 'group-wise + scale/zp 오버헤드' },
}

// vendor spec sheets. 스펙 시트의 "80 GB"는 GiB(1024^3)에 가까운 값인 경우가 많아 여기서는 GiB로 취급한다.
// B200은 발표 스펙(192 GB) 기준이며, 출하 구성의 실제 용량은 다를 수 있다.
const GPUS = [
  { name: 'A100 40GB',  gib: 40 },
  { name: 'H100 80GB',  gib: 80 },
  { name: 'H200 141GB', gib: 141 },
  { name: 'B200 192GB(발표 스펙)', gib: 192 },
]

const GiB = 1024 ** 3

function MemoryBudgetCalc() {
  const [modelName, setModelName] = useState<keyof typeof MODELS>('Llama 3 8B')
  const [precName, setPrecName] = useState<keyof typeof PRECISION>('FP16 / BF16')
  const [ctx, setCtx] = useState(8192)
  const [batch, setBatch] = useState(1)
  const [phase, setPhase] = useState<'prefill' | 'decode'>('decode')

  const model = MODELS[modelName]
  const prec = PRECISION[precName]

  const breakdown = useMemo(() => {
    // ── weights: params × bytes/param + quant metadata overhead (~3% for INT4 group=128)
    const weightBytes = model.params * prec.bytes
    const quantMetaBytes = prec.bytes < 1 ? weightBytes * 0.03 : 0

    // ── KV cache: 2 (K,V) × layers × kv_heads × head_dim × ctx × batch × 2 bytes (fp16 유지 가정)
    const kvBytesPerToken = 2 * model.layers * model.kvHeads * model.headDim * 2
    const kvBytes = kvBytesPerToken * ctx * batch

    // ── activations
    //   prefill: 새로 처리하는 토큰 전체 T의 중간 텐서가 살아 있어야 함.
    //     주요 항: 층 입력 [B,T,d] + FFN intermediate [B,T,FFN], fp16(2 bytes), ~2배 여유 계수.
    //     attention scores [B,H,T,T]는 통째로 만들지 않는 구현(FlashAttention류)을 가정해 넣지 않는다.
    //     (통째로 만들면 T²로 불어나 8B·128k에서 이 항만 수백 GiB가 된다.)
    //   decode: T_new = 1 → 벡터 몇 개뿐이라 MB 이하 (GiB로는 0.00)
    const d = model.dModel
    const inter = model.intermediate
    const actBytes = phase === 'prefill'
      ? batch * ctx * (d + inter) * 2 * 2
      : batch * (d + inter) * 2 * 4

    // ── CUDA context / cuBLAS workspace / 프레임워크 오버헤드
    const overheadBytes = 1.5 * GiB

    return {
      weightsGiB: weightBytes / GiB,
      metaGiB: quantMetaBytes / GiB,
      kvGiB: kvBytes / GiB,
      actGiB: actBytes / GiB,
      overheadGiB: overheadBytes / GiB,
      totalGiB: (weightBytes + quantMetaBytes + kvBytes + actBytes + overheadBytes) / GiB,
    }
  }, [model, prec, ctx, batch, phase])

  const totalGiB = breakdown.totalGiB
  const maxAxisGiB = Math.max(totalGiB * 1.1, 220)

  const items = [
    { label: '가중치', gib: breakdown.weightsGiB, color: '#00ffb0' },
    { label: '양자화 메타', gib: breakdown.metaGiB, color: '#00ffb0' },
    { label: 'KV 캐시', gib: breakdown.kvGiB, color: '#b8b2fc' },
    { label: '활성값', gib: breakdown.actGiB, color: '#f2af55' },
    { label: 'CUDA/버퍼', gib: breakdown.overheadGiB, color: '#b0b8bd' },
  ]

  const marginPct = (g: number) => ((g - totalGiB) / g) * 100
  const status = (g: number) => {
    if (totalGiB > g) return { label: '초과', color: 'var(--danger)' }
    if (marginPct(g) < 10) return { label: '빠듯', color: 'var(--warn)' }
    return { label: '여유', color: 'var(--accent)' }
  }

  return (
    <div className="card padded">
      <div className="grid-2" style={{ gap: 20 }}>
        <div>
          <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>모델</div>
          <div className="hstack">
            {(Object.keys(MODELS) as (keyof typeof MODELS)[]).map((m) => (
              <button key={m} className={modelName === m ? 'primary' : ''} onClick={() => setModelName(m)}>{m}</button>
            ))}
          </div>

          <div className="mono dim" style={{ fontSize: 11, marginTop: 14, marginBottom: 6 }}>가중치 정밀도</div>
          <div className="hstack">
            {(Object.keys(PRECISION) as (keyof typeof PRECISION)[]).map((p) => (
              <button key={p} className={precName === p ? 'primary' : ''} onClick={() => setPrecName(p)}>{p}</button>
            ))}
          </div>

          <div className="mono dim" style={{ fontSize: 11, marginTop: 14, marginBottom: 6 }}>단계</div>
          <div className="hstack">
            <button className={phase === 'prefill' ? 'primary' : ''} onClick={() => setPhase('prefill')}>Prefill</button>
            <button className={phase === 'decode' ? 'primary' : ''} onClick={() => setPhase('decode')}>Decode</button>
          </div>
        </div>

        <div>
          <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>컨텍스트 길이: {ctx.toLocaleString()} tokens</div>
          <input aria-label="컨텍스트 길이(토큰)" type="range" min="512" max="131072" step="512" value={ctx} onChange={(e) => setCtx(Number(e.target.value))} style={{ width: '100%' }} />

          <div className="mono dim" style={{ fontSize: 11, marginTop: 14, marginBottom: 6 }}>배치 크기: {batch}</div>
          <input aria-label="배치 크기" type="range" min="1" max="64" value={batch} onChange={(e) => setBatch(Number(e.target.value))} style={{ width: '100%' }} />

          <div className="mono mute" style={{ fontSize: 11, marginTop: 14 }}>
            모델 config: d={model.dModel}, Q_heads={model.qHeads}, KV_heads={model.kvHeads}, head_dim={model.headDim}, FFN={model.intermediate}, vocab={model.vocab}
          </div>
        </div>
      </div>

      <div className="mono dim" style={{ fontSize: 11, marginTop: 22, marginBottom: 6 }}>
        HBM 사용량 (GiB) · 축 최대 = {Math.round(maxAxisGiB)} GiB
      </div>
      <div style={{ position: 'relative', height: 44, background: '#040907', border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
        <div style={{ display: 'flex', height: '100%' }}>
          {items.map((it) => (
            <div
              key={it.label}
              title={`${it.label}: ${it.gib.toFixed(2)} GiB`}
              style={{
                width: `${(it.gib / maxAxisGiB) * 100}%`,
                background: `linear-gradient(180deg, ${it.color}dd, ${it.color}88)`,
              }}
            />
          ))}
        </div>
        {GPUS.map((g) => (
          <div
            key={g.name}
            style={{
              position: 'absolute',
              left: `${(g.gib / maxAxisGiB) * 100}%`,
              top: 0,
              bottom: 0,
              width: 2,
              background: totalGiB > g.gib ? '#ff9fa9' : '#08110d44',
            }}
            title={g.name}
          >
            <div className="mono" style={{
              position: 'absolute',
              top: -18,
              left: -30,
              fontSize: 11,
              color: totalGiB > g.gib ? '#ff9fa9' : '#b0b8bd',
              whiteSpace: 'nowrap',
            }}>
              {g.gib}GiB
            </div>
          </div>
        ))}
      </div>

      <div className="hstack" style={{ marginTop: 26, flexWrap: 'wrap' }}>
        {items.map((it) => (
          <span key={it.label} className="chip" style={{ color: it.color, borderColor: it.color + '55' }}>
            {it.label} · {it.gib.toFixed(2)} GiB
          </span>
        ))}
      </div>

      <div className="hstack" style={{ marginTop: 12, flexWrap: 'wrap' }}>
        <span className="chip" style={{ color: 'var(--accent)' }}>
          합계: {totalGiB.toFixed(1)} GiB ({(totalGiB * GiB / 1e9).toFixed(1)} GB)
        </span>
        {GPUS.map((g) => {
          const s = status(g.gib)
          return (
            <span key={g.name} className="chip" style={{ color: s.color, borderColor: s.color + '55' }}>
              {g.name}: {s.label}{totalGiB <= g.gib ? ` (${marginPct(g.gib).toFixed(0)}% 여유)` : ` (${(totalGiB - g.gib).toFixed(0)} GiB 부족)`}
            </span>
          )
        })}
      </div>

      <div className="dim" style={{ fontSize: 12, marginTop: 12 }}>
        · 위 상태는 <b>이 계산 조합에서의 감각용 근사</b>입니다 — 실제 서빙에서는 PagedAttention·연속 배칭·커널 fusion·오프로드 여부에 따라 크게 달라져 "서빙 가능" 여부의 확답은 아닙니다.<br />
        · <b>GiB</b>(2³⁰ byte)로 표시. GPU 스펙 시트의 "80 GB"는 <b>GiB에 가까운 값</b>인 경우가 많아 여기서는 GiB로 취급합니다. B200 선은 발표 스펙 기준입니다.<br />
        · <b>가중치</b> = params × bytes/param. INT4는 group-wise scale/zero-point 오버헤드(~3%) 반영.<br />
        · <b>KV 캐시</b> = 2 · layers · kv_heads · head_dim · ctx · batch · 2 bytes (fp16 유지 가정). GQA로 kv_heads가 Q_heads보다 작아 크기가 줄어듭니다.<br />
        · <b>활성값</b>: Prefill은 [B,T,d]+[B,T,FFN] 근사(×2 여유), Decode는 T=1이라 MB 이하(0.00 GiB로 표시).
        어텐션 점수 [B,H,T,T]는 통째로 만들지 않고 조각내어 계산하는 구현을 가정해 뺐습니다 — 통째로 만들면 T²로 불어나 긴 컨텍스트에서는 이 항이 전체를 압도합니다.<br />
        · KV 캐시 정밀도(INT8 KV 등), tied embedding, activation checkpoint 등에 따라 실제 사용량은 위 표에서 ±20~50% 편차가 정상입니다.
      </div>
    </div>
  )
}

function RooflinePlot() {
  const W = 640
  const H = 340
  const padL = 60
  const padB = 44
  const padT = 20
  const padR = 20

  // log10 x: 0.01 ~ 10000 FLOP/byte
  const xMin = -2
  const xMax = 4
  // log10 y: 0.1 ~ 2500 TFLOPS
  const yMin = -1
  const yMax = 3.4

  const peak = 989 // TFLOPS
  const bw = 3.35 // TB/s
  const knee = peak / bw // ~295 FLOP/byte

  const toX = (log10AI: number) => padL + ((log10AI - xMin) / (xMax - xMin)) * (W - padL - padR)
  const toY = (log10TFlops: number) => H - padB - ((log10TFlops - yMin) / (yMax - yMin)) * (H - padT - padB)

  // roofline shape: min(peak, AI * BW). 경사면이 y축 하한(10^yMin)과 만나는 곳부터 그린다.
  const roofStart = yMin - Math.log10(bw)
  const roofPoints: [number, number][] = []
  for (let lx = roofStart; lx <= xMax + 1e-9; lx += 0.05) {
    const ai = Math.pow(10, lx)
    const perf = Math.min(peak, ai * bw)
    roofPoints.push([lx, Math.log10(perf)])
  }
  const roofPath = roofPoints.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${toX(x).toFixed(1)} ${toY(y).toFixed(1)}`).join(' ')

  // labelDx / labelDy: 점(dot) 기준 라벨 오프셋(px). anchor 로 정렬 제어.
  type Kernel = {
    name: string
    ai: number
    achieved: number
    color: string
    note: string
    labelDx?: number
    labelDy?: number
    anchor?: 'start' | 'end' | 'middle'
  }
  const kernels: Kernel[] = [
    // MatMul 계열의 x좌표는 "가중치 한 번 읽기를 토큰 몇 개가 나눠 쓰는가"에서 나온다:
    //   fp16 가중치 2 byte당 곱셈 1 + 덧셈 1 = 2 FLOP → 토큰 1개면 1 FLOP/byte, N개면 약 N FLOP/byte.
    // LayerNorm·Softmax·Attention의 x좌표는 "아주 낮다"는 감각을 위한 예시값이다.
    { name: 'LayerNorm', ai: 0.25, achieved: 0.25 * bw * 0.7, color: '#ff9fa9', note: '메모리 바운드' },
    { name: 'Softmax', ai: 0.5, achieved: 0.5 * bw * 0.7, color: '#f2af55', note: '메모리 바운드' },
    { name: 'Decode MatMul (batch=1)', ai: 1, achieved: 1 * bw * 0.75, color: '#fda581', note: 'HBM 병목' },
    { name: 'Attention (Q·Kᵀ, 짧은 seq)', ai: 10, achieved: 10 * bw * 0.7, color: '#b8b2fc', note: '메모리 바운드' },
    // compute-bound 두 커널은 우측 상단 knee/COMPUTE BOUND 라벨과 겹치므로 점 아래·왼쪽으로 오프셋
    // Prefill과 GEMM은 y가 거의 같은 지붕 위 점이라 서로 겹치지 않도록 vertical stagger를 크게 준다
    { name: 'Prefill MatMul (토큰 ~800)', ai: 800, achieved: peak * 0.7, color: '#00ffb0', note: '연산 바운드', labelDx: -8, labelDy: 22, anchor: 'end' },
    { name: 'GEMM (토큰 ~1,500 묶음)', ai: 1500, achieved: peak * 0.75, color: '#00ffb0', note: '연산 바운드', labelDx: -8, labelDy: 46, anchor: 'end' },
  ]

  const format = (n: number) => (n < 1 ? n.toFixed(2) : n < 100 ? n.toFixed(0) : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : n.toFixed(0))

  return (
    <div className="card padded">
      <div className="mono dim" style={{ fontSize: 11, marginBottom: 10 }}>
        H100 SXM · fp16 · dense · Roofline (log-log)
      </div>
      <div className="hscroll-inner diagram-scroll">
        <svg role="img" aria-label="Roofline 그래프: 연산 강도에 따른 처리량 상한" viewBox={`0 0 ${W} ${H}`} style={{ minWidth: 540, width: '100%', maxWidth: 800 }}>
          {/* grid */}
          {[-2, -1, 0, 1, 2, 3, 4].map((lx) => (
            <g key={`gx${lx}`}>
              <line x1={toX(lx)} y1={padT} x2={toX(lx)} y2={H - padB} stroke="#040907" />
              <text x={toX(lx)} y={H - padB + 14} textAnchor="middle" fill="#b0b8bd" fontSize="10" fontFamily="ui-monospace">
                {lx < 0 ? `${Math.pow(10, lx).toFixed(2)}` : `${Math.pow(10, lx)}`}
              </text>
            </g>
          ))}
          {[-1, 0, 1, 2, 3].map((ly) => (
            <g key={`gy${ly}`}>
              <line x1={padL} y1={toY(ly)} x2={W - padR} y2={toY(ly)} stroke="#040907" />
              <text x={padL - 8} y={toY(ly) + 3} textAnchor="end" fill="#b0b8bd" fontSize="10" fontFamily="ui-monospace">
                {Math.pow(10, ly).toLocaleString()}
              </text>
            </g>
          ))}
  
          {/* axes */}
          <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke="#1a4434" />
          <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="#1a4434" />
  
          {/* memory-bound shaded: 경사면(대역폭 상한) 아래, knee 왼쪽 */}
          <path
            d={`M${toX(roofStart)} ${toY(yMin)} L${toX(Math.log10(knee))} ${toY(Math.log10(peak))} L${toX(Math.log10(knee))} ${toY(yMin)} Z`}
            fill="#f2af5510"
          />
  
          {/* roofline */}
          <path d={roofPath} fill="none" stroke="#00ffb0" strokeWidth="2.5" />
  
          {/* knee — 라벨은 knee 점 왼쪽 위 대각으로 빼서 COMPUTE BOUND 라벨과 겹치지 않게 */}
          <circle cx={toX(Math.log10(knee))} cy={toY(Math.log10(peak))} r="4" fill="#00ffb0" />
          <text
            x={toX(Math.log10(knee)) - 10}
            y={toY(Math.log10(peak)) - 10}
            textAnchor="end"
            fill="#00ffb0"
            fontSize="11"
            fontFamily="ui-monospace"
          >
            knee ≈ {knee.toFixed(0)} FLOP/byte
          </text>
  
          {/* labels: bandwidth region — MEMORY는 경사면 아래 음영 안, COMPUTE는 우상단 안전 지대 */}
          <text x={toX(0.6)} y={toY(-0.55)} fill="#f2af55" fontSize="11" fontFamily="ui-monospace">
            MEMORY BOUND
          </text>
          <text
            x={W - padR - 6}
            y={padT + 14}
            textAnchor="end"
            fill="#00ffb0"
            fontSize="11"
            fontFamily="ui-monospace"
          >
            COMPUTE BOUND
          </text>
  
          {/* kernels */}
          {kernels.map((k) => {
            const cx = toX(Math.log10(k.ai))
            const cy = toY(Math.log10(k.achieved))
            const dx = k.labelDx ?? 8
            // 기본 라벨 위치는 점의 오른쪽 아래 — 위쪽에 두면 경사면(roofline)과 겹친다
            const dy = k.labelDy ?? 14
            return (
              <g key={k.name}>
                <circle cx={cx} cy={cy} r="5" fill={k.color} stroke="#000" strokeWidth="1" />
                <text x={cx + dx} y={cy + dy} textAnchor={k.anchor ?? 'start'} fill={k.color} fontSize="11">
                  {k.name}
                </text>
              </g>
            )
          })}
  
          {/* axis labels */}
          <text x={(W + padL) / 2} y={H - 8} textAnchor="middle" fill="#b6bfc4" fontSize="12">
            Arithmetic Intensity (FLOP / byte)
          </text>
          <text
            x={-H / 2}
            y={16}
            transform={`rotate(-90)`}
            textAnchor="middle"
            fill="#b6bfc4"
            fontSize="12"
          >
            Attained TFLOPS
          </text>
        </svg>
      </div>

      <div className="hstack" style={{ marginTop: 10 }}>
        {kernels.map((k) => (
          <span key={k.name} className="chip" style={{ color: k.color, borderColor: k.color + '55' }}>
            {k.name} · {format(k.ai)} F/B
          </span>
        ))}
      </div>

      <div className="dim" style={{ fontSize: 12, marginTop: 10 }}>
        경사면(왼쪽)은 <b>대역폭 상한</b>, 평평한 지붕(오른쪽)은 <b>연산 상한</b>. 커널의 arithmetic intensity가
        knee(~{knee.toFixed(0)} FLOP/byte)보다 작으면 아무리 최적화해도 <b>HBM 대역폭이 천장</b>이에요(음영 구간).
        Decode·softmax·LayerNorm은 여기 몰려 있고, 대형 배치 prefill GEMM만 오른쪽 지붕에 닿습니다.
        <br />
        MatMul 점의 위치는 계산에서 나옵니다. fp16 가중치 2바이트를 읽어 곱셈 1번·덧셈 1번을 하면 1 FLOP/byte이고,
        같은 가중치를 토큰 N개가 나눠 쓰면 약 N FLOP/byte로 오른쪽으로 옮겨 갑니다. 그래서 batch 32 decode(약 32 FLOP/byte)도 아직 knee 왼쪽이고,
        지붕에 닿으려면 토큰 수백 개가 한 번의 가중치 읽기를 함께 써야 합니다. LayerNorm·Softmax·Attention 점의 위치는 감각용 예시값입니다.
      </div>
    </div>
  )
}

function MemoryBar({ l, i }: { l: Layer; i: number }) {
  // 피라미드: 위(빠르고 작은 층)가 좁고 아래(느리고 큰 층)가 넓다
  const widthPct = Math.min(100, 45 + i * 9)
  const latency =
    l.latencyLabel ?? (l.latencyNs < 1 ? '<1 ns' : l.latencyNs < 1000 ? `${l.latencyNs} ns` : `${Math.round(l.latencyNs / 1000)} μs`)
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '10px 0' }}>
      <div style={{ width: 130, fontSize: 14 }}>
        <div style={{ fontWeight: 600 }}>{l.name}</div>
        <div className="mute mono" style={{ fontSize: 11 }}>{l.size}</div>
      </div>
      <div style={{ flex: 1, position: 'relative' }}>
        <div
          style={{
            height: 26,
            width: `${widthPct}%`,
            background: `linear-gradient(90deg, ${l.color}22, ${l.color}66)`,
            border: `1px solid ${l.color}55`,
            borderRadius: 6,
            display: 'flex',
            alignItems: 'center',
            padding: '0 10px',
            fontSize: 12,
            color: l.color,
            fontFamily: 'var(--mono)',
          }}
        >
          {latency}
          <span style={{ marginLeft: 12, color: 'var(--text-dim)' }}>· {l.bandwidth}</span>
        </div>
      </div>
      <div className="dim" style={{ width: 260, fontSize: 12 }}>{l.note}</div>
    </div>
  )
}
