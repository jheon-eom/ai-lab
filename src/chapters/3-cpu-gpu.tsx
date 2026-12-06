import { LabShortcut } from '../components/LabShortcut'
import { useEffect, useRef, useState } from 'react'
import { AdvancedSection } from '../components/AdvancedSection'
import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterTerms } from '../components/ChapterTerms'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'
import { Term } from '../components/Term'
import { PracticeFigure } from '../viz/PracticeFigures'

export function CpuGpuChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="03 · 하드웨어"
        title="CPU와 GPU: 왜 AI는 GPU를 원하는가"
        lead="CPU는 무엇이든 처리하는 뛰어난 일꾼 몇 명이고, GPU는 단순한 일만 하는 일꾼 수천 명입니다. 신경망 계산은 같은 곱셈과 덧셈을 엄청나게 많이 반복하는 일이라, 일꾼이 많은 쪽이 훨씬 유리합니다."
      />

      <LabShortcut anchor="cpu-gpu-design" label="직접 살펴보기" />

      <LearningObjectives items={[
        'CPU와 GPU의 설계 차이(뛰어난 코어 몇 개 vs 단순한 코어 수천 개)를 한 문장으로 말한다.',
        '어떤 일이 "나눠서 동시에 할 수 있는 일"인지 구분하고, 신경망 계산이 왜 그런 일인지 설명한다.',
        '스펙 표의 코어 수와 FLOPS가 무엇을 뜻하는지 읽고, 그 숫자가 최댓값이라는 점을 안다.',
        '(심화) GPU가 스레드를 32개씩 묶어 실행하는 방식과, 그 때문에 느려지는 두 가지 경우를 안다.',
      ]} />

      <ChapterTerms ids={['core', 'parallel-processing', 'flops', 'bandwidth', 'mac']} />

      <section id="cpu-gpu-design" className="section">
        <h2>일꾼 몇 명 vs 일꾼 수천 명</h2>
        <p>
          앞 장 끝에서 GPU에는 곱셈-누산 회로가 아주 많이 들어 있다고 했습니다. 왜 그렇게 많이 둘까요?
          먼저 용어 하나를 짚겠습니다. 덧셈 회로·곱셈 회로 같은 계산 회로를 모아 명령을 실제로 실행하는 장치 하나를{' '}
          <Term id="core">코어</Term>라고 부릅니다. CPU와 GPU는 둘 다 코어의 묶음이고, 다른 점은{' '}
          <b>어떤 코어를 몇 개 넣었느냐</b>입니다.
        </p>
        <div className="grid-2">
          <div className="card">
            <div className="chip" style={{ marginBottom: 8 }}>CPU · 뛰어난 코어 몇 개</div>
            <div className="dim" style={{ fontSize: 13 }}>
              코어가 10개 안팎입니다. 하나하나가 빠르고, 조건에 따라 다음에 할 일이 계속 달라지는 복잡한 작업을 잘 처리합니다.
              운영체제나 웹 브라우저처럼 이것저것 판단할 것이 많은 프로그램이 여기에 맞습니다.
            </div>
          </div>
          <div className="card">
            <div className="chip" style={{ marginBottom: 8 }}>GPU · 단순한 코어 수천 개</div>
            <div className="dim" style={{ fontSize: 13 }}>
              코어가 수천에서 수만 개입니다. 하나하나는 단순하지만, 같은 계산을 한꺼번에 처리합니다.
              원래는 화면의 픽셀 수백만 개의 색을 동시에 계산하려고 만든 장치입니다(Graphics Processing Unit).
            </div>
          </div>
        </div>
        <p style={{ marginTop: 14 }}>
          어려운 문제 하나는 전문가 한 명이 푸는 것이 빠릅니다. 쉬운 곱셈 문제 1만 개는 1만 명이 하나씩 나눠 푸는 것이 빠릅니다.
          CPU는 앞의 경우에, GPU는 뒤의 경우에 맞춰 만든 장치입니다.
        </p>
      </section>

      <section id="cpu-gpu-parallel" className="section">
        <h2>같은 일을 하는 두 방식</h2>
        <p>
          아래 시뮬레이션은 가로세로 4칸, 모두 16개의 픽셀에 같은 계산을 적용합니다.
          CPU는 한 박자(<Term id="clock">클럭</Term>이 한 번 똑딱이는 시간)에 한 칸씩 순서대로, GPU는 한 박자에
          16칸을 한꺼번에 처리합니다. 이렇게 여러 계산을 동시에 하는 것을{' '}
          <Term id="parallel-processing">병렬 처리</Term>라고 합니다.
        </p>
        <div className="callout">
          <b>먼저 예측해 보세요.</b> 16픽셀을 모두 끝내는 데 CPU는 몇 박자, GPU는 몇 박자가 걸릴까요?
          답을 정한 뒤 시작을 눌러 확인해 보세요.
        </div>
        <ParallelismDemo />
      </section>

      <section id="cpu-gpu-why-nn" className="section">
        <h2>신경망은 왜 GPU에 맞는가</h2>
        <p>
          일을 나눠서 동시에 하려면 조건이 하나 있습니다. <b>각 조각이 다른 조각의 결과를 기다리지 않아야 합니다.</b>
          위 시뮬레이션의 픽셀이 그렇습니다. 3번 칸의 색을 계산하는 데 2번 칸의 결과가 필요하지 않습니다.
        </p>
        <p>
          신경망 계산도 같은 종류의 일입니다. 뒤에서 자세히 보겠지만, LLM이 답을 만들 때 하는 일의 대부분은
          <b> 숫자 두 개를 곱해서 더하는 계산</b>(<Term id="mac">곱셈-누산</Term>)을 수십억 번 반복하는 것입니다. 곱셈 하나하나는 다른 곱셈의 결과를 기다리지 않습니다.
          그래서 코어가 많을수록 그만큼 한꺼번에 처리할 수 있습니다.
        </p>
        <p>
          반대로 "앞 단계의 결과를 봐야 다음에 무엇을 할지 정해지는" 일은 나눌 수 없습니다. 이런 일은 코어가 아무리 많아도 빨라지지 않고,
          코어 하나가 빠른 CPU가 유리합니다. 그래서 실제 컴퓨터는 둘을 함께 씁니다.
          CPU가 전체 진행을 맡고, 양이 많은 반복 계산만 GPU에 넘깁니다.
        </p>
        <PracticeFigure id="parallel-dependency" />
      </section>

      <section id="cpu-gpu-numbers" className="section">
        <h2>숫자로 보면 (대략)</h2>
        <p>
          계산 장치의 성능은 흔히 <Term id="flops">FLOPS</Term>로 나타냅니다. 1초에 할 수 있는 소수 계산(곱셈이나 덧셈)의 횟수입니다.
          앞에 붙는 G는 10억, T는 1조입니다. 1,000 GFLOPS는 초당 1조 번, 989 TFLOPS는 초당 989조 번입니다.
        </p>
        <div className="grid-2">
          <Chip
            title="Apple M4 Pro (CPU · 2024)"
            rows={[
              ['코어 수', '12 또는 14 (성능 코어 + 효율 코어)'],
              ['초당 계산 횟수', '~1,000 GFLOPS (약 1조 번)'],
              ['메모리 대역폭', '273 GB/s (CPU·GPU가 함께 쓰는 칩 전체 값)'],
              ['잘하는 일', '조건에 따라 갈라지는 복잡한 일, 빠른 응답'],
            ]}
          />
          <Chip
            title="NVIDIA H100 SXM (GPU · 2022)"
            rows={[
              ['코어 수', '16,896'],
              ['초당 계산 횟수', '~989 TFLOPS (약 989조 번)'],
              ['메모리 대역폭', '3.35 TB/s (= 3,350 GB/s)'],
              ['잘하는 일', '같은 계산의 초대량 동시 처리'],
            ]}
          />
        </div>
        <div className="callout warn">
          <b>표의 숫자는 제조사가 밝힌 최댓값입니다.</b> 가장 잘 맞는 작업(크기가 큰 행렬 곱)을 이상적인 조건에서 돌릴 때의 값이고,
          실제 작업에서는 이보다 낮게 나옵니다. 게다가 CPU 쪽은 32비트 소수, GPU 쪽은 16비트 소수로 계산할 때의 값이라 조건부터 다릅니다. "약 1,000배 차이"는 <b>상한끼리의 비교</b>로 받아들이세요.
          GPU 쪽 숫자는 일반 코어가 아니라 AI 계산 전용 회로(텐서 코어)를 기준으로 한 값이고, 이 회로는 행렬 곱 장에서 다룹니다.
        </div>
        <p className="dim" style={{ fontSize: 13 }}>
          GPU의 "코어"는 CPU 코어처럼 독립된 프로세서가 아니라 <b>연산기 한 줄</b>에 가까워, 코어 개수를 1:1로 비교할 수는 없습니다.
          두 칩 모두 뒤 세대가 나와 있지만 숫자만 커질 뿐, "강한 코어 소수 대 단순한 연산기 다수"라는 대비는 그대로입니다.
        </p>
        <p>
          표에서 하나 더 볼 숫자는 <Term id="bandwidth">메모리 대역폭</Term>, 곧 1초에 메모리에서 가져올 수 있는
          데이터의 양입니다. <b>계산 속도는 약 1,000배 차이인데, 숫자를 가져오는 속도는 약 12배 차이</b>입니다(이것도
          둘 다 최댓값입니다). 계산 회로가 아무리 많아도 계산할 숫자가 제때 도착하지 않으면 회로는 기다려야 합니다.
          LLM이 답을 만들 때는 이 가져오는 속도가 더 자주 전체 속도를 정하는데, 그 이야기는 다음 장{' '}
          <a href="#memory">메모리 계층</a>에서 이어집니다.
        </p>
      </section>

      <AdvancedSection
        id="cpu-gpu-simt"
        title="GPU 안쪽: 스레드 32개가 한 명령을 함께 실행한다 (SIMT)"
        summary="GPU가 수만 개의 계산을 실제로 어떻게 묶어 돌리는지, 그리고 그 방식 때문에 느려지는 두 가지 경우."
        prereq="GPU용 코드를 직접 다룰 때 필요한 내용입니다. 메모리 계층 장을 보고 오면 대역폭 이야기가 잘 읽힙니다."
      >
        <section className="section">
          <p>
            GPU의 실행 모델은 <b>SIMT</b>(Single Instruction, Multiple Threads)입니다. 스레드는 실행 흐름 하나를 가리키는 말입니다.
            하나의 명령(예: <span className="mono">a = b + c</span>)이 내려지면, <b>스레드 32개의 묶음(NVIDIA는 warp라고 부릅니다)</b>이
            각자 다른 데이터로 그 명령을 동시에 실행합니다.
            행렬 곱은 <b>같은 명령을 다른 데이터에</b> 적용하는 대표적인 일이라 이 방식과 잘 맞습니다.
          </p>
          <div className="callout warn">
            <b>SIMT가 못 견디는 두 가지</b>
            <ul style={{ margin: '8px 0 0', paddingLeft: 18, lineHeight: 1.8 }}>
              <li><b>분기 갈림 (branch divergence)</b>: 같은 warp 안의 스레드들이 서로 다른 <span className="mono">if</span> 분기를 타면,
                GPU는 분기를 <b>하나씩 차례로</b> 실행합니다. 32개 스레드가 모두 다른 길을 타면 사실상 병렬성이 사라집니다.
                그래서 GPU에서 도는 함수(커널)는 데이터에 따라 갈라지는 분기를 최대한 피하도록 짭니다.</li>
              <li><b>메모리 접근 묶기 (memory coalescing)</b>: 같은 warp의 스레드들이 <b>연속된 메모리 주소</b>를 읽으면
                GPU 메모리(<Term id="hbm">HBM</Term>)에 보내는 요청이 적은 수의 읽기 묶음(트랜잭션)으로 합쳐져 대역폭을 온전히 씁니다.
                반대로 흩어진 주소를 읽으면 스레드마다 요청이 따로 나가, 같은 양의 데이터를 얻으려고 훨씬 많은 바이트를 옮기게 됩니다.
                LLM용 커널이 데이터를 메모리에 어떤 순서로 놓는지에 예민한 이유입니다.</li>
            </ul>
          </div>
          <WarpDivergenceDemo />
          <CoalescingDemo />
        </section>
        <section className="section">
          <h3>스펙 표를 더 정확히 읽기</h3>
          <p>
            H100의 코어 16,896개는 <b>SM(Streaming Multiprocessor)</b>이라는 단위 132개에 나뉘어 들어 있습니다.
            위 표의 ~989 TFLOPS는 fp16 정밀도, 텐서 코어, 0이 거의 없는 행렬(dense) 기준입니다.
            같은 "TFLOPS"라도 <b>dense vs sparse</b>(절반이 0인 2:4 sparse 행렬이면 ~1,979), <b>fp16 vs fp8/fp4</b>,
            <b> 텐서 코어 vs 일반 CUDA 코어</b>에 따라 크게 달라집니다.
            실제 커널이 이 값에 가까이 가는 것은 잘 조율된 대형 행렬 곱 정도이고, attention · norm · 작은 배치의 decode에서는 훨씬 낮게 나옵니다.
          </p>
        </section>
      </AdvancedSection>

      <Quiz
        chapterId="cpu-gpu"
        questions={[
          {
            q: '"CPU와 GPU"의 설계 차이로 가장 알맞은 것은?',
            options: [
              'CPU는 병렬, GPU는 순차 처리',
              'CPU는 뛰어난 코어 몇 개로 복잡한 분기를, GPU는 단순한 코어 수천 개로 같은 계산의 반복을 잘 처리',
              '둘 다 같은 구조',
              'GPU는 정수만, CPU는 실수만 처리',
            ],
            answer: 1,
            explain: 'CPU는 강력한 코어 몇 개(복잡한 일, 빠른 응답에 강함), GPU는 단순한 코어 수천~수만 개(같은 계산의 동시 처리에 강함)입니다. 신경망은 후자에 맞습니다.',
            review: { label: '일꾼 몇 명 vs 일꾼 수천 명', href: 'cpu-gpu-design' },
          },
          {
            q: '다음 중 GPU로 나눠 처리하기에 가장 알맞은 일은?',
            options: [
              '앞 단계의 결과를 봐야 다음 단계가 정해지는 일',
              '서로 결과를 기다릴 필요가 없는 같은 계산을 수백만 번 하는 일',
              '딱 한 번만 하면 되는 아주 복잡한 판단',
              '사용자의 입력을 기다리는 일',
            ],
            answer: 1,
            explain: '나눠서 동시에 하려면 각 조각이 다른 조각의 결과를 기다리지 않아야 합니다. 신경망의 곱셈·덧셈이 그런 일입니다.',
            review: { label: '신경망은 왜 GPU에 맞는가', href: 'cpu-gpu-why-nn' },
          },
          {
            q: 'H100의 "약 989 TFLOPS"라는 숫자는 어떻게 받아들여야 하는가?',
            options: [
              '어떤 작업에서든 항상 나오는 속도',
              '가장 잘 맞는 작업을 이상적인 조건에서 돌릴 때의 최댓값이고, 실제 작업에서는 더 낮다',
              'CPU보다 느리다는 뜻',
              '메모리 용량을 나타내는 숫자',
            ],
            answer: 1,
            explain: 'FLOPS는 초당 계산 횟수이고, 스펙 표의 값은 제조사가 밝힌 최댓값입니다. "약 1,000배"는 상한끼리의 비교입니다.',
            review: { label: '숫자로 보면 (대략)', href: 'cpu-gpu-numbers' },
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

  const N = 16

  // Stop once the slower side (CPU) has finished, so the beat count stays on the answer.
  const finished = tick >= N
  const active = running && !finished

  useEffect(() => {
    if (!active) return
    timer.current = window.setInterval(() => setTick((t) => Math.min(t + 1, N)), 200)
    return () => {
      if (timer.current) window.clearInterval(timer.current)
    }
  }, [active])

  const cpuDone = Math.min(tick, N)
  const gpuDone = tick > 0 ? N : 0

  const toggle = () => {
    if (finished) {
      setTick(0)
      setRunning(true)
    } else {
      setRunning(!active)
    }
  }
  const reset = () => {
    setRunning(false)
    setTick(0)
  }

  return (
    <div className="card padded">
      <div className="hstack">
        <button className={active ? '' : 'primary'} onClick={toggle}>
          {active ? '⏸ 멈춤' : finished ? '▶ 다시 실행' : tick > 0 ? '▶ 계속' : '▶ 시작'}
        </button>
        <button onClick={reset}>처음으로</button>
        <span className="chip">박자 {tick}</span>
      </div>

      <div className="grid-2" style={{ marginTop: 20 }}>
        <Grid label={`CPU · ${cpuDone}/${N} 완료`} done={cpuDone} n={N} accent="#f2af55" />
        <Grid label={`GPU · ${gpuDone}/${N} 완료`} done={gpuDone} n={N} accent="#00ffb0" />
      </div>

      <div aria-live="polite" style={{ fontSize: 14, marginTop: 12 }}>
        {finished ? (
          <b>끝: CPU는 {N}박자, GPU는 1박자가 걸렸습니다.</b>
        ) : null}
      </div>
      <div className="dim" style={{ fontSize: 13, marginTop: 8 }}>
        CPU는 한 박자에 1픽셀씩 차례로, GPU는 첫 박자에 16픽셀을 한꺼번에 처리합니다. 실제 GPU는 이것을{' '}
        <b>수만 개 코어</b>로 늘린 것입니다.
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
          <div style={{ fontSize: 15, fontWeight: 600 }}>분기 갈림 보기</div>
          <div className="dim" style={{ fontSize: 13 }}>
            스레드 32개가 warp 하나입니다. 모두 같은 길(분기)로 가면 함께 실행하고, 길이 갈리면 한 길씩 차례로 실행합니다.
          </div>
        </div>
        <div className="hstack">
          <button className={mode === 'convergent' ? 'primary' : ''} onClick={() => setMode('convergent')}>모두 같은 길</button>
          <button className={mode === 'divergent' ? 'primary' : ''} onClick={() => setMode('divergent')}>길이 갈림</button>
        </div>
      </div>

      <pre style={{ margin: '0 0 14px' }}>{`if (data[tid] > threshold) {   // 길 A — ${mode === 'convergent' ? '모든 스레드가 참' : '짝수 번 스레드만 참'}
  heavy_work_A();
} else {                        // 길 B
  heavy_work_B();
}`}</pre>

      <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>warp · 스레드 32개</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(32, 1fr)', gap: 2 }}>
        {threads.map((t) => (
          <div
            key={t.i}
            title={`스레드 ${t.i}`}
            style={{
              aspectRatio: '1 / 1',
              background: t.takesIf ? '#00ffb055' : '#b8b2fc55',
              border: `1px solid ${t.takesIf ? '#00ffb0' : '#b8b2fc'}`,
              borderRadius: 3,
            }}
          />
        ))}
      </div>
      <div className="hstack" style={{ marginTop: 8, fontSize: 12 }}>
        <span className="chip" style={{ color: '#00ffb0', borderColor: '#00ffb055' }}>길 A · {ifCount}개</span>
        <span className="chip" style={{ color: '#b8b2fc', borderColor: '#b8b2fc55' }}>길 B · {elseCount}개</span>
      </div>

      <div className="mono dim" style={{ fontSize: 11, marginTop: 20, marginBottom: 6 }}>실행 타임라인 (시간 →)</div>
      <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr', gap: 8, alignItems: 'center' }}>
        <div className="mono mute" style={{ fontSize: 11 }}>길 A</div>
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
              background: '#040907', border: '1px dashed #2b3a45', borderRadius: 4,
            }} />
          ))}
        </div>
        <div className="mono mute" style={{ fontSize: 11 }}>길 B</div>
        <div style={{ display: 'flex', gap: 3 }}>
          {mode === 'divergent' && Array.from({ length: 4 }, (_, i) => (
            <div key={`idle-b${i}`} style={{
              flex: 1, height: 22,
              background: '#040907', border: '1px dashed #2b3a45', borderRadius: 4,
            }} />
          ))}
          {mode === 'divergent' && Array.from({ length: 4 }, (_, i) => (
            <div key={i} style={{
              flex: 1, height: 22,
              background: '#b8b2fc33', border: '1px solid #b8b2fc55', borderRadius: 4,
            }} />
          ))}
          {mode === 'convergent' && (
            <div className="mono mute" style={{ fontSize: 11, alignSelf: 'center' }}>(이 길로 가는 스레드가 없어 건너뜀)</div>
          )}
        </div>
      </div>

      <div className="hstack" style={{ marginTop: 14 }}>
        <span className="chip">걸린 박자: {cycles}</span>
        <span className="chip" style={{ color: efficiency > 75 ? 'var(--accent)' : 'var(--warn)' }}>
          병렬 효율: {efficiency}%
        </span>
      </div>
    </div>
  )
}

