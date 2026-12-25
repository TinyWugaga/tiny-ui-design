import type { ComponentType } from '../model'
import { ButtonDef } from './library/Button'
import { CheckboxDef, RadioDef, SwitchDef } from './library/choices'
import { AlertDef, AvatarDef, BadgeDef, CardDef, NavbarDef, ProgressDef, TabsDef, TextDef } from './library/display'
import { InputDef, SelectDef, TextareaDef } from './library/fields'
import type { ComponentDef } from './types'

export const COMPONENTS: Record<ComponentType, ComponentDef> = {
  Button: ButtonDef,
  Input: InputDef,
  Textarea: TextareaDef,
  Select: SelectDef,
  Checkbox: CheckboxDef,
  Radio: RadioDef,
  Switch: SwitchDef,
  Card: CardDef,
  Badge: BadgeDef,
  Avatar: AvatarDef,
  Tabs: TabsDef,
  Alert: AlertDef,
  Progress: ProgressDef,
  Navbar: NavbarDef,
  Text: TextDef,
}

export function getComponent(type: ComponentType): ComponentDef {
  return COMPONENTS[type]
}
