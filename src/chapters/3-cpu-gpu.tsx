import { useEffect, useRef, useState } from 'react'
import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterTerms } from '../components/ChapterTerms'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'

export function CpuGpuChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="03 · 하드웨어"
        title="CPU와 GPU: 왜 AI는 GPU를 원하는가"
        lead="CPU는 소수 정예 프로세서로 복잡한 로직을, GPU는 수만 개의 단순한 코어로 같은 연산을 병렬로 처리합니다. 신경망은 곱셈-덧셈이 대부분이라 후자가 압도적으로 유리합니다."
      />

      <LearningObjectives items={[
        'CPU와 GPU의 설계 철학(소수 정예 vs 대규모 병렬)의 차이를 한 문장으로 말한다.',
        '왜 "같은 연산을 다른 데이터에 반복"하는 신경망이 GPU와 잘 맞는지 설명한다.',
        'SIMT/warp의 개념과, branch divergence·memory coalescing이 왜 GPU 성능을 좌우하는지 감각을 얻는다.',
      ]} />

      <ChapterTerms ids={['latency', 'bandwidth', 'batch']} />

      <section id="cpu-gpu-parallel" className="section">
        <h3>같은 일을 하는 두 방식</h3>
        <p>
          아래 시뮬레이션은 4×4 픽셀 그리드에 같은 함수를 적용합니다.
          CPU는 순서대로(1픽셀/틱), GPU는 한 번에(16픽셀/틱) 처리합니다.
        </p>
        <ParallelismDemo />
      </section>

      <section id="cpu-gpu-numbers" className="section">
        <h3>수치 비교 (러프하게)</h3>
        <div className="grid-2">
          <Chip
            title="Apple M4 Pro (CPU)"
            rows={[
              ['코어 수', '10~14 (performance/efficiency)'],
              ['클럭', '~4.5 GHz'],
              ['SIMD/AMX FP32 GFLOPS', '~1,000 (per-core SIMD/AMX 지원 시 그 이상 가능)'],
              ['특화', '복잡한 분기·낮은 레이턴시·단발 처리'],
            ]}
          />
          <Chip
            title="NVIDIA H100 SXM (GPU)"
            rows={[
              ['SM 수', '132'],
              ['CUDA 코어', '16,896'],
              ['FP16 Tensor TFLOPS (dense)', '~989.5'],
              ['FP16 Tensor TFLOPS (2:4 sparse)', '~1,979'],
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

      <section id="cpu-gpu-simt" className="section">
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
        <WarpDivergenceDemo />
        <CoalescingDemo />
      </section>

      <Quiz
        chapterId="cpu-gpu"
        questions={[
          {
            q: '"CPU와 GPU"의 설계 철학 차이로 가장 알맞은 것은?',
            options: [
              'CPU는 병렬, GPU는 순차 처리',
              'CPU는 소수 정예 코어로 복잡한 분기를, GPU는 대규모 병렬로 같은 연산 반복을 잘 처리',
              '둘 다 같은 구조',
              'GPU는 정수만, CPU는 실수만 처리',
            ],
            answer: 1,
            explain: 'CPU는 강력한 코어 몇 개(복잡·저지연에 강함), GPU는 단순한 코어를 수만 개(같은 연산 병렬에 강함). 신경망은 후자에 맞아요.',
            review: { label: '같은 일을 하는 두 방식', href: 'cpu-gpu-parallel' },
          },
          {
            q: 'GPU의 warp 안에서 스레드들이 서로 다른 if 분기를 타면 어떤 일이 벌어지는가?',
            options: [
              '문제 없이 병렬 실행',
              '분기를 순차 실행해 병렬성이 떨어짐 (branch divergence)',
              '스레드가 죽음',
              'CPU가 대신 처리',
            ],
            answer: 1,
            explain: '같은 warp의 32 스레드는 같은 명령을 실행해요. 다른 분기를 타면 각 분기를 순차 실행해 병렬성이 사라집니다.',
            review: { label: 'SIMT', href: 'cpu-gpu-simt' },
          },
          {
            q: 'Memory coalescing이 잘 되는 접근 패턴은?',
            options: [
              '32개 스레드가 무작위 주소를 읽는 경우',
              '32개 스레드가 연속된 32개 주소를 읽는 경우 → 하나의 HBM 트랜잭션으로 묶임',
              '스레드 하나만 읽는 경우',
              '모든 스레드가 같은 값만 씀',
            ],
            answer: 1,
            explain: '연속된 주소를 읽으면 트랜잭션이 하나로 묶여 실효 대역폭이 최대가 됩니다. LLM 커널이 stride/레이아웃에 예민한 이유예요.',
            review: { label: 'SIMT', href: 'cpu-gpu-simt' },
          },
        ]}
      />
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

function WarpDivergenceDemo() {
  const [mode, setMode] = useState<'convergent' | 'divergent'>('convergent')
  // 32 threads in a warp
  // convergent: all take same branch (e.g. all if)
  // divergent: alternating threads take different branches
  const threads = Array.from({ length: 32 }, (_, i) => {
    const takesIf = mode === 'convergent' ? true : i % 2 === 0
    return { i, takesIf }
  })
  const ifCount = threads.filter((t) => t.takesIf).length
  const elseCount = 32 - ifCount

  const cycles = mode === 'convergent' ? 4 : 8
  const efficiency = mode === 'convergent' ? 100 : 50

  return (
    <div className="card padded" style={{ marginTop: 16 }}>
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>Warp Divergence 시각화</div>
          <div className="dim" style={{ fontSize: 13 }}>
            32개 스레드가 하나의 warp. 같은 분기를 타면 병렬 실행, 다른 분기를 타면 순차 실행.
          </div>
        </div>
        <div className="hstack">
          <button className={mode === 'convergent' ? 'primary' : ''} onClick={() => setMode('convergent')}>수렴</button>
          <button className={mode === 'divergent' ? 'primary' : ''} onClick={() => setMode('divergent')}>발산</button>
        </div>
      </div>

      <pre style={{ margin: '0 0 14px' }}>{`if (data[tid] > threshold) {   // Path A — ${mode === 'convergent' ? '전 스레드가 true' : '짝수 스레드만 true'}
  heavy_work_A();
} else {                        // Path B
  heavy_work_B();
}`}</pre>

      <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>WARP · 32 threads</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(32, 1fr)', gap: 2 }}>
        {threads.map((t) => (
          <div
            key={t.i}
            title={`thread ${t.i}`}
            style={{
              aspectRatio: '1 / 1',
              background: t.takesIf ? '#00ffb055' : '#7c5cff55',
              border: `1px solid ${t.takesIf ? '#00ffb0' : '#7c5cff'}`,
              borderRadius: 3,
            }}
          />
        ))}
      </div>
      <div className="hstack" style={{ marginTop: 8, fontSize: 12 }}>
        <span className="chip" style={{ color: '#00ffb0', borderColor: '#00ffb055' }}>Path A · {ifCount}</span>
        <span className="chip" style={{ color: '#7c5cff', borderColor: '#7c5cff55' }}>Path B · {elseCount}</span>
      </div>

      <div className="mono dim" style={{ fontSize: 11, marginTop: 20, marginBottom: 6 }}>실행 타임라인 (시간 →)</div>
      <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr', gap: 8, alignItems: 'center' }}>
        <div className="mono mute" style={{ fontSize: 11 }}>Path A</div>
        <div style={{ display: 'flex', gap: 3 }}>
          {Array.from({ length: cycles / (mode === 'divergent' ? 2 : 1) }, (_, i) => (
            <div key={i} style={{
              flex: 1, height: 22,
              background: '#00ffb033',
              border: '1px solid #00ffb055',
              borderRadius: 4,
            }} />
          ))}
          {mode === 'divergent' && Array.from({ length: 4 }, (_, i) => (
            <div key={`idle-a${i}`} style={{
              flex: 1, height: 22,
              background: '#080808', border: '1px dashed #222', borderRadius: 4,
            }} />
          ))}
        </div>
        <div className="mono mute" style={{ fontSize: 11 }}>Path B</div>
        <div style={{ display: 'flex', gap: 3 }}>
          {mode === 'divergent' && Array.from({ length: 4 }, (_, i) => (
            <div key={`idle-b${i}`} style={{
              flex: 1, height: 22,
              background: '#080808', border: '1px dashed #222', borderRadius: 4,
            }} />
          ))}
          {mode === 'divergent' && Array.from({ length: 4 }, (_, i) => (
            <div key={i} style={{
              flex: 1, height: 22,
              background: '#7c5cff33', border: '1px solid #7c5cff55', borderRadius: 4,
            }} />
          ))}
          {mode === 'convergent' && (
            <div className="mono mute" style={{ fontSize: 11, alignSelf: 'center' }}>(taken by no threads · skipped)</div>
          )}
        </div>
      </div>

      <div className="hstack" style={{ marginTop: 14 }}>
        <span className="chip">clock cycles: {cycles}</span>
        <span className="chip" style={{ color: efficiency > 75 ? 'var(--accent)' : 'var(--warn)' }}>
          병렬 효율: {efficiency}%
        </span>
      </div>
    </div>
  )
}

function CoalescingDemo() {
  const [mode, setMode] = useState<'coalesced' | 'strided'>('coalesced')
  const stride = mode === 'coalesced' ? 1 : 8
  const threads = 16
  const memCells = 128
  const accessedIdx = Array.from({ length: threads }, (_, i) => i * stride)
  const accessed = new Set(accessedIdx)
  // group by 32-byte transaction (4 cells per transaction here for visibility)
  const perTx = 4
  const txIds = new Set<number>()
  accessedIdx.forEach((i) => txIds.add(Math.floor(i / perTx)))
  const txCount = txIds.size

  return (
    <div className="card padded" style={{ marginTop: 16 }}>
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>Memory Coalescing 시각화</div>
          <div className="dim" style={{ fontSize: 13 }}>
            16개 스레드가 HBM을 읽습니다. 연속 주소를 읽으면 트랜잭션 하나로, 흩어지면 여러 번으로.
          </div>
        </div>
        <div className="hstack">
          <button className={mode === 'coalesced' ? 'primary' : ''} onClick={() => setMode('coalesced')}>연속</button>
          <button className={mode === 'strided' ? 'primary' : ''} onClick={() => setMode('strided')}>스트라이드</button>
        </div>
      </div>

      <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>
        HBM · 128 addresses (4 addr/transaction) <span className="mute">· 좁은 화면에선 좌우로 밀어서 볼 수 있어요.</span>
      </div>
      <div className="hscroll-inner">
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${memCells}, minmax(3px, 1fr))`, gap: 1, minWidth: 480 }}>
          {Array.from({ length: memCells }, (_, i) => {
            const isAccessed = accessed.has(i)
            const txId = Math.floor(i / perTx)
            const isInAccessedTx = txIds.has(txId)
            return (
              <div
                key={i}
                style={{
                  aspectRatio: '1 / 2',
                  background: isAccessed ? '#00ffb0' : isInAccessedTx ? '#00ffb022' : '#0a0a0a',
                  border: (i + 1) % perTx === 0 ? '1px solid #1c1c22' : 'none',
                  borderRight: (i + 1) % perTx === 0 ? '2px solid #2a2a33' : 'none',
                }}
              />
            )
          })}
        </div>
      </div>

      <div className="hstack" style={{ marginTop: 14 }}>
        <span className="chip">읽은 스레드: {threads}</span>
        <span className="chip" style={{ color: txCount <= 4 ? 'var(--accent)' : 'var(--danger)' }}>
          HBM 트랜잭션: {txCount}
        </span>
        <span className="chip" style={{ color: txCount <= 4 ? 'var(--accent)' : 'var(--danger)' }}>
          실효 대역폭: {Math.round((threads / (txCount * perTx)) * 100)}%
        </span>
      </div>

      <div className="dim" style={{ fontSize: 12, marginTop: 10 }}>
        연속 접근이면 16 스레드 요청이 <b>4개 트랜잭션</b>에 다 담기지만,
        스트라이드로 흩어지면 <b>{mode === 'strided' ? txCount : 16}개 트랜잭션</b>이 필요해 대역폭이 뚝 떨어집니다.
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
