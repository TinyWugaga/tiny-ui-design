import { useState } from 'react'
import { PropertiesPanel } from './PropertiesPanel'
import { ThemePanel } from './ThemePanel'

export function RightPanel() {
  const [tab, setTab] = useState<'props' | 'theme'>('props')
  return (
    <div className="flex h-full flex-col">
      <div className="flex border-b border-zinc-200 text-sm">
        {(
          [
            ['props', '屬性'],
            ['theme', 'Theme'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            data-right-tab={k}
            className={`flex-1 py-2 ${tab === k ? 'border-b-2 border-zinc-900 font-semibold' : 'text-zinc-500'}`}
            onClick={() => setTab(k)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">{tab === 'props' ? <PropertiesPanel /> : <ThemePanel />}</div>
    </div>
  )
}
