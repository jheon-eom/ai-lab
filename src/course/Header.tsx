import { brand } from './brand'
import { useEffect, useRef, useState, type MouseEventHandler } from 'react'
import { Icon } from './Icon'
import { SearchField } from './Controls'
import { findChapters, findResources, jump, routes, urls, lessonRoute, published } from './navigation'

type LinkItem = { href: string; label: string; title: string }
export function Results({ items, close }: { items: LinkItem[]; close?: () => void }) {
  return (
    <ul className="co-results">
      {items.map(({ href, label, title }) => (
        <li key={href}>
          <a
            href={href}
            onClick={() => {
              close?.()
              if (location.hash === href) {
                const step = href.split('/')[3]
                if (step) jump('dg-' + (Number(step) - 1))
                else window.scrollTo(0, 0)
              }
            }}
          >
            <b>{label}</b>
            <span>{title}</span>
            <Icon name="right" />
          </a>
        </li>
      ))}
    </ul>
  )
}
type Props = { hash: string; homeSearch?: () => void; onLeave?: MouseEventHandler<HTMLAnchorElement> }
export function Header({ hash, homeSearch, onLeave }: Props) {
  const current = urls(lessonRoute(hash) ?? 'request')
  const ref = useRef<HTMLDialogElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [visible, setVisible] = useState(false)
  const results = visible
    ? [
        ...findChapters(query).map((c) => ({
          title: c.question,
          label: c.number + '장' + (published(c.id) ? '' : ' 미리보기'),
          href: published(c.id) ? urls(c.id).chapter : '#course/preview/' + c.id,
        })),
        ...findResources(query),
      ]
    : []
  function search() {
    if (homeSearch) return homeSearch()
    setQuery('')
    setVisible(true)
    if (ref.current) ref.current.scrollTop = 0
    ref.current?.showModal()
    field.current?.focus()
  }
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (
        e.key === '/' &&
        !e.isComposing &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !(e.target instanceof HTMLInputElement) &&
        !document.querySelector('dialog[open]')
      ) {
        e.preventDefault()
        search()
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  })
  return (
    <>
      <header>
        <div className="co-wrap">
          <a
            className="co-logo"
            href={routes.home}
            onClick={() => {
              if (homeSearch) window.scrollTo(0, 0)
            }}
          >
            <i />
            {brand}
          </a>
          <nav aria-label="학습 메뉴">
            <div className="co-nav-links">
              {homeSearch && <button onClick={() => jump('questions')}>추천 질문</button>}
              <a
                href={routes.catalog}
                aria-current={hash === routes.catalog ? 'page' : undefined}
                onClick={() => {
                  if (homeSearch) jump('catalog')
                }}
              >
                커리큘럼
              </a>
              <a
                href={current.reference}
                aria-current={hash === current.reference ? 'page' : undefined}
                onClick={onLeave}
              >
                원리 참고서
              </a>
              <a
                href={current.experiment}
                aria-current={hash === current.experiment ? 'page' : undefined}
                onClick={onLeave}
              >
                실험실
              </a>
            </div>
            <button className="co-search" aria-label="커리큘럼 검색" onClick={search}>
              <Icon name="search" />
              <span>검색</span>
              <kbd>/</kbd>
            </button>
          </nav>
        </div>
      </header>
      {!homeSearch && (
        <dialog
          ref={ref}
          onClose={() => setVisible(false)}
          aria-labelledby="co-find"
          className="co-search-dialog"
          onClick={(e) => {
            if (e.target === e.currentTarget) ref.current?.close()
          }}
        >
          <article>
            <div className="co-top">
              <h2 id="co-find">학습 자료 검색</h2>
              <button aria-label="검색 닫기" onClick={() => ref.current?.close()}>
                <Icon name="close" />
              </button>
            </div>
            <div className="co-bar">
              <SearchField query={query} change={setQuery} input={field} />
            </div>
            <p role="status">
              {results.length
                ? '검색 결과 ' + results.length + '개'
                : '검색 결과가 없습니다. 다른 키워드로 찾아보세요.'}
            </p>
            <Results items={results} close={() => ref.current?.close()} />
          </article>
        </dialog>
      )}
    </>
  )
}
