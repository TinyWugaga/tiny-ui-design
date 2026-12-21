import { useState } from 'react'
import { PropertiesPanel } from './PropertiesPanel'
import { ThemePanel } from './ThemePanel'
import { PanelTabs } from './fields'

const TABS = [
  ['props', '屬性'],
  ['theme', 'Theme'],
] as const

export function RightPanel() {
  const [tab, setTab] = useState<'props' | 'theme'>('props')
  return (
    <div className="flex h-full flex-col">
      <PanelTabs tabs={TABS} value={tab} onChange={setTab} attr="data-right-tab" />
      <div className="min-h-0 flex-1 overflow-y-auto">{tab === 'props' ? <PropertiesPanel /> : <ThemePanel />}</div>
    </div>
  )
}
