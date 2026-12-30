import { insights } from './insights'
import { useLayoutEffect, useRef, useState } from 'react'
import { lessons } from '../journey/routes'
import { parts } from '../journey/roadmapData'
import { concepts } from '../journey/study/concepts'
import { rules } from '../journey/study/features'
import { workshops } from '../journey/workshops'
import { Figure } from './Figure'
import { pages, type Topic } from './pages'
import './book.css'

const link = (id: Topic) => '#book/' + id
const label = (i: number) => lessons[i].label.split('　')[1]
function Contents({ id }: { id: Topic }) {
  const [query, search] = useState('')
  const current = lessons.find((l) => l.route === id)!
  const needle = query.trim().toLowerCase()
  const matches = lessons.filter((l) =>
    [
      l.label,
      l.title,
      pages[l.route].title,
      insights[l.route][0],
      ...concepts[l.route],
      ...(workshops.find((w) => w.id === l.route)?.trials.map((t) => t[0]) ?? []),
    ]
      .join(' ')
      .toLowerCase()
      .includes(needle),
  )
  return (
    <nav aria-label="학습 목차" className="bk-list">
      <div className="bk-list-top">
        <h2>
          목차 <small>6부 · 18장</small>
        </h2>
        <input
          type="search"
          aria-label="주제 검색"
          placeholder="주제 검색"
          value={query}
          onChange={(e) => {
            search(e.target.value)
            const panel = e.target.closest('.bk-sidebar,dialog')
            if (panel) panel.scrollTop = 0
          }}
        />
      </div>
      {parts.map((part) => (
        <section key={part.n}>
          <h3>
            {part.n}부　{part.title}
          </h3>
          {part.chapters.map((ch) => {
            const entries = lessons.filter((l) => l.chapter === Number(ch.n))
            const all = needle && [ch.title, part.title, ...ch.tags].join(' ').toLowerCase().includes(needle)
            const found = entries.filter((l) => all || matches.includes(l))
            if (!found.length) return null
            return (
              <details
                key={ch.n + (needle ? 'search' : '')}
                open={!!needle || current.chapter === Number(ch.n)}
              >
                <summary>
                  <span>{ch.n}</span>
                  {ch.title}
                </summary>
                {found.map((l) => (
                  <a key={l.route} aria-current={id === l.route ? 'page' : undefined} href={link(l.route)}>
                    {l.label.split('　')[1]}
                  </a>
                ))}
              </details>
            )
          })}
        </section>
      ))}
      <p className="bk-empty">해당 주제를 찾지 못했습니다.</p>
    </nav>
  )
}
function Python({ code }: { code: string }) {
  return (
    <code>
      {code
        .split(
          /(#[^\n]*|"[^"]*"|\b(?:for|in|from|import|def|return|if|else|and|is|break|True|False|None)\b|\b\d+(?:\.\d+)?\b)/g,
        )
        .map((part, i) =>
          i % 2 ? (
            <span
              key={i}
              className={
                part.startsWith('#')
                  ? 'comment'
                  : part.startsWith('"')
                    ? 'string'
                    : /^\d/.test(part)
                      ? 'number'
                      : 'keyword'
              }
            >
              {part}
            </span>
          ) : (
            part
          ),
        )}
    </code>
  )
}
export default function Book({ hash }: { hash: string }) {
  const [large, enlarge] = useState(false)
  return <Reader key={hash} hash={hash} large={large} toggle={() => enlarge(!large)} />
}
function Reader({ hash, large, toggle }: { hash: string; large: boolean; toggle: () => void }) {
  const index = Math.max(
    0,
    lessons.findIndex((l) => link(l.route) === hash),
  )
  const { route: id, chapter } = lessons[index]
  const part = parts.find((p) => p.chapters.some((c) => Number(c.n) === chapter))!
  const ch = part.chapters.find((c) => Number(c.n) === chapter)!
  const page = pages[id]
  const [, term, meaning, second, definition] = concepts[id]
  const extra = workshops.find((w) => w.id === id)
  const [frame, change] = useState(0)

  const dialog = useRef<HTMLDialogElement>(null)
  const article = useRef<HTMLElement>(null)
  const sidebar = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    document.title = page.title + ' · Build LLM'
    const panel = sidebar.current
    const selected = panel?.querySelector('a[aria-current]') as HTMLElement | undefined
    if (panel && selected) panel.scrollTop = Math.max(0, selected.offsetTop - panel.clientHeight * 0.56)
    article.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [id, page.title])
  function jump(name: string) {
    const section = document.getElementById(name)
    section?.focus({ preventScroll: true })
    section?.scrollIntoView()
  }
  return (
    <div className={'bk' + (large ? ' bk-large' : '')}>
      <header className="bk-head">
        <a href="#book/start" className="bk-mark">
          <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
            <path d="M2 6L16 11L30 6V25L16 30L2 25Z" fill="#087466" />
            <path
              d="M2 12L16 17L30 12M2 18L16 23L30 18M16 11V30"
              fill="none"
              stroke="white"
              strokeWidth="1.6"
            />
          </svg>
          Build LLM
        </a>
        <button
          className="bk-menu"
          aria-haspopup="dialog"
          onClick={() => {
            dialog.current?.showModal()
            dialog.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'center' })
          }}
        >
          ☰　목차
        </button>
        <nav aria-label="본문 바로가기">
          <button onClick={() => jump('theory')}>이론 학습</button>
          <button onClick={() => jump('reference')}>원리 참고서</button>
          <button onClick={() => jump('field')}>실무 활용</button>
        </nav>
        <button aria-label="큰 글씨" aria-pressed={large} onClick={toggle}>
          가<span>가</span>
        </button>
      </header>
      <div className="bk-shell">
        <div className="bk-sidebar" ref={sidebar}>
          <Contents id={id} />
        </div>
        <dialog
          ref={dialog}
          aria-label="책 목차"
          onClick={(e) => {
            if ((e.target as Element).closest('a') || e.target === dialog.current) dialog.current?.close()
          }}
        >
          <button onClick={() => dialog.current?.close()}>닫기 ×</button>
          <Contents id={id} />
        </dialog>
        <main ref={article} tabIndex={-1}>
          <article>
            <div className="bk-kicker">
              {part.n}부　{part.title}　/　{ch.n}장　{ch.title}
            </div>
            <h1 id="theory" tabIndex={-1}>
              {page.title}
            </h1>
            <p className="bk-lead">{page.opening}</p>
            <p>{page.theory}</p>
            <Figure id={id} frame={frame} change={change} />
            <section>
              <h2>{insights[id][0]}</h2>
              <p>{insights[id][1]}</p>
            </section>
            <section>
              <h2>Python 예제</h2>
              <div className="bk-source">
                <div>
                  Python 3 <span>교육용 예제</span>
                </div>
                <pre tabIndex={0} aria-label="Python 예제">
                  {page.code.split('\n\n').map((block, i) => (
                    <span key={i} className={i === frame ? 'bk-highlight' : ''}>
                      <Python code={block} />
                      {i !== 2 ? '\n\n' : ''}
                    </span>
                  ))}
                </pre>
                <div>
                  출력 <samp>{page.output}</samp>
                </div>
              </div>
              <ol className="bk-notes">
                {page.steps.map(([name, value, note]) => (
                  <li key={name}>
                    <b>
                      {name} · {value}
                    </b>{' '}
                    {note}
                  </li>
                ))}
              </ol>
            </section>
            <section>
              <h2 id="reference" tabIndex={-1}>
                원리 참고서
              </h2>
              <dl>
                <dt>{term}</dt>
                <dd>{meaning}</dd>
                <dt>{second}</dt>
                <dd>{definition}</dd>
              </dl>
              {extra && (
                <div className="bk-more">
                  <h3>더 읽기 · {extra.trials.length}개 세부 기술</h3>
                  {extra.trials.map(([name, , , principle]) => (
                    <details key={name}>
                      <summary>{name}</summary>
                      <p>{principle}</p>
                      <strong>{rules[name][0]}</strong>
                      <p>{rules[name][1]}</p>
                    </details>
                  ))}
                </div>
              )}
            </section>
            <section>
              <h2 id="field" tabIndex={-1}>
                실무 활용
              </h2>
              <p>{page.field}</p>
              <a className="bk-lab" href={'#lab/' + id}>
                별도 실습 열기　↗
              </a>
            </section>
          </article>
          <nav className="bk-pages" aria-label="이전과 다음 글">
            {index > 0 && (
              <a href={link(lessons[index - 1].route)}>
                <small>← 이전 글</small>
                {label(index - 1)}
              </a>
            )}
            {index < lessons.length - 1 ? (
              <a href={link(lessons[index + 1].route)}>
                <small>다음 글 →</small>
                {label(index + 1)}
              </a>
            ) : (
              <a href="#book/start">
                <small>첫 장으로 ↑</small>프롤로그
              </a>
            )}
          </nav>
        </main>
      </div>
    </div>
  )
}
