import { useCallback } from 'react'
import { ComponentStyles } from '../components/ComponentStyles'
import { handleEditorKey } from './commands'
import { useKeydown } from './useShortcuts'
import { CanvasViewport } from './canvas/CanvasViewport'
import { LeftPanel } from './panels/LeftPanel'
import { PropertiesPanel } from './panels/PropertiesPanel'

export function Workspace({ right }: { right?: React.ReactNode }) {
  useKeydown(
    useCallback((e: KeyboardEvent) => {
      if (handleEditorKey(e)) e.preventDefault()
    }, []),
  )
  return (
    <div className="absolute inset-0 grid grid-cols-[200px_1fr_280px]">
      <ComponentStyles />
      <aside className="min-h-0 border-r border-zinc-200 bg-white">
        <LeftPanel />
      </aside>
      <div className="relative min-h-0">
        <CanvasViewport />
      </div>
      <aside className="min-h-0 overflow-y-auto border-l border-zinc-200 bg-white" data-testid="right-panel">
        {right ?? <PropertiesPanel />}
      </aside>
    </div>
  )
}
