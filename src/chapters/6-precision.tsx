import { useMemo, useState } from 'react'
import { ChapterHeader } from '../components/ChapterHeader'

export function PrecisionChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="06 · 하드웨어"
        title="정밀도: FP32에서 INT4까지"
        lead="더 작은 숫자 표현을 쓰면 같은 메모리·같은 대역폭으로 더 많은 파라미터를 다룰 수 있습니다. 대신 오차가 생기죠. 이 균형을 이해하면 왜 로컬·서빙 환경에서 4-bit 양자화가 그렇게 인기가 있는지 보입니다."
      />

      <section className="section">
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

      <section className="section">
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

      <section className="section">
        <h3>양자화 미리보기</h3>
        <p>
          fp16 값을 int8로 <b>스케일링해서 매핑</b>하는 과정입니다. 스케일 s와 zero-point z를 정해 두면
          <span className="mono"> q = round(x / s) + z</span>. 다시 복원할 땐{' '}
          <span className="mono">x' = s · (q − z)</span>. x'는 x와 살짝 다릅니다. 이 오차를 감내 가능한 만큼만
          허용하는 게 양자화의 기술입니다.
        </p>
        <QuantDemo />
      </section>
    </>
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
  const max = Math.max(...values.map(Math.abs))
  const scale = max / (levels / 2 - 1)

  const q = values.map((v) => Math.round(v / scale))
  const deq = q.map((qi) => qi * scale)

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
        <span className="chip">scale: {scale.toFixed(3)}</span>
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
