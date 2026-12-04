import { LabShortcut } from '../components/LabShortcut'
import { useMemo, useState } from 'react'
import { AdvancedSection } from '../components/AdvancedSection'
import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterTerms } from '../components/ChapterTerms'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'
import { Term } from '../components/Term'

export function MatMulChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="05 · 하드웨어"
        title="행렬 곱: MAC(곱하고 더하기)의 산업화"
        lead="LLM이 하는 계산의 대부분은 결국 '숫자 곱하고 더하기'입니다. 이 챕터에서는 손으로 2×2 곱셈부터 해보고, 왜 GPU에는 이 계산 전용 회로가 따로 붙어있는지까지 봅니다."
      />

      <LabShortcut anchor="matmul-hand" label="직접 살펴보기" />

      <LearningObjectives items={[
        '행렬 곱의 정의 C[i,j] = Σ A[i,k]·B[k,j]를 한 셀 단위로 손으로 따라가며 확인한다.',
        '이 정의가 하드웨어의 기본 연산 MAC(Multiply-Accumulate)와 어떻게 대응되는지 안다.',
        '왜 GPU에 별도의 텐서 코어(Tensor Core)가 붙어 있는지 한 문장으로 설명한다.',
        '(심화) 큰 행렬을 여러 SM이 어떻게 타일 단위로 나눠 처리하는지 감각을 얻는다.',
      ]} />

      <ChapterTerms ids={['matrix', 'dot-product', 'tensor', 'bandwidth']} />

      <section id="matmul-hand" className="section">
        <h2>1) 손으로 해보는 2×2 행렬 곱</h2>
        <p>
          두 행렬 A, B의 곱 <b>C = A × B</b>에서 결과 셀 <span className="mono">C[i,j]</span>는
          <b> "A의 i번째 행"과 "B의 j번째 열"의 점곱</b>입니다. 아래에서 결과 셀 하나를 눌러 어떤 값들이
          곱해져 더해졌는지 확인해 보세요.
        </p>
        <div className="callout">
          <b>먼저 예측해 보세요.</b> A = [[1,2],[3,4]], B = [[5,6],[7,8]]일 때 C[1][0]은 얼마일까요?
          A의 1행 [3, 4]와 B의 0열 [5, 7]을 짝지어 곱하고 더한 뒤, 아래에서 C의 왼쪽 아래 칸을 눌러 확인해 보세요.
        </div>
        <MatMulDemo />
      </section>

      <section id="matmul-mac" className="section">
        <h2>2) MAC: Multiply-Accumulate</h2>
        <p>
          한 셀 <span className="mono">C[i,j]</span>는 <span className="mono">Σ A[i,k] · B[k,j]</span>입니다.
          이 <b>곱하고 → 누적</b> 한 쌍이 하드웨어의 기본 오퍼레이션 <b>MAC</b>입니다.
          곱셈 결과를 따로 꺼내 다시 더하는 대신, <b>곱셈기 안의 덧셈 단계에 누적값을 함께 넣어</b> 한 번에 끝내는 회로입니다.
          중간 결과를 옮기는 단계가 사라지고 반올림도 한 번만 하면 되어, 따로 하는 것보다 빠르고 정확해요.
        </p>
        <pre>{`# 한 셀 계산
acc = 0
for k in range(K):
    acc += A[i,k] * B[k,j]   # ← 이 한 줄이 하드웨어의 MAC
C[i,j] = acc`}</pre>
      </section>

      <section id="matmul-why-tensor-core" className="section">
        <h2>3) 왜 GPU에 텐서 코어가 따로 있나</h2>
        <p>
          CPU는 한 클럭에 몇 개의 MAC을 할 수 있지만, LLM은 <b>수십억 개의 MAC</b>을 매 토큰마다 요구합니다.
          그래서 NVIDIA는 GPU 안에 <b>Tensor Core</b>라는 전용 회로를 넣었어요 — 스칼라 곱셈 하나가 아니라
          <b> 작은 행렬 타일끼리의 곱셈</b>을 <b>한 명령</b>으로 처리합니다. "MAC을 대량으로 몰아 하기"가 이 회로의 존재 이유예요.
        </p>
        <div className="grid-2">
          <div className="card">
            <div className="mono dim" style={{ fontSize: 11 }}>CPU FMA (scalar)</div>
            <div style={{ fontSize: 18, fontWeight: 600 }}>2 FLOP/cycle</div>
            <div className="dim" style={{ fontSize: 13 }}>
              MAC 한 번 = 곱셈 1 + 덧셈 1 = 2 <Term id="flops">FLOP</Term>(실수 연산 2번). CPU에서는 이 명령을 FMA라고 부릅니다.
              SIMD 확장(AVX-512 등)으로 여러 개를 한꺼번에 하면 코어당 16~64 FLOP/cycle까지 나옵니다.
            </div>
          </div>
          <div className="card">
            <div className="mono dim" style={{ fontSize: 11 }}>Tensor Core (SM 1개 = GPU의 연산 블록 하나)</div>
            <div style={{ fontSize: 18, fontWeight: 600, color: 'var(--accent)' }}>~7.5 TFLOPS / SM</div>
            <div className="dim" style={{ fontSize: 13 }}>
              H100 전체의 fp16 peak <b>989.5 TFLOPS(dense)</b>를 SM 132개로 나눈 값입니다.
              GPU 클럭을 1~2 GHz대로 보면 SM 하나가 한 사이클에 <b>수천 FLOP</b>을 처리한다는 뜻으로, CPU 코어의 16~64와 자릿수가 다릅니다.
            </div>
          </div>
        </div>
        <div className="callout">
          오늘날 "GPU가 AI에 좋다"의 뾰족한 이유 가운데 하나가 이 <b>텐서 코어</b>입니다.
          실리콘의 상당한 면적이 이 대량 MAC 회로에 배정되어 있어요. 텐서 코어가 없던 시절에도 GPU는
          대규모 병렬(3장)과 넓은 메모리 대역폭(4장) 덕분에 신경망에 쓰였고, 텐서 코어는 그 위에 얹은 행렬 곱 전용 가속입니다.
        </div>
      </section>

      <Quiz
        chapterId="matmul"
        questions={[
          {
            q: 'A = [[1,2],[3,4]], B = [[5,6],[7,8]] 일 때, C = A × B의 C[0][1] 값은?',
            options: ['17', '19', '22', '26'],
            answer: 2,
            explain: 'C[0][1] = 1·6 + 2·8 = 6 + 16 = 22. "A의 0행" × "B의 1열"을 점곱한 결과예요.',
            review: { label: '2×2 손 계산', href: 'matmul-hand' },
          },
          {
            q: 'MAC(Multiply-Accumulate) 회로가 "곱셈 따로, 덧셈 따로" 하는 것보다 유리한 이유는?',
            options: [
              '곱셈을 덧셈으로 바꿔 곱셈기 자체가 필요 없어지기 때문',
              '곱셈과 누적 덧셈을 한 회로·한 명령으로 묶어 처리하기 때문',
              '결과를 메모리에 쓰지 않아 메모리 대역폭이 필요 없기 때문',
              '정수 대신 실수만 다루도록 회로를 단순하게 줄였기 때문',
            ],
            answer: 1,
            explain: '곱셈기 안의 덧셈 단계에 누적값을 함께 넣으면, 중간 결과를 꺼내 다시 더하는 단계가 사라지고 반올림도 한 번만 합니다. 행렬 곱은 이 "곱하고 누적"의 반복이라 이 묶음이 곧 처리량이 됩니다.',
            review: { label: 'MAC 정의', href: 'matmul-mac' },
          },
          {
            q: 'GPU가 CPU보다 행렬 곱을 훨씬 많이 처리할 수 있는 이유로 가장 알맞은 것은?',
            options: [
              '코어 하나하나의 클럭 속도가 CPU보다 훨씬 높기 때문',
              '타일 단위 행렬 곱 전용 회로(Tensor Core)를 대량으로 갖췄기 때문',
              '분기 예측이 CPU보다 정교해 명령을 더 빨리 넘기기 때문',
              '곱셈 결과를 캐시에 저장해 두고 다시 계산하지 않기 때문',
            ],
            answer: 1,
            explain: 'GPU의 클럭은 오히려 CPU보다 낮고, 복잡한 분기 처리는 CPU가 더 잘합니다. 이점은 "대량의 MAC 회로"를 한 다이에 몰아넣어 같은 연산을 한꺼번에 하는 데서 옵니다.',
            review: { label: '텐서 코어', href: 'matmul-why-tensor-core' },
          },
        ]}
      />

      <AdvancedSection
        title="Tensor Core 내부: MMA / WGMMA · 세대별 타일 shape"
        summary="Tensor Core가 한 번에 처리하는 '작은 행렬 타일'의 크기와 세대별 차이."
        prereq="위 3개 절과 확인 문제를 먼저 통과한 뒤 오면 좋습니다."
      >
        <section className="section">
          <p>
            Tensor Core는 <b>MMA(Matrix-Multiply-Accumulate)</b>라는 명령으로 작은 행렬 곱을 한 방에 처리합니다.
            예를 들어 Ampere의 <span className="mono">mma.m16n8k16</span>은 fp16 16×8×16 타일을,
            Hopper의 <b>WGMMA</b>는 warp-group 단위로 훨씬 큰 타일(예: 64×N×16, N은 최대 256)까지 처리합니다.
            지원되는 정확한 타일 shape는 세대(Volta/Ampere/Hopper/Blackwell)와 정밀도(fp16, bf16, fp8, int8, fp4 …)마다 다르니
            숫자보다는 <b>"작은 행렬 타일 곱셈을 한 명령에 몰아 처리한다"</b>는 아이디어를 기억하면 됩니다.
          </p>
        </section>
      </AdvancedSection>

      <AdvancedSection
        title="실제 LLM 행렬은 이렇게 크다 — 그리고 타일링"
        summary="4096×14336 같은 행렬을 여러 SM이 타일로 나눠 병렬 처리하는 방식."
        prereq="메모리 계층 · Tensor Core 상세를 본 뒤 오면 각 숫자의 의미가 보입니다."
      >
        <section className="section">
          <p>
            Llama 3 8B의 FFN 확대 행렬 W 하나만 해도 <b>4096 × 14336</b>입니다. 여기에 토큰 4,096개 분량의 입력 A[4096 × 4096]
            (토큰 수 × 벡터 길이)을 곱하면 출력 C는 [토큰 4096 × 14336]이 됩니다. GPU는 이 출력을 통째로 계산하지 않고,
            <b>작은 타일</b>로 쪼개서 각 SM(streaming multiprocessor)이 하나씩 맡습니다. 각 SM 안에서 텐서 코어가
            그 타일을 다시 잘라서 MMA 명령으로 처리해요.
          </p>
          <TilingDemo />
        </section>
      </AdvancedSection>
    </>
  )
}

