import type { ComponentType, StyleOverrides } from '../model'
import { getComponent } from './registry'
import type { Props } from './types'

export function RenderComponent({ type, props, overrides }: { type: ComponentType; props: Props; overrides: StyleOverrides }) {
  const def = getComponent(type)
  if (!def) return <div className="tui-c" data-missing={type} />
  return <def.Render props={props} overrides={overrides} />
}
