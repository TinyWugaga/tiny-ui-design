import { useState } from 'react'
import { ComponentPanel } from './ComponentPanel'
import { LayersPanel } from './LayersPanel'

export function LeftPanel() {
  const [tab, setTab] = useState<'components' | 'layers'>('components')
  return (
    <div className="flex h-full flex-col">
      <div className="flex border-b border-zinc-200 text-sm">
        {(
          [
            ['components', '元件'],
            ['layers', '圖層'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            data-left-tab={k}
            className={`flex-1 py-2 ${tab === k ? 'border-b-2 border-zinc-900 font-semibold' : 'text-zinc-500'}`}
            onClick={() => setTab(k)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">{tab === 'components' ? <ComponentPanel /> : <LayersPanel />}</div>
    </div>
  )
}
