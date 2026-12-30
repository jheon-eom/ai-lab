import { lessons, routes, url } from '../routes'
import { parts } from '../roadmapData'
import { callbacks, episodes, developerBridges, type LessonId } from './chapters'
import { buildLog, type Entry, type History } from './log'
import { Closing } from './Closing'
import './story.css'

const partOf = (chapter: number) => Math.ceil(chapter / 3)
const twoDigits = (n: number) => String(n).padStart(2, '0')

function RecordView({ id, entry, link = true }: { id: LessonId; entry: Entry; link?: boolean }) {
  const index = lessons.findIndex((l) => l.route === id)
  const end = lessons[index + 1] ? routes.indexOf(lessons[index + 1].route) - 1 : routes.length - 1
  return (
    <div className="story-record" data-lesson={id}>
      <b>
        {lessons[index].label} · {episodes[id].product}
      </b>
      <dl>
        <dt>첫 시도</dt>
        <dd>{entry.first}</dd>
        {entry.retry && (
          <>
            <dt>재도전</dt>
            <dd>{entry.retry}</dd>
          </>
        )}
        <dt>내 판단</dt>
        <dd>{entry.decision ?? '아직 선택하지 않음'}</dd>
      </dl>
      {entry.detail && <p>{entry.detail}</p>}
      {link && (
        <a href={url(entry.finished ? end : routes.indexOf(id))}>
          {twoDigits(index)}번 {entry.finished ? '결과 다시 보기' : '실습으로 이동'} →
        </a>
      )}
    </div>
  )
}

function Retrospective({ log }: { log: ReturnType<typeof buildLog> }) {
  return (
    <section className="story-review">
      <h2>my-ai 개발 회고</h2>
      <p>
        이 탭에서 남긴 선택과 결과입니다. 각 부를 펼쳐 어떤 근거로 도입을 결정하거나 보류했는지 돌아보세요.
      </p>
      {parts.map((part) => {
        const entries = lessons.filter((l) => partOf(l.chapter) === Number(part.n) && log[l.route])
        if (!entries.length) return null
        return (
          <details key={part.n}>
            <summary>
              {part.n}부 · {part.title}
            </summary>
            <p>{part.question}</p>
            {entries.map((l) => (
              <RecordView key={l.route} id={l.route} entry={log[l.route]!} link={l.route !== 'deploy'} />
            ))}
          </details>
        )
      })}
    </section>
  )
}

type Props = { route: LessonId; history: History; ending?: boolean; building?: boolean }
export default function Story({ route, history, ending = false, building = false }: Props) {
  const index = lessons.findIndex((l) => l.route === route)
  const lesson = lessons[index]
  const previous = lessons[index - 1]
  const next = lessons[index + 1]
  const episode = episodes[route]
  const part = partOf(lesson.chapter)
  const log = buildLog(history)
  const entry = log[route]
  const prior = previous && log[previous.route]
  const newChapter = previous?.chapter !== lesson.chapter
  if (ending) {
    if (!entry?.finished) return null
    const ahead = next && partOf(next.chapter)
    return (
      <section className="story story-end" aria-label="개발 과제 정리">
        <small>my-ai　/　{episode.product}</small>
        <p>{episode.takeaway}</p>
        <details>
          <summary>내 판단 · {entry.decision}</summary>
          {lessons
            .filter((l) => l.chapter === lesson.chapter && log[l.route])
            .map((l) => (
              <RecordView key={l.route} id={l.route} entry={log[l.route]!} link={l.route !== route} />
            ))}
        </details>
        {next ? (
          <div className="story-ahead" data-next={next.route}>
            <small>
              {ahead !== part ? ahead + '부 · ' + parts[ahead - 1].title + '　/　' : ''}
              {next.chapter !== lesson.chapter ? next.chapter + '장　/　' : ''}다음 과제 ·{' '}
              {episodes[next.route].product}
            </small>
            <p>{episode.question}</p>
          </div>
        ) : (
          <>
            <Closing history={history} />
            <p>{episode.question}</p>
            <Retrospective log={log} />
          </>
        )}
      </section>
    )
  }
  const origin = previous && episodes[previous.route]
  const callback = callbacks[route]
  const earlier = callback && log[callback[0]]
  const bridge = building && entry && developerBridges[route]
  return (
    <section className="story story-start" aria-label="제품 이야기" data-episode={route}>
      <small>
        my-ai　/　{newChapter ? lesson.chapter + '장　/　' : ''}
        {episode.product}
      </small>
      {bridge ? (
        <>
          <p className="story-context">첫 업무 기록 · {entry.first}</p>
          <p>{bridge}</p>
        </>
      ) : (
        <p>{episode.opening}</p>
      )}

      {previous && (
        <details key={previous.route} className="story-prior">
          <summary>
            {prior?.decision
              ? origin.product + ' · ' + prior.decision
              : prior
                ? '진행 중인 기록 · ' + origin.product
                : '이전 이야기 · ' + origin.product}
          </summary>
          <p>{origin.takeaway}</p>
          {prior ? (
            <RecordView id={previous.route} entry={prior} />
          ) : (
            <p>
              이 탭에 직전 선택이 없어 준비된 사례로 시작합니다.{' '}
              <a href={url(routes.indexOf(previous.route))}>앞 과제 열기 →</a>
            </p>
          )}
          <p>
            이전 판단은 비교 기록으로 남습니다. 도입을 보류해도 다음 기능은 준비된 조건에서 시험할 수
            있습니다.
          </p>
        </details>
      )}
      {callback && earlier && (
        <details className="story-return">
          <summary>다시 쓰는 기준 · {episodes[callback[0]].product}</summary>
          <p>{callback[1]}</p>
          <RecordView id={callback[0]} entry={earlier} />
        </details>
      )}
    </section>
  )
}
