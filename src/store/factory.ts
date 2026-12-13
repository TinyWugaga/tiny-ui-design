import { CURRENT_SCHEMA_VERSION, newId, type Artboard, type Page, type Project } from '../model'
import { NEUTRAL_THEME } from '../theme/neutral'

export const ARTBOARD_PRESETS = {
  desktop: { name: 'Desktop', width: 1440, height: 1024 },
  tablet: { name: 'Tablet', width: 768, height: 1024 },
  mobile: { name: 'Mobile', width: 390, height: 844 },
} as const

export function createArtboard(breakpoint: keyof typeof ARTBOARD_PRESETS, canvasX = 0, canvasY = 0): Artboard {
  const p = ARTBOARD_PRESETS[breakpoint]
  return { id: newId(), name: p.name, breakpoint, width: p.width, height: p.height, canvasX, canvasY, nodes: [] }
}

export function createPage(name: string): Page {
  return { id: newId(), name, artboards: [createArtboard('desktop')] }
}

export function createProject(name: string, now = new Date()): Project {
  const iso = now.toISOString()
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    id: newId(),
    name,
    themes: [structuredClone(NEUTRAL_THEME)],
    activeThemeId: NEUTRAL_THEME.id,
    pages: [createPage('Page 1')],
    createdAt: iso,
    updatedAt: iso,
  }
}
