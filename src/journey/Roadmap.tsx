import { useLayoutEffect, useRef, useState } from 'react'
import { chapterAt, lessons, roadmapUrl, routes, url } from './routes'
import { parts } from './roadmapData'
import './roadmap.css'

const symbols: Record<string, string> = {
  0: 'M4 4h16v12H9l-5 4zM8 9h8M8 12h5',
  1: 'M6 6l12 6-12 6M6 6v12M9 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0M21 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  2: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  3: 'M3 4h18v16H3zM3 9h18M7 13l2 2-2 2M12 17h4',
  4: 'M3 3h18v7H3zM3 14h18v7H3zM7 6.5h2M7 17.5h2',
  5: 'M3 3h7v7H3zM14 14h7v7h-7zM14 6h4v4M10 18H6v-4M15 5l-1 1 1 1M9 17l1 1-1 1',
  next: 'M9 6l6 6-6 6',
  prev: 'M15 6l-6 6 6 6',
  open: 'M6 18L18 6M7 6h11v11',
  target:
    'M12 2v4M12 18v4M2 12h4M18 12h4M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  search: 'M16 16l5 5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0',
  play: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M10 8l6 4-6 4z',
}
function Icon({ name, size = 18 }: { name: string | number; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.7"
      aria-hidden="true"
    >
      <path d={symbols[name]} />
    </svg>
  )
}

const shapes = [
  [1, 3, 3],
  [2, 3, 3],
  [3, 4, 3],
  [2, 3, 2],
  [3, 4, 4],
  [3, 3, 1],
]
function Diagram({ group }: { group: number }) {
  const columns = shapes[group].map((size, c) =>
    Array.from({ length: size }, (_, i) => ({ x: 41 + c * 89, y: 104 + (i - (size - 1) / 2) * 47 })),
  )
  const colors = ['#9cb9ff', '#70ebc8', '#ad9dfb']
  return (
    <svg className="rm-art" viewBox="0 0 270 214" aria-hidden="true">
      {columns.slice(0, 2).map((col, c) =>
        col.map(({ x, y }, i) =>
          columns[c + 1].map(({ x: u, y: v }, j) => {
            if (group === 1 && c === 1 && i !== j) return null
            const lit = group === 1 ? j === 2 : c === 0 ? j === 1 : i === 1 && j === columns[2].length - 1
            return (
              <path
                key={c + '-' + i + '-' + j}
                d={`M${x} ${y} C${x + 41} ${y} ${u - 41} ${v} ${u} ${v}`}
                fill="none"
                stroke={lit ? '#79f0d2' : '#8aaaba'}
                strokeWidth={lit ? 1.7 : 1}
                opacity={lit ? 0.92 : 0.42}
              />
            )
          }),
        ),
      )}
      {columns.map((col, c) =>
        col.map(({ x, y }, i) => (
          <g key={x + '-' + i} transform={`translate(${x} ${y})`} fill={colors[c]}>
            <circle r="14" opacity=".09" />
            <circle r="9" fill="#121e2e" stroke={colors[c]} strokeWidth="1.3" />
            <circle r={c > 0 && i === col.length - 1 ? 5 : 3} />
          </g>
        )),
      )}
      {group === 1 &&
        ['입력', '뉴런', '점수'].map((label, c) => (
          <text key={label} fill="#a8bdcb" textAnchor="middle" fontSize="12" x={41 + c * 89} y="183">
            {label}
          </text>
        ))}
    </svg>
  )
}

type Chapter = (typeof parts)[number]['chapters'][number]
const allChapters = parts.flatMap((part) => part.chapters)
const roles = ['첫 시도', '내부 구현', '재도전', '전후 비교', '새 업무']
const normalize = (text: string) => text.toLowerCase().replace(/\s/g, '')

function Activity({ item }: { item: Chapter }) {
  const [stage, setStage] = useState(0)
  return (
    <section className="rm-card rm-case">
      <div className="rm-case-head">
        <small>AI 활용 과제</small>
        <h3>{item.case}</h3>
        <span className="rm-preview">학습 미리보기</span>
      </div>
      <div className="rm-tabs" role="group" aria-label="과제 단계">
        {roles.map((role, i) => (
          <button key={role} aria-pressed={stage === i} onClick={() => setStage(i)}>
            {role}
          </button>
        ))}
      </div>
      <p aria-live="polite">{item.tasks[stage]}</p>
    </section>
  )
}