function CoalescingDemo() {
  const [mode, setMode] = useState<'coalesced' | 'strided'>('coalesced')
  // warp 하나 = 32 스레드. 연속이면 주소 0..31, 스트라이드면 4칸 간격으로 0..124
  const stride = mode === 'coalesced' ? 1 : 4
  const threads = 32
  const memCells = 128
  const accessedIdx = Array.from({ length: threads }, (_, i) => i * stride)
  const accessed = new Set(accessedIdx)
  // 그림에서는 주소 4칸을 트랜잭션 하나로 묶어 보여 준다 (실제 묶음 크기는 더 크다)
  const perTx = 4
  const txIds = new Set<number>()
  accessedIdx.forEach((i) => txIds.add(Math.floor(i / perTx)))
  const txCount = txIds.size
  const minTx = threads / perTx
  const coalescedOk = txCount <= minTx

  return (
    <div className="card padded" style={{ marginTop: 16 }}>
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>메모리 접근 묶기 보기</div>
          <div className="dim" style={{ fontSize: 13 }}>
            warp 하나(스레드 32개)가 GPU 메모리를 읽습니다. 이어진 주소를 읽으면 읽기 묶음(트랜잭션)이 가장 적게 나가고, 흩어진 주소를 읽으면 스레드 수만큼 늘어납니다.
          </div>
        </div>
        <div className="hstack">
          <button className={mode === 'coalesced' ? 'primary' : ''} onClick={() => setMode('coalesced')}>이어진 주소</button>
          <button className={mode === 'strided' ? 'primary' : ''} onClick={() => setMode('strided')}>띄엄띄엄 (스트라이드)</button>
        </div>
      </div>

      <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>
        GPU 메모리 · 주소 128칸 (그림에서는 주소 4칸 = 읽기 묶음 1개) <span className="mute">· 좁은 화면에선 좌우로 밀어서 볼 수 있어요.</span>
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
                  background: isAccessed ? '#00ffb0' : isInAccessedTx ? '#00ffb022' : '#13202a',
                  border: (i + 1) % perTx === 0 ? '1px solid #1b2429' : 'none',
                  borderRight: (i + 1) % perTx === 0 ? '2px solid #1a4434' : 'none',
                }}
              />
            )
          })}
        </div>
      </div>

      <div className="hstack" style={{ marginTop: 14 }}>
        <span className="chip">읽은 스레드: {threads}개</span>
        <span className="chip" style={{ color: coalescedOk ? 'var(--accent)' : 'var(--danger)' }}>
          읽기 묶음: {txCount}개
        </span>
        <span className="chip" style={{ color: coalescedOk ? 'var(--accent)' : 'var(--danger)' }}>
          실효 대역폭: {Math.round((threads / (txCount * perTx)) * 100)}%
        </span>
      </div>

      <div className="dim" style={{ fontSize: 12, marginTop: 10 }}>
        이어진 주소를 읽으면 스레드 {threads}개의 요청이 <b>읽기 묶음 {minTx}개</b>에 다 담기지만,
        띄엄띄엄 흩어지면 <b>읽기 묶음 {threads}개</b>가 필요합니다. 가져온 주소 4칸 중 1칸만 쓰이므로 실효 대역폭이 25%로 떨어집니다.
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
          background: '#040907',
          border: '1px solid var(--border)',
          borderRadius: 10,
        }}
      >
        {Array.from({ length: n }, (_, i) => (
          <div
            key={i}
            style={{
              aspectRatio: '1 / 1',
              background: i < done ? accent : '#040907',
              borderRadius: 4,
              transition: 'background 200ms ease',
            }}
          />
        ))}
      </div>
    </div>
  )
}