function TilingDemo() {
  const [tileM, setTileM] = useState(128)
  const [tileN, setTileN] = useState(128)
  const M = 4096
  const N = 14336
  const K = 4096

  const tilesRow = Math.ceil(M / tileM)
  const tilesCol = Math.ceil(N / tileN)
  const totalTiles = tilesRow * tilesCol
  const flopsPerTile = 2 * tileM * tileN * K // multiply-accumulate

  // preview grid dimensions (we draw a scaled-down view of the tile grid)
  const previewCols = Math.min(tilesCol, 56)
  const previewRows = Math.min(tilesRow, 32)

  return (
    <div className="card padded">
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>Tile 크기를 바꿔 보세요</div>
          <div className="dim" style={{ fontSize: 13 }}>
            출력 C[{M} × {N}]을 tile[{tileM} × {tileN}]로 나누면 각 SM이 한 타일씩 병렬 처리합니다.
          </div>
        </div>
        <div className="hstack">
          {[64, 128, 256].map((s) => (
            <button
              key={s}
              className={tileM === s ? 'primary' : ''}
              onClick={() => { setTileM(s); setTileN(s) }}
            >
              {s}×{s}
            </button>
          ))}
        </div>
      </div>

      <div className="grid-2">
        <div>
          <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>
            Output C · tile grid{previewRows * previewCols < totalTiles ? ` (전체 ${tilesRow}×${tilesCol} 중 ${previewRows}×${previewCols}칸만 표시)` : ''}
          </div>
          <div style={{ position: 'relative', width: '100%', aspectRatio: `${N / M}`, background: '#040907', border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${previewCols}, 1fr)`,
              gridTemplateRows: `repeat(${previewRows}, 1fr)`,
              width: '100%', height: '100%',
              gap: 1,
              padding: 1,
            }}>
              {Array.from({ length: previewRows * previewCols }, (_, i) => {
                const r = Math.floor(i / previewCols)
                const c = i % previewCols
                const hue = ((r * 7 + c * 11) % 360)
                return (
                  <div
                    key={i}
                    style={{
                      background: `hsla(${hue}, 60%, 45%, 0.55)`,
                      border: '1px solid rgba(10,18,23,0.06)',
                    }}
                  />
                )
              })}
            </div>
          </div>
        </div>

        <div>
          <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>계산 예산 (개략)</div>
          <div className="kv">
            <div>출력 C (토큰 수 M × 폭 N)</div><b className="mono">{M.toLocaleString()} × {N.toLocaleString()}</b>
            <div>안쪽 차원 K (벡터 길이)</div><b className="mono">{K.toLocaleString()}</b>
            <div>Tile M × N</div><b className="mono">{tileM} × {tileN}</b>
            <div>Tile 수</div><b className="mono">{totalTiles.toLocaleString()}</b>
            <div>Tile 하나의 FLOPs (2 · 타일 M · 타일 N · K)</div><b className="mono">{(flopsPerTile / 1e9).toFixed(2)} G</b>
            <div>H100 SM 수</div><b className="mono">132</b>
            <div>SM당 처리 회차</div><b className="mono">~{Math.ceil(totalTiles / 132)}회</b>
          </div>
          <div className="dim" style={{ fontSize: 12, marginTop: 12 }}>
            타일이 <b>너무 작으면</b> 스케줄링 오버헤드가 커지고 텐서 코어가 놀아요.
            <b>너무 크면</b> SM 레지스터/공유메모리를 넘어 스필이 나거나 병렬성이 부족해집니다.
            그래서 커널마다 최적 타일 shape가 다르고, CUTLASS 같은 라이브러리가 여러 shape의 커널을 갖춰 두고 골라 씁니다.
          </div>
        </div>
      </div>

      <div className="mono dim" style={{ fontSize: 11, marginTop: 22, marginBottom: 6 }}>SM 스케줄 (132 SM 병렬)</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(44, 1fr)', gap: 2 }}>
        {Array.from({ length: 132 }, (_, i) => {
          const load = Math.min(1, totalTiles / (132 * Math.ceil(totalTiles / 132)))
          const isBusy = i < Math.min(132, totalTiles)
          return (
            <div
              key={i}
              title={`SM ${i}`}
              style={{
                aspectRatio: '1 / 1',
                background: isBusy ? `rgba(76,219,229,${0.3 + load * 0.7})` : '#13202a',
                border: '1px solid var(--border)',
                borderRadius: 2,
              }}
            />
          )
        })}
      </div>
      <div className="dim" style={{ fontSize: 12, marginTop: 8 }}>
        각 정사각형이 SM 하나. 타일 수가 SM 수보다 많으면 라운드 로빈으로 여러 회차 실행합니다.
      </div>
    </div>
  )
}

function MatMulDemo() {
  const [A, setA] = useState<number[][]>([
    [1, 2],
    [3, 4],
  ])
  const [B, setB] = useState<number[][]>([
    [5, 6],
    [7, 8],
  ])
  const [i, setI] = useState(0)
  const [j, setJ] = useState(0)

  const C = useMemo(() => {
    const c = [
      [0, 0],
      [0, 0],
    ]
    for (let ii = 0; ii < 2; ii++)
      for (let jj = 0; jj < 2; jj++) c[ii][jj] = A[ii][0] * B[0][jj] + A[ii][1] * B[1][jj]
    return c
  }, [A, B])

  return (
    <div className="card padded">
      <div className="hstack" style={{ gap: 32, alignItems: 'flex-start' }}>
        <MatEditor label="A" M={A} onChange={setA} highlightRow={i} />
        <div style={{ fontSize: 20, alignSelf: 'center' }}>×</div>
        <MatEditor label="B" M={B} onChange={setB} highlightCol={j} />
        <div style={{ fontSize: 20, alignSelf: 'center' }}>=</div>
        <div>
          <div className="mono dim" style={{ fontSize: 12, marginBottom: 6 }}>C</div>
          <div style={{ display: 'grid', gridTemplateColumns: '48px 48px', gap: 4 }}>
            {C.flatMap((row, ii) =>
              row.map((v, jj) => (
                <div
                  key={`${ii}-${jj}`}
                  onClick={() => {
                    setI(ii)
                    setJ(jj)
                  }}
                  style={{
                    aspectRatio: '1 / 1',
                    borderRadius: 6,
                    background: ii === i && jj === j ? '#00261a' : '#040907',
                    border: `1px solid ${ii === i && jj === j ? 'var(--accent)' : 'var(--border)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: 'var(--mono)',
                    cursor: 'pointer',
                  }}
                >
                  {v}
                </div>
              )),
            )}
          </div>
        </div>
      </div>

      <div style={{ marginTop: 20 }} className="mono dim">
        선택된 셀 C[{i}][{j}] ={' '}
        <span className="accent">
          {A[i][0]}·{B[0][j]} + {A[i][1]}·{B[1][j]} = {C[i][j]}
        </span>
      </div>
      <div className="dim" style={{ fontSize: 12, marginTop: 8 }}>
        결과 셀 하나를 클릭하면 어떤 행·열이 곱해져 만들어졌는지 보입니다.
      </div>
    </div>
  )
}

