import { useMemo, useState } from 'react'
import { ChapterHeader } from '../components/ChapterHeader'

export function MatMulChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="05 · 하드웨어"
        title="행렬 곱 = MAC = 텐서 코어의 존재 이유"
        lead="LLM 추론에서 소모되는 FLOPs의 대부분은 행렬 곱(과 batched matmul 형태로 표현되는 attention)입니다. 그 핵심 원자 연산은 '곱하고 더해서 누적한다'(MAC)이고, Tensor Core는 이 MAC을 작은 행렬 타일 단위로 한 번에 처리하는 회로입니다."
      />

      <section className="section">
        <h3>손으로 해보는 2×2 행렬 곱</h3>
        <MatMulDemo />
      </section>

      <section className="section">
        <h3>MAC: Multiply-Accumulate</h3>
        <p>
          한 셀 <span className="mono">C[i,j]</span>는 <span className="mono">Σ A[i,k] · B[k,j]</span>입니다.
          이 <b>곱하고→누적</b> 한 쌍이 하드웨어의 기본 오퍼레이션 <b>MAC</b>입니다.
        </p>
        <pre>{`# 한 셀 계산
acc = 0
for k in range(K):
    acc += A[i,k] * B[k,j]   # ← 이 한 줄이 하드웨어의 MAC
C[i,j] = acc`}</pre>
      </section>

      <section className="section">
        <h3>Tensor Core: MAC의 산업화</h3>
        <p>
          Tensor Core는 스칼라 하나가 아니라 <b>작은 행렬 타일끼리의 MMA(Matrix-Multiply-Accumulate)</b>를
          한 명령으로 처리하는 회로입니다. 예를 들어 Ampere의 <span className="mono">mma.m16n8k16</span>은 fp16 16×8×16 타일을,
          Hopper의 <b>WGMMA</b>는 warp-group 단위로 그보다 훨씬 큰 타일(예: 64×N×16, N은 최대 256)까지 처리합니다.
          지원되는 정확한 타일 shape는 세대(Volta/Ampere/Hopper/Blackwell)와 정밀도(fp16, bf16, fp8, int8, fp4 …)마다 다르니
          숫자보다는 <b>"작은 행렬 타일 곱셈을 한 명령에 몰아 처리한다"</b>는 아이디어를 기억하면 됩니다.
        </p>
        <div className="grid-2">
          <div className="card">
            <div className="mono dim" style={{ fontSize: 11 }}>CPU FMA (scalar)</div>
            <div style={{ fontSize: 18, fontWeight: 600 }}>2 FLOP/cycle</div>
            <div className="dim" style={{ fontSize: 13 }}>
              한 번의 곱셈+덧셈. 실제 x86 AVX-512나 Apple AMX는 SIMD로 <b>16~64 FLOP/cycle</b>까지 뽑고,
              CPU MatMul은 이 SIMD/AMX 유닛으로 상당한 처리량을 냅니다.
            </div>
          </div>
          <div className="card">
            <div className="mono dim" style={{ fontSize: 11 }}>Tensor Core (SM 1개)</div>
            <div style={{ fontSize: 18, fontWeight: 600, color: 'var(--accent)' }}>~1,024 FMA/cycle</div>
            <div className="dim" style={{ fontSize: 13 }}>
              H100 SM 하나가 fp16 dense에서 대략 이 수준. FMA는 곱셈+덧셈이라 FLOP으로는 그 두 배.
              132 SM × 1.83 GHz로 <b>≈989.5 TFLOPS(dense)</b>, 2:4 sparse에서 ≈1,979 TFLOPS.
            </div>
          </div>
        </div>
        <div className="callout">
          "GPU가 AI에 좋다"의 가장 뾰족한 이유는 이 <b>텐서 코어</b>입니다. 실리콘의 상당한 면적이
          이 대량 MAC 회로에 배정되어 있어요.
        </div>
      </section>

      <section className="section">
        <h3>실제 LLM 행렬은 이렇게 크다 — 그리고 타일링</h3>
        <p>
          Llama 3 8B의 FFN 확대 행렬 하나만 해도 <b>4096 × 14336</b>입니다. GPU는 이걸 통째로 처리하지 않고,
          <b>작은 타일</b>로 쪼개서 각 SM(streaming multiprocessor)이 하나씩 맡습니다. 각 SM 안에서 텐서 코어가
          그 타일을 다시 잘라서 MMA 명령으로 처리해요.
        </p>
        <TilingDemo />
      </section>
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
          <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>Output C · tile grid</div>
          <div style={{ position: 'relative', width: '100%', aspectRatio: `${N / M}`, background: '#050505', border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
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
                      border: '1px solid rgba(255,255,255,0.06)',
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
            <div>행렬 M × N</div><b className="mono">{M.toLocaleString()} × {N.toLocaleString()}</b>
            <div>Tile M × N</div><b className="mono">{tileM} × {tileN}</b>
            <div>Tile 수</div><b className="mono">{totalTiles.toLocaleString()}</b>
            <div>Tile 하나의 FLOPs</div><b className="mono">{(flopsPerTile / 1e9).toFixed(2)} G</b>
            <div>H100 SM 수</div><b className="mono">132</b>
            <div>SM당 처리 회차</div><b className="mono">~{Math.ceil(totalTiles / 132)}회</b>
          </div>
          <div className="dim" style={{ fontSize: 12, marginTop: 12 }}>
            타일이 <b>너무 작으면</b> 스케줄링 오버헤드가 커지고 텐서 코어가 놀아요.
            <b>너무 크면</b> SM 레지스터/공유메모리를 넘어 스필이 나거나 병렬성이 부족해집니다.
            그래서 커널마다 최적 타일 shape가 다르고 CUTLASS/Triton이 이걸 탐색합니다.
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
                background: isBusy ? `rgba(0,255,176,${0.3 + load * 0.7})` : '#0a0a0a',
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
                    background: ii === i && jj === j ? '#0d3a2c' : '#101014',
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
              <input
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
                  background: hot ? '#0d1512' : 'var(--bg-elev)',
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
