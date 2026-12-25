import { COMPONENTS } from '../components/registry'
import type { Props } from '../components/types'
import type { Artboard, ComponentNode, ComponentType, Id, Page, Project, StyleOverrides, Theme } from '../model'
import { newId } from '../model'
import { useEditor, type UiState } from '../store/editor'
import { ARTBOARD_PRESETS } from '../store/factory'
import { artboardRect, containsPoint, fitRect, screenToWorld, unionRect, zoomAt, type Point } from './coords'
import { currentPage, findArtboard, iterNodes, locateNode } from './tree'

let viewportSize = { width: 1200, height: 800 }
export const setViewportSize = (s: { width: number; height: number }) => void (viewportSize = s)
export const getViewportSize = () => viewportSize

const state = () => useEditor.getState()

export function viewportCenterWorld(ui: UiState): Point {
  return screenToWorld({ x: viewportSize.width / 2, y: viewportSize.height / 2 }, ui.viewport)
}

export function targetArtboard(doc: Project, ui: UiState): Artboard | undefined {
  const page = currentPage(doc, ui.pageId)
  if (!page) return undefined
  for (const id of ui.selection) {
    const loc = locateNode(doc, id)
    if (loc && loc.page.id === page.id) return loc.artboard
    const ab = findArtboard(doc, id)
    if (ab && ab.page.id === page.id) return ab.artboard
  }
  const c = viewportCenterWorld(ui)
  const hit = page.artboards.find((a) => containsPoint(artboardRect(a), c))
  if (hit) return hit
  let best: Artboard | undefined
  let bestD = Infinity
  for (const a of page.artboards) {
    const d = Math.hypot(a.canvasX + a.width / 2 - c.x, a.canvasY + a.height / 2 - c.y)
    if (d < bestD) (best = a), (bestD = d)
  }
  return best
}

export function artboardAtWorld(doc: Project, ui: UiState, p: Point): Artboard | undefined {
  const page = currentPage(doc, ui.pageId)
  return page?.artboards.findLast((a) => containsPoint(artboardRect(a), p))
}

function nextName(doc: Project, type: ComponentType): string {
  let n = 0
  for (const page of doc.pages) for (const a of page.artboards) for (const node of iterNodes(a.nodes)) if (node.kind === 'component' && node.component === type) n++
  return `${type} ${n + 1}`
}

/** Adds a component. `at` is the desired center in artboard-local coordinates; defaults to the visible center. */
export function addComponent(
  type: ComponentType,
  target?: { artboardId: Id; center: Point },
  init?: { props?: Props; overrides?: StyleOverrides },
): Id | undefined {
  const { doc, ui, commit, setUi } = state()
  if (!doc) return
  const artboard = target ? findArtboard(doc, target.artboardId)?.artboard : targetArtboard(doc, ui)
  if (!artboard) return
  const def = COMPONENTS[type]
  const { width, height } = def.defaultSize
  let center = target?.center
  if (!center) {
    const c = viewportCenterWorld(ui)
    center = { x: c.x - artboard.canvasX, y: c.y - artboard.canvasY }
  }
  const clamp = (v: number, size: number, max: number) => Math.round(Math.min(Math.max(v - size / 2, 0), Math.max(max - size, 0)))
  const node: ComponentNode = {
    id: newId(),
    name: nextName(doc, type),
    kind: 'component',
    component: type,
    x: clamp(center.x, width, artboard.width),
    y: clamp(center.y, height, artboard.height),
    width,
    height,
    props: structuredClone(init?.props ?? {}),
    overrides: structuredClone(init?.overrides ?? {}),
  }
  commit(`新增 ${def.label}`, (d) => {
    const ab = d.pages.flatMap((p) => p.artboards).find((a) => a.id === artboard.id)
    ab?.nodes.push(node)
  })
  setUi({ selection: [node.id] })
  return node.id
}

function nextArtboardPosition(page: Page) {
  const right = page.artboards.reduce((m, a) => Math.max(m, a.canvasX + a.width), -80)
  const top = page.artboards.length ? Math.min(...page.artboards.map((a) => a.canvasY)) : 0
  return { canvasX: right + 80, canvasY: top }
}

/** Adds a ready-made artboard to the right of the current page's artboards, with its theme when given, as one history entry. */
export function insertArtboard(artboard: Artboard, theme?: Theme): Id | undefined {
  const { doc, ui, commit, setUi } = state()
  const page = doc && currentPage(doc, ui.pageId)
  if (!page) return
  const placed: Artboard = { ...artboard, ...nextArtboardPosition(page) }
  commit(`新增畫板 ${placed.name}`, (d) => {
    if (theme) {
      d.themes.push(theme)
      d.activeThemeId = theme.id
    }
    d.pages.find((p) => p.id === page.id)?.artboards.push(placed)
  })
  setUi({ selection: [placed.id], enteredGroupId: null, viewport: fitRect(artboardRect(placed), viewportSize) })
  return placed.id
}

export function addArtboard(kind: keyof typeof ARTBOARD_PRESETS | { width: number; height: number }) {
  const { doc, ui, commit, setUi } = state()
  if (!doc) return
  const page = currentPage(doc, ui.pageId)
  if (!page) return
  const preset = typeof kind === 'string' ? ARTBOARD_PRESETS[kind] : { name: `Custom ${kind.width}×${kind.height}`, ...kind }
  const artboard: Artboard = {
    id: newId(),
    name: preset.name,
    breakpoint: typeof kind === 'string' ? kind : 'custom',
    width: Math.round(preset.width),
    height: Math.round(preset.height),
    ...nextArtboardPosition(page),
    nodes: [],
  }
  commit(`新增畫板 ${artboard.name}`, (d) => void d.pages.find((p) => p.id === page.id)?.artboards.push(artboard))
  setUi({ selection: [artboard.id] })
  return artboard.id
}

export function fitAll() {
  const { doc, ui, setUi } = state()
  if (!doc) return
  const page = currentPage(doc, ui.pageId)
  const r = unionRect(page?.artboards.map(artboardRect) ?? [])
  if (!r) return
  setUi({ viewport: fitRect(r, viewportSize) })
}

export function setZoom(zoom: number, anchor?: Point) {
  const { ui, setUi } = state()
  setUi({ viewport: zoomAt(ui.viewport, anchor ?? { x: viewportSize.width / 2, y: viewportSize.height / 2 }, zoom) })
}
