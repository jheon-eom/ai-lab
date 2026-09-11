type Props = {
  eyebrow: string
  title: string
  lead: string
}

export function ChapterHeader({ eyebrow, title, lead }: Props) {
  return (
    <header className="chapter-header">
      <div className="eyebrow">{eyebrow}</div>
      <h2>{title}</h2>
      <p className="lead">{lead}</p>
    </header>
  )
}
