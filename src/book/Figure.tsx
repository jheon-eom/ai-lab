import { useEffect, useState } from 'react'
import { pages, type Topic } from './pages'

const ink = '#edf1f8',
  teal = 'var(--mint)',
  gold = '#ffc386',
  stripe = '#1b3738',
  muted = 'var(--muted)'
function box(x: number, y: number, w: number, text: string, on = false, h = 40) {
  return (
    <g key={x + '-' + y}>
      <rect
        x={x - w / 2}
        y={y - h / 2}
        width={w}
        height={h}
        rx={7}
        stroke={on ? teal : '#506075'}
        fill={on ? teal : '#222b38'}
      />
      <text x={x} y={y + 6} fill={on ? '#0d1b21' : ink} fontSize={text.length > 9 ? 15 : 18}>
        {text}
      </text>
    </g>
  )
}
function arrow(x: number, y: number, to: number, end: number, on = true) {
  return (
    <path
      d={`M${x} ${y} C${(x + to) / 2} ${y} ${(x + to) / 2} ${end} ${to} ${end}`}
      stroke={on ? teal : '#8391a5'}
      strokeWidth={on ? 2.4 : 1.5}
      strokeDasharray={on ? undefined : '5 4'}
      markerEnd="url(#bk-arrow)"
      fill="none"
    />
  )
}
const rows: Partial<Record<Topic, [string, string[], number[]][]>> = {
  'day-one': [
    ['앞 단어', ['나는', '나는', '너는', '나는'], [0, 1, 3]],
    ['뒤 단어', ['사과', '배', '배', '사과'], [0, 1, 3]],
    ['사과 비율', ['✓', '−', '제외', '✓'], [0, 3]],
  ],
  trigram: [
    ['앞 두 단어', ['어제 나는', '오늘 나는'], []],
    ['내일 나는', ['불일치', '불일치'], []],
    ['나는', ['배를', '사과를'], [0, 1]],
  ],
  embedding: [
    ['번호', ['1', '0', '1'], [0]],
    ['조회할 행', ['1번 행', '0번 행', '1번 행'], [0, 2]],
    ['벡터', ['8, 3', '2, 5', '8, 3'], [0, 1, 2]],
  ],
  clean: [
    ['학습 후보', ['␣수정 완료␣', '점검 중', '배포 대기'], [0]],
    ['공백 정리', ['수정 완료', '점검 중', '배포 대기'], [0]],
    ['학습 자료', ['제외', '점검 중', '배포 대기'], [1, 2]],
  ],
  bpe: [
    ['분리', ['A', 'B', 'A', 'B', 'C'], []],
    ['이웃 쌍', ['AB', 'BA', 'AB', 'BC'], [0, 2]],
    ['병합', ['AB', 'AB', 'C'], [0, 1]],
  ],
  sequence: [
    ['원문', ['A', 'B', 'C', 'D'], []],
    ['입력', ['A', 'B', 'C', '·'], [0, 1, 2]],
    ['정답', ['B', 'C', 'D', '·'], [0, 1, 2]],
  ],
  chat: [
    ['역할', ['질문', '질문', '질문', '답', '답'], [3, 4]],
    ['채점', ['0', '0', '0', '1', '1'], [3, 4]],
    ['손실', ['−', '−', '−', '0.2', '0.4'], [3, 4]],
  ],
  cache: [
    ['저장', ['A', 'B', 'C', 'D'], []],
    ['새 요청', ['A', 'B', 'X', 'D'], [2]],
    ['재사용', ['A', 'B', '−', '−'], [0, 1]],
  ],
  decoder: [
    ['입력', ['서버', '·', '·'], [0]],
    ['첫 출력', ['서버', '복구', '·'], [1]],
    ['다음 입력과 출력', ['서버', '복구', '완료'], [2]],
  ],
  spec: [
    ['원문', ['L1', '3'], [1]],
    ['생성 결과', ['L1', '4'], [1]],
    ['대조', ['행 일치', '값 불일치'], [0]],
  ],
  harness: [
    ['기대값', ['3', '0'], [0, 1]],
    ['수정 1', ['3', '예외'], [0]],
    ['수정 2', ['3', '0'], [0, 1]],
  ],
  deploy: [
    ['예보', ['12점', '근거 없음'], []],
    ['정산', ['12점', '검산 통과'], [1]],
    ['배포 범위', ['24점', '정산만 검토'], [1]],
  ],
}
const pairs: Partial<Record<Topic, string[][]>> = {
  evaluation: [['½', '⅛'], ['1비트', '3비트'], ['PPL 4']],
  neuron: [['2', '1'], ['2 × 3', '1 × −1'], ['5 − 1 = 4']],
  matrix: [
    ['2', '1'],
    ['3 × 2 + 4 × 1', '1 × 2 − 1 × 1'],
    ['10', '1'],
  ],
  mlp: [['−2', '2'], ['0', '2'], ['0 + 2 = 2']],
  softmax: [
    ['−1', '0'],
    ['0.368', '1'],
    ['26.9%', '73.1%'],
  ],
  language: [
    ['1', '2'],
    ['사과 1', '배 2'],
    ['26.9%', '73.1%'],
  ],
  qkv: [['Q = [1, 0]'], ['K₁ → 2', 'K₂ → 0'], ['발송', '대기']],
  attention: [['ln 3', '0'], ['0.75 × 4', '0.25 × 8'], ['3 + 2 = 5']],
  heads: [
    ['1', '2'],
    ['3', '4'],
    ['1 + 3 = 4', '2 + 4 = 6'],
  ],
  tools: [['12', '14'], ['12 − 0', '14 − 6'], ['12 + 8 = 20']],
}
function Drawing({ id, n }: { id: Topic; n: number }) {
  const step = pages[id].steps
  const table = rows[id]
  if (table)
    return (
      <>
        {table.map(([label, cells, hot], i) => {
          const w = 339 / cells.length
          return (
            <g key={i} className={n === i ? 'bk-row' : ''} opacity={n < i ? 0.72 : 1}>
              {i === n && <rect x="4" y={7 + i * 62} width="472" height="55" rx="9" fill={stripe} />}
              <text x="65" y={40 + i * 62} fontSize={label.length > 6 ? 14 : 17}>
                {label}
              </text>
              {cells.map((t, j) =>
                box(128 + w * (j + 0.5), 34 + i * 62, w - 8, t, i <= n && hot.includes(j)),
              )}
            </g>
          )
        })}
      </>
    )
  const columns = pairs[id]
  if (columns) {
    const pos = (i: number) => (columns[i].length === 1 ? [110] : [78, 143])
    const parallel = id === 'heads'
    return (
      <>
        {columns.map((col, i) => (
          <g key={i} className={n === i ? 'bk-col' : ''}>
            {i < 2 &&
              !parallel &&
              pos(i).map((y, j) =>
                pos(i + 1).map(
                  (b, k) =>
                    (col.length === 1 ||
                      pos(i + 1).length === 1 ||
                      j === k ||
                      (id === 'matrix' && i === 0)) && (
                      <g key={j + '-' + k}>{arrow(145 + i * 158, y, 171 + i * 158, b, n > i)}</g>
                    ),
                ),
              )}
            <text x={82 + 158 * i} y="30" fill={n === i ? teal : muted}>
              {step[i][0]}
            </text>
            {col.map((s, j) =>
              box(82 + 158 * i, pos(i)[j], 126, s, i === n && !(id === 'qkv' && i === 2 && j === 1)),
            )}
          </g>
        ))}
        {parallel && (
          <>
            <text x="161" y="116">
              +
            </text>
            <text x="319" y="116">
              →
            </text>
          </>
        )}
      </>
    )
  }
  if (id === 'start') {
    const [a, b, p] = (
      [
        ['우산을', '장화를', 70],
        ['챙겨요', '펴요', 80],
        ['.', '!', 90],
      ] as const
    )[n]
    return (
      <>
        {box(112, 41, 204, '비가 오면 뭘 챙길까?')}
        {['우산을', '챙겨요', '.'].map((s, i) => (
          <g key={i} className={i === n ? 'bk-token' : ''}>
            {box([277, 377, 451][i], 41, i === 2 ? 36 : 90, i <= n ? s : '…', i === n)}
          </g>
        ))}
        <path d="M23 74H458" stroke="#506075" strokeDasharray="4 5" />
        {[a, b].map((s, i) => (
          <g key={i}>
            <text x="60" y={115 + 50 * i} fontSize="19">
              {s}
            </text>
            <rect x="115" y={96 + 50 * i} width="280" height="25" rx="5" fill="#303a49" />
            <rect
              className="bk-bar"
              x="115"
              y={96 + 50 * i}
              width={(i ? 100 - p : p) * 2.8}
              height="25"
              rx="5"
              fill={i ? '#ac9cf6' : teal}
            />
            <text x="438" y={115 + 50 * i} fill={i ? muted : teal}>
              {i ? 100 - p : p}%
            </text>
          </g>
        ))}
      </>
    )
  }
  if (id === 'sampling' || id === 'rag') {
    const sample = id === 'sampling'
    const slices = sample ? [60, 30, 10] : [50, 20, 30]
    const labels = sample ? ['A', 'B', 'C'] : ['요약', '답변', '근거']
    return (
      <>
        {slices.map((s, i) => {
          const x = 20 + slices.slice(0, i).reduce((a, b) => a + b, 0) * 4.4
          return (
            <g key={i}>
              <rect
                x={x + 1}
                y="69"
                width={s * 4.4 - 2}
                height="59"
                fill={[teal, '#afabff', gold][i]}
                rx="4"
              />
              <text x={x + s * 2.2} y="105" fill="#0d1b21">
                {labels[i]}
              </text>
              <text x={x + s * 2.2} y="154">
                {s}
                {sample ? '%' : ''}
              </text>
            </g>
          )
        })}
        {sample && n === 2 ? (
          <g className="bk-enter">
            <path d="M337 45v98" stroke={ink} strokeWidth="3" />
            <text x="337" y="34">
              ▼ 0.72
            </text>
          </g>
        ) : (
          <text x="240" y="39">
            {step[n][0]}　{step[n][1]}
          </text>
        )}
        {!sample && n === 2 && (
          <rect x="329" y="70" width="104" height="57" stroke="#fff4dc" strokeWidth="5" fill="none" />
        )}
      </>
    )
  }
  if (id === 'optimizer') {
    const x = [80, 145, 405][n],
      y = [106, 154, 26][n]
    return (
      <>
        <path d="M40 12V170H458 M80 106 Q242.5 266 405 26" stroke={ink} fill="none" strokeWidth="2" />
        <text x="70" y="28">
          손실
        </text>
        <text x="443" y="159">
          w
        </text>
        {[0, 1, 2, 5].map((i) => (
          <text key={i} x={80 + i * 65} y="190">
            {i}
          </text>
        ))}
        <path d={`M80 106L${x} ${y}V170`} stroke={gold} strokeDasharray="4 4" fill="none" />
        <circle className="bk-dot" cx={x} cy={y} r="8" fill={gold} />
        <text x="224" y="51" fill={teal}>
          L = (w − 2)² = {[4, 1, 9][n]}
        </text>
      </>
    )
  }
  if (id === 'mask')
    return (
      <>
        {['비가', '오면', '우산'].map((s, i) => (
          <g key={s}>
            <text x={140 + i * 80} y="25">
              {s}
            </text>
            <text x="52" y={66 + i * 51}>
              {s}
            </text>
            {[0, 1, 2].map((j) =>
              box(
                140 + j * 80,
                60 + i * 51,
                74,
                n === 0 ? '0' : j > i ? (n === 1 ? '−∞' : '0') : n === 1 ? '0' : ['1', '½', '⅓'][i],
                i === 1 && (j <= i || n === 0),
              ),
            )}
          </g>
        ))}
        <text x="407" y="105">
          {['점수', '마스크', '비중'][n]}
        </text>
        <text x="407" y="130">
          ← 둘째 행
        </text>
      </>
    )
  if (id === 'position')
    return (
      <>
        <g transform="translate(135 102)">
          <circle r="82" stroke="#8b9ab0" fill="none" />
          <path d="M-93 0H94 M0 -95V90" stroke="#53617a" strokeDasharray="3 4" />
          {[30, 90].map((v, i) => (
            <g
              key={v}
              opacity={i > n ? 0 : 1}
              style={{ transform: 'rotate(-' + (v + (n === 2 ? 30 : 0)) + 'deg)' }}
            >
              <path d="M0 0H78" stroke={i ? gold : teal} strokeWidth="4" />
              <circle cx="78" r="6" fill={i ? gold : teal} />
            </g>
          ))}
        </g>
        <text x="345" y="68" fill={teal}>
          Q　{n === 2 ? 60 : 30}°
        </text>
        {n > 0 && (
          <>
            <text x="345" y="104" fill={gold}>
              K　{n === 2 ? 120 : 90}°
            </text>
            <text x="345" y="152">
              각도 차이 60°
            </text>
          </>
        )}
      </>
    )
  if (id === 'generate' || id === 'serve') {
    const gen = id === 'generate'
    const times = gen
      ? [
          [0, 100],
          [100, 350],
          [350, 900],
        ]
      : [[0, 100], [0, 300], n === 1 ? [300, 350] : [100, 150]]
    const scale = 330 / (gen ? 900 : 350)
    return (
      <>
        {times.map(([a, b], i) => (
          <g key={i} opacity={!gen && i === 2 && !n ? 0.3 : 1}>
            <text x="52" y={49 + i * 49}>
              {gen ? '조각' : '요청'} {i + 1}
            </text>
            <path d={`M100 ${43 + i * 49}h330`} stroke="#455368" strokeWidth="3" />
            <rect
              className="bk-bar"
              x={100 + scale * a}
              y={31 + i * 49}
              width={scale * (b - a)}
              height="24"
              fill={i === 2 ? gold : teal}
              rx="4"
            />
            {gen && n > 0 && (
              <circle
                className="bk-dot"
                cx={n === 1 ? 430 : 100 + b * scale}
                cy={43 + i * 49}
                r="7"
                stroke="#0d1b21"
                strokeWidth="2"
                fill={ink}
              />
            )}
          </g>
        ))}
        <text x="100" y="184">
          0
        </text>
        <text x="250" y="184">
          {gen ? '● 전송 시각' : '막대 길이 = 처리 시간'}
        </text>
        <text x="430" y="184">
          {gen ? 900 : 350} ms
        </text>
      </>
    )
  }
  if (id === 'rnn')
    return (
      <>
        {[1, 0.5, 0.25].map((v, i) => (
          <g key={i}>
            {i > 0 && arrow(i * 156 - 28, 91, i * 156 + 37, 91, n >= i)}
            <circle cx={83 + i * 156} cy="91" r={48 * Math.sqrt(v)} fill={n >= i ? teal : '#303c4a'} />
            <text x={83 + i * 156} y="97" fill={n >= i ? '#0d1b21' : ink}>
              {v}
            </text>
            <text x={83 + i * 156} y="171">
              {step[i][0]}
            </text>
          </g>
        ))}
      </>
    )
  // Forward computation with a return path for gradients or skip paths for residuals.
  const grad = id === 'backprop'
  return (
    <>
      {[0, 1].map((i) => (
        <g key={i}>
          {arrow(142 + i * 160, 99, 174 + i * 160, 99, n >= i)}
          {!grad && (
            <path
              d={`M${80 + i * 160} 77v-43h160v43`}
              stroke={i < n ? teal : muted}
              strokeWidth="2"
              fill="none"
              strokeDasharray="5 4"
            />
          )}
        </g>
      ))}
      {(grad ? ['w = 2', 'y = 6', 'L = 2'] : step.map((s) => s[1])).map((s, i) =>
        box(80 + i * 160, 99, 122, s, grad ? (n === 0 ? i < 2 : n === 1 ? i === 2 : true) : n === i),
      )}
      {grad ? (
        <>
          {arrow(400, 136, 80, 136, n === 2)}
          <text x="240" y="173">
            기울기　2 × 3 = 6
          </text>
          <text x="240" y="51">
            × 3　　　　　오차² / 2
          </text>
        </>
      ) : (
        <text x="240" y="164">
          어텐션 + 입력　　　 MLP + 중간값
        </text>
      )}
    </>
  )
}
export function Figure({ id, frame, change }: { id: Topic; frame: number; change: (v: number) => void }) {
  const [playing, play] = useState(false)
  const steps = pages[id].steps
  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(() => {
      change(frame + 1)
      if (frame === 1) play(false)
    }, 3200)
    return () => window.clearTimeout(timer)
  }, [frame, playing, change])
  return (
    <figure className="bk-figure">
      <svg
        viewBox="0 0 480 196"
        role="img"
        aria-label={steps[frame][0] + ' · ' + steps[frame][1]}
        textAnchor="middle"
        fill={ink}
        fontSize={17}
      >
        <defs>
          <marker
            id="bk-arrow"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="5"
            markerHeight="5"
            orient="auto-start-reverse"
          >
            <path d="M0 0L10 5L0 10z" fill={teal} />
          </marker>
        </defs>
        <Drawing id={id} n={frame} />
      </svg>
      <div className="bk-controls">
        <button
          onClick={() => {
            if (frame === 2) change(0)
            play(!playing)
          }}
          aria-label={playing ? '일시 정지' : frame === 2 ? '다시 재생' : '그림 재생'}
        >
          {playing ? 'Ⅱ' : frame === 2 ? '↻' : '▶'}{' '}
          <span>{playing ? '정지' : frame === 2 ? '다시' : '재생'}</span>
        </button>
        {steps.map(([name], i) => (
          <button
            key={i}
            aria-pressed={frame === i}
            onClick={() => {
              play(false)
              change(i)
            }}
          >
            {i + 1} <span>{name}</span>
          </button>
        ))}
      </div>
      <figcaption aria-live="polite">
        <b>
          {frame + 1}. {steps[frame][0]}　{steps[frame][1]}
        </b>{' '}
        {steps[frame][2]}
      </figcaption>
    </figure>
  )
}
