import { isLesson } from './course/navigation'
import { lazy, Suspense, useSyncExternalStore } from 'react'

const Delegation = lazy(() => import('./course/Delegation'))
const Course = lazy(() => import('./course/Course'))
const Legacy = lazy(() => import('./Legacy'))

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
  if (isLesson(hash))
    return (
      <Suspense fallback={<p role="status">23장을 불러오는 중입니다.</p>}>
        <Delegation hash={hash} />
      </Suspense>
    )
  if (!hash || hash === '#course' || hash.startsWith('#course/'))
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
