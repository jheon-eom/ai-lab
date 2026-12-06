import { LabShortcut } from '../components/LabShortcut'
import { useState } from 'react'
import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterTerms } from '../components/ChapterTerms'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'
import { Term } from '../components/Term'
import { PracticeFigure } from '../viz/PracticeFigures'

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

/** 놀이터에서 고른 게이트가 하는 일. 버튼만 눌러 보며 규칙을 짐작하지 않도록 말로 먼저 보여 준다. */
const GATE_INFO: Record<Gate, { rule: string; analogy?: string }> = {
  AND: {
    rule: '두 입력이 모두 1일 때만 1',
    analogy: '전등에 스위치 두 개를 일렬로(직렬) 이은 것과 같습니다. 둘 다 켜야 불이 들어옵니다.',
  },
  OR: {
    rule: '입력 중 하나라도 1이면 1',
    analogy: '전등에 스위치 두 개를 나란히(병렬) 이은 것과 같습니다. 어느 하나만 켜도 불이 들어옵니다.',
  },
  XOR: {
    rule: '두 입력이 서로 다를 때만 1',
    analogy: '계단 아래와 위의 전등 스위치처럼, 어느 쪽이든 하나를 바꿀 때마다 불이 바뀝니다.',
  },
  NAND: { rule: 'AND의 결과를 뒤집은 것. 두 입력이 모두 1일 때만 0' },
  NOT: { rule: '입력 하나를 뒤집습니다. 0이면 1, 1이면 0' },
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
        lead="트랜지스터 몇 개를 이으면 '둘 다 켜졌는가' 같은 간단한 판단을 하는 논리 게이트가 됩니다. 논리 게이트를 이으면 덧셈 회로(가산기)가, 덧셈 회로를 이으면 곱셈 회로가 됩니다."
      />

      <LabShortcut anchor="gate-playground" label="직접 살펴보기" />

      <LearningObjectives items={[
        '기본 게이트(AND, OR, NOT, XOR, NAND)가 하는 일을 말로 설명하고, 진리표를 보고 결과를 예측할 수 있다.',
        '트랜지스터 몇 개로 NOT·NAND 게이트를 만드는 방법(CMOS)과, 논리값 0·1이 출력 지점의 전압이라는 점을 설명한다.',
        '2진수 1 + 1 = 10을 이해하고, 반가산기(XOR + AND)가 한 자리 덧셈을 하는 원리를 설명한다.',
        'NAND 하나로 모든 논리를 만들 수 있다는 만능 게이트(universal gate) 아이디어를 안다.',
      ]} />

      <ChapterTerms ids={['logic-gate', 'truth-table', 'cmos', 'adder', 'mac']} />

      <section id="gate-playground" className="section">
        <h2>게이트 놀이터</h2>
        <p>
          <Term id="logic-gate">논리 게이트</Term>는 0과 1을 받아 정해진 규칙대로 0이나 1을 내보내는 작은 회로입니다.
          입력 A, B를 켜고 게이트를 바꿔 가며 출력 Y가 어떻게 정해지는지 확인해 보세요.
        </p>
        <div className="callout">
          <b>먼저 예측해 보세요.</b> NAND는 AND의 결과를 뒤집은 게이트입니다. 네 가지 입력 조합(00, 01, 10, 11) 가운데
          NAND의 출력 Y가 0이 되는 것은 몇 가지일까요? 답을 정한 뒤 게이트를 NAND로 바꾸고 A·B를 눌러 확인해 보세요.
        </div>

        <div className="card padded">
          <div className="hstack" style={{ gap: 20 }}>
            <div>
              <div className="dim mono" style={{ fontSize: 11 }}>게이트 고르기</div>
              <div className="hstack" style={{ marginTop: 6 }}>
                {(['AND', 'OR', 'XOR', 'NAND', 'NOT'] as Gate[]).map((x) => (
                  <button key={x} className={g === x ? 'primary' : ''} aria-pressed={g === x} onClick={() => setG(x)}>
                    {x}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div aria-live="polite" style={{ marginTop: 12 }}>
            <div style={{ fontSize: 15 }}>
              <b className="accent">{g}</b> · {GATE_INFO[g].rule}
            </div>
            {GATE_INFO[g].analogy ? (
              <div className="dim" style={{ fontSize: 13, marginTop: 4 }}>{GATE_INFO[g].analogy}</div>
            ) : null}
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
            <button className={a ? 'primary' : ''} aria-pressed={a === 1} onClick={() => setA((v) => (v ? 0 : 1))}>
              A = {a}
            </button>
            <button className={b ? 'primary' : ''} aria-pressed={b === 1} onClick={() => setB((v) => (v ? 0 : 1))} disabled={g === 'NOT'}>
              B = {b}
            </button>
            <span className="chip accent">Y = {y}</span>
          </div>
          <div className="dim" style={{ fontSize: 12, marginTop: 8 }}>
            <b>NOT</b>은 입력을 하나만 받는 게이트라 <b>A만</b> 씁니다. NOT을 고르면 B 버튼은 꺼 둡니다.
          </div>
        </div>
      </section>

      <section id="gate-truth" className="section">
        <h2>진리표</h2>
        <p>
          <Term id="truth-table">진리표</Term>는 가능한 입력 조합마다 출력을 빠짐없이 적은 표입니다. 위 놀이터에서 고른
          게이트의 표가 나옵니다.
        </p>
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

      <section id="gate-cmos" className="section">
        <h2>스위치로 게이트 만들기 (CMOS)</h2>
        <p>
          앞 장의 트랜지스터(nMOS)는 손잡이(게이트)에 1이 들어오면 켜집니다. 여기에는 반대로 동작하는 짝이 있습니다.{' '}
          <b>pMOS</b>는 손잡이에 0이 들어올 때 켜집니다. 이 둘을 짝지어 게이트를 만드는 방식을{' '}
          <Term id="cmos">CMOS</Term>라고 부르며, 오늘날 칩 대부분이 이렇게 만들어집니다.
        </p>
        <p>
          게이트 회로는 <b>출력 지점</b>(출력 노드) 하나를 두고, pMOS 쪽은 출력을 전원(V+)에 잇고(위쪽 연결, pull-up)
          nMOS 쪽은 출력을 GND에 잇도록(아래쪽 연결, pull-down) 짭니다. 둘 중 한쪽만 이어지므로 출력은 항상 V+ 아니면
          GND입니다. <b>논리값 1과 0은 바로 이 출력 지점의 전압(높음/낮음)</b>입니다. 스위치 하나의 켜짐·꺼짐이 곧 1·0인
          것은 아닙니다.
        </p>
        <div className="grid-2">
          <div className="card">
            <div style={{ fontWeight: 600, marginBottom: 4 }}>NOT (인버터) · 트랜지스터 2개</div>
            <div className="dim" style={{ fontSize: 13, marginBottom: 8 }}>
              pMOS 하나(위, V+ 쪽)와 nMOS 하나(아래, GND 쪽)의 손잡이(게이트)를 입력 A에 함께 묶습니다.
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ color: 'var(--text-dim)', textAlign: 'left' }}>
                    <th style={th}>A</th>
                    <th style={th}>pMOS (위쪽 연결)</th>
                    <th style={th}>nMOS (아래쪽 연결)</th>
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
              pMOS 둘은 <b>병렬</b>(하나만 켜져도 V+에 연결), nMOS 둘은 <b>직렬</b>(둘 다 켜져야 GND에 연결). 놀이터의
              전등 비유와 같은 직렬·병렬입니다.
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ color: 'var(--text-dim)', textAlign: 'left' }}>
                    <th style={th}>A B</th>
                    <th style={th}>위쪽 연결 (병렬)</th>
                    <th style={th}>아래쪽 연결 (직렬)</th>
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
          AND는 NAND 뒤에 NOT을 붙여 만듭니다(트랜지스터 6개). 그래서 CMOS에서는 AND보다 NAND가 더 싸고 기본적인
          게이트입니다. 다음 섹션부터는 다시 트랜지스터를 잊고 <b>게이트를 상자 하나</b>로 다룹니다.
        </div>
      </section>

      <section id="gate-adder" className="section">
        <h2>여기서 산수로</h2>
        <p>
          덧셈 회로를 보기 전에 2진수 덧셈부터 짚겠습니다. 2진수는 0과 1 두 숫자만 씁니다. 십진수에서 9 + 1이 한 자리를
          넘쳐 10이 되며 윗자리로 1을 올리듯, 2진수에서는 1 + 1이 넘쳐 <b>10</b>(십진수로 2)이 됩니다. 이때 아랫자리에
          남는 0을 <b>합</b>(Sum), 윗자리로 올라가는 1을 <b>자리올림</b>(Carry)이라고 부릅니다.
        </p>
        <pre>{`A + B   자리올림   합
0 + 0      0       0
0 + 1      0       1
1 + 0      0       1
1 + 1      1       0     ← 2진수 10`}</pre>
        <p>
          표를 보면 합은 두 입력이 서로 다를 때만 1(XOR), 자리올림은 둘 다 1일 때만 1(AND)입니다. 그래서 한 자리 덧셈은{' '}
          <b>XOR</b>과 <b>AND</b> 하나씩이면 만들어지고, 이것을 <Term id="adder">반가산기</Term>(half adder)라고
          부릅니다.
        </p>
        <HalfAdderDemo />
        <pre>{`반가산기(A, B):
  합       = A XOR B
  자리올림 = A AND B`}</pre>
        <p>
          반가산기 두 개에 OR 하나를 더하면 아랫자리에서 올라온 자리올림까지 받아 더하는 <b>전가산기</b>(full adder)가
          됩니다. 전가산기를 4개 이으면 4비트 덧셈기, <b>32개 이으면</b> 32비트 정수 덧셈기입니다.
        </p>
        <RippleAdderDemo />
      </section>

      <section id="gate-nand" className="section">
        <h2>NAND / NOR: 만능 게이트</h2>
        <p>
          <b>NAND만 있어도</b>(또는 NOR만 있어도) <b>모든 논리 회로</b>를 만들 수 있습니다. 이 성질을 만능
          게이트(universal gate)라고 부릅니다. NOT은 두 입력을 묶은 NAND, AND는 NAND 두 개, OR는 NAND 셋으로
          만듭니다.
        </p>
        <PracticeFigure id="nand-universal" />
        <p>
          다만 이것은 <b>"원리상 충분하다"</b>는 뜻이지, 실제 칩이 NAND만으로 만들어진다는 뜻은 아닙니다.
          설계자는 NAND·NOR·XOR·플립플롭·가산기 셀 등 수백~수천 종이 담긴 <b>표준 셀 라이브러리</b>에서 골라 씁니다.
          NAND와 NOR가 그중에서도 기본 블록으로 자주 쓰이는 것은, 위에서 봤듯 CMOS에서 트랜지스터 4개로 되는 가장 싼
          게이트이기 때문입니다.
        </p>
        <pre>{`NOT(A)     = NAND(A, A)
AND(A,B)   = NAND( NAND(A,B), NAND(A,B) )
OR(A,B)    = NAND( NAND(A,A), NAND(B,B) )`}</pre>
      </section>

      <section id="gate-to-ai" className="section">
        <h2>덧셈에서 곱셈으로, 그리고 AI로</h2>
        <p>
          곱셈은 <b>자리를 옮긴 덧셈 여러 개를 더하는 일</b>입니다. 2진수 1011 × 101은 1011을 한 번, 두 자리 옮겨 한 번
          더하면 됩니다.
        </p>
        <pre>{`      1011    (11)
  ×    101    (5)
  --------
      1011    ← 1011 × 1
    101100    ← 1011 × 1, 두 자리 옮김 (가운데 0은 건너뜀)
  --------
    110111    (55)`}</pre>
        <p>
          그래서 곱셈 회로도 결국 덧셈 회로로 만듭니다. AI 칩의 <Term id="mac">곱셈-누산</Term>(MAC) 회로는 이 조합을
          아주 정교하게 다듬은 것입니다. 최신 GPU 한 장에는 이런 회로가 아주 많이 들어 있어서, 클럭 한 박자에{' '}
          <b>수십만 번</b>의 곱셈-누산을 동시에 처리합니다. 왜 회로를 이렇게 많이 두는지는 다음 장{' '}
          <a href="#cpu-gpu">CPU vs GPU</a>에서 봅니다.
        </p>
      </section>

      <Quiz
        chapterId="logic-gate"
        questions={[
          {
            q: 'XOR(1, 1)의 값은?',
            options: ['0', '1', '2', '10 (2진수)'],
            answer: 0,
            explain: 'XOR은 "두 입력이 서로 다를 때만 1". 둘 다 1이면 0이 됩니다. 1 + 1의 결과 10(2진수)에서 XOR이 맡는 것은 아랫자리(합)뿐이고, 윗자리(자리올림)는 AND가 만듭니다.',
            review: { label: '진리표', href: 'gate-truth' },
          },
          {
            q: '반가산기에서 합(Sum)과 자리올림(Carry)을 만들어 내는 게이트 조합으로 옳은 것은?',
            options: [
              '합 = A AND B, 자리올림 = A XOR B',
              '합 = A XOR B, 자리올림 = A AND B',
              '합 = A OR B, 자리올림 = A AND B',
              '합 = A XOR B, 자리올림 = A OR B',
            ],
            answer: 1,
            explain: '합은 두 입력이 다를 때 1이니 XOR, 자리올림은 둘 다 1일 때만 생기니 AND입니다. OR를 쓰면 1 + 1에서 합이 1이 되거나, 한쪽만 1일 때도 자리올림이 생겨 틀립니다.',
            review: { label: '여기서 산수로', href: 'gate-adder' },
          },
          {
            q: 'NAND가 "만능 게이트(universal gate)"라 불리는 이유는?',
            options: [
              'CMOS에서 가장 빠르게 동작하는 게이트라서',
              'NAND만 조합해도 NOT·AND·OR 등 모든 논리가 만들어져서',
              '트랜지스터 한 개로 만들 수 있는 유일한 게이트라서',
              '실제 칩이 NAND 한 종류만으로 제조되기 때문에',
            ],
            answer: 1,
            explain: 'NAND(또는 NOR) 한 종류만 조합해도 모든 논리 회로를 만들 수 있다는 "원리상 충분함"이 만능의 뜻입니다. 실제 칩은 수백~수천 종의 표준 셀을 섞어 쓰고, NAND는 트랜지스터 4개가 필요합니다.',
            review: { label: 'NAND / NOR', href: 'gate-nand' },
          },
          {
            q: 'CMOS로 만든 NOT 게이트(인버터)에 입력 1(높은 전압)을 넣으면 어떤 일이 일어나는가?',
            options: [
              'pMOS가 켜져 출력이 V+에 이어지고 1이 된다',
              'nMOS가 켜져 출력이 GND에 이어지고 0이 된다',
              '두 트랜지스터가 모두 켜져 출력이 중간 전압이 된다',
              '두 트랜지스터가 모두 꺼져 출력이 이전 값을 유지한다',
            ],
            answer: 1,
            explain: '입력이 1이면 nMOS(아래쪽 연결)만 켜지고 pMOS는 꺼집니다. 출력 지점이 GND에 이어져 0이 됩니다. 논리값은 이 출력 지점의 전압이에요.',
            review: { label: '스위치로 게이트 만들기', href: 'gate-cmos' },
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
          <div style={{ fontSize: 15, fontWeight: 600 }}>반가산기</div>
          <div className="dim" style={{ fontSize: 13 }}>
            XOR로 합, AND로 자리올림. 이 두 게이트가 한 자리(1비트) 덧셈기입니다.
          </div>
        </div>
        <div className="hstack">
          <button className={a ? 'primary' : ''} aria-pressed={a === 1} onClick={() => setA((v) => (v ? 0 : 1))}>
            A = {a}
          </button>
          <button className={b ? 'primary' : ''} aria-pressed={b === 1} onClick={() => setB((v) => (v ? 0 : 1))}>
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

          {/* output: sum */}
          <line x1="300" y1="95" x2="470" y2="95" stroke={wireColor(sum)} strokeWidth="2" />
          <text x="480" y="99" fill={sum ? '#00ffb0' : '#b6bfc4'} fontSize="13" fontWeight="600">
            합 = {sum}
          </text>

          {/* output: carry */}
          <line x1="300" y1="195" x2="470" y2="195" stroke={wireColor(carry)} strokeWidth="2" />
          <text x="480" y="199" fill={carry ? '#00ffb0' : '#b6bfc4'} fontSize="13" fontWeight="600">
            자리올림 = {carry}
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
          <div style={{ fontSize: 15, fontWeight: 600 }}>4비트 덧셈기</div>
          <div className="dim" style={{ fontSize: 13 }}>
            전가산기 4개를 이어 붙였습니다. 자리올림이 오른쪽(낮은 자리)에서 왼쪽(높은 자리)으로 차례로 넘어갑니다.
          </div>
        </div>
        <div className="hstack">
          <button onClick={() => { setA(Math.floor(Math.random() * 16)); setB(Math.floor(Math.random() * 16)) }}>
            무작위 값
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
        <div style={{ display: 'grid', gridTemplateColumns: '96px repeat(4, 1fr)', gap: 8, minWidth: 480 }}>
          <div className="mono dim" style={{ fontSize: 11, alignSelf: 'center' }}>자리</div>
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

          <div className="mono dim" style={{ fontSize: 12, alignSelf: 'center' }}>올라온 자리올림</div>
          {[3, 2, 1, 0].map((i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'center' }}>
              <div style={cell(cells[i].cin, true)}>{cells[i].cin}</div>
            </div>
          ))}

          <div className="mono accent" style={{ fontSize: 12, alignSelf: 'center' }}>합</div>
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
        <span className="chip" style={{ marginLeft: 10 }}>맨 윗자리 자리올림 = {c}</span>
      </div>
      <div className="dim" style={{ fontSize: 12, marginTop: 8 }}>
        맨 왼쪽(2^3) 자리에서 나온 자리올림이 결과의 다섯 번째 비트입니다. 4비트만 담을 수 있다면 이 값이 1일 때
        넘침(오버플로)이 생깁니다. 32비트 정수 덧셈기는 전가산기 32개를 이어 붙인 것입니다.
      </div>
    </div>
  )
}
