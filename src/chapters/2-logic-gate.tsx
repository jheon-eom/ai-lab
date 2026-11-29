import { LabShortcut } from '../components/LabShortcut'
import { useState } from 'react'
import { ChapterHeader } from '../components/ChapterHeader'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'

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

      <LabShortcut anchor="gate-playground" label="직접 살펴보기" />

      <LearningObjectives items={[
        '기본 게이트(AND, OR, NOT, XOR, NAND)의 진리표를 보고 결과를 예측할 수 있다.',
        'A + B가 half-adder(XOR + AND) 두 게이트만으로 만들어짐을 이해한다.',
        'NAND 하나로 모든 논리를 조립할 수 있다는 universal gate 아이디어를 안다.',
      ]} />

      <section id="gate-playground" className="section">
        <h2>게이트 놀이터</h2>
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

          <div className="hscroll-inner diagram-scroll">
            <svg role="img" aria-label="논리 게이트: 입력 A, B와 그 출력" viewBox="0 0 500 220" style={{ minWidth: 420, width: '100%', height: 220, marginTop: 24 }}>
              <line x1="20" y1="70" x2="180" y2="70" stroke={a ? '#43d3e2' : '#2b3a45'} strokeWidth="2" />
              <line x1="20" y1="150" x2="180" y2="150" stroke={b ? '#43d3e2' : '#2b3a45'} strokeWidth="2" />
              <line x1="330" y1="110" x2="480" y2="110" stroke={y ? '#43d3e2' : '#2b3a45'} strokeWidth="2" />
  
              <rect x="180" y="50" width="150" height="120" rx="14" fill="#070f14" stroke="#182737" />
              <text x="255" y="115" textAnchor="middle" fill="#d9e2e7" fontSize="20" fontWeight="700">
                {g}
              </text>
  
              <text x="20" y="60" fill="#b6bfc4" fontSize="12">A = {a}</text>
              <text x="20" y="170" fill="#b6bfc4" fontSize="12">B = {b}</text>
              <text x="480" y="100" fill={y ? '#43d3e2' : '#b6bfc4'} fontSize="12" textAnchor="end">
                Y = {y}
              </text>
  
              {/* electrons */}
              {a
                ? [0, 1, 2].map((i) => (
                    <circle key={`a${i}`} r="3" fill="#43d3e2">
                      <animate attributeName="cx" from="20" to="180" dur="1s" begin={`${i * 0.3}s`} repeatCount="indefinite" />
                      <animate attributeName="cy" from="70" to="70" dur="1s" begin={`${i * 0.3}s`} repeatCount="indefinite" />
                    </circle>
                  ))
                : null}
              {b
                ? [0, 1, 2].map((i) => (
                    <circle key={`b${i}`} r="3" fill="#43d3e2">
                      <animate attributeName="cx" from="20" to="180" dur="1s" begin={`${i * 0.3}s`} repeatCount="indefinite" />
                      <animate attributeName="cy" from="150" to="150" dur="1s" begin={`${i * 0.3}s`} repeatCount="indefinite" />
                    </circle>
                  ))
                : null}
              {y
                ? [0, 1, 2].map((i) => (
                    <circle key={`y${i}`} r="3" fill="#43d3e2">
                      <animate attributeName="cx" from="330" to="480" dur="1s" begin={`${i * 0.3}s`} repeatCount="indefinite" />
                      <animate attributeName="cy" from="110" to="110" dur="1s" begin={`${i * 0.3}s`} repeatCount="indefinite" />
                    </circle>
                  ))
                : null}
            </svg>
          </div>

          <div className="hstack" style={{ marginTop: 10 }}>
            <button className={a ? 'primary' : ''} onClick={() => setA((v) => (v ? 0 : 1))}>
              A = {a}
            </button>
            <button className={b ? 'primary' : ''} onClick={() => setB((v) => (v ? 0 : 1))} disabled={g === 'NOT'}>
              B = {b}
            </button>
            <span className="chip accent">Y = {y}</span>
          </div>
          <div className="dim" style={{ fontSize: 12, marginTop: 8 }}>
            <b>NOT</b>은 단항 게이트라 <b>입력 A만</b> 사용합니다. B 입력은 비활성화되어 있어요.
          </div>
        </div>
      </section>

      <section id="gate-truth" className="section">
        <h2>진리표</h2>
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

      <section id="gate-adder" className="section">
        <h2>여기서 산수로</h2>
        <p>
          A + B = Sum·Carry는 <b>XOR</b>과 <b>AND</b> 하나씩이면 만들어집니다 (half adder). 두 개를 겹치면 full adder,
          그것을 <b>32개 겹치면</b> 32-bit 정수 덧셈기. 곱셈은 이것을 여러 번 반복하는 회로입니다.
          <b> AI 칩의 곱셈기 유닛(MAC)</b>은 이 조합의 아주 정교한 버전입니다.
        </p>
        <HalfAdderDemo />
        <pre>{`half_adder(A, B):
  Sum   = A XOR B
  Carry = A AND B`}</pre>
        <RippleAdderDemo />
      </section>

      <section id="gate-nand" className="section">
        <h2>NAND / NOR: universal gate</h2>
        <p>
          더 놀라운 사실: <b>NAND만 있어도</b>(또는 NOR만 있어도) 세상의 <b>모든 논리 회로</b>를 만들 수 있습니다.
          이 성질을 <b>universal gate</b>라고 부릅니다. NOT은 두 입력을 묶은 NAND, AND는 NAND 두 개, OR는 NAND 셋 …
          이런 식으로 조립됩니다. 그래서 실리콘 파운드리는 이 한두 종류를 극도로 최적화해서 찍고,
          디자이너는 그 위에서 원하는 로직을 조립합니다.
        </p>
        <pre>{`NOT(A)     = NAND(A, A)
AND(A,B)   = NAND( NAND(A,B), NAND(A,B) )
OR(A,B)    = NAND( NAND(A,A), NAND(B,B) )`}</pre>
      </section>

      <Quiz
        chapterId="logic-gate"
        questions={[
          {
            q: 'XOR(1, 1)의 값은?',
            options: ['0', '1', 'undefined', '−1'],
            answer: 0,
            explain: 'XOR은 "두 입력이 서로 다를 때만 1". 둘 다 1이면 0이 됩니다.',
            review: { label: '진리표', href: 'gate-truth' },
          },
          {
            q: 'half adder에서 Sum과 Carry를 만들어 내는 게이트 조합으로 옳은 것은?',
            options: [
              'Sum = A AND B, Carry = A XOR B',
              'Sum = A XOR B, Carry = A AND B',
              'Sum = A OR B, Carry = A NOT',
              'Sum = A NAND B, Carry = A OR B',
            ],
            answer: 1,
            explain: 'Sum은 다르면 1이니 XOR, Carry는 둘 다 1일 때만 발생하니 AND입니다.',
            review: { label: '여기서 산수로', href: 'gate-adder' },
          },
          {
            q: 'NAND가 "universal gate"라 불리는 이유는?',
            options: [
              '가장 빠른 게이트라서',
              'NAND만 조립해서 NOT/AND/OR/XOR 등 모든 논리를 만들 수 있어서',
              '트랜지스터가 필요 없어서',
              '가장 많이 팔려서',
            ],
            answer: 1,
            explain: 'NAND(또는 NOR) 하나로 세상의 모든 논리 회로를 만들 수 있어요. 그래서 파운드리는 이 한 종류를 극도로 최적화합니다.',
            review: { label: 'NAND / NOR', href: 'gate-nand' },
          },
        ]}
      />
    </>
  )
}

