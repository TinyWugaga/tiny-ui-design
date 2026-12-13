import base from './library/base.css?raw'
import button from './library/button.css?raw'
import choice from './library/choice.css?raw'
import display from './library/display.css?raw'
import field from './library/field.css?raw'

export const COMPONENT_CSS_FILES: Record<string, string> = { base, button, field, choice, display }
export const COMPONENT_CSS = Object.values(COMPONENT_CSS_FILES).join('\n')
