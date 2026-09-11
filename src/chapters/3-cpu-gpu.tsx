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
        <div className="callout">
          같은 fp16 곱셈 처리량으로 비교하면 <b>대략 1,000배 이상</b> 차이가 납니다.
          "GPU가 AI에 유리"라는 말은 정확히는 <b>"AI 워크로드가 GPU 회로 구조에 잘 맞다"</b>는 말입니다.
        </div>
      </section>

      <section className="section">
        <h3>SIMT: 한 명령을 여러 스레드가</h3>
        <p>
          GPU의 실행 모델은 <b>SIMT</b>(Single Instruction, Multiple Threads)입니다. 하나의 명령(예: <span className="mono">a = b + c</span>)이 발행되면,
          <b> 32개 스레드가 각자 다른 데이터로</b> 동시에 실행합니다. 이것이 행렬 곱과 완벽하게 맞물립니다.
          행렬 곱은 <b>같은 명령을 다른 데이터에</b> 적용하는 대표 예시니까요.
        </p>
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
