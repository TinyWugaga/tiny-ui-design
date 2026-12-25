import { renderToStaticMarkup } from 'react-dom/server'
import { COMPONENT_CSS_FILES } from '../components/css'
import { splitList } from '../components/library/display'
import { RenderComponent } from '../components/RenderNode'
import { styleValueToCss } from '../components/style'
import type { Artboard, ComponentNode, ComponentType, Node, Page, Theme } from '../model'
import { themeToCssVars } from '../theme/cssVars'

const CSS_FILE_OF: Record<ComponentType, string> = {
  Button: 'button',
  Input: 'field',
  Textarea: 'field',
  Select: 'field',
  Checkbox: 'choice',
  Radio: 'choice',
  Switch: 'choice',
  Card: 'display',
  Badge: 'display',
  Avatar: 'display',
  Tabs: 'display',
  Alert: 'display',
  Progress: 'display',
  Navbar: 'display',
  Text: 'display',
}

/** Minimal reset matching what the editor canvas inherits (Tailwind preflight) so the export renders identically. */
export const EXPORT_RESET = `*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;border:0 solid}
html{-webkit-text-size-adjust:100%;line-height:1.5}
body{margin:0;background:#fff}
button,input,select,textarea{font:inherit;color:inherit;letter-spacing:inherit;background:transparent;border-radius:0}
button,select{text-transform:none}
button{cursor:pointer}
textarea{resize:vertical}
img,svg{display:block;vertical-align:middle}
:disabled{cursor:default}
::placeholder{opacity:1;color:color-mix(in oklab,currentcolor 50%,transparent)}`

export function* visibleNodes(nodes: readonly Node[]): Generator<Node> {
  for (const n of nodes) {
    if (n.hidden) continue
    yield n
    if (n.kind === 'group') yield* visibleNodes(n.children)
  }
}

/** Component types a node renders inside itself, so their CSS ships even when no such node is on the artboard. */
const NESTED_TYPES: Partial<Record<ComponentType, (n: ComponentNode) => ComponentType[]>> = {
  Card: (n) => (splitList(n.props.actions).length ? ['Button'] : []),
  Navbar: (n) => ((typeof n.props.cta === 'string' ? n.props.cta : 'Get started').trim() ? ['Button'] : []),
}

export function usedComponentTypes(artboards: readonly Artboard[]): Set<ComponentType> {
  const out = new Set<ComponentType>()
  for (const a of artboards)
    for (const n of visibleNodes(a.nodes)) {
      if (n.kind !== 'component') continue
      out.add(n.component)
      for (const t of NESTED_TYPES[n.component]?.(n) ?? []) out.add(t)
    }
  return out
}

export function componentCss(types: Iterable<ComponentType>): string {
  const files = new Set(['base'])
  for (const t of types) files.add(CSS_FILE_OF[t])
  return ['base', 'button', 'field', 'choice', 'display'].filter((f) => files.has(f)).map((f) => COMPONENT_CSS_FILES[f]).join('\n')
}

const box = (n: { x: number; y: number; width: number; height: number }) => ({ position: 'absolute' as const, left: n.x, top: n.y, width: n.width, height: n.height })

export function StaticNode({ node }: { node: Node }) {
  if (node.hidden) return null
  if (node.kind === 'component')
    return (
      <div data-node={node.name} data-component={node.component} style={box(node)}>
        <RenderComponent type={node.component} props={node.props} overrides={node.overrides} />
      </div>
    )
  const l = node.layout
  return (
    <div
      className="tui-group"
      data-name={node.name}
      data-layout-direction={l.direction}
      data-layout-gap={l.gap}
      data-layout-align={l.align}
      data-layout-narrow={l.narrow}
      data-layout-note={l.note}
      style={box(node)}
    >
      {node.children.map((c) => (
        <StaticNode key={c.id} node={c} />
      ))}
    </div>
  )
}

const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
const escapeStyle = (s: string) => s.replace(/<\/(style)/gi, '<\\/$1')

export function rootVars(theme: Theme): string {
  return Object.entries(themeToCssVars(theme))
    .map(([k, v]) => `  ${k}: ${v};`)
    .join('\n')
}

export function artboardHtml(page: Page, artboard: Artboard, theme: Theme): string {
  const markup = renderToStaticMarkup(
    <div
      className="tui-artboard"
      data-breakpoint={artboard.breakpoint}
      data-name={artboard.name}
      style={{
        position: 'relative',
        width: artboard.width,
        height: artboard.height,
        overflow: 'hidden',
        background: artboard.background ? styleValueToCss(artboard.background) : 'var(--tui-color-background)',
      }}
    >
      {artboard.nodes.map((n) => (
        <StaticNode key={n.id} node={n} />
      ))}
    </div>,
  )
  const css = `:root {\n${rootVars(theme)}\n}\n${EXPORT_RESET}\n${componentCss(usedComponentTypes([artboard]))}`
  return `<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(`${page.name} / ${artboard.name}`)}</title>
<!-- Absolute-positioned visual reference. See DESIGN.md › Layout for responsive intent. -->
<style>
${escapeStyle(css)}
</style>
</head>
<body>
${markup}
</body>
</html>
`
}
