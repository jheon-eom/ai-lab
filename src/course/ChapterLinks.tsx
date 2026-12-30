import './reader.css'
import { chapters, type Chapter } from './catalog'
import { Icon } from './Icon'
import { urls, published } from './navigation'

export function ChapterLinks({ chapter }: { chapter: Chapter }) {
  const index = chapters.indexOf(chapter)
  return (
    <nav className="rd-links" aria-label="장 이동">
      {[-1, 1].map((delta) => {
        const item = chapters[index + delta]
        if (!item || !published(item.id)) return null
        return (
          <a key={item.id} href={urls(item.id).chapter + '/start'}>
            <span>
              {delta < 0 ? '이전' : '다음'} · {item.number}장
            </span>
            {item.question}
            <Icon name="arrow" />
          </a>
        )
      })}
    </nav>
  )
}
