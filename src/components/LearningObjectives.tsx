type Props = { items: string[] }

export function LearningObjectives({ items }: Props) {
  return (
    <details className="learning-objectives">
      <summary>
        <span className="objective-label">이번 장에서 얻는 것</span>
        <span>{items[0]}</span>
        <span className="disclosure-label">목표 모두 보기</span>
      </summary>
      <ul>
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </details>
  )
}
