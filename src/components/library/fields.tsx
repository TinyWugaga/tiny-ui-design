import type { ReactNode } from 'react'
import type { StyleOverrides } from '../../model'
import { overridesToVars } from '../style'
import { resolveProps, type ComponentDef, type PropDef, type Props } from '../types'
import { ChevronDownIcon } from './icons'

const FIELD_STATES = ['default', 'focus', 'disabled', 'error'] as const

const label = (d: string) => ({ key: 'label', label: '標籤', kind: 'text', default: d }) as const
const placeholder = (d: string) => ({ key: 'placeholder', label: '提示文字', kind: 'text', default: d }) as const
const value = { key: 'value', label: '值', kind: 'text', default: '' } as const
const helper = { key: 'helperText', label: '錯誤訊息', kind: 'text', default: '請確認輸入內容' } as const
const state = (options: readonly string[]) => ({ key: 'state', label: '狀態', kind: 'select', options, default: 'default' }) as const

function Field({ type, p, overrides, children }: { type: string; p: Props; overrides: StyleOverrides; children: ReactNode }) {
  return (
    <div className={`tui-c tui-field tui-${type}`} data-state={p.state} style={overridesToVars(overrides)}>
      {p.label !== '' && <span className="tui-field__label tui-truncate">{String(p.label)}</span>}
      <div className="tui-field__control tui-surface">{children}</div>
      {p.state === 'error' && p.helperText !== '' && <span className="tui-field__helper tui-truncate">{String(p.helperText)}</span>}
    </div>
  )
}

const inputProps = [label('Email'), placeholder('name@example.com'), value, helper, state(FIELD_STATES)] as const satisfies readonly PropDef[]
export const InputDef: ComponentDef = {
  type: 'Input',
  label: '輸入框',
  category: 'forms',
  defaultSize: { width: 280, height: 64 },
  props: inputProps,
  Render({ props, overrides }) {
    const p = resolveProps(inputProps, props)
    return (
      <Field type="input" p={p} overrides={overrides}>
        <input className="tui-field__input" type="text" readOnly tabIndex={-1} value={String(p.value)} placeholder={String(p.placeholder)} />
      </Field>
    )
  },
}

const textareaProps = [
  label('Message'), placeholder('Type your message…'), value,
  { key: 'rows', label: '行數', kind: 'number', default: 3, min: 1, max: 12 },
  helper, state(FIELD_STATES),
] as const satisfies readonly PropDef[]
export const TextareaDef: ComponentDef = {
  type: 'Textarea',
  label: '多行輸入框',
  category: 'forms',
  defaultSize: { width: 280, height: 120 },
  props: textareaProps,
  Render({ props, overrides }) {
    const p = resolveProps(textareaProps, props)
    return (
      <Field type="textarea" p={p} overrides={overrides}>
        <textarea className="tui-field__input" readOnly tabIndex={-1} rows={Number(p.rows)} value={String(p.value)} placeholder={String(p.placeholder)} />
      </Field>
    )
  },
}

const selectProps = [label('Country'), placeholder('Select an option'), value, state(['default', 'focus', 'disabled'])] as const satisfies readonly PropDef[]
export const SelectDef: ComponentDef = {
  type: 'Select',
  label: '下拉選單',
  category: 'forms',
  defaultSize: { width: 280, height: 64 },
  props: selectProps,
  Render({ props, overrides }) {
    const p = resolveProps(selectProps, props)
    const empty = p.value === ''
    return (
      <Field type="select" p={p} overrides={overrides}>
        <span className={`tui-field__value tui-truncate${empty ? ' tui-field__placeholder' : ''}`}>{String(empty ? p.placeholder : p.value)}</span>
        <ChevronDownIcon />
      </Field>
    )
  },
}
