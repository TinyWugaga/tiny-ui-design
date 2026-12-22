import type { ReactElement } from 'react'
import type { ComponentType, StyleOverrides } from '../model'
import type { ComponentCategory } from './categories'

export type PropValue = string | number | boolean
export type Props = Record<string, PropValue>

export type PropDef =
  | { key: string; label: string; kind: 'text'; default: string }
  | { key: string; label: string; kind: 'number'; default: number; min?: number; max?: number }
  | { key: string; label: string; kind: 'boolean'; default: boolean }
  | { key: string; label: string; kind: 'select'; options: readonly string[]; default: string }

export interface RenderProps {
  props: Props
  overrides: StyleOverrides
}

export interface ComponentDef {
  type: ComponentType
  label: string
  category: ComponentCategory
  defaultSize: { width: number; height: number }
  props: readonly PropDef[]
  Render: (p: RenderProps) => ReactElement
}

export function resolveProps(defs: readonly PropDef[], props: Props): Props {
  const out: Props = {}
  for (const d of defs) {
    const v = props[d.key]
    out[d.key] = typeof v === typeof d.default && (d.kind !== 'select' || d.options.includes(v as string)) ? (v as PropValue) : d.default
  }
  return out
}
