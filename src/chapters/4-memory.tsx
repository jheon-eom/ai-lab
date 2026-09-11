import { useMemo, useState } from 'react'
import { ChapterHeader } from '../components/ChapterHeader'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'

type Layer = {
  name: string
  latencyNs: number
  bandwidth: string
  size: string
  color: string
  note: string
}

const layers: Layer[] = [
  { name: '레지스터', latencyNs: 0.3, bandwidth: '수 TB/s', size: '수 KB', color: '#00ffb0', note: 'ALU 옆에 붙어있음. 한 클럭에 접근.' },
  { name: 'L1 캐시', latencyNs: 1, bandwidth: '~1 TB/s', size: '32~128 KB', color: '#5bffc9', note: '코어 전용. 가장 뜨거운 데이터가 여기 산다.' },
  { name: 'L2 캐시', latencyNs: 4, bandwidth: '~500 GB/s', size: '수 MB', color: '#7c5cff', note: '코어별 or 클러스터 공유.' },
  { name: 'L3 캐시', latencyNs: 15, bandwidth: '~200 GB/s', size: '수십 MB', color: '#a08bff', note: 'CPU에서는 공유 캐시. GPU는 L2까지가 보통.' },
  { name: 'HBM / VRAM', latencyNs: 100, bandwidth: '3.35~8 TB/s (HBM3/3e)', size: '80~192 GB', color: '#ffb84d', note: 'GPU에 붙은 대형 메모리. 모델 가중치·KV 캐시가 여기 산다.' },
  { name: 'DRAM (호스트)', latencyNs: 100, bandwidth: '~100 GB/s', size: '수백 GB', color: '#ff8c5a', note: '메인 메모리. PCIe로 GPU와 오간다.' },
  { name: 'SSD', latencyNs: 100_000, bandwidth: '~7 GB/s', size: 'TB급', color: '#ff5c7c', note: '체크포인트, 모델 로딩. 추론 중엔 안 건드림.' },
]

