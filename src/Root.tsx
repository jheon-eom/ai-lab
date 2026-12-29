import { lazy, Suspense, useSyncExternalStore } from 'react'
import { Journey } from './journey/Journey'
import { getScene, parseRoadmap } from './journey/routes'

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
      <Journey scene={scene} />
      {map && (
        <Suspense fallback={<p role="status">개발 로드맵을 불러오는 중입니다.</p>}>
          <Roadmap {...map} />
        </Suspense>
      )}
    </>
  )
}
