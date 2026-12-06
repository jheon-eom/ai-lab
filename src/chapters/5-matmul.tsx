import { LabShortcut } from '../components/LabShortcut'
import { useMemo, useState } from 'react'
import { AdvancedSection } from '../components/AdvancedSection'
import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterRef } from '../components/ChapterRef'
import { ChapterTerms } from '../components/ChapterTerms'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'
import { Term } from '../components/Term'
import { PracticeFigure } from '../viz/PracticeFigures'

export function MatMulChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="05 · 하드웨어"
        title="행렬 곱: 곱하고 더하기를 한꺼번에"
        lead="LLM이 하는 계산의 대부분은 '숫자를 곱하고 더하기'이고, 이 계산은 행렬 곱이라는 모양으로 한꺼번에 이루어집니다. 2×2 행렬 곱을 손으로 해 보고, GPU에 이 계산만 하는 회로(텐서 코어)가 따로 있는 이유까지 봅니다."
      />

      <LabShortcut anchor="matmul-hand" label="직접 살펴보기" />

      <LearningObjectives items={[
        '행렬(숫자 표)과 내적(같은 자리끼리 곱해 모두 더하기)이 무엇인지, LLM 한 층의 계산이 왜 행렬 곱인지 설명한다.',
        '행렬 곱의 정의 C[i,j] = Σ A[i,k]·B[k,j]를 한 칸씩 손으로 따라가며 확인한다.',
        '이 정의의 한 줄이 트랜지스터 장부터 나온 곱셈-누산(MAC)이라는 것과, GPU에 텐서 코어가 따로 있는 이유를 한 문장으로 설명한다.',
        '(심화) 큰 행렬을 여러 SM이 어떻게 타일 단위로 나눠 처리하는지 감각을 얻는다.',
      ]} />

      <ChapterTerms ids={['matrix', 'dot-product', 'mac', 'tensor-core', 'flops']} />

      <section id="matmul-why" className="section">
        <h2>1) 행렬은 숫자 표, LLM의 한 층은 행렬 곱</h2>
        <p>
          <Term id="matrix">행렬</Term>은 숫자를 가로(행)와 세로(열)로 늘어놓은 표입니다. 아래 실습의 A는 2행 2열짜리
          행렬입니다. <Term id="dot-product">내적</Term>(점곱)은 숫자 줄 두 개를 같은 자리끼리 곱해서 모두 더하는 계산입니다.
          예를 들어 [2, 3]과 [4, 5]의 내적은 2·4 + 3·5 = 23입니다.
        </p>
        <p>
          LLM의 한 층이 하는 일이 바로 이것입니다. 단어 하나는 숫자 4,096개짜리 줄(<Term id="vector">벡터</Term>)로 들어오고,
          층은 이 줄에 가중치를 곱해 더한 값, 곧 내적을 출력 칸마다 하나씩 만듭니다. 출력이 수천 칸이면 내적도 수천 번이고,
          가중치는 「입력 4,096 × 출력 수천」 크기의 표가 됩니다. 이 많은 내적을 한 번에 적은 것이 <b>행렬 곱</b>입니다.
          단어 여러 개를 한꺼번에 넣으면 입력도 표(행렬)가 됩니다.
        </p>
        <PracticeFigure id="matmul-row" />
      </section>

      <section id="matmul-hand" className="section">
        <h2>2) 손으로 해보는 2×2 행렬 곱</h2>
        <p>
          두 행렬 A, B의 곱 <b>C = A × B</b>에서 결과 칸 <span className="mono">C[i,j]</span>는
          <b> "A의 i번째 행"과 "B의 j번째 열"의 내적</b>입니다. 여기서 번호는 프로그래밍 관례대로 <b>0부터</b> 셉니다.
          C[0][0]은 첫째 행 첫째 열, C[1][0]은 둘째 행 첫째 열입니다. 아래에서 결과 칸 하나를 눌러 어떤 값들이
          곱해져 더해졌는지 확인해 보세요.
        </p>
        <div className="callout">
          <b>먼저 예측해 보세요.</b> A = [[1,2],[3,4]], B = [[5,6],[7,8]]일 때 C[1][0](둘째 행, 첫째 열)은 얼마일까요?
          A의 둘째 행 [3, 4]와 B의 첫째 열 [5, 7]을 짝지어 곱하고 더한 뒤, 아래에서 C의 왼쪽 아래 칸을 눌러 확인해 보세요.
        </div>
        <MatMulDemo />
      </section>

      <section id="matmul-mac" className="section">
        <h2>3) 곱셈-누산(MAC): 행렬 곱의 한 줄</h2>
        <p>
          한 칸 <span className="mono">C[i,j]</span>는 <span className="mono">Σ A[i,k] · B[k,j]</span>입니다.
          이 <b>곱하고 → 누적</b> 한 쌍이 <ChapterRef id="transistor" />부터 나온 <Term id="mac">곱셈-누산</Term>(MAC), 곧 하드웨어의 기본 연산입니다.
          곱셈 결과를 따로 꺼내 다시 더하는 대신, <b>곱셈 회로 안의 덧셈 단계에 누적값을 함께 넣어</b> 한 번에 끝냅니다.
          중간 결과를 옮기는 단계가 사라지고 반올림도 한 번만 하면 되어, 따로 하는 것보다 빠르고 정확합니다.
        </p>
        <pre>{`# 한 칸 계산
acc = 0
for k in range(K):
    acc += A[i,k] * B[k,j]   # ← 이 한 줄이 하드웨어의 곱셈-누산(MAC)
C[i,j] = acc`}</pre>
        <PracticeFigure id="mac-steps" />
      </section>

      <section id="matmul-why-tensor-core" className="section">
        <h2>4) 왜 GPU에 텐서 코어가 따로 있나</h2>
        <p>
          CPU 코어는 한 박자에 곱셈-누산을 몇 개 할 수 있지만, LLM은 단어 하나마다 <b>수십억 번</b>을 요구합니다.
          그래서 NVIDIA는 GPU 안에 <Term id="tensor-core">텐서 코어</Term>라는 전용 회로를 넣었습니다. 숫자 곱셈 하나가 아니라
          <b> 작은 행렬 조각(타일)끼리의 곱셈</b>을 <b>한 명령</b>으로 처리합니다. "곱셈-누산을 대량으로 몰아 하기"가 이
          회로의 존재 이유입니다.
        </p>
        <div className="grid-2">
          <div className="card">
            <div className="mono dim" style={{ fontSize: 11 }}>CPU 코어 · 곱셈-누산을 하나씩</div>
            <div style={{ fontSize: 18, fontWeight: 600 }}>2 FLOP / 박자</div>
            <div className="dim" style={{ fontSize: 13 }}>
              곱셈-누산 한 번 = 곱셈 1 + 덧셈 1 = 2 <Term id="flops">FLOP</Term>(실수 연산 2번). CPU에서는 이 명령을 FMA라고
              부릅니다. 여러 개를 한꺼번에 하는 확장 명령(SIMD, 예: AVX-512)을 쓰면 코어당 한 박자에 16~64 FLOP까지 나옵니다.
            </div>
          </div>
          <div className="card">
            <div className="mono dim" style={{ fontSize: 11 }}>텐서 코어 · SM 1개(GPU의 연산 블록 하나) 기준</div>
            <div style={{ fontSize: 18, fontWeight: 600, color: 'var(--accent)' }}>~7.5 TFLOPS / SM</div>
            <div className="dim" style={{ fontSize: 13 }}>
              H100 전체의 16비트 최대 속도 <b>989.5 TFLOPS(dense)</b>를 SM 132개로 나눈 값입니다.
              GPU 클럭을 1~2 GHz대로 보면 SM 하나가 한 박자에 <b>수천 FLOP</b>을 처리한다는 뜻으로, CPU 코어의 16~64와
              자릿수가 다릅니다.
            </div>
          </div>
        </div>
        <div className="callout">
          오늘날 "GPU가 AI에 좋다"의 뾰족한 이유 가운데 하나가 이 <b>텐서 코어</b>입니다.
          칩의 상당한 면적이 이 대량 곱셈-누산 회로에 배정되어 있습니다. 텐서 코어가 없던 시절에도 GPU는
          대규모 병렬(<ChapterRef id="cpu-gpu" />)과 넓은 메모리 대역폭(<ChapterRef id="memory" />) 덕분에 신경망에 쓰였고, 텐서 코어는 그 위에 얹은 행렬 곱 전용
          가속입니다.
        </div>
      </section>

      <Quiz
        chapterId="matmul"
        questions={[
          {
            q: 'A = [[1,2],[3,4]], B = [[5,6],[7,8]] 일 때, C = A × B의 C[0][1](첫째 행, 둘째 열) 값은?',
            options: ['17', '19', '22', '26'],
            answer: 2,
            explain: 'C[0][1] = 1·6 + 2·8 = 6 + 16 = 22. "A의 첫째 행"(0번)과 "B의 둘째 열"(1번)을 내적한 결과입니다.',
            review: { label: '2×2 손 계산', href: 'matmul-hand' },
          },
          {
            q: '곱셈-누산(MAC) 회로가 "곱셈 따로, 덧셈 따로" 하는 것보다 유리한 이유는?',
            options: [
              '곱셈을 덧셈으로 바꿔 곱셈기 자체가 필요 없어지기 때문',
              '곱셈과 누적 덧셈을 한 회로·한 명령으로 묶어 처리하기 때문',
              '결과를 메모리에 쓰지 않아 메모리 대역폭이 필요 없기 때문',
              '정수 대신 실수만 다루도록 회로를 단순하게 줄였기 때문',
            ],
            answer: 1,
            explain: '곱셈 회로 안의 덧셈 단계에 누적값을 함께 넣으면, 중간 결과를 꺼내 다시 더하는 단계가 사라지고 반올림도 한 번만 합니다. 행렬 곱은 이 "곱하고 누적"의 반복이라 이 묶음이 곧 처리량이 됩니다.',
            review: { label: '곱셈-누산', href: 'matmul-mac' },
          },
          {
            q: 'GPU가 CPU보다 행렬 곱을 훨씬 많이 처리할 수 있는 이유로 가장 알맞은 것은?',
            options: [
              '코어 하나하나의 클럭 속도가 CPU보다 훨씬 높기 때문',
              '타일 단위 행렬 곱 전용 회로(텐서 코어)를 대량으로 갖췄기 때문',
              '분기 예측이 CPU보다 정교해 명령을 더 빨리 넘기기 때문',
              '곱셈 결과를 캐시에 저장해 두고 다시 계산하지 않기 때문',
            ],
            answer: 1,
            explain: 'GPU의 클럭은 오히려 CPU보다 낮고, 복잡한 분기 처리는 CPU가 더 잘합니다. 이점은 대량의 곱셈-누산 회로를 한 칩에 몰아넣어 같은 연산을 한꺼번에 하는 데서 옵니다.',
            review: { label: '텐서 코어', href: 'matmul-why-tensor-core' },
          },
        ]}
      />

      <p className="dim" style={{ fontSize: 13, marginTop: 32 }}>
        아래 심화 두 개는 메모리 계층과 뒤 장들을 읽은 뒤 다시 와도 됩니다. 이 장을 마치는 데 꼭 필요하지는 않습니다.
      </p>

      <AdvancedSection
        title="텐서 코어 내부: MMA / WGMMA 명령과 세대별 타일 크기"
        summary="텐서 코어가 한 번에 처리하는 '작은 행렬 조각'의 크기와 세대별 차이."
        prereq="위 네 절과 확인 문제를 먼저 통과한 뒤 오면 좋습니다."
      >
        <section className="section">
          <p>
            텐서 코어는 <b>MMA(Matrix-Multiply-Accumulate)</b>라는 명령으로 작은 행렬 곱을 한 번에 처리합니다.
            예를 들어 Ampere의 <span className="mono">mma.m16n8k16</span>은 fp16 16×8×16 타일을,
            Hopper의 <b>WGMMA</b>는 warp 묶음 단위로 훨씬 큰 타일(예: 64×N×16, N은 최대 256)까지 처리합니다.
            지원되는 정확한 타일 크기는 세대(Volta/Ampere/Hopper/Blackwell)와 정밀도(fp16, bf16, fp8, int8, fp4 …)마다 다르니
            숫자보다는 <b>"작은 행렬 조각의 곱셈을 한 명령에 몰아 처리한다"</b>는 아이디어를 기억하면 됩니다.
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
          <div style={{ fontSize: 15, fontWeight: 600 }}>타일 크기를 바꿔 보세요</div>
          <div className="dim" style={{ fontSize: 13 }}>
            출력 C[{M} × {N}]를 타일[{tileM} × {tileN}]로 나누면 SM마다 한 타일씩 맡아 동시에 처리합니다.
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
            출력 C · 타일 격자{previewRows * previewCols < totalTiles ? ` (전체 ${tilesRow}×${tilesCol} 중 ${previewRows}×${previewCols}칸만 표시)` : ''}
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
            <div>타일 M × N</div><b className="mono">{tileM} × {tileN}</b>
            <div>타일 수</div><b className="mono">{totalTiles.toLocaleString()}</b>
            <div>타일 하나의 FLOP (2 · 타일 M · 타일 N · K)</div><b className="mono">{(flopsPerTile / 1e9).toFixed(2)} G</b>
            <div>H100 SM 수</div><b className="mono">132</b>
            <div>SM당 처리 회차</div><b className="mono">~{Math.ceil(totalTiles / 132)}회</b>
          </div>
          <div className="dim" style={{ fontSize: 12, marginTop: 12 }}>
            타일이 <b>너무 작으면</b> 나눠 맡기는 비용이 커지고 텐서 코어가 쉬는 시간이 생깁니다.
            <b>너무 크면</b> SM 안의 저장 공간(레지스터·공유 메모리)을 넘쳐 느려지거나, SM에 나눠 줄 타일이 모자랍니다.
            그래서 계산마다 알맞은 타일 모양이 다르고, CUTLASS 같은 라이브러리가 여러 모양의 계산 코드를 갖춰 두고 골라 씁니다.
          </div>
        </div>
      </div>

      <div className="mono dim" style={{ fontSize: 11, marginTop: 22, marginBottom: 6 }}>SM 배정 (SM 132개가 동시에)</div>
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
        정사각형 하나가 SM 하나입니다. 타일 수가 SM 수보다 많으면 돌아가며 여러 회차에 걸쳐 처리합니다.
      </div>
    </div>
  )
}

