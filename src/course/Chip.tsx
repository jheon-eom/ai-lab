// Oblique projection keeps the package, traces and die on the same lattice.
export function Chip() {
  return (
    <svg className="course-chip" viewBox="0 0 580 350" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="rim">
          <stop stopColor="#52eac0" />
          <stop offset=".5" stopColor="#beffe9" />
          <stop offset="1" stopColor="#7da9ff" />
        </linearGradient>
        <linearGradient id="glass" x2=".85" y2=".7">
          <stop stopColor="#358d7c" />
          <stop offset=".6" stopColor="#174c50" />
          <stop offset="1" stopColor="#213857" />
        </linearGradient>
        <linearGradient id="wall">
          <stop stopColor="#1a7368" />
          <stop offset=".49" stopColor="#13453f" />
          <stop offset=".51" stopColor="#263d5a" />
          <stop offset="1" stopColor="#15263f" />
        </linearGradient>
        <pattern id="mesh" width="22" height="12" patternUnits="userSpaceOnUse">
          <path d="M0 0 22 12 M0 12 22 0" stroke="#b7fff3" strokeWidth=".6" opacity=".35" />
        </pattern>
        <pattern id="plane" width="44" height="24" patternUnits="userSpaceOnUse">
          <path d="M0 0 44 24 M0 24 44 0" stroke="#83e2e6" strokeWidth=".65" opacity=".15" />
          <circle cx="22" cy="12" r="1.3" fill="#8cf5dd" opacity=".42" />
        </pattern>
        <radialGradient id="chip-fade">
          <stop offset=".4" stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id="ground">
          <ellipse cx="290" cy="190" rx="290" ry="164" fill="url(#chip-fade)" />
        </mask>
        <filter id="bloom" x="-70%" y="-150%" width="240%" height="400%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <path
          id="tile"
          d="M-117 -6 -9 -65 Q0 -70 9 -65 L117 -6 Q128 0 117 6 L9 65 Q0 70 -9 65 L-117 6 Q-128 0 -117 -6Z"
        />
      </defs>
      <rect width="580" height="350" fill="url(#plane)" mask="url(#ground)" />
      <g transform="translate(290 183)">
        {[1, -1].map((side) => (
          <g key={side} transform={`scale(${side} 1)`} stroke={side === 1 ? '#8eacff' : '#69eac4'}>
            {[
              'M62 -23 177 -86H226',
              'M85 -12 178 -63H204L240 -83',
              'M103 0 182 -43H247',
              'M112 9 164 -19H210L256 6',
              'M98 28 131 10H181L222 32H269',
              'M79 40 129 40 191 74H222',
              'M60 50 173 112H211',
              'M41 62 135 113V135',
              'M18 71 93 112V139',
            ].map((d, i) => (
              <g key={d}>
                <path d={d} strokeWidth="1" opacity=".55" markerEnd={`url(#dot${side})`} />
                <path
                  d={d}
                  pathLength="100"
                  strokeDasharray="14 100"
                  strokeDashoffset={-10 - i * 7}
                  strokeWidth="2"
                />
              </g>
            ))}
            <defs>
              <marker id={`dot${side}`} markerWidth="8" markerHeight="8" refX="4" refY="4">
                <circle cx="4" cy="4" r="2.6" fill={side === 1 ? '#a2bdff' : '#8affdd'} />
              </marker>
            </defs>
            {[
              [-175, -44],
              [-150, -103],
              [-215, 27],
              [-114, 109],
              [-74, -124],
            ].map(([x, y]) => (
              <g key={x} transform={`translate(${x} ${y})`}>
                <path d="M0 0v-27" strokeDasharray="2 3" opacity=".5" />
                <path
                  d="M-6 -28 0 -31 6 -28 0 -25Z M-6 -28v7l6 3 6-3v-7 M0 -25v7"
                  fill="#174050"
                  strokeWidth="1"
                />
              </g>
            ))}
          </g>
        ))}
        {[14, -22, -58].map((y, i) => (
          <g key={y} transform={`translate(0 ${y})`}>
            <use href="#tile" y="12" fill="url(#wall)" stroke="url(#rim)" opacity=".96" />
            <path d="M-122 0v12L0 79 122 12V0Z" fill="url(#wall)" />
            <use href="#tile" y="10" stroke="url(#rim)" strokeWidth="2" filter="url(#bloom)" />
            <use
              href="#tile"
              fill={i === 2 ? 'url(#glass)' : '#143941'}
              stroke="url(#rim)"
              strokeWidth="1.7"
            />
            <use href="#tile" fill="url(#mesh)" />
            <use href="#tile" transform="scale(.88)" stroke="url(#rim)" opacity=".65" />
            {Array.from({ length: 7 }, (_, j) => (
              <path key={j} d={`M${-104 + j * 8} ${16 + j * 4.35}v4`} stroke="#92ffde" strokeWidth="2.5" />
            ))}
          </g>
        ))}
        <g transform="matrix(1 .545 -1 .545 0 -60)">
          <rect x="-39" y="-39" width="78" height="78" rx="9" fill="#74ffdc" filter="url(#bloom)" />
          <rect
            x="-36"
            y="-36"
            width="72"
            height="72"
            rx="7"
            fill="#99ffdf"
            stroke="#edfff9"
            strokeWidth="2"
          />
          <path d="M-13 -17h9l-10 34h-9ZM1 -17h9L0 17h-9ZM15 -17h9L14 17H5Z" fill="#0b3c39" />
        </g>
      </g>
    </svg>
  )
}
