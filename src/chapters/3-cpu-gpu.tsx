import { useEffect, useRef, useState } from 'react'
import { ChapterHeader } from '../components/ChapterHeader'

export function CpuGpuChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="03 · 하드웨어"
        title="CPU와 GPU: 왜 AI는 GPU를 원하는가"
        lead="CPU는 소수 정예 프로세서로 복잡한 로직을, GPU는 수만 개의 단순한 코어로 같은 연산을 병렬로 처리합니다. 신경망은 곱셈-덧셈이 대부분이라 후자가 압도적으로 유리합니다."
      />

      <section className="section">
        <h3>같은 일을 하는 두 방식</h3>
        <p>
          아래 시뮬레이션은 4×4 픽셀 그리드에 같은 함수를 적용합니다.
          CPU는 순서대로(1픽셀/틱), GPU는 한 번에(16픽셀/틱) 처리합니다.
        </p>
        <ParallelismDemo />
      </section>

      <section className="section">
        <h3>수치 비교 (러프하게)</h3>
        <div className="grid-2">
          <Chip
            title="Apple M4 Pro (CPU)"
            rows={[
              ['코어 수', '10~14 (performance/efficiency)'],
              ['클럭', '~4.5 GHz'],
              ['FP32 GFLOPS', '~1,000'],
              ['특화', '복잡한 분기·낮은 레이턴시'],
            ]}
          />
          <Chip
            title="NVIDIA H100 (GPU)"
            rows={[
              ['SM 수', '132'],
              ['CUDA 코어', '16,896'],
              ['FP16 TFLOPS (Tensor)', '~1,979'],
              ['특화', '동일 연산의 초대량 병렬'],
            ]}
          />
        </div>
        <div className="callout warn">
          <b>표의 숫자는 제조사 스펙 시트 기준의 peak 값입니다.</b>
          같은 "TFLOPS"라도 <b>dense vs sparse</b>, <b>fp16 vs fp8/fp4</b>, <b>tensor core vs 일반 CUDA core</b>에 따라
          크게 달라지고, 실제 커널이 이 값에 도달하는 경우는 잘 조율된 대형 MatMul 정도예요. Attention·norm·small-batch decode에서는
          이보다 훨씬 낮게 나옵니다. "대략 1,000배 이상 차이"는 <b>이상적 조건의 상한 비교</b> 정도로 받아들여 주세요.
        </div>
      </section>

      <section className="section">
        <h3>SIMT: 한 명령을 여러 스레드가</h3>
        <p>
          GPU의 실행 모델은 <b>SIMT</b>(Single Instruction, Multiple Threads)입니다. 하나의 명령(예: <span className="mono">a = b + c</span>)이 발행되면,
          <b> 32개 스레드(NVIDIA warp)</b>가 각자 다른 데이터로 동시에 실행합니다.
          이것이 행렬 곱과 잘 맞물립니다. 행렬 곱은 <b>같은 명령을 다른 데이터에</b> 적용하는 대표 예시니까요.
        </p>
        <div className="callout warn">
          <b>SIMT가 못 견디는 두 가지</b>
          <ul style={{ margin: '8px 0 0', paddingLeft: 18, lineHeight: 1.8 }}>
            <li><b>Branch divergence</b>: 같은 warp 안의 스레드들이 서로 다른 <span className="mono">if</span> 분기를 타면,
              GPU는 분기를 <b>순차 실행</b>합니다. 32 스레드가 다 다른 길을 타면 사실상 병렬성이 사라져요.
              그래서 GPU 커널은 데이터 종속 분기를 최대한 피하도록 짭니다.</li>
            <li><b>Memory coalescing</b>: 같은 warp의 스레드들이 <b>연속된 메모리 주소</b>를 읽으면 HBM 트랜잭션 하나로 묶여 최대 대역폭이 나옵니다.
              반대로 스레드들이 흩어진 주소를 읽으면 트랜잭션이 여러 번 쪼개져 실효 대역폭이 급락합니다.
              LLM 커널이 텐서 레이아웃과 stride에 예민한 이유가 여기 있어요.</li>
          </ul>
        </div>
      </section>
    </>
  )
}

function Chip({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <div className="card">
      <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>{title}</div>
      <div className="kv">
        {rows.map(([k, v]) => (
          <div key={k} style={{ display: 'contents' }}>
            <div>{k}</div>
            <b>{v}</b>
          </div>
        ))}
      </div>
    </div>
  )
}

function ParallelismDemo() {
  const [tick, setTick] = useState(0)
  const [running, setRunning] = useState(false)
  const timer = useRef<number | null>(null)

  useEffect(() => {
    if (!running) return
    timer.current = window.setInterval(() => setTick((t) => t + 1), 200)
    return () => {
      if (timer.current) window.clearInterval(timer.current)
    }
  }, [running])

  const N = 16
  const cpuDone = Math.min(tick, N)
  const gpuDone = tick > 0 ? N : 0

  const reset = () => {
    setRunning(false)
    setTick(0)
  }

  return (
    <div className="card padded">
      <div className="hstack">
        <button className={running ? '' : 'primary'} onClick={() => setRunning((r) => !r)}>
          {running ? '⏸ pause' : '▶ start'}
        </button>
        <button onClick={reset}>reset</button>
        <span className="chip">tick {tick}</span>
      </div>

      <div className="grid-2" style={{ marginTop: 20 }}>
        <Grid label={`CPU · ${cpuDone}/${N} 완료`} done={cpuDone} n={N} accent="#ffb84d" />
        <Grid label={`GPU · ${gpuDone}/${N} 완료`} done={gpuDone} n={N} accent="#00ffb0" />
      </div>

      <div className="dim" style={{ fontSize: 13, marginTop: 12 }}>
        CPU는 한 틱에 1픽셀씩 순차, GPU는 첫 틱에 16픽셀을 한꺼번에. 실제 GPU는 이것을 <b>수만 개 코어</b>로 확장한 것입니다.
      </div>
    </div>
  )
}

function Grid({ label, done, n, accent }: { label: string; done: number; n: number; accent: string }) {
  const side = Math.sqrt(n) | 0
  return (
    <div>
      <div className="mono dim" style={{ fontSize: 12, marginBottom: 8 }}>{label}</div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${side}, 1fr)`,
          gap: 4,
          padding: 8,
          background: '#050505',
          border: '1px solid var(--border)',
          borderRadius: 10,
        }}
      >
        {Array.from({ length: n }, (_, i) => (
          <div
            key={i}
            style={{
              aspectRatio: '1 / 1',
              background: i < done ? accent : '#151519',
              borderRadius: 4,
              transition: 'background 200ms ease',
            }}
          />
        ))}
      </div>
    </div>
  )
}
