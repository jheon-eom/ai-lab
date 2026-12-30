import { useEffect, useRef, useState } from 'react'
import { chapters, parts, type Chapter } from './catalog'
import { Chip } from './Chip'
import { Icon } from './Icon'
import './course.css'

const picks = [
  ['delegation', '서브 에이전트는', '언제 쓰는 게 좋을까?'],
  ['compact', '컨텍스트를 압축할까,', '새 대화를 시작할까?'],
  ['effort', 'Effort를 높이면', '항상 더 좋아질까?'],
  ['harness', '하네스에 규칙을', '얼마나 넣어야 할까?'],
] as const
const storageKey = 'ai-lab.course.v1.preview'
const normalize = (value: string) => value.toLowerCase().replace(/[\s-]/g, '')
function readLast() {
  try {
    const id = localStorage.getItem(storageKey)
    return chapters.find((c) => c.id === id)
  } catch {
    return undefined
  }
}

function jump(id: string) {
  const target = document.getElementById(id)
  target?.focus({ preventScroll: true })
  target?.scrollIntoView()
}

export default function Course() {
  const [query, setQuery] = useState('')
  const [part, setPart] = useState(0)
  const [last, setLast] = useState(readLast)
  const [selected, setSelected] = useState<Chapter>()
  const dialog = useRef<HTMLDialogElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const term = normalize(query)
  const matches = chapters.filter(
    (c) =>
      (!part || c.part === part) &&
      normalize(
        [c.number + '장', c.title, c.question, c.principles, c.keywords, c.task, c.insight].join(' '),
      ).includes(term),
  )
  const clear = () => {
    setPart(0)
    setQuery('')
  }
  function open(c: Chapter) {
    setSelected(c)
    setLast(c)
    try {
      localStorage.setItem(storageKey, c.id)
    } catch {
      /* Session state still works. */
    }
  }
  useEffect(() => {
    if (selected) {
      dialog.current?.showModal()
      heading.current?.focus({ preventScroll: true })
      dialog.current?.scrollTo(0, 0)
    }
  }, [selected])
  useEffect(() => {
    const oldTitle = document.title
    document.title = 'AI Lab · LLM 원리로 배우는 실무 판단'
    if (location.hash === '#course/catalog') jump('catalog')
    function shortcut(e: KeyboardEvent) {
      if (
        e.key === '/' &&
        !e.isComposing &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        e.target !== search.current &&
        !dialog.current?.open
      ) {
        e.preventDefault()
        search.current?.focus()
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => {
      document.title = oldTitle
      window.removeEventListener('keydown', shortcut)
    }
  }, [])
  return (
    <div className="course">
      <header>
        <div className="co-wrap">
          <a className="co-logo" href="#course" onClick={() => window.scrollTo(0, 0)}>
            <i />
            AI Lab
          </a>
          <nav aria-label="학습 메뉴">
            <button onClick={() => jump('questions')}>추천 질문</button>
            <button onClick={() => jump('catalog')}>커리큘럼</button>
            <button aria-label="커리큘럼 검색" onClick={() => search.current?.focus()}>
              <Icon name="search" />
              <span>검색</span>
              <kbd>/</kbd>
            </button>
          </nav>
        </div>
      </header>
      <main className="co-wrap">
        <section className="co-hero">
          <div>
            <div className="co-label">LLM ENGINEERING</div>
            <h1>
              LLM의 원리를 알고,
              <br />
              <em>AI를 더 잘 쓰는 법</em>
            </h1>
            <p>
              프롬프트부터 에이전트 설계까지, 결과의 품질과 토큰 비용을
              <br className="co-wide" /> 비교하며 내 업무에 맞는 방법을 찾아보세요.
            </p>
            <div className="co-actions">
              <button
                onClick={() => {
                  clear()
                  jump('catalog')
                }}
              >
                전체 커리큘럼 보기 <Icon name="arrow" />
              </button>
              <button aria-haspopup="dialog" onClick={() => open(last ?? chapters[0])}>
                {last ? last.number + '장 다시 보기' : '첫 장 미리보기'}
                <Icon name="right" />
              </button>
            </div>
          </div>
          <Chip />
        </section>
        <section aria-labelledby="questions">
          <h2 id="questions" tabIndex={-1}>
            지금 어떤 것이 궁금한가요?
          </h2>
          <div className="co-cards">
            {picks.map(([id, first, second]) => {
              const c = chapters.find((item) => item.id === id)!
              return (
                <button key={id} aria-haspopup="dialog" onClick={() => open(c)}>
                  <span>
                    <Icon name={id} />
                    CH. {c.number}
                    <Icon name="arrow" />
                  </span>
                  {first}
                  <br />
                  {second}
                </button>
              )
            })}
          </div>
        </section>
        <section className="co-catalog" aria-labelledby="catalog">
          <div className="co-bar">
            <h2 id="catalog" tabIndex={-1}>
              전체 커리큘럼{' '}
              <small>
                {parts.length}부 · {chapters.length}장
              </small>
            </h2>
            <label>
              <Icon name="search" />
              <input
                type="search"
                placeholder="질문, 원리, 키워드 검색"
                aria-label="질문, 원리, 키워드 검색"
                ref={search}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
          </div>
          <div className="co-layout">
            <aside aria-label="부 선택">
              {['전체 보기', ...parts.map((p) => p.title)].map((name, i) => (
                <button key={name} aria-pressed={part === i} onClick={() => setPart(i)}>
                  {i ? <b>0{i}</b> : <Icon name="list" />}
                  {name}
                </button>
              ))}
            </aside>
            <div className="co-groups">
              <div role="status">
                {(query || part > 0) && (
                  <>
                    {matches.length}개 장 표시{' '}
                    <button onClick={clear}>
                      전체 보기 <Icon name="close" />
                    </button>
                  </>
                )}
              </div>
              {!matches.length && <p>일치하는 장이 없습니다. 다른 검색어나 부를 선택해 보세요.</p>}
              {parts.map(({ title }, index) => {
                const rows = matches.filter((c) => c.part === index + 1)
                return rows.length ? (
                  <section key={title}>
                    <h3>
                      <b>PART 0{index + 1}</b>
                      {title}
                    </h3>
                    {rows.map((c) => (
                      <button key={c.id} onClick={() => open(c)} aria-haspopup="dialog">
                        <b>{c.number}</b>
                        <span>
                          {c.question}
                          <small>{c.principles}</small>
                          {c.id === 'delegation' && <em className="co-published">본문 공개</em>}
                        </span>
                        <Icon name="right" />
                      </button>
                    ))}
                  </section>
                ) : null
              })}
            </div>
          </div>
        </section>
      </main>
      <dialog
        ref={dialog}
        aria-labelledby="co-title"
        onClose={() => setSelected(undefined)}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close()
        }}
      >
        {selected && (
          <article>
            <div className="co-top">
              <b>
                {selected.part}부 · {selected.number}장 미리보기
              </b>
              <button aria-label="닫기" onClick={() => dialog.current?.close()}>
                <Icon name="close" />
              </button>
            </div>
            <h2 id="co-title" tabIndex={-1} ref={heading}>
              {selected.question}
            </h2>
            <p>{selected.insight}</p>
            <h3>핵심 원리</h3>
            <p>{selected.principles}</p>
            <h3>{selected.part === 8 ? '최종 과제' : '비교 과제'}</h3>
            <p>{selected.task}</p>
            {selected.id === 'delegation' ? (
              <a className="co-read" href="#course/chapter/delegation">
                23장 읽기 <Icon name="arrow" />
              </a>
            ) : (
              <small>이 장의 본문과 실험은 준비 중입니다.</small>
            )}
            <div className="co-pager">
              <button
                disabled={selected === chapters[0]}
                onClick={() => open(chapters[Number(selected.number) - 2])}
              >
                이전 장
              </button>
              {selected === chapters.at(-1) ? (
                <button onClick={() => dialog.current?.close()}>미리보기 끝내기</button>
              ) : (
                <button onClick={() => open(chapters[Number(selected.number)])}>
                  다음 장 <Icon name="arrow" />
                </button>
              )}
            </div>
          </article>
        )}
      </dialog>
    </div>
  )
}
