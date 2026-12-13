import { useEffect } from 'react'

export function isTypingTarget(t: EventTarget | null): boolean {
  if (!(t instanceof HTMLElement)) return false
  if (t.isContentEditable) return true
  const tag = t.tagName
  return (tag === 'INPUT' && !['checkbox', 'radio', 'button', 'range', 'color'].includes((t as HTMLInputElement).type)) || tag === 'TEXTAREA' || tag === 'SELECT'
}

export function useKeydown(handler: (e: KeyboardEvent) => void) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return
      handler(e)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [handler])
}