const th: React.CSSProperties = { padding: '8px 12px', borderBottom: '1px solid var(--border)', fontWeight: 500 }
const td: React.CSSProperties = { padding: '8px 12px', borderBottom: '1px solid var(--border)', fontFamily: 'var(--mono)' }

function HalfAdderDemo() {
  const [a, setA] = useState(1)
  const [b, setB] = useState(1)
  const sum = a ^ b
  const carry = a & b

  const wireColor = (v: number) => (v ? '#43d3e2' : '#2b3a45')

  return (
    <div className="card padded">
      <div className="hstack" style={{ justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>Half Adder</div>
          <div className="dim" style={{ fontSize: 13 }}>
            XOR로 Sum, AND로 Carry. 이 두 게이트 조합이 1비트 덧셈기입니다.
          </div>
        </div>
        <div className="hstack">
          <button className={a ? 'primary' : ''} onClick={() => setA((v) => (v ? 0 : 1))}>
            A = {a}
          </button>
          <button className={b ? 'primary' : ''} onClick={() => setB((v) => (v ? 0 : 1))}>
            B = {b}
          </button>
        </div>
      </div>

      <div className="hscroll-inner diagram-scroll">
        <svg role="img" aria-label="반가산기: 입력 A, B에서 합과 자리올림이 나오는 회로" viewBox="0 0 560 240" style={{ minWidth: 470, width: '100%', height: 240, marginTop: 16 }}>
          {/* input A */}
          <text x="20" y="55" fill="#b6bfc4" fontSize="12">A = {a}</text>
          <line x1="40" y1="70" x2="180" y2="70" stroke={wireColor(a)} strokeWidth="2" />
          <line x1="120" y1="70" x2="120" y2="180" stroke={wireColor(a)} strokeWidth="2" />
          <line x1="120" y1="180" x2="180" y2="180" stroke={wireColor(a)} strokeWidth="2" />
  
          {/* input B */}
          <text x="20" y="115" fill="#b6bfc4" fontSize="12">B = {b}</text>
          <line x1="40" y1="130" x2="180" y2="130" stroke={wireColor(b)} strokeWidth="2" />
          <line x1="150" y1="130" x2="150" y2="200" stroke={wireColor(b)} strokeWidth="2" />
          <line x1="150" y1="200" x2="180" y2="200" stroke={wireColor(b)} strokeWidth="2" />
  
          {/* XOR gate */}
          <rect x="180" y="65" width="120" height="60" rx="8" fill="#070f14" stroke="#b8b2fc" />
          <text x="240" y="102" textAnchor="middle" fill="#bbaffd" fontSize="16" fontWeight="700">
            XOR
          </text>
  
          {/* AND gate */}
          <rect x="180" y="170" width="120" height="50" rx="8" fill="#070f14" stroke="#43d3e2" />
          <text x="240" y="202" textAnchor="middle" fill="#43d3e2" fontSize="16" fontWeight="700">
            AND
          </text>
  
          {/* output Sum */}
          <line x1="300" y1="95" x2="500" y2="95" stroke={wireColor(sum)} strokeWidth="2" />
          <text x="510" y="99" fill={sum ? '#43d3e2' : '#b6bfc4'} fontSize="13" fontWeight="600">
            Sum = {sum}
          </text>
  
          {/* output Carry */}
          <line x1="300" y1="195" x2="500" y2="195" stroke={wireColor(carry)} strokeWidth="2" />
          <text x="510" y="199" fill={carry ? '#43d3e2' : '#b6bfc4'} fontSize="13" fontWeight="600">
            Carry = {carry}
          </text>
        </svg>
      </div>

      <div className="hstack" style={{ marginTop: 8 }}>
        <span className="chip">{a} + {b} = {(carry << 1) | sum} (2진수 {carry}{sum})</span>
      </div>
    </div>
  )
}

function RippleAdderDemo() {
  const [a, setA] = useState(0b1011) // 11
  const [b, setB] = useState(0b0110) // 6
  const bits = 4
  const sum = (a + b) & ((1 << (bits + 1)) - 1)

  const bitAt = (n: number, i: number) => (n >> i) & 1
  const cells: { ai: number; bi: number; cin: number; s: number; cout: number }[] = []
  let c = 0
  for (let i = 0; i < bits; i++) {
    const ai = bitAt(a, i)
    const bi = bitAt(b, i)
    const s = ai ^ bi ^ c
    const cout = (ai & bi) | (c & (ai ^ bi))
    cells.push({ ai, bi, cin: c, s, cout })
    c = cout
  }

  const cell = (v: number, hot: boolean) => ({
    width: 36,
    height: 36,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
    fontFamily: 'var(--mono)',
    fontSize: 13,
    background: hot && v ? '#002528' : hot ? '#081015' : '#070f14',
    color: hot && v ? 'var(--accent)' : hot ? 'var(--warn)' : v ? 'var(--text)' : 'var(--text-mute)',
    border: `1px solid ${hot ? (v ? 'var(--accent-dim)' : '#251e06') : 'var(--border)'}`,
    fontWeight: 600,
  })

  return (
    <div className="card padded" style={{ marginTop: 16 }}>
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>4-bit Ripple-Carry Adder</div>
          <div className="dim" style={{ fontSize: 13 }}>
            Full Adder 4개를 이어붙이면 4-bit 정수 덧셈기가 됩니다. Carry가 오른쪽에서 왼쪽으로 흘러갑니다.
          </div>
        </div>
        <div className="hstack">
          <button onClick={() => { setA(Math.floor(Math.random() * 16)); setB(Math.floor(Math.random() * 16)) }}>
            random
          </button>
        </div>
      </div>

      <div className="hstack" style={{ gap: 20, alignItems: 'flex-start' }}>
        <div>
          <div className="dim mono" style={{ fontSize: 11, marginBottom: 6 }}>A = {a}</div>
          <input aria-label="A 값 (0~15)"
            type="range" min="0" max="15" value={a}
            onChange={(e) => setA(Number(e.target.value))}
            style={{ width: 140 }}
          />
        </div>
        <div>
          <div className="dim mono" style={{ fontSize: 11, marginBottom: 6 }}>B = {b}</div>
          <input aria-label="B 값 (0~15)"
            type="range" min="0" max="15" value={b}
            onChange={(e) => setB(Number(e.target.value))}
            style={{ width: 140 }}
          />
        </div>
      </div>

      <div style={{ overflowX: 'auto', marginTop: 20 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '80px repeat(4, 1fr)', gap: 8, minWidth: 480 }}>
          <div className="mono dim" style={{ fontSize: 11, alignSelf: 'center' }}>bit position</div>
          {[3, 2, 1, 0].map((i) => (
            <div key={i} className="mono mute" style={{ fontSize: 11, textAlign: 'center' }}>2^{i}</div>
          ))}

          <div className="mono dim" style={{ fontSize: 12, alignSelf: 'center' }}>A</div>
          {[3, 2, 1, 0].map((i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'center' }}>
              <div style={cell(cells[i].ai, false)}>{cells[i].ai}</div>
            </div>
          ))}

          <div className="mono dim" style={{ fontSize: 12, alignSelf: 'center' }}>B</div>
          {[3, 2, 1, 0].map((i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'center' }}>
              <div style={cell(cells[i].bi, false)}>{cells[i].bi}</div>
            </div>
          ))}

          <div className="mono dim" style={{ fontSize: 12, alignSelf: 'center' }}>Cin (from →)</div>
          {[3, 2, 1, 0].map((i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'center' }}>
              <div style={cell(cells[i].cin, true)}>{cells[i].cin}</div>
            </div>
          ))}

          <div className="mono accent" style={{ fontSize: 12, alignSelf: 'center' }}>Sum</div>
          {[3, 2, 1, 0].map((i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'center' }}>
              <div style={cell(cells[i].s, false)}>{cells[i].s}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="mono" style={{ marginTop: 16, fontSize: 14 }}>
        {a.toString(2).padStart(4, '0')} + {b.toString(2).padStart(4, '0')} ={' '}
        <span className="accent">{sum.toString(2).padStart(5, '0')}</span>
        <span className="dim"> ({a} + {b} = {sum})</span>
      </div>
      <div className="dim" style={{ fontSize: 12, marginTop: 8 }}>
        최상위 자리에 carry가 있으면 오버플로우. 32-bit 정수 덧셈기는 이것을 32번 이어붙인 것,
        곱셈기는 이 덧셈기를 시프트+반복하는 회로예요.
      </div>
    </div>
  )
}
