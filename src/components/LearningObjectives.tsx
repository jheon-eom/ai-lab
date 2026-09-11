type Props = {
  items: string[]
}

export function LearningObjectives({ items }: Props) {
  return (
    <div className="card padded" style={{ marginBottom: 24, borderColor: '#7c5cff44', background: '#0b0916' }}>
      <div className="mono" style={{ fontSize: 11, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#a08bff', marginBottom: 8 }}>
        학습 목표
      </div>
      <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.85, fontSize: 14, color: 'var(--text-dim)' }}>
        {items.map((s, i) => (
          <li key={i}>{s}</li>
        ))}
      </ul>
    </div>
  )
}