// Positions in words, because C[1][0]-style indices count from 0 and read as the wrong row.
const ORD = ['첫째', '둘째']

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
                <button
                  type="button"
                  key={`${ii}-${jj}`}
                  aria-pressed={ii === i && jj === j}
                  aria-label={`C ${ORD[ii]} 행 ${ORD[jj]} 열 = ${v}`}
                  onClick={() => {
                    setI(ii)
                    setJ(jj)
                  }}
                  style={{
                    width: 48,
                    height: 48,
                    padding: 0,
                    borderRadius: 6,
                    background: ii === i && jj === j ? '#00261a' : '#040907',
                    border: `1px solid ${ii === i && jj === j ? 'var(--accent)' : 'var(--border)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: 'var(--mono)',
                    color: 'var(--text)',
                    cursor: 'pointer',
                  }}
                >
                  {v}
                </button>
              )),
            )}
          </div>
        </div>
      </div>

      <div style={{ marginTop: 20 }} className="mono dim">
        선택한 칸 C[{i}][{j}] ({ORD[i]} 행, {ORD[j]} 열) ={' '}
        <span className="accent">
          {A[i][0]}·{B[0][j]} + {A[i][1]}·{B[1][j]} = {C[i][j]}
        </span>
      </div>
      <div className="dim" style={{ fontSize: 12, marginTop: 8 }}>
        결과 칸 하나를 누르면(키보드로는 Tab으로 옮겨 Enter) 어떤 행·열이 곱해져 만들어졌는지 보입니다. 번호는 0부터 셉니다.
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
              <input aria-label={`${label} ${ORD[ii]} 행 ${ORD[jj]} 열`}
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
