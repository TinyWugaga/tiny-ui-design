import type { ReactNode } from 'react'
import type { ComponentType, StyleOverrides } from '../../model'
import { overridesToVars } from '../style'
import { resolveProps, type ComponentDef, type PropDef, type Props } from '../types'
import { CheckIcon } from './icons'

const choiceProps = (labelDefault: string, checked: boolean) =>
  [
    { key: 'label', label: '標籤', kind: 'text', default: labelDefault },
    { key: 'checked', label: '已選取', kind: 'boolean', default: checked },
    { key: 'state', label: '狀態', kind: 'select', options: ['default', 'disabled'], default: 'default' },
  ] as const satisfies readonly PropDef[]

function Choice({ type, p, overrides, control }: { type: string; p: Props; overrides: StyleOverrides; control: ReactNode }) {
  return (
    <div className={`tui-c tui-choice tui-${type}`} data-state={p.state} data-checked={String(p.checked)} style={overridesToVars(overrides)}>
      {control}
      {p.label !== '' && <span className="tui-choice__label tui-truncate">{String(p.label)}</span>}
    </div>
  )
}

function makeChoice(type: ComponentType, label: string, labelDefault: string, checked: boolean, control: (p: Props) => ReactNode): ComponentDef {
  const props = choiceProps(labelDefault, checked)
  return {
    type,
    label,
    category: 'forms',
    defaultSize: { width: 160, height: 24 },
    props,
    Render({ props: raw, overrides }) {
      const p = resolveProps(props, raw)
      return <Choice type={type.toLowerCase()} p={p} overrides={overrides} control={control(p)} />
    },
  }
}

export const CheckboxDef = makeChoice('Checkbox', '核取方塊', 'Accept terms', true, (p) => (
  <span className="tui-choice__box tui-surface">{p.checked ? <CheckIcon /> : null}</span>
))

export const RadioDef = makeChoice('Radio', '單選按鈕', 'Option A', true, (p) => (
  <span className="tui-choice__box tui-surface">{p.checked ? <span className="tui-radio__dot" /> : null}</span>
))

export const SwitchDef = makeChoice('Switch', '開關', 'Notifications', true, () => (
  <span className="tui-switch__track tui-surface">
    <span className="tui-switch__thumb" />
  </span>
))
