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
        'nMOS/pMOS 스위치 몇 개로 NOT·NAND 게이트가 만들어지고, 논리값이 출력 노드의 전압임을 설명한다.',
        '기본 게이트(AND, OR, NOT, XOR, NAND)의 진리표를 보고 결과를 예측할 수 있다.',
        'A + B가 half-adder(XOR + AND) 두 게이트만으로 만들어짐을 이해한다.',
        'NAND 하나로 모든 논리를 조립할 수 있다는 universal gate 아이디어를 안다.',
      ]} />

      <section id="gate-cmos" className="section">
        <h2>스위치에서 게이트로 (CMOS)</h2>
        <p>
          앞 장의 스위치는 두 종류가 짝으로 쓰입니다. <b>nMOS</b>는 gate가 1일 때 켜지고, <b>pMOS</b>는 반대로 gate가 0일 때 켜집니다.
          게이트 회로는 <b>출력 노드</b> 하나를 두고, pMOS 쪽이 출력을 전원(V+)에 잇는 <b>pull-up</b>,
          nMOS 쪽이 출력을 GND에 잇는 <b>pull-down</b>을 맡도록 짭니다. 둘 중 한쪽만 이어지므로 출력은 항상 V+ 아니면 GND입니다.
          <b> 논리값 1과 0은 바로 이 출력 노드의 전압(높음/낮음)</b>이에요. 스위치 하나의 켜짐·꺼짐이 곧 1·0인 것은 아닙니다.
        </p>
        <div className="grid-2">
          <div className="card">
            <div style={{ fontWeight: 600, marginBottom: 4 }}>NOT (인버터) · 트랜지스터 2개</div>
            <div className="dim" style={{ fontSize: 13, marginBottom: 8 }}>
              pMOS 하나(위, V+ 쪽)와 nMOS 하나(아래, GND 쪽)의 gate를 입력 A에 함께 묶습니다.
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ color: 'var(--text-dim)', textAlign: 'left' }}>
                    <th style={th}>A</th>
                    <th style={th}>pMOS (pull-up)</th>
                    <th style={th}>nMOS (pull-down)</th>
                    <th style={th}>출력 Y</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style={td}>0</td>
                    <td style={td}>켜짐</td>
                    <td style={td}>꺼짐</td>
                    <td style={{ ...td, color: 'var(--accent)', fontWeight: 600 }}>V+ → 1</td>
                  </tr>
                  <tr>
                    <td style={td}>1</td>
                    <td style={td}>꺼짐</td>
                    <td style={td}>켜짐</td>
                    <td style={{ ...td, color: 'var(--text-mute)', fontWeight: 600 }}>GND → 0</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          <div className="card">
            <div style={{ fontWeight: 600, marginBottom: 4 }}>NAND · 트랜지스터 4개</div>
            <div className="dim" style={{ fontSize: 13, marginBottom: 8 }}>
              pMOS 둘은 <b>병렬</b>(하나만 켜져도 V+에 연결), nMOS 둘은 <b>직렬</b>(둘 다 켜져야 GND에 연결).
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ color: 'var(--text-dim)', textAlign: 'left' }}>
                    <th style={th}>A B</th>
                    <th style={th}>pull-up (병렬)</th>
                    <th style={th}>pull-down (직렬)</th>
                    <th style={th}>출력 Y</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    [0, 0],
                    [0, 1],
                    [1, 0],
                    [1, 1],
                  ].map(([aa, bb]) => {
                    const down = aa === 1 && bb === 1
                    return (
                      <tr key={`${aa}${bb}`}>
                        <td style={td}>{aa} {bb}</td>
                        <td style={td}>{down ? '끊김' : '이어짐'}</td>
                        <td style={td}>{down ? '이어짐' : '끊김'}</td>
                        <td style={{ ...td, color: down ? 'var(--text-mute)' : 'var(--accent)', fontWeight: 600 }}>
                          {down ? 'GND → 0' : 'V+ → 1'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <div className="callout">
          AND는 NAND 뒤에 인버터를 붙여 만듭니다(트랜지스터 6개). 그래서 CMOS에서는 AND보다 NAND가 더 싸고 기본적인 게이트예요.
          아래 놀이터부터는 트랜지스터를 잊고 <b>게이트를 상자 하나</b>로 다룹니다.
        </div>
      </section>

      <section id="gate-playground" className="section">
        <h2>게이트 놀이터</h2>
        <p>입력 A, B를 켜고 게이트를 바꿔가며 출력 Y가 어떻게 결정되는지 확인해 보세요.</p>
        <div className="callout">
          <b>먼저 예측해 보세요.</b> NAND 게이트에서 출력 Y가 0이 되는 입력 조합은 네 가지 중 몇 가지일까요?
          위 표의 직렬 nMOS를 떠올려 답한 뒤, 게이트를 NAND로 바꾸고 A·B를 눌러 확인해 보세요.
        </div>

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
              <line x1="20" y1="70" x2="180" y2="70" stroke={a ? '#00ffb0' : '#2b3a45'} strokeWidth="2" />
              <line x1="20" y1="150" x2="180" y2="150" stroke={b ? '#00ffb0' : '#2b3a45'} strokeWidth="2" />
              <line x1="330" y1="110" x2="480" y2="110" stroke={y ? '#00ffb0' : '#2b3a45'} strokeWidth="2" />
  
              <rect x="180" y="50" width="150" height="120" rx="14" fill="#040907" stroke="#1a4434" />
              <text x="255" y="115" textAnchor="middle" fill="#d9e2e7" fontSize="20" fontWeight="700">
                {g}
              </text>
  
              <text x="20" y="60" fill="#b6bfc4" fontSize="12">A = {a}</text>
              <text x="20" y="170" fill="#b6bfc4" fontSize="12">B = {b}</text>
              <text x="480" y="100" fill={y ? '#00ffb0' : '#b6bfc4'} fontSize="12" textAnchor="end">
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
                <th style={th}>{g === 'NOT' ? 'NOT(A) · B는 쓰지 않음' : `${g}(A,B)`}</th>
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
          한 자리 덧셈 A + B의 Sum과 Carry는 <b>XOR</b>과 <b>AND</b> 하나씩이면 만들어집니다 (half adder).
          half adder 두 개에 OR 하나를 더하면 아랫자리에서 올라온 carry까지 받는 full adder,
          그것을 <b>32개 이으면</b> 32-bit 정수 덧셈기. 곱셈은 이 덧셈을 자리를 옮겨 가며 여러 번 반복하는 회로입니다.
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
          이런 식으로 조립됩니다.
        </p>
        <p>
          다만 이것은 <b>"원리상 충분하다"</b>는 뜻이지, 실제 칩이 NAND만으로 만들어진다는 뜻은 아닙니다.
          설계자는 NAND·NOR·XOR·플립플롭·가산기 셀 등 수백~수천 종이 담긴 <b>표준 셀 라이브러리</b>에서 골라 씁니다.
          NAND와 NOR가 그중에서도 기본 블록으로 자주 쓰이는 것은, 위에서 봤듯 CMOS에서 트랜지스터 4개로 되는 가장 싼 게이트이기 때문입니다.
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
            options: ['0', '1', '2', '10 (2진수)'],
            answer: 0,
            explain: 'XOR은 "두 입력이 서로 다를 때만 1". 둘 다 1이면 0이 됩니다. 1+1의 결과 10(2진수)에서 XOR이 맡는 것은 아랫자리(Sum)뿐이고, 윗자리(Carry)는 AND가 만듭니다.',
            review: { label: '진리표', href: 'gate-truth' },
          },
          {
            q: 'half adder에서 Sum과 Carry를 만들어 내는 게이트 조합으로 옳은 것은?',
            options: [
              'Sum = A AND B, Carry = A XOR B',
              'Sum = A XOR B, Carry = A AND B',
              'Sum = A OR B, Carry = A AND B',
              'Sum = A XOR B, Carry = A OR B',
            ],
            answer: 1,
            explain: 'Sum은 다르면 1이니 XOR, Carry는 둘 다 1일 때만 발생하니 AND입니다. OR를 쓰면 1+1에서 Sum이 1이 되거나, 한쪽만 1일 때도 Carry가 생겨 틀립니다.',
            review: { label: '여기서 산수로', href: 'gate-adder' },
          },
          {
            q: 'NAND가 "universal gate"라 불리는 이유는?',
            options: [
              'CMOS에서 가장 빠르게 동작하는 게이트라서',
              'NAND만 조합해도 NOT·AND·OR 등 모든 논리가 만들어져서',
              '트랜지스터 한 개로 만들 수 있는 유일한 게이트라서',
              '실제 칩이 NAND 한 종류만으로 제조되기 때문에',
            ],
            answer: 1,
            explain: 'NAND(또는 NOR) 한 종류만 조합해도 모든 논리 회로를 만들 수 있다는 "원리상 충분함"이 universal의 뜻입니다. 실제 칩은 수백~수천 종의 표준 셀을 섞어 쓰고, NAND는 트랜지스터 4개가 필요합니다.',
            review: { label: 'NAND / NOR', href: 'gate-nand' },
          },
          {
            q: 'CMOS 인버터에 입력 1(높은 전압)을 넣으면 어떤 일이 일어나는가?',
            options: [
              'pMOS가 켜져 출력이 V+에 이어지고 1이 된다',
              'nMOS가 켜져 출력이 GND에 이어지고 0이 된다',
              '두 트랜지스터가 모두 켜져 출력이 중간 전압이 된다',
              '두 트랜지스터가 모두 꺼져 출력이 이전 값을 유지한다',
            ],
            answer: 1,
            explain: '입력이 1이면 nMOS(pull-down)만 켜지고 pMOS는 꺼집니다. 출력 노드가 GND에 이어져 0이 됩니다. 논리값은 이 출력 노드의 전압이에요.',
            review: { label: '스위치에서 게이트로', href: 'gate-cmos' },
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

  const wireColor = (v: number) => (v ? '#00ffb0' : '#2b3a45')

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
          <rect x="180" y="65" width="120" height="60" rx="8" fill="#040907" stroke="#b8b2fc" />
          <text x="240" y="102" textAnchor="middle" fill="#bbaffd" fontSize="16" fontWeight="700">
            XOR
          </text>
  
          {/* AND gate */}
          <rect x="180" y="170" width="120" height="50" rx="8" fill="#040907" stroke="#00ffb0" />
          <text x="240" y="202" textAnchor="middle" fill="#00ffb0" fontSize="16" fontWeight="700">
            AND
          </text>
  
          {/* output Sum */}
          <line x1="300" y1="95" x2="500" y2="95" stroke={wireColor(sum)} strokeWidth="2" />
          <text x="510" y="99" fill={sum ? '#00ffb0' : '#b6bfc4'} fontSize="13" fontWeight="600">
            Sum = {sum}
          </text>
  
          {/* output Carry */}
          <line x1="300" y1="195" x2="500" y2="195" stroke={wireColor(carry)} strokeWidth="2" />
          <text x="510" y="199" fill={carry ? '#00ffb0' : '#b6bfc4'} fontSize="13" fontWeight="600">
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
    background: hot && v ? '#00261a' : hot ? '#050a08' : '#040907',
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
        <span className="chip" style={{ marginLeft: 10 }}>최상위 carry-out = {c}</span>
      </div>
      <div className="dim" style={{ fontSize: 12, marginTop: 8 }}>
        맨 왼쪽(2^3) 자리에서 나온 carry-out이 결과의 다섯 번째 비트입니다. 4비트만 담을 수 있다면 이 값이 1일 때 오버플로우예요.
        32-bit 정수 덧셈기는 이것을 32번 이어붙인 것, 곱셈기는 이 덧셈기를 시프트+반복하는 회로예요.
      </div>
    </div>
  )
}
