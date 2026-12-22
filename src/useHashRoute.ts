import { useSyncExternalStore } from 'react'

const subscribe = (cb: () => void) => {
  window.addEventListener('hashchange', cb)
  return () => window.removeEventListener('hashchange', cb)
}

export function useHashRoute(): string {
  return useSyncExternalStore(subscribe, () => window.location.hash.replace(/^#/, '') || '/')
}

export type Route =
  | { page: 'projects' }
  | { page: 'redirect'; to: string }
  | { page: 'editor'; projectId: string; view: 'canvas' }
  | { page: 'editor'; projectId: string; view: 'library' }
  | { page: 'editor'; projectId: string; view: 'detail'; type: string }

export function parseRoute(path: string): Route {
  if (path === '/library') return { page: 'redirect', to: '#/' }
  const m = /^\/p\/([^/]+)(?:\/library(?:\/([^/]+))?)?\/?$/.exec(path)
  if (!m) return { page: 'projects' }
  const projectId = decodeURIComponent(m[1]!)
  if (m[2]) return { page: 'editor', projectId, view: 'detail', type: decodeURIComponent(m[2]) }
  if (path.includes('/library')) return { page: 'editor', projectId, view: 'library' }
  return { page: 'editor', projectId, view: 'canvas' }
}
