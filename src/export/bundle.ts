import { strToU8, zipSync } from 'fflate'
import type { Artboard, Id, Page, Project } from '../model'
import { activeTheme } from '../editor/tree'
import { NEUTRAL_THEME } from '../theme/neutral'
import { designMd } from './designMd'
import { artboardHtml } from './html'

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** Returns a slug unique within `used` (adds -2, -3 …), using `fallback` when the name has no ASCII letters or digits. */
export function uniqueSlug(name: string, fallback: string, used: Set<string>): string {
  const base = slugify(name) || fallback
  let slug = base
  for (let i = 2; used.has(slug); i++) slug = `${base}-${i}`
  used.add(slug)
  return slug
}

export interface ExportSelection {
  artboardIds: ReadonlySet<Id>
  name: string
}

export interface ExportedArtboard {
  page: Page
  artboard: Artboard
  path: string
}

export interface ExportBundle {
  root: string
  files: Record<string, string>
  artboards: ExportedArtboard[]
}

export function allArtboardIds(project: Project): Set<Id> {
  return new Set(project.pages.flatMap((p) => p.artboards.map((a) => a.id)))
}

function planExport(project: Project, sel: ExportSelection) {
  const theme = activeTheme(project) ?? NEUTRAL_THEME
  const root = slugify(sel.name) || 'project'
  const artboards: ExportedArtboard[] = []
  const pageSlugs = new Set<string>()
  project.pages.forEach((page, pi) => {
    const chosen = page.artboards.filter((a) => sel.artboardIds.has(a.id))
    if (!chosen.length) return
    const pageSlug = uniqueSlug(page.name, `page-${pi + 1}`, pageSlugs)
    const abSlugs = new Set<string>()
    page.artboards.forEach((artboard, ai) => {
      if (!sel.artboardIds.has(artboard.id)) return
      const file = `${uniqueSlug(`${slugify(artboard.name) || `artboard-${ai + 1}`}-${artboard.width}`, `artboard-${ai + 1}-${artboard.width}`, abSlugs)}.html`
      artboards.push({ page, artboard, path: `${pageSlug}/${file}` })
    })
  })
  return { theme, root, artboards }
}

export function buildExport(project: Project, sel: ExportSelection): ExportBundle {
  const { theme, root, artboards } = planExport(project, sel)
  const files: Record<string, string> = {}
  for (const { page, artboard, path } of artboards) files[`${root}/${path}`] = artboardHtml(page, artboard, theme)
  files[`${root}/DESIGN.md`] = designMd(project, theme, artboards)
  return { root, files, artboards }
}

/** The DESIGN.md that the default zip export (every artboard in the project) contains. */
export function exportDesignMd(project: Project): string {
  const { theme, artboards } = planExport(project, { artboardIds: allArtboardIds(project), name: project.name })
  return designMd(project, theme, artboards)
}

export function zipBundle(bundle: ExportBundle): Uint8Array {
  const entries: Record<string, Uint8Array> = {}
  for (const [path, text] of Object.entries(bundle.files)) entries[path] = strToU8(text)
  return zipSync(entries, { level: 6, mtime: new Date('2026-01-01T00:00:00Z') })
}
