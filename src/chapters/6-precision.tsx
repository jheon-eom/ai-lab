import { useMemo, useState } from 'react'
import { ChapterHeader } from '../components/ChapterHeader'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'

export function PrecisionChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="06 · 하드웨어"
        title="정밀도: FP32에서 INT4까지"
        lead="더 작은 숫자 표현을 쓰면 같은 메모리·같은 대역폭으로 더 많은 파라미터를 다룰 수 있습니다. 대신 오차가 생기죠. 이 균형을 이해하면 왜 로컬·서빙 환경에서 4-bit 양자화가 그렇게 인기가 있는지 보입니다."
      />

      <LearningObjectives items={[
        'FP32/FP16/BF16/FP8/INT8/INT4의 비트 수와 대략적 트레이드오프(정확도 vs 메모리)를 안다.',
        '같은 모델을 정밀도만 낮추면 메모리·대역폭이 몇 배로 줄어드는지 감각을 갖는다.',
        '양자화가 "스케일 s로 실수를 격자에 스냅한다"는 기본 아이디어를 안다.',
        '왜 학습은 fp16/bf16, 로컬 서빙은 INT4가 흔한지 이유를 말할 수 있다.',
      ]} />

      <section id="precision-formats" className="section">
        <h3>형식 비교</h3>
        <div className="grid-2">
          {formats.map((f) => (
            <div key={f.name} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <div style={{ fontWeight: 600, fontSize: 16 }}>{f.name}</div>
                <span className="chip">{f.bits} bit</span>
              </div>
              <div className="dim" style={{ fontSize: 13, margin: '6px 0 12px' }}>{f.desc}</div>
              <div className="kv">
                <div>범위</div>
                <b>{f.range}</b>
                <div>정밀도</div>
                <b>{f.precision}</b>
                <div>70B 모델</div>
                <b>{f.model70b}</b>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="precision-fp32" className="section">
        <h3>FP32 이진 뜯어보기</h3>
        <Fp32Demo />
      </section>

      <section className="section">
        <div className="callout warn">
          <b>"INT4 70B ≈ 35 GB" 는 순수 weight의 이론 하한입니다.</b> 실제 서빙에는 여기에
          <b> 스케일/zero-point 같은 양자화 메타데이터, KV 캐시, activation, 임시 버퍼, CUDA 컨텍스트</b> 등이 추가로 필요합니다.
          컨텍스트가 긴 상황에서는 KV 캐시가 weight보다 큰 경우도 흔합니다.
          그래서 "24GB VRAM에 70B가 딱 들어간다" 같은 계산은 대체로 낙관적이에요.
        </div>
        <div className="callout">
          <b>4-bit가 어디에나 쓰이는 것은 아닙니다.</b> 학습은 여전히 fp16/bf16(그리고 FP8 혼합)이 표준이고,
          클라우드 대형 모델 서빙은 fp16/bf16 또는 FP8이 많습니다. INT4/Q4는 특히 <b>로컬 실행(llama.cpp 등)과
          단일-GPU 서빙 최적화</b>에서 널리 쓰이며, 여기서도 KV 캐시나 일부 층은 다른 정밀도로 남겨두는 하이브리드가 흔합니다.
        </div>
      </section>

      <section id="precision-quant" className="section">
        <h3>양자화 미리보기</h3>
        <p>
          fp16 값을 int8로 <b>스케일링해서 매핑</b>하는 과정입니다. 스케일 s와 zero-point z를 정해 두면
          <span className="mono"> q = round(x / s) + z</span>. 다시 복원할 땐{' '}
          <span className="mono">x' = s · (q − z)</span>. x'는 x와 살짝 다릅니다. 이 오차를 감내 가능한 만큼만
          허용하는 게 양자화의 기술입니다.
        </p>
        <QuantGridDemo />
        <QuantDemo />
      </section>

      <Quiz
        chapterId="precision"
        questions={[
          {
            q: '70B 파라미터 모델을 FP16으로 저장하면 순수 weight만 약 140 GB입니다. 같은 모델을 INT4로 바꾸면 순수 weight는 몇 GB에 가장 가까운가?',
            options: ['약 17.5 GB', '약 35 GB', '약 70 GB', '약 280 GB'],
            answer: 1,
            explain: '70B × 0.5 byte/param ≈ 35 GB. 스케일/zero-point 등의 메타데이터로 실제로는 조금 더 커집니다.',
            review: { label: '형식 비교', href: 'precision-formats' },
          },
          {
            q: '양자화(quantization)의 기본 아이디어는?',
            options: [
              '실수를 완전히 버린다',
              '실수 x를 스케일 s로 나눠 정수 격자에 매핑한 뒤, 사용할 때 s를 곱해 근사 복원한다',
              '가중치를 랜덤으로 지운다',
              'GPU를 하나 더 붙인다',
            ],
            answer: 1,
            explain: 'q = round(x/s) + z. 다시 x\' = s·(q−z)로 복원. 격자 간격 s가 커질수록 오차도 커집니다.',
            review: { label: '양자화 미리보기', href: 'precision-quant' },
          },
          {
            q: '로컬 실행이나 단일 GPU 서빙에서 INT4/Q4 양자화가 자주 쓰이는 이유로 가장 알맞은 것은?',
            options: [
              '학습이 빨라져서',
              '가중치 메모리·HBM 대역폭 요구가 크게 줄어 같은 GPU에 더 큰 모델을 올릴 수 있어서',
              '오차가 없어서',
              '수학이 더 정확해져서',
            ],
            answer: 1,
            explain: 'INT4로 낮추면 메모리·대역폭이 fp16 대비 1/4 수준이 됩니다. 24GB VRAM에 30B급을 굴리는 요령의 핵심이에요.',
            review: { label: '양자화 미리보기', href: 'precision-quant' },
          },
        ]}
      />
    </>
  )
}

function QuantGridDemo() {
  const [bits, setBits] = useState(4)
  const levels = 2 ** bits
  const range = 4 // ±4
  const scale = range / (levels / 2 - 0.5)
  const gridValues = Array.from({ length: levels }, (_, i) => (i - levels / 2 + 0.5) * scale)

  // sample continuous points
  const samples = 60
  const points = Array.from({ length: samples }, (_, i) => {
    const x = -range + (i / (samples - 1)) * 2 * range
    // find nearest grid value
    let best = gridValues[0]
    let bestDist = Math.abs(x - best)
    for (const g of gridValues) {
      const d = Math.abs(x - g)
      if (d < bestDist) { best = g; bestDist = d }
    }
    return { x, q: best, err: x - best }
  })

  const W = 640
  const H = 260
  const padL = 40
  const padR = 20
  const padT = 20
  const padB = 40
  const toX = (v: number) => padL + ((v + range) / (2 * range)) * (W - padL - padR)
  const toY = (v: number) => H - padB - ((v + range) / (2 * range)) * (H - padT - padB)

  const maxErr = Math.max(...points.map((p) => Math.abs(p.err)))

  return (
    <div className="card padded">
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>양자화 격자 (Quantization Grid)</div>
          <div className="dim" style={{ fontSize: 13 }}>
            연속 값(대각선)이 이산 격자(가로선)로 <b>스냅</b>되면서 계단이 됩니다. 비트가 적을수록 계단 폭이 넓어져요.
          </div>
        </div>
        <div className="hstack">
          {[8, 4, 3, 2].map((b) => (
            <button key={b} className={bits === b ? 'primary' : ''} onClick={() => setBits(b)}>
              {b} bit
            </button>
          ))}
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', maxWidth: 780 }}>
        {/* grid lines for quant levels */}
        {gridValues.map((g) => (
          <line
            key={`gh${g}`}
            x1={padL} y1={toY(g)}
            x2={W - padR} y2={toY(g)}
            stroke="#7c5cff33"
            strokeDasharray="2 3"
          />
        ))}

        {/* axes */}
        <line x1={padL} y1={toY(0)} x2={W - padR} y2={toY(0)} stroke="#2a2a33" />
        <line x1={toX(0)} y1={padT} x2={toX(0)} y2={H - padB} stroke="#2a2a33" />

        {/* identity line (original x) */}
        <line
          x1={toX(-range)} y1={toY(-range)}
          x2={toX(range)} y2={toY(range)}
          stroke="#00ffb055" strokeWidth="1.5"
        />

        {/* quantized step function */}
        {gridValues.map((g, i) => {
          const half = scale / 2
          const x0 = Math.max(-range, g - half)
          const x1 = Math.min(range, g + half)
          return (
            <line
              key={`step${i}`}
              x1={toX(x0)} y1={toY(g)}
              x2={toX(x1)} y2={toY(g)}
              stroke="#00ffb0"
              strokeWidth="2.5"
            />
          )
        })}

        {/* error segments */}
        {points.filter((_, i) => i % 3 === 0).map((p, i) => (
          <line
            key={`err${i}`}
            x1={toX(p.x)} y1={toY(p.x)}
            x2={toX(p.x)} y2={toY(p.q)}
            stroke="#ff5c7c" strokeWidth="1" opacity="0.7"
          />
        ))}

        {/* axis labels */}
        <text x={W - padR - 6} y={toY(0) - 6} fill="#62626d" fontSize="10" textAnchor="end" fontFamily="ui-monospace">x</text>
        <text x={toX(0) + 6} y={padT + 12} fill="#62626d" fontSize="10" fontFamily="ui-monospace">quant(x)</text>

        <text x={toX(range)} y={H - padB + 14} fill="#62626d" fontSize="10" textAnchor="middle" fontFamily="ui-monospace">
          +{range}
        </text>
        <text x={toX(-range)} y={H - padB + 14} fill="#62626d" fontSize="10" textAnchor="middle" fontFamily="ui-monospace">
          −{range}
        </text>
      </svg>

      <div className="hstack" style={{ marginTop: 10 }}>
        <span className="chip">레벨 수: {levels}</span>
        <span className="chip">스텝 크기: {scale.toFixed(3)}</span>
        <span className="chip" style={{ color: maxErr > 0.3 ? 'var(--danger)' : maxErr > 0.1 ? 'var(--warn)' : 'var(--accent)' }}>
          최대 오차: ±{maxErr.toFixed(3)}
        </span>
      </div>

      <div className="hstack" style={{ marginTop: 8 }}>
        <span className="mono mute" style={{ fontSize: 11 }}>
          <span style={{ color: '#00ffb0' }}>■</span> 양자값
          <span style={{ marginLeft: 12, color: '#7c5cff' }}>┈</span> 격자선
          <span style={{ marginLeft: 12, color: '#ff5c7c' }}>│</span> 반올림 오차
        </span>
      </div>
    </div>
  )
}

const formats = [
  {
    name: 'FP32',
    bits: 32,
    desc: '오래된 학습·과학 계산 표준. 지수 8 + 가수 23.',
    range: '±3.4×10³⁸',
    precision: '~7자리 유효숫자',
    model70b: '280 GB',
  },
  {
    name: 'FP16 / BF16',
    bits: 16,
    desc: '학습·추론 표준. BF16은 지수 8 + 가수 7 (범위↑ 정밀도↓).',
    range: '±6.5×10⁴ (fp16) / ±3.4×10³⁸ (bf16)',
    precision: '~3~4자리',
    model70b: '140 GB',
  },
  {
    name: 'FP8',
    bits: 8,
    desc: 'H100/H200에서 하드웨어 지원. 학습에도 쓰이기 시작.',
    range: '±448 (E4M3)',
    precision: '~2자리',
    model70b: '70 GB',
  },
  {
    name: 'INT4 (Q4)',
    bits: 4,
    desc: '로컬/서빙 최적화에서 널리 쓰임. 16개 정수값만 표현.',
    range: '−8 ~ 7',
    precision: '정수 16단계',
    model70b: '~35 GB (weight만·이론값)',
  },
]

function Fp32Demo() {
  const [val, setVal] = useState(3.14)
  const bits = useMemo(() => {
    const buf = new ArrayBuffer(4)
    new Float32Array(buf)[0] = val
    const u = new Uint32Array(buf)[0]
    return u.toString(2).padStart(32, '0')
  }, [val])

  const sign = bits[0]
  const exp = bits.slice(1, 9)
  const mant = bits.slice(9)

  return (
    <div className="card padded">
      <div className="hstack" style={{ marginBottom: 14 }}>
        <span className="dim mono" style={{ fontSize: 12 }}>value</span>
        <input
          type="number"
          value={val}
          step="0.1"
          style={{ width: 160 }}
          onChange={(e) => setVal(Number(e.target.value))}
        />
        <button onClick={() => setVal(Math.random() * 200 - 100)}>random</button>
      </div>

      <div className="mono" style={{ letterSpacing: '0.05em', fontSize: 14, wordBreak: 'break-all' }}>
        <span style={{ color: '#ff5c7c' }}>{sign}</span>
        <span style={{ color: 'var(--text-mute)' }}> </span>
        <span style={{ color: '#7c5cff' }}>{exp}</span>
        <span style={{ color: 'var(--text-mute)' }}> </span>
        <span style={{ color: 'var(--accent)' }}>{mant}</span>
      </div>
      <div className="mono dim" style={{ fontSize: 11, marginTop: 6 }}>
        <span style={{ color: '#ff5c7c' }}>sign</span> ·{' '}
        <span style={{ color: '#7c5cff' }}>exponent 8bit</span> ·{' '}
        <span style={{ color: 'var(--accent)' }}>mantissa 23bit</span>
      </div>
    </div>
  )
}

function QuantDemo() {
  const [values] = useState(() => Array.from({ length: 12 }, () => (Math.random() * 4 - 2).toFixed(3)).map(Number))
  const [bits, setBits] = useState(4)
  const levels = 2 ** bits
  const max = Math.max(...values.map(Math.abs)) || 1
  // 1-bit(부호 이진) 특수 처리: 레벨 두 개(±max)만, scale=max
  const denom = levels >= 4 ? levels / 2 - 1 : 1
  const scale = max / denom

  const q = values.map((v) => {
    if (bits === 1) return v >= 0 ? 1 : -1
    return Math.round(v / scale)
  })
  const deq = q.map((qi) => (bits === 1 ? qi * max : qi * scale))

  return (
    <div className="card padded">
      <div className="hstack">
        <span className="dim">bits</span>
        {[8, 4, 2, 1].map((b) => (
          <button key={b} className={bits === b ? 'primary' : ''} onClick={() => setBits(b)}>
            {b}
          </button>
        ))}
        <span className="chip">levels: {levels}</span>
        <span className="chip">scale: {(bits === 1 ? max : scale).toFixed(3)}</span>
        {bits === 1 && <span className="chip" style={{ color: 'var(--warn)' }}>binary · sign(x)</span>}
      </div>

      <table style={{ width: '100%', marginTop: 16, fontSize: 13 }}>
        <thead>
          <tr style={{ color: 'var(--text-dim)' }}>
            <th style={{ textAlign: 'left', padding: '6px 10px' }}>원본 x</th>
            <th style={{ textAlign: 'left', padding: '6px 10px' }}>양자 q</th>
            <th style={{ textAlign: 'left', padding: '6px 10px' }}>복원 x'</th>
            <th style={{ textAlign: 'left', padding: '6px 10px' }}>오차</th>
          </tr>
        </thead>
        <tbody className="mono">
          {values.map((v, i) => {
            const err = Math.abs(v - deq[i])
            return (
              <tr key={i}>
                <td style={cell}>{v.toFixed(3)}</td>
                <td style={{ ...cell, color: 'var(--accent)' }}>{q[i]}</td>
                <td style={cell}>{deq[i].toFixed(3)}</td>
                <td style={{ ...cell, color: err > 0.5 ? 'var(--danger)' : err > 0.1 ? 'var(--warn)' : 'var(--text-mute)' }}>
                  {err.toFixed(3)}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

const cell: React.CSSProperties = { padding: '6px 10px', borderBottom: '1px solid var(--border)' }
