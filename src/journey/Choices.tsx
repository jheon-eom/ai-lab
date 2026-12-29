export function Choices({
  label,
  items,
  value,
  change,
}: {
  label: string
  items: string[]
  value?: number
  change: (i: number) => void
}) {
  return (
    <div className="j-choices" role="group" aria-label={label}>
      {items.map((item, i) => (
        <button key={item} aria-pressed={i === value} onClick={() => change(i)}>
          {item}
        </button>
      ))}
    </div>
  )
}
