import { useState } from 'react'
import { ChapterHeader } from '../components/ChapterHeader'

type Gate = 'AND' | 'OR' | 'XOR' | 'NAND' | 'NOT'

const eval1 = (g: Gate, a: number, b: number): number => {
  switch (g) {
    case 'AND':
      return a & b
    case 'OR':
      return a | b
    case 'XOR':
      return a ^ b
    case 'NAND':
      return a & b ? 0 : 1
    case 'NOT':
      return a ? 0 : 1
  }
}

export function LogicGateChapter() {
  const [g, setG] = useState<Gate>('AND')
  const [a, setA] = useState(0)
  const [b, setB] = useState(0)
  const y = eval1(g, a, b)

  return (
    <>
      <ChapterHeader
        eyebrow="02 · 하드웨어"
        title="논리 게이트: 스위치를 조합하면 산수가 된다"
        lead="트랜지스터 몇 개를 붙이면 AND/OR/NOT이 되고, 그것들을 붙이면 가산기(adder)가 되고, 그것을 붙이면 곱셈기(multiplier)가 됩니다."
      />

      <section className="section">
        <h3>게이트 놀이터</h3>
        <p>입력 A, B를 켜고 게이트를 바꿔가며 출력 Y가 어떻게 결정되는지 확인해 보세요.</p>

        <div className="card padded">
          <div className="hstack" style={{ gap: 20 }}>
            <div>
              <div className="dim mono" style={{ fontSize: 11 }}>GATE</div>
              <div className="hstack" style={{ marginTop: 6 }}>
                {(['AND', 'OR', 'XOR', 'NAND', 'NOT'] as Gate[]).map((x) => (
                  <button key={x} className={g === x ? 'primary' : ''} onClick={() => setG(x)}>
                    {x}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <svg viewBox="0 0 500 220" style={{ width: '100%', height: 220, marginTop: 24 }}>
            <line x1="20" y1="70" x2="180" y2="70" stroke={a ? '#00ffb0' : '#333'} strokeWidth="2" />
            <line x1="20" y1="150" x2="180" y2="150" stroke={b ? '#00ffb0' : '#333'} strokeWidth="2" />
            <line x1="330" y1="110" x2="480" y2="110" stroke={y ? '#00ffb0' : '#333'} strokeWidth="2" />

            <rect x="180" y="50" width="150" height="120" rx="14" fill="#0d0d12" stroke="#2a2a33" />
            <text x="255" y="115" textAnchor="middle" fill="#e8e8ee" fontSize="20" fontWeight="700">
              {g}
            </text>

            <text x="20" y="60" fill="#9a9aa8" fontSize="12">A = {a}</text>
            <text x="20" y="170" fill="#9a9aa8" fontSize="12">B = {b}</text>
            <text x="480" y="100" fill={y ? '#00ffb0' : '#9a9aa8'} fontSize="12" textAnchor="end">
              Y = {y}
            </text>

            {/* electrons */}
            {a
              ? [0, 1, 2].map((i) => (
                  <circle key={`a${i}`} r="3" fill="#00ffb0">
                    <animate attributeName="cx" from="20" to="180" dur="1s" begin={`${i * 0.3}s`} repeatCount="indefinite" />
                    <animate attributeName="cy" from="70" to="70" dur="1s" begin={`${i * 0.3}s`} repeatCount="indefinite" />
                  </circle>
                ))
              : null}
            {b
              ? [0, 1, 2].map((i) => (
                  <circle key={`b${i}`} r="3" fill="#00ffb0">
                    <animate attributeName="cx" from="20" to="180" dur="1s" begin={`${i * 0.3}s`} repeatCount="indefinite" />
                    <animate attributeName="cy" from="150" to="150" dur="1s" begin={`${i * 0.3}s`} repeatCount="indefinite" />
                  </circle>
                ))
              : null}
            {y
              ? [0, 1, 2].map((i) => (
                  <circle key={`y${i}`} r="3" fill="#00ffb0">
                    <animate attributeName="cx" from="330" to="480" dur="1s" begin={`${i * 0.3}s`} repeatCount="indefinite" />
                    <animate attributeName="cy" from="110" to="110" dur="1s" begin={`${i * 0.3}s`} repeatCount="indefinite" />
                  </circle>
                ))
              : null}
          </svg>

          <div className="hstack" style={{ marginTop: 10 }}>
            <button className={a ? 'primary' : ''} onClick={() => setA((v) => (v ? 0 : 1))}>
              A = {a}
            </button>
            <button className={b ? 'primary' : ''} onClick={() => setB((v) => (v ? 0 : 1))} disabled={g === 'NOT'}>
              B = {b}
            </button>
            <span className="chip accent">Y = {y}</span>
          </div>
        </div>
      </section>

      <section className="section">
        <h3>진리표</h3>
        <div className="card">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr style={{ color: 'var(--text-dim)', textAlign: 'left' }}>
                <th style={th}>A</th>
                <th style={th}>B</th>
                <th style={th}>{g}(A,B)</th>
              </tr>
            </thead>
            <tbody>
              {[
                [0, 0],
                [0, 1],
                [1, 0],
                [1, 1],
              ].map(([aa, bb]) => (
                <tr key={`${aa}${bb}`}>
                  <td style={td}>{aa}</td>
                  <td style={td}>{bb}</td>
                  <td style={{ ...td, color: eval1(g, aa, bb) ? 'var(--accent)' : 'var(--text-mute)', fontWeight: 600 }}>
                    {eval1(g, aa, bb)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section">
        <h3>여기서 산수로</h3>
        <p>
          A + B = Sum·Carry는 <b>XOR</b>과 <b>AND</b> 하나씩이면 만들어집니다 (half adder). 두 개를 겹치면 full adder,
          그것을 <b>32개 겹치면</b> 32-bit 정수 덧셈기. 곱셈은 이것을 여러 번 반복하는 회로입니다.
          <b> AI 칩의 곱셈기 유닛(MAC)</b>은 이 조합의 아주 정교한 버전입니다.
        </p>
        <pre>{`half_adder(A, B):
  Sum   = A XOR B
  Carry = A AND B`}</pre>
      </section>
    </>
  )
}

const th: React.CSSProperties = { padding: '8px 12px', borderBottom: '1px solid var(--border)', fontWeight: 500 }
const td: React.CSSProperties = { padding: '8px 12px', borderBottom: '1px solid var(--border)', fontFamily: 'var(--mono)' }