export default function Roadmap({ chapter, origin }: { chapter: number; origin: number | null }) {
  const current = origin === null ? null : chapterAt(origin)
  const selected = allChapters[chapter - 1] ? chapter : (current?.chapter ?? 1)
  const item = allChapters[selected - 1]
  const group = parts.findIndex((part) => part.chapters.includes(item))
  const part = parts[group]
  const playable = lessons.filter((l) => l.chapter === selected)
  const panel = useRef<HTMLDialogElement>(null)
  const outline = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const [expanded, expand] = useState(group)
  const [query, setQuery] = useState('')
  const [lastPage, remember] = useState(selected)
  if (lastPage !== selected) {
    remember(selected)
    expand(group)
  }
  const term = normalize(query)
  const byNumber = term.match(/^(?:실습(\d{1,2})번?|(\d{1,2})번)$/)
  const lessonMatches = lessons.filter((l) => {
    const number = l.label.slice(0, 2)
    if (byNumber) return Number(number) === Number(byNumber[1] ?? byNumber[2])
    return term && [l.label, l.title, l.route].some((text) => normalize(text).includes(term))
  })
  const results = parts
    .map((part) => ({
      ...part,
      chapters: part.chapters.filter(
        (ch) =>
          (!byNumber &&
            normalize(
              [part.title, ch.n + '장', ch.title, ch.tags.join(' '), ch.case, ch.detail, ch.keywords].join(
                ' ',
              ),
            ).includes(term)) ||
          lessonMatches.some((l) => l.chapter === Number(ch.n)),
      ),
    }))
    .filter((part) => part.chapters.length)
  function search() {
    setQuery('')
    outline.current?.showModal()
    input.current?.focus()
    outline.current?.scrollTo(0, 0)
  }
  function go(n: number) {
    outline.current?.close()
    if (n === selected) {
      expand(group)
      panel.current?.scrollTo(0, 0)
      heading.current?.focus({ preventScroll: true })
    } else location.hash = roadmapUrl(n, origin)
  }
  function leave() {
    location.hash = url(origin ?? 0)
  }
  useLayoutEffect(() => {
    const dialog = panel.current!
    const previous = document.title
    dialog.showModal()
    return () => {
      dialog.close()
      document.title = previous
    }
  }, [])
  useLayoutEffect(() => {
    document.title = item.n + '장 ' + item.title + ' · AI Lab 개발 로드맵'
    outline.current?.close()
    panel.current?.scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
  }, [item])

  const chapterButton = (ch: Chapter, showMatches = false) => (
    <button
      key={ch.n}
      className="rm-item"
      aria-current={item === ch ? 'page' : undefined}
      onClick={() => go(+ch.n)}
    >
      <span className="rm-num">{ch.n}</span>
      <span>
        {ch.title}
        {showMatches &&
          lessonMatches
            .filter((l) => l.chapter === Number(ch.n))
            .map((l) => (
              <small key={l.route} className="rm-match">
                실습 {l.label} · {l.title}
              </small>
            ))}
      </span>
      {current?.chapter === +ch.n && <i className="rm-dot" role="img" aria-label="현재 실습 위치" />}
    </button>
  )

  return (
    <dialog
      className="lab-roadmap"
      ref={panel}
      aria-labelledby="rm-title"
      onCancel={(e) => {
        if (e.target === panel.current) {
          e.preventDefault()
          leave()
        }
      }}
      onKeyDown={(e) => {
        if (e.key === '/' && !outline.current?.open && !e.ctrlKey && !e.metaKey) {
          e.preventDefault()
          search()
        }
      }}
    >
      <div className="rm-top">
        <div className="rm-bar">
          <a className="rm-brand" href={url(0)}>
            <i />
            AI Lab
          </a>
          <span className="rm-crumb">내 프로젝트　/　my-ai</span>
          <span className="rm-grow" />
          <button className="rm-btn" onClick={search} aria-haspopup="dialog" aria-label="전체 목차">
            <Icon name="search" size={16} />
            전체 목차<kbd>/</kbd>
          </button>
          <button className="rm-btn rm-return" onClick={leave}>
            <Icon name="prev" size={16} />
            {current ? '실습 복귀' : '시작하기'}
          </button>
        </div>
      </div>
      <div className="rm-page">
        <div className="rm-intro rm-row">
          <div>
            <h1 id="rm-title">전체 개발 로드맵</h1>
            <p>
              메모장의 첫 단어 예측부터 업무를 끝내는 AI까지, {parts.length}부 {allChapters.length}장
            </p>
          </div>
          {current && (
            <button className="rm-btn" onClick={() => go(current.chapter)}>
              <Icon name="target" />
              현재 위치
            </button>
          )}
        </div>
        <div className="rm-layout">
          <div className="rm-rail">
            <aside aria-label="개발 단계">
              <div className="rm-asidehead rm-row">
                <b>개발 단계</b>
                <small>
                  {parts.length}부 · {allChapters.length}장
                </small>
              </div>
              <nav aria-label="장 선택">
                {parts.map((part, k) => (
                  <div className="rm-group" key={part.n}>
                    <button
                      className="rm-part"
                      aria-expanded={expanded === k}
                      onClick={() => expand(expanded === k ? -1 : k)}
                    >
                      <i>
                        <Icon name={k} size={21} />
                      </i>
                      <span className="rm-grow">
                        <small>{part.n}부</small>
                        <b>{part.title}</b>
                      </span>
                      <Icon name="next" size={16} />
                    </button>
                    {expanded === k && (
                      <div className="rm-branch">{part.chapters.map((ch) => chapterButton(ch))}</div>
                    )}
                  </div>
                ))}
              </nav>
            </aside>
            {current && (
              <div className="rm-footnote rm-row">
                <i className="rm-dot" />
                현재 실습 · {current.label}
              </div>
            )}
          </div>
          <div>
            <article className="rm-card">
              <div className="rm-hero">
                <div className="rm-hero-text">
                  <div className="rm-tagline">
                    {part.n}부 · {part.title}　/　{item.n}장
                    <span>
                      {current?.chapter === selected
                        ? '현재 위치'
                        : playable.length
                          ? '실습 가능'
                          : '설계 중'}
                    </span>
                  </div>
                  <h2 ref={heading} tabIndex={-1}>
                    {item.title}
                  </h2>
                  <p>{item.desc}</p>
                  <div className="rm-tags">
                    {item.tags.map((t) => (
                      <span key={t}>{t}</span>
                    ))}
                  </div>
                </div>
                <Diagram group={group} />
              </div>
              <div className="rm-content">
                {playable.length > 0 ? (
                  <>
                    <div className="rm-lessontitle rm-row">
                      <h3>실습 목록</h3>
                      <small>다른 실습은 새 탭에서 열립니다.</small>
                    </div>
                    {playable.map((l) => {
                      const active = current?.route === l.route
                      return (
                        <a
                          key={l.route}
                          className={'rm-lesson' + (active ? ' rm-feature' : '')}
                          href={url(active && origin !== null ? origin : routes.indexOf(l.route))}
                          target={active ? undefined : '_blank'}
                          rel="noopener"
                        >
                          <Icon name="play" size={19} />
                          <code>실습 {l.label.slice(0, 2)}</code>
                          <b>{l.title}</b>
                          <span className="rm-go">
                            {active ? '복귀' : '열기'}
                            <Icon name={active ? 'next' : 'open'} size={16} />
                          </span>
                        </a>
                      )
                    })}
                  </>
                ) : (
                  <>
                    <h3>이 장에서 만들 것</h3>
                    <p className="rm-details">{item.detail}</p>
                  </>
                )}
                <div className="rm-info">
                  <b>{selected === 1 ? '시작 요청' : '이전 결과'}</b>
                  <span>{item.previous}</span>
                </div>
                <div className="rm-info">
                  <b>{selected === allChapters.length ? '마지막 질문' : '다음 문제'}</b>
                  <span>{item.challenge}</span>
                </div>
              </div>
            </article>
            <Activity key={selected} item={item} />
            <nav className="rm-pager" aria-label="앞뒤 장">
              {selected > 1 ? (
                <button onClick={() => go(selected - 1)}>
                  <Icon name="prev" />
                  {allChapters[selected - 2].n}장 · {allChapters[selected - 2].title}
                </button>
              ) : (
                <span />
              )}
              {selected < allChapters.length ? (
                <button onClick={() => go(selected + 1)}>
                  {allChapters[selected].n}장 · {allChapters[selected].title}
                  <Icon name="next" />
                </button>
              ) : (
                <button onClick={() => go(1)}>
                  첫 장으로 돌아가기
                  <Icon name="next" />
                </button>
              )}
            </nav>
          </div>
        </div>
      </div>
      <dialog ref={outline} aria-label="전체 목차">
        <div className="rm-searchline">
          <Icon name="search" />
          <input
            type="search"
            ref={input}
            value={query}
            aria-label="장 제목, 주제 또는 실습 번호 검색"
            placeholder="장·주제·실습 번호 검색"
            onChange={(e) => {
              setQuery(e.target.value)
              outline.current?.scrollTo(0, 0)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing && results[0]) go(+results[0].chapters[0].n)
            }}
          />
          <button aria-label="목차 닫기" onClick={() => outline.current?.close()}>
            ✕
          </button>
        </div>
        <div className="rm-results">
          {results.length === 0 && <p role="status">일치하는 장이 없습니다. 다른 주제로 검색해 보세요.</p>}
          {results.map((part) => (
            <section key={part.n}>
              <h3>
                {part.n}부 · {part.title}
              </h3>
              <div className="rm-outcome">{part.outcome}</div>
              {part.chapters.map((ch) => chapterButton(ch, true))}
            </section>
          ))}
        </div>
      </dialog>
    </dialog>
  )
}
