import { useState } from 'react'
import { ComponentPanel } from './ComponentPanel'
import { LayersPanel } from './LayersPanel'
import { PanelTabs } from './fields'

const TABS = [
  ['components', '元件'],
  ['layers', '圖層'],
] as const

export function LeftPanel() {
  const [tab, setTab] = useState<'components' | 'layers'>('components')
  return (
    <div className="flex h-full flex-col">
      <PanelTabs tabs={TABS} value={tab} onChange={setTab} attr="data-left-tab" />
      <div className="min-h-0 flex-1 overflow-y-auto">{tab === 'components' ? <ComponentPanel /> : <LayersPanel />}</div>
    </div>
  )
}
