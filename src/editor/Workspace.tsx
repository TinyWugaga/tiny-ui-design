import { useCallback } from 'react'
import { ComponentStyles } from '../components/ComponentStyles'
import { handleEditorKey } from './commands'
import { useKeydown } from './useShortcuts'
import { CanvasViewport } from './canvas/CanvasViewport'
import { LeftPanel } from './panels/LeftPanel'
import { RightPanel } from './panels/RightPanel'

export function Workspace({ right }: { right?: React.ReactNode }) {
  useKeydown(
    useCallback((e: KeyboardEvent) => {
      if (handleEditorKey(e)) e.preventDefault()
    }, []),
  )
  return (
    <div className="absolute inset-0 grid grid-cols-[232px_1fr_296px]">
      <ComponentStyles />
      <aside className="min-h-0 border-r border-retro-cobalt bg-white">
        <LeftPanel />
      </aside>
      <div className="relative min-h-0">
        <CanvasViewport />
      </div>
      <aside className="min-h-0 border-l border-retro-cobalt bg-white" data-testid="right-panel">
        {right ?? <RightPanel />}
      </aside>
    </div>
  )
}
