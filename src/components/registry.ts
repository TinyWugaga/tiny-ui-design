import type { ComponentType } from '../model'
import { ButtonDef } from './library/Button'
import type { ComponentDef } from './types'

export const COMPONENTS: Partial<Record<ComponentType, ComponentDef>> = {
  Button: ButtonDef,
}

export function getComponent(type: ComponentType): ComponentDef | undefined {
  return COMPONENTS[type]
}
