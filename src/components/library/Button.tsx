import { overridesToVars } from '../style'
import { resolveProps, type ComponentDef, type PropDef } from '../types'

const props = [
  { key: 'text', label: '文字', kind: 'text', default: 'Button' },
  { key: 'variant', label: '樣式', kind: 'select', options: ['primary', 'secondary', 'outline', 'ghost', 'destructive'], default: 'primary' },
  { key: 'size', label: '尺寸', kind: 'select', options: ['sm', 'md', 'lg'], default: 'md' },
  { key: 'state', label: '狀態', kind: 'select', options: ['default', 'hover', 'focus', 'disabled'], default: 'default' },
] as const satisfies readonly PropDef[]

export const ButtonDef: ComponentDef = {
  type: 'Button',
  label: '按鈕',
  category: 'actions',
  defaultSize: { width: 120, height: 40 },
  props,
  Render({ props: raw, overrides }) {
    const p = resolveProps(props, raw)
    return (
      <button
        type="button"
        tabIndex={-1}
        className={`tui-c tui-surface tui-button tui-button--${p.variant} tui-button--${p.size}`}
        data-state={p.state}
        aria-disabled={p.state === 'disabled' || undefined}
        style={overridesToVars(overrides)}
      >
        <span className="tui-truncate">{String(p.text)}</span>
      </button>
    )
  },
}