function MatEditor({
  label,
  M,
  onChange,
  highlightRow,
  highlightCol,
}: {
  label: string
  M: number[][]
  onChange: (m: number[][]) => void
  highlightRow?: number
  highlightCol?: number
}) {
  return (
    <div>
      <div className="mono dim" style={{ fontSize: 12, marginBottom: 6 }}>{label}</div>
      <div style={{ display: 'grid', gridTemplateColumns: '48px 48px', gap: 4 }}>
        {M.flatMap((row, ii) =>
          row.map((v, jj) => {
            const hot = highlightRow === ii || highlightCol === jj
            return (
              <input aria-label={`${label} ${ii + 1}행 ${jj + 1}열`}
                key={`${ii}-${jj}`}
                type="number"
                value={v}
                onChange={(e) => {
                  const next = M.map((r) => r.slice())
                  next[ii][jj] = Number(e.target.value) || 0
                  onChange(next)
                }}
                style={{
                  width: 48,
                  height: 48,
                  textAlign: 'center',
                  padding: 0,
                  fontFamily: 'var(--mono)',
                  background: hot ? '#050a08' : 'var(--bg-elev)',
                  borderColor: hot ? 'var(--accent-dim)' : 'var(--border)',
                }}
              />
            )
          }),
        )}
      </div>
    </div>
  )
}
