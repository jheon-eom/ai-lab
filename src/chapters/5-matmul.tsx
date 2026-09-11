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
            <div className="mono dim" style={{ fontSize: 11 }}>SIMD scalar</div>
            <div style={{ fontSize: 18, fontWeight: 600 }}>2 FLOP/cycle</div>
            <div className="dim" style={{ fontSize: 13 }}>일반 CPU 코어 한 개</div>
          </div>
          <div className="card">
            <div className="mono dim" style={{ fontSize: 11 }}>Tensor Core</div>
            <div style={{ fontSize: 18, fontWeight: 600, color: 'var(--accent)' }}>~2,048 FLOP/cycle</div>
            <div className="dim" style={{ fontSize: 13 }}>H100 SM 하나. × 132 SM.</div>
          </div>
        </div>
        <div className="callout">
          "GPU가 AI에 좋다"의 가장 뾰족한 이유는 이 <b>텐서 코어</b>입니다. 실리콘의 상당한 면적이
          이 대량 MAC 회로에 배정되어 있어요.
        </div>
      </section>
    </>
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
