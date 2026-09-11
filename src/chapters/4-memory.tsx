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
  { name: 'HBM / VRAM', latencyNs: 100, bandwidth: '3~5 TB/s (HBM3)', size: '80~192 GB', color: '#ffb84d', note: 'GPU에 붙은 대형 메모리. 모델 가중치가 여기 산다.' },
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
          70B 모델의 가중치가 fp16이면 <b>140 GB</b>입니다. 토큰을 하나 뽑을 때마다
          그 <b>140 GB를 전부 읽어야</b> 합니다(캐시 못 하는 것들 기준).
          HBM 대역폭 3 TB/s로 나누면 <b>이론 하한이 47ms</b>. 이것이 배치 크기 1일 때
          한 토큰의 물리 최소 시간입니다. 계산량이 아니라 <b>메모리를 읽어오는 속도</b>가 답을 결정합니다.
        </p>
        <pre>{`토큰당 최소 시간 ≈ (모델 파라미터 바이트) / (HBM 대역폭)
             ≈ 140 GB  / 3 TB/s
             ≈ 47 ms`}</pre>
        <div className="callout warn">
          그래서 KV 캐시(뒤에서 나옵니다)가 그렇게 중요합니다. 그리고 배치가 클수록
          같은 가중치 로드를 여러 시퀀스가 공유하므로 처리량이 배로 뜁니다.
        </div>
      </section>

      <section className="section">
        <h3>연산/메모리 비율</h3>
        <p>
          A100 기준 <b>fp16 tensor 312 TFLOPS</b>, HBM <b>2 TB/s</b>.
          비율은 <b>~156 FLOP/byte</b>. 이 지점을 <b>roofline</b>이라 부르고,
          이보다 낮은 연산 밀도의 커널은 무조건 <b>메모리 바운드</b>입니다.
          Attention의 소프트맥스, LayerNorm 등이 대표적으로 여기 걸립니다.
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
