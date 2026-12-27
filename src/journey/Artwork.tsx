/** A packet enters the model stack and fans out into candidate tokens. */
export function Artwork() {
  return (
    <svg className="j-art" viewBox="0 0 820 205" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="plate" x2=".95" y2=".4">
          <stop stopColor="#19463f" />
          <stop offset="1" stopColor="#263751" />
        </linearGradient>
        <linearGradient id="edge">
          <stop stopColor="#60fbd0" />
          <stop offset="1" stopColor="#ab9eff" />
        </linearGradient>
        <radialGradient id="halo">
          <stop stopColor="#46dabb" stopOpacity=".22" />
          <stop offset="1" stopColor="#46dabb" stopOpacity="0" />
        </radialGradient>
        <pattern id="cells" width="12" height="6" patternUnits="userSpaceOnUse">
          <path d="M0 3 6 0l6 3-6 3Z" stroke="#a6ffe9" strokeOpacity=".32" strokeWidth=".65" />
        </pattern>
        <path id="surface" d="M-90 0Q-96-3-90-6L-6-48Q0-51 6-48L90-6Q96-3 90 0L6 42Q0 45-6 42Z" />
      </defs>
      <ellipse cx="410" cy="104" rx="285" ry="102" fill="url(#halo)" />
      {[false, true].map((right) => (
        <g key={String(right)} transform={right ? 'translate(820 0) scale(-1 1)' : ''}>
          {[-2, -1, 0, 1, 2].map((i) => {
            const y = 105 + i * 32
            const x = 50 + Math.abs(i) * 44
            const d = 'M' + x + ' ' + y + ' H225 q12 0 22 ' + -i * 6 + ' L286 ' + (105 + i * 12) + ' H382'
            const color = right ? '#af9bff' : '#74edc6'
            return (
              <g key={i} stroke={color}>
                <path d={d} opacity=".36" />
                <circle cx={x} cy={y} r="3" fill="#10171e" />
                <path
                  d={d}
                  pathLength="100"
                  className="j-signal"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeDasharray="5 95"
                  style={{
                    animationDelay: i * 0.68 + 's',
                    animationDirection: right ? 'reverse' : 'normal',
                  }}
                />
              </g>
            )
          })}
        </g>
      ))}
      {[143, 106, 69].map((y, i) => (
        <g key={y} transform={'translate(410 ' + y + ')'}>
          <use href="#surface" y="8" fill="#101b29" stroke="url(#edge)" />
          <use href="#surface" fill="url(#plate)" stroke="url(#edge)" strokeWidth="1.6" />
          <use href="#surface" fill="url(#cells)" />
          {i === 2 && (
            <g transform="matrix(1 .5 -1 .5 0 -4)">
              <rect x="-21" y="-21" width="42" height="42" rx="6" fill="#90ffe0" />
              <path d="M-12 10 -4-10H0L-8 10ZM-4 10 4-10H8L0 10ZM4 10 12-10H16L8 10Z" fill="#133832" />
            </g>
          )}
        </g>
      ))}
    </svg>
  )
}
