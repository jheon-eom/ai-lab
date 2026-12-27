import { useSyncExternalStore } from 'react'
import App from './App.tsx'
import { Journey } from './journey/Journey'
import { getScene } from './journey/routes'

function subscribe(update: () => void) {
  window.addEventListener('hashchange', update)
  window.addEventListener('popstate', update)
  return () => {
    window.removeEventListener('hashchange', update)
    window.removeEventListener('popstate', update)
  }
}

export function Root() {
  const scene = useSyncExternalStore(subscribe, getScene)
  return scene < 0 ? <App /> : <Journey scene={scene} />
}
