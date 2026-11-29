/**
 * 팝오버 안에 놓이는 아주 작은 흐름 그림.
 * 문장 → 토큰·벡터 → 층 계산 → 다음 토큰 후보 점수 → 확률 을 5칸으로 표시하고,
 * termId에 따라 강조 지점을 달리한다.
 *
 * 색만으로 강조를 표현하지 않도록 각 노드에 실선 테두리 + 강조 시 두 번째 링을 추가한다.
 * 학습 개념일 때는 "정답과 비교해 조정" 되먹임 화살표를 함께 그린다.
 */

type Props = {
  /** 강조 지점을 결정하는 용어 id. 지원: weight, activation, training, inference. 그 외에는 흐름 전체를 균등 표시. */
  termId?: string
  /** 접근성용 캡션. 그림만 볼 수 없는 사용자를 위해 아래에 텍스트로 노출된다. */
  caption?: string
}

const NODES = [
  { label: '문장', sub: '입력' },
  { label: '토큰·벡터', sub: '숫자로 표현' },
  { label: '층 계산', sub: '가중치 사용' },
  { label: '후보 점수', sub: '로짓' },
  { label: '확률·선택', sub: 'softmax' },
]

export function TermMiniDiagram({ termId, caption }: Props) {
  const highlight = highlightIndex(termId)
  const showFeedback = termId === 'training'
  const showLock = termId === 'inference'

  const W = 360
  const H = 90
  const padX = 10
  const nodeW = 62
  const nodeH = 44
  const gap = (W - padX * 2 - nodeW * NODES.length) / (NODES.length - 1)
  const nodeY = 22

  const cx = (i: number) => padX + i * (nodeW + gap) + nodeW / 2
  const cy = nodeY + nodeH / 2

  const captionText =
    caption ??
    (termId === 'weight'
      ? '가중치는 층 계산 안에 들어 있고, 그 조합이 다음 토큰의 점수와 확률을 만듭니다.'
      : termId === 'activation'
        ? '활성값은 층 계산 사이를 지나가는 그 순간의 숫자들입니다.'
        : termId === 'training'
          ? '학습은 정답과 비교한 오차를 되돌려 층의 가중치를 조금씩 옮깁니다.'
          : termId === 'inference'
            ? '추론은 가중치를 그대로 둔 채 왼쪽 → 오른쪽으로만 진행합니다.'
            : '문장에서 확률까지 이어지는 전체 흐름입니다.')

  return (
    <div className="term-mini">
      <svg
        role="img"
        aria-label={captionText}
        viewBox={`0 0 ${W} ${H}`}
        style={{ width: '100%', maxWidth: 380, display: 'block' }}
      >
        {/* forward arrows */}
        {NODES.slice(0, -1).map((_, i) => {
          const x1 = cx(i) + nodeW / 2 - 8
          const x2 = cx(i + 1) - nodeW / 2 + 8
          return (
            <g key={`fwd-${i}`}>
              <line
                x1={x1}
                y1={cy}
                x2={x2 - 6}
                y2={cy}
                stroke="#ced7dc"
                strokeWidth={1.4}
              />
              <polygon
                points={`${x2 - 6},${cy - 3} ${x2},${cy} ${x2 - 6},${cy + 3}`}
                fill="#ced7dc"
              />
            </g>
          )
        })}

        {/* feedback arrow for training */}
        {showFeedback && (
          <g>
            <path
              d={`M ${cx(NODES.length - 1) - nodeW / 2 + 6} ${nodeY + nodeH + 4}
                 Q ${(cx(2) + cx(NODES.length - 1)) / 2} ${nodeY + nodeH + 22}
                 ${cx(2)} ${nodeY + nodeH + 4}`}
              fill="none"
              stroke="#f2af55"
              strokeWidth={1.4}
              strokeDasharray="4 3"
            />
            <polygon
              points={`${cx(2)},${nodeY + nodeH + 1} ${cx(2) - 4},${nodeY + nodeH + 8} ${cx(2) + 4},${nodeY + nodeH + 8}`}
              fill="#f2af55"
            />
            <text
              x={(cx(2) + cx(NODES.length - 1)) / 2}
              y={nodeY + nodeH + 28}
              fill="#f2af55"
              fontSize="9"
              textAnchor="middle"
              fontFamily="ui-monospace, monospace"
            >
              정답과 비교해 조정
            </text>
          </g>
        )}

        {/* nodes */}
        {NODES.map((n, i) => {
          const isHot = highlight === i || (termId === 'inference' && i >= 0)
          const isTarget = highlight === i
          const strokeColor = isTarget ? '#43d3e2' : '#ced7dc'
          return (
            <g key={n.label}>
              {isTarget && (
                <rect
                  x={cx(i) - nodeW / 2 - 3}
                  y={nodeY - 3}
                  width={nodeW + 6}
                  height={nodeH + 6}
                  rx={9}
                  fill="none"
                  stroke="#43d3e2"
                  strokeWidth={1.2}
                  strokeDasharray="3 3"
                />
              )}
              <rect
                x={cx(i) - nodeW / 2}
                y={nodeY}
                width={nodeW}
                height={nodeH}
                rx={6}
                fill={isHot ? '#081014' : '#070f14'}
                stroke={strokeColor}
                strokeWidth={isTarget ? 1.6 : 1}
              />
              <text
                x={cx(i)}
                y={nodeY + 17}
                fill={isTarget ? '#43d3e2' : '#d9e2e7'}
                fontSize="10"
                fontWeight={600}
                textAnchor="middle"
              >
                {n.label}
              </text>
              <text
                x={cx(i)}
                y={nodeY + 32}
                fill="#b0b8bd"
                fontSize="8"
                textAnchor="middle"
                fontFamily="ui-monospace, monospace"
              >
                {n.sub}
              </text>
              {/* lock icon on the "층 계산" node when inference */}
              {showLock && i === 2 && (
                <text
                  x={cx(i) + nodeW / 2 - 8}
                  y={nodeY + 12}
                  fontSize="10"
                  textAnchor="middle"
                  aria-hidden="true"
                >
                  🔒
                </text>
              )}
            </g>
          )
        })}
      </svg>
      <p className="term-mini-caption dim">{captionText}</p>
    </div>
  )
}

function highlightIndex(termId?: string): number {
  switch (termId) {
    case 'weight':
      return 2
    case 'activation':
      return 2
    case 'training':
      return 2
    case 'inference':
      return -1
    default:
      return -1
  }
}
