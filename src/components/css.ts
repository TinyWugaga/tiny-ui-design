import base from './library/base.css?raw'
import button from './library/button.css?raw'

export const COMPONENT_CSS_FILES: Record<string, string> = { base, button }
export const COMPONENT_CSS = Object.values(COMPONENT_CSS_FILES).join('\n')
