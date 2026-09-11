import { ChapterHeader } from '../components/ChapterHeader'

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

      <section className="section">
        <h3>연산/메모리 비율</h3>
        <p>
          H100 기준 <b>fp16 Tensor 코어 ~989 TFLOPS(dense)</b>, HBM3 <b>3.35 TB/s</b>.
          비율은 대략 <b>~300 FLOP/byte</b>. 이 지점을 <b>roofline</b>이라 부르고,
          이보다 낮은 연산 밀도의 커널은 무조건 <b>메모리 바운드</b>입니다.
          Attention의 softmax, LayerNorm, 그리고 batch=1 decode의 대부분이 여기 걸립니다.
        </p>
      </section>
    </>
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
