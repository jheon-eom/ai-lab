import { lazy, Suspense, useSyncExternalStore } from 'react'
import { getScene, parseRoadmap } from './journey/routes'

const Delegation = lazy(() => import('./course/Delegation'))
const Course = lazy(() => import('./course/Course'))
const Journey = lazy(() => import('./journey/Journey').then(({ Journey }) => ({ default: Journey })))
const Book = lazy(() => import('./book/Book'))
const App = lazy(() => import('./App'))
const Roadmap = lazy(() => import('./journey/Roadmap'))

function subscribe(update: () => void) {
  window.addEventListener('hashchange', update)
  window.addEventListener('popstate', update)
  return () => {
    window.removeEventListener('hashchange', update)
    window.removeEventListener('popstate', update)
  }
}

const currentHash = () => location.hash

export function Root() {
  const hash = useSyncExternalStore(subscribe, currentHash)
  if (
    ['#course/chapter/delegation', '#course/reference/context', '#course/experiment/delegation'].includes(
      hash,
    )
  )
    return (
      <Suspense fallback={<p role="status">23장을 불러오는 중입니다.</p>}>
        <Delegation hash={hash} />
      </Suspense>
    )
  if (!hash || hash === '#course' || hash.startsWith('#course/'))
    return (
      <Suspense fallback={<p role="status">커리큘럼을 불러오는 중입니다.</p>}>
        <Course />
      </Suspense>
    )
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