export function MemoryChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="04 · 하드웨어"
        title="메모리 계층: LLM의 진짜 병목"
        lead="GPU가 아무리 빨라도 데이터가 안 오면 놉니다. 최신 LLM 추론은 대부분 '계산 부족'이 아니라 '메모리 대역폭 부족'입니다."
      />

      <LearningObjectives items={[
        'HBM/L2/L1/레지스터 계층의 대략적 지연·대역폭·용량 감각을 갖는다.',
        'LLM 추론 중 HBM을 차지하는 세 가지(가중치·KV 캐시·활성값)의 역할과 크기 스케일링을 구분한다.',
        '왜 batch=1 decode가 HBM 대역폭에 걸리는지, 그리고 batch가 커질 때 왜 개선되는지 설명할 수 있다.',
        'Roofline에서 커널이 memory-bound인지 compute-bound인지 arithmetic intensity로 판단한다.',
      ]} />

      <section className="section">
        <h3>피라미드</h3>
        <p>위로 갈수록 빠르고 작고 비쌉니다. 아래로 갈수록 느리고 크고 쌉니다.</p>
        <div className="card padded">
          {layers.map((l, i) => (
            <MemoryBar key={l.name} l={l} i={i} />
          ))}
        </div>
      </section>

      <section className="section">
        <h3>그래서 메모리에는 정확히 뭐가 들어있는가</h3>
        <p>
          "LLM이 메모리를 많이 쓴다"의 실체는 <b>딱 세 가지 데이터</b>입니다.
          각각이 어떤 역할이고, 어디에 살고, 얼마나 큰지 짚어봅시다. 이 세 가지가 <b>HBM을 얼마나 차지하는지</b>가
          곧 "이 GPU에 이 모델이 들어가느냐"를 결정합니다.
        </p>
        <MemoryContentsCards />
        <MemoryBreakdownExample />
      </section>

      <section className="section">
        <h3>왜 캐시에 못 담고 매 스텝 HBM에서 다시 읽나</h3>
        <p>
          위 피라미드에서 캐시(L1/L2)는 최대 <b>수십 MB</b> 수준입니다.
          그런데 Llama 3 8B의 가중치만 <b>16 GB</b>, 70B는 <b>140 GB</b>예요. <b>모델 전체는커녕 한 층의 가중치도 캐시에 안 들어갑니다.</b>
          그래서 GPU는 매 토큰마다 HBM에서 가중치를 <b>스트리밍</b>합니다 — 조금씩 잘라 캐시·레지스터로 흘려보내며 곱하고 버리기.
        </p>
        <CacheVsWeightsVisual />
        <WeightStreamingFlow />
      </section>

      <section className="section">
        <h3>메모리 예산 계산기</h3>
        <p>
          모델·정밀도·컨텍스트·배치를 바꿔 보면서 <b>HBM 어디에 몇 GB가 쌓이는지</b> 직접 확인해 보세요.
          GPU 용량 선을 넘으면 그 조합은 <b>한 GPU에 안 들어가는</b> 상황입니다 (실제로는 멀티-GPU로 나누거나 오프로드하죠).
        </p>
        <MemoryBudgetCalc />
      </section>

      <section className="section">
        <h3>왜 이게 중요한가</h3>
        <p>
          <b>전제</b>: batch=1로 토큰 한 개를 decode하는 상황에서, 캐시에 못 담기는 <b>모델 가중치</b>는
          매 스텝 HBM에서 다시 읽어야 합니다. 70B fp16이면 그 무게가 <b>약 140 GB</b>.
          H100 SXM(HBM3, 3.35 TB/s)으로 나누면 이론 하한이 대략 <b>42 ms/token</b> 수준입니다.
          계산량이 아니라 <b>메모리를 읽어오는 속도</b>가 답을 결정하는 순간입니다.
        </p>
        <pre>{`토큰당 이론 하한 ≈ (모델 파라미터 바이트) / (HBM 대역폭)
                ≈ 140 GB / 3.35 TB/s
                ≈ ~42 ms   ← batch=1, decode, 가중치만 고려한 매우 단순화된 계산`}</pre>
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
            <li>B200 · HBM3e 최대 <b>~192 GB · 8 TB/s</b></li>
          </ul>
          같은 70B 모델이라도 어느 GPU에서 돌리느냐에 따라 하한이 몇 배씩 바뀌는 이유입니다.
        </div>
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
            <li><b>Decode</b>는 한 토큰씩 뽑는 memory-bound 상황 → 매 스텝 <b>가중치 + KV 캐시</b>를 HBM에서 읽습니다.
              위 42 ms 계산이 여기에 해당해요.</li>
            <li><b>KV 캐시</b>는 컨텍스트가 길수록 커집니다(레이어 수 × 2 × head 수 × head 차원 × 시퀀스 길이).
              긴 컨텍스트 decode에서 KV 캐시 로드가 가중치 로드에 맞먹거나 넘어서기도 합니다.</li>
            <li><b>Batch</b>가 커지면 같은 가중치 로드를 여러 시퀀스가 공유하므로 <b>처리량이 거의 배수로</b> 뜁니다.
              단, 각 시퀀스의 KV 캐시는 공유되지 않아 메모리 소비는 그대로 늘어납니다.</li>
          </ul>
        </div>
      </section>

      <Quiz
        chapterId="memory"
        questions={[
          {
            q: '같은 70B fp16 모델을 H100 SXM(3.35 TB/s) 위에서 batch=1로 decode할 때, 이론 하한(가중치 로드만 고려)에 가장 가까운 값은?',
            options: ['~4 ms/token', '~42 ms/token', '~200 ms/token', 'HBM과 상관없다'],
            answer: 1,
            explain: '140 GB / 3.35 TB/s ≈ 41.8 ms/token. 실제로는 KV 캐시·오버헤드로 더 큼.',
          },
          {
            q: '컨텍스트를 4k → 32k로 8배 늘렸다. KV 캐시 크기와 decode 스텝당 KV 로드는 대략 몇 배가 되는가?',
            options: ['둘 다 그대로', 'KV 8×, 로드 그대로', 'KV 8×, 로드도 8× (스텝마다 전체 KV 재로드)', 'KV 64×'],
            answer: 2,
            explain: 'KV 캐시는 컨텍스트에 선형 비례. decode에서는 매 스텝마다 전체 KV를 다시 읽어야 하므로 로드 바이트도 같은 배수로 커진다.',
          },
          {
            q: '"GPU 캐시(L1/L2)는 LLM에서 무의미하다"는 표현이 부적절한 이유는?',
            options: ['LLM은 캐시를 아예 안 씀', '한 층 W 안의 타일 재사용에는 L2 히트가 살아 있음', '캐시 크기가 곧 대역폭이라서', 'HBM이 없기 때문'],
            answer: 1,
            explain: '층 전체 W가 캐시에 안 들어갈 뿐, 타일 단위(m×n) 재사용에는 캐시가 여전히 작동한다. Batch가 크거나 prefill에서는 그 효과가 커짐.',
          },
        ]}
      />

      <section className="section">
        <h3>연산/메모리 비율 — Roofline</h3>
        <p>
          H100 기준 <b>fp16 Tensor 코어 ~989 TFLOPS(dense)</b>, HBM3 <b>3.35 TB/s</b>.
          비율은 대략 <b>~300 FLOP/byte</b>. 이 지점을 <b>roofline</b>이라 부르고,
          이보다 낮은 연산 밀도의 커널은 무조건 <b>메모리 바운드</b>입니다.
          Attention의 softmax, LayerNorm, 그리고 batch=1 decode의 대부분이 여기 걸립니다.
        </p>
        <RooflinePlot />
      </section>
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
      color: '#7c5cff',
      role: '지금까지 본 토큰들의 Key/Value 벡터. Attention에서 새 토큰의 Q가 이걸 조회해 "어떤 과거 토큰에 얼마나 주의할지" 결정.',
      where: 'HBM (컨텍스트가 이어지는 동안 계속 남음)',
      size: 'Llama 3 8B · 4k ctx · batch 1 → ~0.5 GB · 128k ctx → ~16 GB',
      access: '매 토큰마다 <b>전체를 다시 읽음</b>. 컨텍스트가 길수록 로드 시간이 늘어남.',
    },
    {
      title: '③ 활성값 (Activations)',
      tag: '지금 이 순간',
      color: '#ffb84d',
      role: '한 층에서 계산된 중간 결과 (임베딩 벡터, attention 출력, FFN 중간 h 등). 다음 층으로 흘러가면 곧 사라짐.',
      where: 'HBM + 캐시/레지스터 (계산 중인 타일)',
      size: '보통 수백 MB ~ 수 GB · seq·batch에 비례',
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
  const actGB = 0.4
  const overheadGB = 1.5
  const totalGB = weightsGB + kvGB + actGB + overheadGB
  const items = [
    { label: '모델 가중치', gb: weightsGB, color: '#00ffb0' },
    { label: 'KV 캐시', gb: kvGB, color: '#7c5cff' },
    { label: '활성값', gb: actGB, color: '#ffb84d' },
    { label: 'CUDA/버퍼', gb: overheadGB, color: '#62626d' },
  ]

  return (
    <div className="card padded" style={{ marginTop: 16 }}>
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
        <div style={{ fontSize: 15, fontWeight: 600 }}>H100 80GB에 Llama 3 8B를 올렸을 때 HBM 사용 예 (fp16 · 4k ctx · batch 1)</div>
      </div>
      <div className="dim" style={{ fontSize: 12, marginBottom: 12 }}>
        16 GB짜리 모델 하나를 로딩했을 뿐인데도, KV 캐시·활성값·CUDA 오버헤드가 합쳐지면 <b>~18 GB</b>를 씁니다.
        컨텍스트나 배치가 커지면 KV 캐시가 급격히 부풀어 오릅니다.
      </div>

      <div style={{ display: 'flex', height: 40, borderRadius: 8, overflow: 'hidden', border: '1px solid var(--border)' }}>
        {items.map((it) => (
          <div
            key={it.label}
            title={`${it.label}: ${it.gb.toFixed(1)} GB`}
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
            {it.label} · {it.gb.toFixed(1)} GB
          </span>
        ))}
        <span className="chip">합계 ≈ {totalGB.toFixed(1)} GB / 80 GB</span>
      </div>
    </div>
  )
}

