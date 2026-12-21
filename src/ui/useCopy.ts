import { useEffect, useState } from 'react'

export type CopyState = 'idle' | 'copied' | 'failed'

export function useCopy(text: string) {
  const [state, setState] = useState<CopyState>('idle')
  useEffect(() => setState('idle'), [text])
  const copy = () => {
    const write = navigator.clipboard?.writeText(text) ?? Promise.reject(new Error('clipboard unavailable'))
    return write.then(
      () => setState('copied'),
      () => setState('failed'),
    )
  }
  return [state, copy] as const
}

export const copyLabel = (s: CopyState, idle: string) => (s === 'copied' ? '已複製' : s === 'failed' ? '複製失敗' : idle)
