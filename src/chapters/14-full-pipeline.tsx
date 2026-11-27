import { useEffect, useMemo, useRef, useState } from 'react'
import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterTerms } from '../components/ChapterTerms'
import { LabShortcut } from '../components/LabShortcut'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'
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
    where: 'CPU (호스트 메모리)',
    detail: '"오늘 날씨는" 이라는 UTF-8 바이트 열이 CPU 메모리에 있음.',
    color: '#9a9aa8',
  },
  {
    id: 'tokenize',
    title: '① 토크나이저',
    where: 'CPU',
    detail: '문자열을 BPE 병합 규칙으로 [12034, 5821, 12] 같은 정수 시퀀스로 변환.',
    color: '#7c5cff',
  },
  {
    id: 'copy',
    title: 'PCIe 전송',
    where: 'CPU → GPU',
    detail: '토큰 id 몇 개(수십~수천 바이트)를 GPU HBM으로 복사. 데이터가 작아 이 전송 자체는 보통 병목이 아니고, 실제 병목은 GPU 안에서 시작된다.',
    color: '#ff8c5a',
  },
  {
    id: 'embed',
    title: '② 임베딩 lookup',
    where: 'GPU HBM',
    detail: '[vocab, d] 임베딩 행렬에서 해당 행들을 뽑아 [seq_len, d] 텐서를 만듦.',
    color: '#ffb84d',
  },
  {
    id: 'attn',
    title: '③ Attention',
    where: 'GPU Tensor Core',
    detail: 'Q·Kᵀ / √d → softmax → V. Multi-head 병렬. KV 캐시에 K, V 저장.',
    color: '#00ffb0',
  },
  {
    id: 'ffn',
    title: '④ FFN / MLP',
    where: 'GPU Tensor Core',
    detail: '확대(d → 4d) → 활성화 → 축소(4d → d). 이 층이 파라미터의 대부분.',
    color: '#00d4ff',
  },
  {
    id: 'stack',
    title: '× N 블록 반복',
    where: 'GPU',
    detail: '위 두 서브층을 32~80번 반복. 각 반복마다 HBM에서 가중치를 스트리밍.',
    color: '#5bffc9',
  },
  {
    id: 'logits',
    title: '⑤ 최종 Linear → logits',
    where: 'GPU',
    detail: '마지막 은닉 벡터를 vocab 크기(예: 128,000)로 사영. [seq_len, vocab].',
    color: '#ff5c7c',
  },
  {
    id: 'sample',
    title: 'softmax + 샘플링',
    where: 'GPU (또는 CPU)',
    detail: '마지막 위치의 logits에 temperature → softmax → top-p → 하나 뽑기.',
    color: '#ffb84d',
  },
  {
    id: 'append',
    title: '토큰 반환 · KV append · decode 재개',
    where: 'CPU + GPU',
    detail: '뽑힌 토큰 id를 문자로 되돌려 사용자에게 보냄. 시퀀스 끝에 붙이고, 새 토큰 하나의 K/V만 계산해 KV 캐시에 append. Prefill을 다시 하지 않고 decode 스텝만 반복.',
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
        title="한 토큰이 GPU 사이클로 번역되는 여정"
        lead="지금까지의 모든 조각을 한 줄로 이어봅시다. '오늘 날씨는' 이라는 4~5개 토큰이 어떻게 '맑음' 이라는 다음 토큰이 되어 돌아오는지."
      />

      <LearningObjectives items={[
        '토큰 → 임베딩 → 블록 × N → logits → sample → KV append 의 흐름을 한 예제로 실행해 본다.',
        'Prefill과 decode의 계산·메모리 특성 차이가 왜 TTFT vs TPOT 지표로 갈리는지 이해한다.',
        '같은 시퀀스에 대해 KV 캐시 사용/미사용 결과가 (부동소수 오차 이내로) 일치하는 이유를 안다.',
        '진짜 병목이 PCIe 전송이 아니라 HBM 대역폭·KV 캐시 로드·통신에 있다는 것을 위치별로 지목한다.',
      ]} />

      <ChapterTerms ids={['prefill', 'decode', 'kv-cache', 'batch', 'latency']} />

      <LabShortcut anchor="tiny-transformer" label="초소형 트랜스포머 실습으로 바로가기" />

      <section className="section">
        <div className="hstack">
          <button className={running ? '' : 'primary'} onClick={() => setRunning((r) => !r)}>
            {running ? '⏸ pause' : '▶ 재생'}
          </button>
          <button
            onClick={() => {
              setRunning(false)
              setIdx(0)
            }}
          >
            reset
          </button>
          <span className="chip">step {idx + 1}/{stages.length}</span>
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
                  background: active ? '#0a1512' : 'transparent',
                  borderColor: active ? s.color + '77' : 'transparent',
                }}
              >
                <div
                  className="mono pipeline-stage-num"
                  style={{
                    background: active ? s.color : '#151519',
                    color: active ? '#001' : 'var(--text-mute)',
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

      <section id="full-why" className="section">
        <h3>정리: 왜 이런 구조인가</h3>
        <div className="grid-2">
          <Q q="왜 첫 토큰이 오래 걸리나?" a="Prefill 단계에서 프롬프트 전체 토큰의 K, V를 처음부터 계산해야 함. 여기서는 attention이 O(N²)에 가까워 프롬프트 길이에 민감함." />
          <Q q="왜 배치가 저렴한가?" a="가중치를 한 번 HBM에서 읽어 여러 시퀀스에 재사용. Decode처럼 memory-bound인 상황에서 처리량이 거의 배수로 증가." />
          <Q q="왜 GPU가 없으면 느린가?" a="Tensor Core만큼 대량 MAC을 병렬로 실행할 회로가 CPU엔 없음. 곱셈 자체보다 병렬성과 HBM 대역폭이 부족." />
          <Q q="왜 컨텍스트 늘리면 급격히 느려지나?" a="Prefill의 Q·Kᵀ 연산이 O(N²)로 늘고, decode에서는 스텝마다 커진 KV 캐시를 HBM에서 다시 읽어야 해 memory-bound가 더 심해진다." />
          <Q q="왜 양자화가 도움 되나?" a="Decode가 HBM 대역폭 병목이라 가중치 바이트 수가 줄면 그만큼 빨리 스트리밍됨. INT4면 fp16 대비 대역폭 부담이 대략 1/4." />
          <Q q="왜 답이 매번 다를 수 있나?" a="모델 forward 자체는 (같은 하드웨어·같은 순서로 돌리면) 결정적이지만, 실제 답의 다양성은 마지막 sampling 단계의 randomness에서 온다. 서빙에서는 배치 구성이나 커널 스케줄에 따라 미세한 부동소수점 차이가 생겨 완벽한 재현이 어려울 수도 있다." />
        </div>
      </section>

      <section id="sentence-trace" className="section">
        <h3>한 문장을 끝까지 추적 · 같은 데이터·색으로 연결</h3>
        <p>
          지금까지 본 개별 실습(가중치·어텐션·초소형 트랜스포머)은 <b>같은 그림의 서로 다른 확대</b>입니다.
          이 섹션은 한 입력을 골라 <b>토큰 → 임베딩 → 어텐션 → MLP → 로짓 → 확률</b>까지의 모든 값을 하나의
          흐름으로 잇습니다. 입력을 바꾸면 각 단계의 숫자와 마지막 확률 분포가 어떻게 함께 움직이는지 눈으로 확인해 보세요.
        </p>
        <SentenceTrace />
      </section>

      <section id="tiny-transformer" className="section">
        <h3>실제로 돌려보는 초소형 트랜스포머</h3>
        <p>
          앞의 다이어그램만으로는 감이 안 오죠. 아주 작은 <b>결정적 가중치</b>로 embedding → 1개 attention 블록 → SwiGLU → logits → sample →
          KV append → 다음 토큰 …을 <b>브라우저에서 실제로 계산</b>해 봅니다. 학습된 모델이 아니라 임의 시드 가중치라 응답은 무의미하지만,
          <b>흐름과 KV 캐시의 동작</b>은 진짜예요.
        </p>
        <TinyModelDemo />
      </section>

      <section id="full-prefill-decode" className="section">
        <h3>Prefill vs Decode — 시간·자원 비교</h3>
        <PrefillDecodeCompare />
      </section>

      <section id="kv-reuse" className="section">
        <h3>KV 캐시 재사용 · 추가 · 재계산</h3>
        <p>
          Prefill이 끝나면 각 위치의 <b>K·V 벡터</b>가 슬롯에 저장돼 있습니다. Decode는 새 토큰 하나의 K·V만 <b>추가</b>하고,
          기존 슬롯은 그대로 <b>재사용</b>합니다. 캐시가 없다면 매 스텝마다 모든 위치의 K·V를 <b>재계산</b>해야 해요.
          아래에서 셀 단위로 어느 슬롯이 어떤 상태인지 눈으로 확인해 보세요.
        </p>
        <KvCacheReuseDiagram />
      </section>

      <section id="full-bottleneck" className="section">
        <h3>실제 병목은 어디에 있는가</h3>
        <div className="callout warn">
          <b>흔한 오해</b>: "CPU→GPU로 토큰 id를 PCIe로 보내는 데서 느려진다."
          실제로는 토큰 id 텐서는 <b>KB 단위</b>라 PCIe 전송 자체는 대부분의 서빙에서 유의미한 병목이 아닙니다.
          이 챕터의 다이어그램은 <b>흐름을 눈에 보이게 하려는 목적</b>이지, 각 화살표의 시간 비중을 그대로 반영하지 않습니다.
        </div>
        <div className="card padded">
          <div style={{ fontWeight: 600, marginBottom: 8 }}>진짜로 시간을 잡아먹는 곳</div>
          <ul className="dim" style={{ margin: 0, paddingLeft: 20, lineHeight: 1.9 }}>
            <li><b>Decode 단계의 HBM 대역폭</b> — 매 토큰마다 모델 가중치(수십~수백 GB)와 KV 캐시를 HBM에서 다시 읽음.
              70B fp16 · batch 1 · H100(HBM3, 3.35 TB/s)에서 이론 하한이 이미 <b>수십 ms/token</b> 수준.</li>
            <li><b>KV 캐시 크기와 대역폭</b> — 컨텍스트가 길어질수록 KV 캐시가 커져 매 스텝 읽어야 할 바이트가 늘어남.
              긴 컨텍스트에서 후반부로 갈수록 초당 토큰 수가 서서히 줄어드는 주된 원인.</li>
            <li><b>Prefill의 대량 MatMul</b> — 프롬프트가 길면 이 부분은 compute-bound에 가까워지고, Tensor Core FLOPs가 병목.</li>
            <li><b>멀티 GPU 통신</b> — 모델이 한 GPU에 못 들어가면 tensor/pipeline parallel로 나눔. 이때 NVLink/NVSwitch·InfiniBand
              위의 all-reduce/all-gather가 스텝마다 추가됨. 여기가 병목이면 GPU가 놀아도 답이 안 나옴.</li>
            <li><b>배치 구성·스케줄링</b> — 요청마다 프롬프트 길이/생성 길이가 다르면 GPU 활용률이 떨어짐.
              vLLM 등이 <b>continuous batching + PagedAttention</b>으로 이 낭비를 줄이는 이유.</li>
          </ul>
        </div>
      </section>

      <section className="section">
        <div className="callout">
          <b>여기까지 오셨다면</b> — 이제 프롬프트 한 개를 던졌을 때 실리콘 위에서 무엇이 실제로 일어나는지
          층별로 그릴 수 있게 된 겁니다. 다음 장에서는 이 계산을 <b>내 컴퓨터에서 직접 돌려 봅니다</b>.
          메모리 장과 정밀도 장의 공식이 "이 모델이 내 장치에 올라가는가"라는 질문에 그대로 쓰입니다.
          더 깊이 들어가고 싶다면 작은 구현체(nanoGPT, llama.cpp)의 코드를 읽어 보는 것도 좋은 다음 걸음입니다.
        </div>
      </section>

      <Quiz
        chapterId="full"
        questions={[
          {
            q: '이 챕터의 Tiny 모델에서 "KV 캐시 사용/미사용 최대 차이"가 매우 작은(≈0) 이유는?',
            options: [
              '캐시가 결과에 영향을 주지 않기 때문',
              'K, V가 이전 스텝의 값과 정확히 같아 재사용해도 forward가 등가',
              'RMSNorm이 오차를 소거',
              '샘플링 결과가 결정적이라서',
            ],
            answer: 1,
            explain: 'Causal 특성상 이전 위치의 K, V는 현재 위치와 무관하게 결정되므로, 매번 재계산과 캐시 재사용의 수치 결과가 동일해야 한다.',
            review: { label: '실제로 돌려보는 초소형 트랜스포머', href: 'tiny-transformer' },
          },
          {
            q: '실제 서빙에서 첫 토큰 지연(TTFT)이 유독 큰 이유로 가장 적절한 것은?',
            options: [
              'CPU→GPU PCIe로 토큰 id 전송이 오래 걸려서',
              '프롬프트 전체에 대해 attention을 계산해야 하고 (근사 O(N²)) KV 캐시를 처음 채우기 때문',
              '샘플링 알고리즘이 무겁기 때문',
              'HBM이 없어서',
            ],
            answer: 1,
            explain: '토큰 id 전송은 KB 규모라 병목이 아님. Prefill의 큰 GEMM + attention이 TTFT의 대부분.',
            review: { label: 'Prefill vs Decode — 시간·자원 비교', href: 'full-prefill-decode' },
          },
          {
            q: 'batch를 늘리면 decode 처리량이 크게 개선되는 근본 이유는?',
            options: [
              '텐서 코어 FLOPs를 더 씀',
              '같은 weight 로드를 여러 시퀀스가 공유해 HBM 부담이 분산됨',
              'KV 캐시가 작아지므로',
              'sampling이 병렬화되므로',
            ],
            answer: 1,
            explain: 'Decode는 memory-bound. weight를 여러 시퀀스가 함께 쓰면 스텝당 로드 바이트 대비 처리 토큰 수가 늘어 throughput이 개선.',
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
type PdcGpu = { name: string; tflops: number; bwTBs: number; gib: number }
const PDC_GPUS: Record<string, PdcGpu> = {
  'H100 SXM (fp16, dense)': { name: 'H100 SXM', tflops: 989, bwTBs: 3.35, gib: 80 },
  'H200 (fp16, dense)':     { name: 'H200',     tflops: 989, bwTBs: 4.8,  gib: 141 },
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

  // Prefill: compute-bound 근사 → time = (batch × T × flops_per_token) / (achieved TFLOPS)
  // 실제로 attention은 T² 로 커지지만 대형 MatMul에서 완전 compute-bound 가정 하 러프 값
  const prefillFlops = batch * promptLen * flopsPerToken
  const prefillMs = (prefillFlops / (gpu.tflops * 1e12 * efficiency)) * 1000

  // Decode: memory-bound 근사 → 각 새 토큰마다 weight + KV(seq) 로드
  //   avg seq 는 (promptLen + genLen/2) 정도
  const avgSeq = promptLen + genLen / 2
  const bytesPerNewToken = weightBytesPerToken + kvBytesPerToken(avgSeq) * batch
  const decodeMs = (genLen * bytesPerNewToken / (gpu.bwTBs * 1e12 * efficiency)) * 1000

  const totalMs = prefillMs + decodeMs
  const ttft = prefillMs
  const tpot = decodeMs / Math.max(1, genLen)

  const totalWidth = Math.max(prefillMs, decodeMs, 1)

  const rows: [string, string, string][] = [
    ['입력 크기', `프롬프트 ${promptLen} tokens (병렬)`, `이전 KV + 새 토큰 1개의 Q`],
    ['연산 특성', 'compute-bound에 가까움', 'memory-bound (weight + KV 스트리밍)'],
    ['Attention 복잡도', 'O(N²)', 'O(N) per new token'],
    ['주 병목', 'Tensor Core FLOPs', 'HBM 대역폭'],
    ['GPU 활용률 근사', '높음 (~50~80%)', '낮음 (~10~30%)'],
    ['배치 이득', '작음 (이미 큰 GEMM)', '큼 (여러 시퀀스가 W 공유)'],
    ['KV 캐시', '이 단계에서 최초 계산', '스텝마다 재사용 · append'],
  ]

  return (
    <div className="card padded">
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>같은 요청, 다른 두 단계</div>
          <div className="dim" style={{ fontSize: 13 }}>
            모델·GPU·정밀도·batch·효율 계수를 노출한 <b>교육용 근사</b>입니다. 실제는 서빙 스택·커널·통신에 크게 좌우됩니다.
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ gap: 20 }}>
        <div>
          <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>모델</div>
          <div className="hstack">
            {(Object.keys(PDC_MODELS) as (keyof typeof PDC_MODELS)[]).map((m) => (
              <button key={m} className={modelName === m ? 'primary' : ''} onClick={() => setModelName(m)}>{m}</button>
            ))}
          </div>
          <div className="mono dim" style={{ fontSize: 11, marginTop: 12, marginBottom: 6 }}>GPU</div>
          <div className="hstack">
            {(Object.keys(PDC_GPUS) as (keyof typeof PDC_GPUS)[]).map((g) => (
              <button key={g} className={gpuName === g ? 'primary' : ''} onClick={() => setGpuName(g)}>{g}</button>
            ))}
          </div>
          <div className="mono dim" style={{ fontSize: 11, marginTop: 12, marginBottom: 6 }}>가중치 정밀도</div>
          <div className="hstack">
            {[2, 1, 0.5].map((b) => (
              <button key={b} className={precBytes === b ? 'primary' : ''} onClick={() => setPrecBytes(b)}>
                {b === 2 ? 'FP16' : b === 1 ? 'FP8' : 'INT4'}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>프롬프트 길이: {promptLen.toLocaleString()} tokens</div>
          <input aria-label="프롬프트 길이(토큰)" type="range" min="100" max="16000" step="100" value={promptLen} onChange={(e) => setPromptLen(Number(e.target.value))} style={{ width: '100%' }} />

          <div className="mono dim" style={{ fontSize: 11, marginTop: 10, marginBottom: 6 }}>생성 길이: {genLen} tokens</div>
          <input aria-label="생성 길이(토큰)" type="range" min="20" max="2000" step="10" value={genLen} onChange={(e) => setGenLen(Number(e.target.value))} style={{ width: '100%' }} />

          <div className="mono dim" style={{ fontSize: 11, marginTop: 10, marginBottom: 6 }}>배치: {batch}</div>
          <input aria-label="배치 크기" type="range" min="1" max="32" value={batch} onChange={(e) => setBatch(Number(e.target.value))} style={{ width: '100%' }} />

          <div className="mono dim" style={{ fontSize: 11, marginTop: 10, marginBottom: 6 }}>피크 대비 효율: {(efficiency * 100).toFixed(0)}%</div>
          <input aria-label="피크 대비 효율(%)" type="range" min="10" max="90" step="5" value={efficiency * 100} onChange={(e) => setEfficiency(Number(e.target.value) / 100)} style={{ width: '100%' }} />
        </div>
      </div>

      <div className="callout warn" style={{ marginTop: 14 }}>
        <b>단일 GPU 적합성</b>: 70B fp16(≈140 GiB)은 H100 SXM 80 GiB 한 장에 들어가지 않습니다. 단일 GPU 예시가 필요하면 8B fp16이나 70B INT4를 선택하세요.
        아래 시간 계산은 <b>모델이 이미 이 GPU 한 장에 올라간 상황</b>이라는 가정이며, 실제로는 다중 GPU 통신·오프로드 지연이 추가됩니다.
      </div>

      <div className="mono dim" style={{ fontSize: 11, marginTop: 14, marginBottom: 6 }}>시간 (ms) — bar 길이가 실제 시간에 비례</div>
      <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr 90px', gap: 10, rowGap: 6, alignItems: 'center' }}>
        <div className="mono" style={{ fontSize: 12, color: '#ff5c7c' }}>Prefill</div>
        <div style={{ height: 22, background: '#0a0a0a', borderRadius: 4, overflow: 'hidden' }}>
          <div
            style={{
              width: `${(prefillMs / totalWidth) * 100}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #ff5c7caa, #ff5c7c55)',
            }}
          />
        </div>
        <div className="mono" style={{ fontSize: 12, textAlign: 'right', color: '#ff5c7c' }}>
          {prefillMs.toFixed(0)} ms
        </div>

        <div className="mono" style={{ fontSize: 12, color: '#00ffb0' }}>Decode</div>
        <div style={{ height: 22, background: '#0a0a0a', borderRadius: 4, overflow: 'hidden' }}>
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
        <span className="chip" style={{ color: '#ff5c7c', borderColor: '#ff5c7c55' }}>
          TTFT = {ttft.toFixed(0)} ms
        </span>
        <span className="chip" style={{ color: '#00ffb0', borderColor: '#00ffb055' }}>
          TPOT = {tpot.toFixed(0)} ms / token
        </span>
        <span className="chip">total ≈ {(totalMs / 1000).toFixed(2)} s</span>
      </div>

      <div className="mono dim" style={{ fontSize: 11, marginTop: 20, marginBottom: 8 }}>단계별 특성 비교</div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, minWidth: 560 }}>
          <thead>
            <tr style={{ color: 'var(--text-mute)' }}>
              <th style={cellTh}></th>
              <th style={{ ...cellTh, color: '#ff5c7c' }}>Prefill</th>
              <th style={{ ...cellTh, color: '#00ffb0' }}>Decode</th>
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
        · <b>Prefill 시간 ≈ (batch · T · 2·params) / (peak TFLOPS · 효율)</b>. 여기서는 대형 GEMM 위주 근사 (attention O(N²)는 별도 항이 필요).<br />
        · <b>Decode 시간 ≈ (genLen · (weight_bytes + KV_bytes(avg_seq)·batch)) / (HBM · 효율)</b>. KV 크기가 컨텍스트에 비례해 커집니다.<br />
        · 효율 계수는 커널·occupancy·오버헤드·통신을 하나의 축으로 단순화한 것. peak 대비 30~70%가 흔한 실측 범위.<br />
        · TPOT가 <b>batch가 커질수록 개선</b>되는 이유는 같은 weight 로드를 여러 시퀀스가 공유하기 때문 (KV는 시퀀스마다 별도).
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

// full sequence forward WITHOUT KV cache — recompute every position from scratch
function forwardNoCache(m: TinyModel, tokens: number[]) {
  let logits: number[] = []
  for (let end = 1; end <= tokens.length; end++) {
    const cache = newCache(m.nHeads)
    tokens.slice(0, end).forEach((tok, pos) => {
      const r = forwardOne(m, tok, pos, cache)
      logits = r.logits
    })
  }
  return logits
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
      case 'unused':        return { fill: '#1c1c22', stroke: '#2a2a33', label: '·' }
      case 'fresh-prefill': return { fill: '#7c5cff', stroke: '#a08bff', label: 'P' } // prefill fresh
      case 'fresh-append':  return { fill: '#00ffb0', stroke: '#00ffb0', label: 'A' } // append
      case 'reused':        return { fill: '#0a1a14', stroke: '#00ffb055', label: 'R' } // reused
      case 'recompute':     return { fill: '#3a1010', stroke: '#ff5c7c', label: 'X' } // recomputed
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
            프롬프트 길이 <b>{promptLen}</b> · decode 스텝 <b>{step}</b> / 최대 {maxDecode}. 셀 = 토큰 위치의 K/V 슬롯.
          </div>
        </div>
        <div className="hstack" style={{ gap: 6, flexWrap: 'wrap' }}>
          <button onClick={() => setStep(0)} disabled={step === 0}>◀◀ 초기화</button>
          <button onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>◀ prev</button>
          <button className="primary" onClick={() => setStep((s) => Math.min(maxDecode, s + 1))} disabled={step === maxDecode}>next ▶</button>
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
        <div className="card padded" style={{ padding: '10px 12px', borderColor: '#ff5c7c55' }}>
          <div className="mono" style={{ fontSize: 12, color: '#ff8fa0' }}>
            Cache OFF: 지금까지 <b>{cacheOffCells}</b>개 슬롯 계산
          </div>
          <div className="dim" style={{ fontSize: 11, marginTop: 4 }}>
            매 스텝마다 <b>전 위치</b>를 다시 계산 → 스텝 수의 제곱에 가깝게 증가합니다.
          </div>
        </div>
      </div>

      <div className="callout" style={{ marginTop: 12, fontSize: 12 }}>
        <b>확인 문제.</b> 계산을 줄였는데도 결과가 같을 수 있는 이유는? → K·V는 <b>토큰 위치가 정해지면 값이 바뀌지 않으니</b>
        한 번 계산해 두고 재사용해도 수학적으로 동일합니다. 캐시가 있으면 과거 K/V를 <b>읽는</b> 작업도 없어지는가? →
        아니오. 새 Q는 여전히 <b>모든 과거 K/V를 읽어야</b> attention 결과가 나옵니다 (재계산이 없을 뿐).
      </div>

      <div className="dim" style={{ fontSize: 12, marginTop: 8, lineHeight: 1.7 }}>
        <b>Prefill 이후 상태 흐름 주의.</b> 이 챕터의 TinyModelDemo에서 <span className="mono">step</span> 버튼은 편의상 매번 prefill부터 다시 시작합니다.
        위 그림은 그 제약과 무관하게 <b>이론상의 재사용/추가 순서</b>를 보여줍니다.
      </div>
    </div>
  )
}

function KvLegend() {
  return (
    <div className="hstack" style={{ flexWrap: 'wrap', gap: 8, fontSize: 11 }}>
      <LegendItem color="#7c5cff" label="prefill 계산 (신규)" />
      <LegendItem color="#00ffb0" label="append (신규)" />
      <LegendItem color="#0a1a14" label="재사용" stroke="#00ffb055" />
      <LegendItem color="#3a1010" label="재계산 (캐시 미사용)" stroke="#ff5c7c" />
      <LegendItem color="#1c1c22" label="미사용" stroke="#2a2a33" />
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
              <rect x={x} y={4} width={cellW} height={cellH} rx={4} fill={fill} stroke={isCurrent ? '#ffffff' : stroke} strokeWidth={isCurrent ? 2 : 1} />
              <text x={x + cellW / 2} y={cellH / 2 + 8} fill="#eee" fontSize="11" textAnchor="middle" fontFamily="ui-monospace">
                K/V·{pos}
              </text>
              <text x={x + cellW / 2} y={cellH - 3} fill="#c8c8d0" fontSize="9" textAnchor="middle" fontFamily="ui-monospace">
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
          stroke="#a08bff"
          strokeDasharray="3 3"
        />
        <text
          x={20 + promptLen * (cellW + gap) - gap / 2 - 1}
          y={cellH + 15}
          fill="#a08bff"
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

function TinyModelDemo() {
  const model = useMemo(() => buildTinyModel(42), [])
  const [prompt, setPrompt] = useState<number[]>([1, 2]) // ["the", "cat"]
  const [temperature, setTemperature] = useState(0.9)
  const [maxNew, setMaxNew] = useState(6)

  type Step = { kind: 'prefill' | 'decode'; tokenId: number; pos: number; logits: number[]; probs: number[]; sampled?: number; cacheSize: number }
  const [steps, setSteps] = useState<Step[]>([])
  const [running, setRunning] = useState(false)
  const [stopped, setStopped] = useState<string | null>(null)
  const rngRef = useRef(seedRand(7))

  const reset = () => {
    setSteps([])
    setStopped(null)
    setRunning(false)
    rngRef.current = seedRand(7)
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
    // sample from last logits
    const lastStep = cur.steps[cur.steps.length - 1]
    const probs = lastStep.probs
    let sampled = 0
    const r = rngRef.current()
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
    // sanity: prefill + decoded tokens should give same last-position logits with vs without cache
    const decoded = steps.filter((s) => s.kind === 'decode' && s.sampled != null).map((s) => s.sampled!)
    const full = prompt.concat(decoded)
    if (full.length === 0) return null
    const withCache = forwardSequence(model, full).logits
    const noCache = forwardNoCache(model, full)
    let maxDiff = 0
    for (let i = 0; i < withCache.length; i++) maxDiff = Math.max(maxDiff, Math.abs(withCache[i] - noCache[i]))
    return maxDiff
  }, [steps, prompt, model])

  return (
    <div className="card padded">
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>
            Tiny Transformer: vocab={model.vocab.length}, d={model.d}, heads={model.nHeads}, ffn={model.inter}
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
          <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>Temperature: {temperature.toFixed(2)}</div>
          <input aria-label="temperature" type="range" min="0.1" max="2" step="0.05" value={temperature} onChange={(e) => setTemperature(Number(e.target.value))} style={{ width: '100%' }} />
        </div>
        <div>
          <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>max_new_tokens: {maxNew}</div>
          <input aria-label="최대 생성 토큰 수" type="range" min="1" max="10" value={maxNew} onChange={(e) => setMaxNew(Number(e.target.value))} style={{ width: '100%' }} />
        </div>
      </div>

      <div className="hstack" style={{ marginBottom: 14 }}>
        <button className="primary" onClick={runAll} disabled={running || prompt.length === 0}>▶ prefill + decode</button>
        <button onClick={() => { const p = runPrefill(); runDecodeOnce(p) }} disabled={running || prompt.length === 0}>▶ step</button>
        <button onClick={reset}>reset</button>
        <span className="chip">seed=7 (재현 가능)</span>
      </div>

      {steps.length > 0 && (
        <div>
          <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>단계별 진행</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {steps.map((s, i) => (
              <div key={i} className="mono" style={{
                fontSize: 12,
                padding: '6px 10px',
                borderLeft: `3px solid ${s.kind === 'prefill' ? '#7c5cff' : '#00ffb0'}`,
                background: '#0a0a0a',
                borderRadius: 4,
              }}>
                <span className="chip" style={{ marginRight: 8, color: s.kind === 'prefill' ? '#a08bff' : '#00ffb0', borderColor: (s.kind === 'prefill' ? '#7c5cff' : '#00ffb0') + '55' }}>
                  {s.kind}
                </span>
                pos={s.pos} · token={s.tokenId} ({model.vocab[s.tokenId]}) · KV cache size = <b>{s.cacheSize}</b>
                {s.sampled != null && (
                  <span> · next sampled: <span className="accent">{s.sampled} ({model.vocab[s.sampled]})</span></span>
                )}
              </div>
            ))}
          </div>

          <div className="mono dim" style={{ fontSize: 11, marginTop: 14, marginBottom: 6 }}>마지막 스텝의 다음 토큰 확률 분포</div>
          {(() => {
            const last = steps[steps.length - 1]
            const max = Math.max(...last.probs)
            return last.probs.map((p, i) => (
              <div key={i} style={{ display: 'grid', gridTemplateColumns: '80px 1fr 60px', gap: 8, alignItems: 'center', marginBottom: 3 }}>
                <span className="mono" style={{ fontSize: 12, color: i === last.sampled ? 'var(--accent)' : 'var(--text)' }}>{i}·{model.vocab[i]}</span>
                <div style={{ height: 12, background: '#0a0a0a', borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{ width: `${(p / max) * 100}%`, height: '100%', background: i === last.sampled ? 'var(--accent)' : '#7c5cff77' }} />
                </div>
                <span className="mono mute" style={{ fontSize: 11, textAlign: 'right' }}>{(p * 100).toFixed(1)}%</span>
              </div>
            ))
          })()}

          <div className="mono" style={{ fontSize: 13, marginTop: 14 }}>
            <span className="dim">생성 결과 = </span>
            <span className="accent">"{prompt.map((i) => model.vocab[i]).concat(steps.filter((s) => s.kind === 'decode' && s.sampled != null).map((s) => model.vocab[s.sampled!])).join(' ')}"</span>
          </div>

          {stopped && (
            <div className="chip" style={{ marginTop: 10, color: 'var(--warn)', borderColor: '#ffb84d55' }}>
              {stopped}
            </div>
          )}

          {cacheVsNoCacheDiff != null && (
            <div className="callout" style={{ marginTop: 14 }}>
              <b>KV 캐시 정합성 체크</b>: 같은 (prompt + 생성) 시퀀스를 <b>캐시 사용</b>과 <b>매번 재계산</b>으로 각각 돌린 마지막 위치 logits의 최대 절대차 =
              <b className="accent"> {cacheVsNoCacheDiff.toExponential(2)}</b> (기대 = 0 · 부동소수 허용오차 내).
            </div>
          )}
        </div>
      )}
    </div>
  )
}