function CacheVsWeightsVisual() {
  const items = [
    { label: 'GPU L1 캐시', bytes: 0.128, color: '#5bffc9' },
    { label: 'GPU L2 캐시', bytes: 50, color: '#7c5cff' },
    { label: 'Llama 3 8B 한 층 가중치', bytes: 500, color: '#ffb84d' },
    { label: 'Llama 3 8B 전체 가중치', bytes: 16_000, color: '#ff8c5a' },
    { label: 'Llama 3 70B 전체 가중치', bytes: 140_000, color: '#ff5c7c' },
  ]
  const maxLog = Math.log10(Math.max(...items.map((i) => i.bytes)))
  const minLog = Math.log10(0.1)

  return (
    <div className="card padded">
      <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>working set vs 캐시 크기</div>
      <div className="dim" style={{ fontSize: 13, marginBottom: 12 }}>
        로그 스케일. LLM의 가중치는 <b>캐시보다 수만~수백만 배</b> 큽니다. 캐시 히트로 재사용할 수 있는 크기가 아니에요.
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {items.map((it) => {
          const w = ((Math.log10(it.bytes) - minLog) / (maxLog - minLog)) * 100
          const display = it.bytes < 1 ? `${(it.bytes * 1024).toFixed(0)} KB` : it.bytes < 1000 ? `${it.bytes.toFixed(0)} MB` : `${(it.bytes / 1000).toFixed(0)} GB`
          return (
            <div key={it.label} style={{ display: 'grid', gridTemplateColumns: '210px 1fr 80px', gap: 10, alignItems: 'center' }}>
              <span style={{ fontSize: 13 }}>{it.label}</span>
              <div style={{ height: 16, background: '#0a0a0a', borderRadius: 4, overflow: 'hidden' }}>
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
        <b>LLM에서 캐시가 여전히 하는 일</b>: 한 층의 W 안에서 <b>타일 단위로는 재사용</b>이 크게 일어납니다.
        하지만 <b>층 전체 W나 여러 층 W가 스텝 간에 캐시에 남지는 않음</b> — 크기가 너무 큼.
        그래서 GPU 설계는 캐시를 키우기보다 <b>HBM 대역폭을 극단적으로 늘리는 방향</b>으로 진화했습니다 (H100 3.35 TB/s, B200 8 TB/s).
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
            한 토큰당 <b>총 16 GB</b>가 HBM → 캐시 → 레지스터를 관통해 흐르고, 곧바로 <b>버려집니다</b> (다음 토큰에서 또 읽어야 함).
          </div>
        </div>
        <div className="hstack">
          <button onClick={() => setTick((t) => Math.max(0, t - 1))}>◀</button>
          <button className="primary" onClick={() => setTick((t) => (t + 1) % totalLayers)}>▶ next layer</button>
          <button onClick={() => setTick(0)}>reset</button>
        </div>
      </div>

      <svg viewBox="0 0 720 260" style={{ width: '100%', maxWidth: 800 }}>
        <defs>
          <marker id="ma" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="8" markerHeight="8" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill="#00ffb0" />
          </marker>
        </defs>

        {/* HBM box */}
        <rect x={20} y={40} width={200} height={180} rx={10} fill="#050505" stroke="#ffb84d" strokeWidth={1.5} />
        <text x={120} y={30} textAnchor="middle" fill="#ffb84d" fontSize="12" fontFamily="ui-monospace">HBM · 80 GB</text>

        {/* 32 layer weight blocks */}
        <text x={120} y={58} textAnchor="middle" fill="#62626d" fontSize="10" fontFamily="ui-monospace">Layer 0 ... 31 weights (16 GB)</text>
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
                fill={isCurrent ? '#00ffb0' : isRead ? '#0d3a2c' : '#141419'}
                stroke={isCurrent ? '#00ffb0' : isRead ? '#00ffb055' : '#2a2a33'}
              />
              <text x={x + 9} y={y + 10} textAnchor="middle" fontSize="7" fill={isCurrent ? '#001' : '#62626d'} fontFamily="ui-monospace">
                L{i}
              </text>
            </g>
          )
        })}

        {/* KV cache below in HBM */}
        <rect x={30} y={170} width={180} height={38} rx={4} fill="#7c5cff22" stroke="#7c5cff77" />
        <text x={120} y={186} textAnchor="middle" fill="#a08bff" fontSize="10" fontFamily="ui-monospace">KV cache</text>
        <text x={120} y={200} textAnchor="middle" fill="#62626d" fontSize="9" fontFamily="ui-monospace">(read every step too)</text>

        {/* arrow to L2/L1 */}
        <line x1={230} y1={130} x2={310} y2={130} stroke="#00ffb0" strokeWidth={2} markerEnd="url(#ma)" strokeDasharray="4 4">
          <animate attributeName="stroke-dashoffset" from="0" to="16" dur="1s" repeatCount="indefinite" />
        </line>
        <text x={270} y={122} textAnchor="middle" fill="#00ffb0" fontSize="10" fontFamily="ui-monospace">stream tile</text>

        {/* L2/L1 cache */}
        <rect x={320} y={90} width={140} height={80} rx={10} fill="#050505" stroke="#7c5cff" strokeWidth={1.5} />
        <text x={390} y={82} textAnchor="middle" fill="#a08bff" fontSize="12" fontFamily="ui-monospace">L2/L1 · few MB</text>
        <rect x={340} y={110} width={100} height={40} rx={4} fill="#00ffb022" stroke="#00ffb0" />
        <text x={390} y={128} textAnchor="middle" fill="#00ffb0" fontSize="10" fontFamily="ui-monospace">
          W tile (L{currentLayer})
        </text>
        <text x={390} y={142} textAnchor="middle" fill="#62626d" fontSize="9" fontFamily="ui-monospace">
          128×128 · ~32 KB
        </text>

        {/* arrow to Tensor Core */}
        <line x1={470} y1={130} x2={550} y2={130} stroke="#00ffb0" strokeWidth={2} markerEnd="url(#ma)" />
        <text x={510} y={122} textAnchor="middle" fill="#00ffb0" fontSize="10" fontFamily="ui-monospace">MMA</text>

        {/* Tensor Core */}
        <rect x={560} y={90} width={140} height={80} rx={10} fill="#0d1512" stroke="#00ffb0" strokeWidth={1.5} />
        <text x={630} y={82} textAnchor="middle" fill="#00ffb0" fontSize="12" fontFamily="ui-monospace">Tensor Core</text>
        <text x={630} y={128} textAnchor="middle" fill="#00ffb0" fontSize="18" fontWeight="700">× 곱셈</text>
        <text x={630} y={148} textAnchor="middle" fill="#62626d" fontSize="9" fontFamily="ui-monospace">
          결과만 남기고 W 폐기
        </text>

        {/* status */}
        <text x={20} y={244} fill="#9a9aa8" fontSize="11" fontFamily="ui-monospace">
          층 {currentLayer + 1} / {totalLayers}
        </text>
        <text x={200} y={244} fill="#00ffb0" fontSize="11" fontFamily="ui-monospace">
          누적 HBM 읽기: {cumulativeGB} GB
        </text>
        <text x={420} y={244} fill="#ffb84d" fontSize="11" fontFamily="ui-monospace">
          H100 3.35 TB/s → 이론 하한 ≈ {((tick + 1) * (16 / 32) / 3350 * 1000).toFixed(1)} ms
        </text>
      </svg>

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
  'Llama 3 405B': { params: 405e9,   layers: 126, dModel: 16384, qHeads: 128, kvHeads: 8, headDim: 128, intermediate: 53248, vocab: 128256 },
}

const PRECISION: Record<string, { bytes: number; note: string }> = {
  'FP16 / BF16': { bytes: 2, note: '학습·서빙 표준' },
  'FP8':         { bytes: 1, note: 'H100/H200 하드웨어 지원' },
  'INT4':        { bytes: 0.5, note: 'group-wise + scale/zp 오버헤드' },
}

// vendor spec sheets. 대부분 "80 GB"는 실제로는 GiB(1024^3) 단위임에 유의.
const GPUS = [
  { name: 'A100 40GB',  gib: 40 },
  { name: 'H100 80GB',  gib: 80 },
  { name: 'H200 141GB', gib: 141 },
  { name: 'B200 192GB', gib: 192 },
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
    //     주요 항: Q [B,T,d], attention scores [B,H,T,T], FFN intermediate [B,T,4d].
    //     실제로는 커널 fusion으로 상당 부분 재활용되므로 ~2배 여유 계수만.
    //   decode: T_new = 1 → 활성값은 대개 수백 MB 수준
    const d = model.dModel
    const inter = model.intermediate
    const actBytes = phase === 'prefill'
      ? batch * ctx * (d + inter) * 2 * 2 + batch * model.qHeads * ctx * ctx * 2 * 0.25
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
    { label: '양자화 메타', gib: breakdown.metaGiB, color: '#5bffc9' },
    { label: 'KV 캐시', gib: breakdown.kvGiB, color: '#7c5cff' },
    { label: '활성값', gib: breakdown.actGiB, color: '#ffb84d' },
    { label: 'CUDA/버퍼', gib: breakdown.overheadGiB, color: '#62626d' },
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
          <input type="range" min="512" max="131072" step="512" value={ctx} onChange={(e) => setCtx(Number(e.target.value))} style={{ width: '100%' }} />

          <div className="mono dim" style={{ fontSize: 11, marginTop: 14, marginBottom: 6 }}>배치 크기: {batch}</div>
          <input type="range" min="1" max="64" value={batch} onChange={(e) => setBatch(Number(e.target.value))} style={{ width: '100%' }} />

          <div className="mono mute" style={{ fontSize: 10, marginTop: 14 }}>
            모델 config: d={model.dModel}, Q_heads={model.qHeads}, KV_heads={model.kvHeads}, head_dim={model.headDim}, FFN={model.intermediate}, vocab={model.vocab}
          </div>
        </div>
      </div>

      <div className="mono dim" style={{ fontSize: 11, marginTop: 22, marginBottom: 6 }}>
        HBM 사용량 (GiB) · 축 최대 = {Math.round(maxAxisGiB)} GiB
      </div>
      <div style={{ position: 'relative', height: 44, background: '#050505', border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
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
              background: totalGiB > g.gib ? '#ff5c7c' : '#ffffff44',
            }}
            title={g.name}
          >
            <div className="mono" style={{
              position: 'absolute',
              top: -18,
              left: -30,
              fontSize: 10,
              color: totalGiB > g.gib ? '#ff5c7c' : '#62626d',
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
        · <b>GiB</b>(2³⁰ byte)로 표시. GPU 스펙 시트의 "80 GB"는 대부분 실제로는 <b>80 GiB</b>입니다.<br />
        · <b>가중치</b> = params × bytes/param. INT4는 group-wise scale/zero-point 오버헤드(~3%) 반영.<br />
        · <b>KV 캐시</b> = 2 · layers · kv_heads · head_dim · ctx · batch · 2 bytes (fp16 유지 가정). GQA로 kv_heads가 Q_heads보다 작아 크기가 줄어듭니다.<br />
        · <b>활성값</b>: Prefill은 [B,T,d]+[B,T,4d]+[B,H,T,T] 근사, Decode는 T=1로 훨씬 작음. 실측은 fusion으로 더 작아집니다.<br />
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
  // log10 y: 1 ~ 2000 TFLOPS
  const yMin = 0
  const yMax = 3.4

  const peak = 989 // TFLOPS
  const bw = 3.35 // TB/s
  const knee = peak / bw // ~295 FLOP/byte

  const toX = (log10AI: number) => padL + ((log10AI - xMin) / (xMax - xMin)) * (W - padL - padR)
  const toY = (log10TFlops: number) => H - padB - ((log10TFlops - yMin) / (yMax - yMin)) * (H - padT - padB)

  // roofline shape: min(peak, AI * BW)
  const roofPoints: [number, number][] = []
  for (let lx = xMin; lx <= xMax; lx += 0.05) {
    const ai = Math.pow(10, lx)
    const perf = Math.min(peak, ai * bw)
    roofPoints.push([lx, Math.log10(perf)])
  }
  const roofPath = roofPoints.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${toX(x).toFixed(1)} ${toY(y).toFixed(1)}`).join(' ')

  type Kernel = { name: string; ai: number; achieved: number; color: string; note: string }
  const kernels: Kernel[] = [
    { name: 'LayerNorm', ai: 0.5, achieved: 0.5 * bw * 0.7, color: '#ff5c7c', note: '메모리 바운드' },
    { name: 'Softmax', ai: 1, achieved: 1 * bw * 0.7, color: '#ffb84d', note: '메모리 바운드' },
    { name: 'Decode MatMul (batch=1)', ai: 2, achieved: 2 * bw * 0.75, color: '#ff8c5a', note: 'HBM 병목' },
    { name: 'Attention (Q·Kᵀ, 짧은 seq)', ai: 10, achieved: 10 * bw * 0.7, color: '#7c5cff', note: '메모리 바운드' },
    { name: 'Prefill MatMul (긴 seq)', ai: 800, achieved: peak * 0.7, color: '#00ffb0', note: '연산 바운드' },
    { name: 'GEMM (batch 32, 큰 d)', ai: 1500, achieved: peak * 0.75, color: '#5bffc9', note: '연산 바운드' },
  ]

  const format = (n: number) => (n < 1 ? n.toFixed(2) : n < 100 ? n.toFixed(0) : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : n.toFixed(0))

  return (
    <div className="card padded">
      <div className="mono dim" style={{ fontSize: 11, marginBottom: 10 }}>
        H100 SXM · fp16 · dense · Roofline (log-log)
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', maxWidth: 800 }}>
        {/* grid */}
        {[-2, -1, 0, 1, 2, 3, 4].map((lx) => (
          <g key={`gx${lx}`}>
            <line x1={toX(lx)} y1={padT} x2={toX(lx)} y2={H - padB} stroke="#141419" />
            <text x={toX(lx)} y={H - padB + 14} textAnchor="middle" fill="#62626d" fontSize="10" fontFamily="ui-monospace">
              {lx < 0 ? `${Math.pow(10, lx).toFixed(2)}` : `${Math.pow(10, lx)}`}
            </text>
          </g>
        ))}
        {[0, 1, 2, 3].map((ly) => (
          <g key={`gy${ly}`}>
            <line x1={padL} y1={toY(ly)} x2={W - padR} y2={toY(ly)} stroke="#141419" />
            <text x={padL - 8} y={toY(ly) + 3} textAnchor="end" fill="#62626d" fontSize="10" fontFamily="ui-monospace">
              {Math.pow(10, ly).toLocaleString()}
            </text>
          </g>
        ))}

        {/* axes */}
        <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke="#2a2a33" />
        <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="#2a2a33" />

        {/* memory-bound shaded */}
        <path
          d={`M${toX(xMin)} ${toY(yMin)} L${toX(Math.log10(knee))} ${toY(Math.log10(peak))} L${toX(xMin)} ${toY(Math.log10(peak))} Z`}
          fill="#ffb84d10"
        />

        {/* roofline */}
        <path d={roofPath} fill="none" stroke="#00ffb0" strokeWidth="2.5" />

        {/* knee */}
        <circle cx={toX(Math.log10(knee))} cy={toY(Math.log10(peak))} r="4" fill="#00ffb0" />
        <text x={toX(Math.log10(knee)) + 8} y={toY(Math.log10(peak)) - 6} fill="#00ffb0" fontSize="11" fontFamily="ui-monospace">
          knee ≈ {knee.toFixed(0)} FLOP/byte
        </text>

        {/* labels: bandwidth region */}
        <text x={toX(-1.6)} y={toY(1.4)} fill="#ffb84d" fontSize="11" fontFamily="ui-monospace">
          MEMORY BOUND
        </text>
        <text x={toX(2.6)} y={toY(3.0)} fill="#00ffb0" fontSize="11" fontFamily="ui-monospace">
          COMPUTE BOUND
        </text>

        {/* kernels */}
        {kernels.map((k) => (
          <g key={k.name}>
            <circle cx={toX(Math.log10(k.ai))} cy={toY(Math.log10(k.achieved))} r="5" fill={k.color} stroke="#000" strokeWidth="1" />
            <text x={toX(Math.log10(k.ai)) + 8} y={toY(Math.log10(k.achieved)) - 6} fill={k.color} fontSize="11">
              {k.name}
            </text>
          </g>
        ))}

        {/* axis labels */}
        <text x={(W + padL) / 2} y={H - 8} textAnchor="middle" fill="#9a9aa8" fontSize="12">
          Arithmetic Intensity (FLOP / byte)
        </text>
        <text
          x={-H / 2}
          y={16}
          transform={`rotate(-90)`}
          textAnchor="middle"
          fill="#9a9aa8"
          fontSize="12"
        >
          Attained TFLOPS
        </text>
      </svg>

      <div className="hstack" style={{ marginTop: 10 }}>
        {kernels.map((k) => (
          <span key={k.name} className="chip" style={{ color: k.color, borderColor: k.color + '55' }}>
            {k.name} · {format(k.ai)} F/B
          </span>
        ))}
      </div>

      <div className="dim" style={{ fontSize: 12, marginTop: 10 }}>
        경사면(왼쪽)은 <b>대역폭 상한</b>, 평평한 지붕(오른쪽)은 <b>연산 상한</b>. 커널의 arithmetic intensity가
        knee(~{knee.toFixed(0)} FLOP/byte)보다 작으면 아무리 최적화해도 <b>HBM 대역폭이 천장</b>이에요.
        Decode·softmax·LayerNorm은 여기 몰려 있고, 대형 배치 prefill GEMM만 오른쪽 지붕에 닿습니다.
      </div>
    </div>
  )
}

function MemoryBar({ l, i }: { l: Layer; i: number }) {
  const widthPct = Math.max(6, 100 - i * 12)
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
          {l.latencyNs < 1 ? '<1' : l.latencyNs < 1000 ? l.latencyNs : `${Math.round(l.latencyNs / 1000)}μ`} ns
          <span style={{ marginLeft: 12, color: 'var(--text-dim)' }}>· {l.bandwidth}</span>
        </div>
      </div>
      <div className="dim" style={{ width: 260, fontSize: 12 }}>{l.note}</div>
    </div>
  )
}
