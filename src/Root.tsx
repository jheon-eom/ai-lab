import { lessonRoute } from './course/navigation'
import { lazy, Suspense, useSyncExternalStore } from 'react'

const Reader = lazy(() => import('./course/Reader'))
const Delegation = lazy(() => import('./course/Delegation'))
const Course = lazy(() => import('./course/Course'))
// Keep archived routes out of the public Pages bundle.
const Legacy = import.meta.env.MODE === 'pages' ? null : lazy(() => import('./Legacy'))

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
  const id = lessonRoute(hash)
  if (id)
    return (
      <Suspense fallback={<p role="status">본문을 불러오는 중입니다.</p>}>
        {id === 'delegation' ? <Delegation hash={hash} /> : <Reader key={id} id={id} hash={hash} />}
      </Suspense>
    )
  if (!Legacy || !hash || hash === '#course' || hash.startsWith('#course/'))
    return (
      <Suspense fallback={<p role="status">커리큘럼을 불러오는 중입니다.</p>}>
        <Course key={hash.startsWith('#course/preview/') ? hash : 'home'} hash={hash} />
      </Suspense>
    )
  return (
    <Suspense fallback={<p role="status">학습 자료를 불러오는 중입니다.</p>}>
      <Legacy hash={hash} />
    </Suspense>
  )
}
