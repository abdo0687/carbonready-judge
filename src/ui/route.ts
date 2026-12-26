import { useEffect, useState } from 'react'

// Hash routes so the browser's Back button and shared links work:
// #/            home
// #/app/1..4    the four steps
// #/sheet       the data sheet
export type Route = { page: 'home' } | { page: 'app'; step: number } | { page: 'sheet' }

export function parse(hash: string): Route {
  const m = hash.match(/^#\/app\/([1-4])$/)
  if (m) return { page: 'app', step: Number(m[1]) - 1 }
  if (hash === '#/sheet') return { page: 'sheet' }
  return { page: 'home' }
}

export const href = (r: Route) => (r.page === 'app' ? `#/app/${r.step + 1}` : r.page === 'sheet' ? '#/sheet' : '#/')

export function useRoute(): [Route, (r: Route) => void] {
  const [route, setRoute] = useState<Route>(() => parse(window.location.hash))
  useEffect(() => {
    const on = () => setRoute(parse(window.location.hash))
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const go = (r: Route) => {
    const h = href(r)
    if (window.location.hash !== h) window.location.hash = h
    else setRoute(r)
  }
  return [route, go]
}
