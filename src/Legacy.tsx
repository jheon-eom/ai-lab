import { lazy, Suspense, useInsertionEffect } from 'react'
import { getScene, parseRoadmap } from './journey/routes'
import globalStyles from './legacy.css?inline'
const Journey = lazy(() => import('./journey/Journey').then(({ Journey }) => ({ default: Journey })))
const Book = lazy(() => import('./book/Book'))
const App = lazy(() => import('./App'))
const Roadmap = lazy(() => import('./journey/Roadmap'))

export default function Legacy({ hash }: { hash: string }) {
  // Only mount the old global cascade while a legacy route is active.
  useInsertionEffect(() => {
    const style = document.createElement('style')
    style.textContent = globalStyles
    document.head.prepend(style)
    return () => style.remove()
  }, [])
  return (
    <>
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600;700&family=Nanum+Gothic+Coding:wght@400;700&display=swap"
      />
      <LegacyRoute hash={hash} />
    </>
  )
}
function LegacyRoute({ hash }: { hash: string }) {
  if (hash === '#book' || hash.startsWith('#book/'))
    return (
      <Suspense fallback={<p role="status">본문을 불러오는 중입니다.</p>}>
        <Book hash={hash} />
      </Suspense>
    )
  const map = parseRoadmap(hash)
  const scene = map ? (map.origin ?? 0) : getScene(hash)
  if (scene < 0)
    return (
      <Suspense fallback={<p role="status">학습 자료를 불러오는 중입니다.</p>}>
        <App />
      </Suspense>
    )
  // The lesson stays mounted under the full-screen dialog, including local editor state.
  return (
    <>
      <Suspense fallback={<p role="status">실습을 불러오는 중입니다.</p>}>
        <Journey scene={scene} />
      </Suspense>
      {map && (
        <Suspense fallback={<p role="status">개발 로드맵을 불러오는 중입니다.</p>}>
          <Roadmap {...map} />
        </Suspense>
      )}
    </>
  )
}
