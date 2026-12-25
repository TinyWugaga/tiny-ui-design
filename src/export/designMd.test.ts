import { lint } from '@google/design.md/linter'
import { parse } from 'yaml'
import { describe, expect, it } from 'vitest'
import { groupSiblings, type ComponentNode, type Project } from '../model'
import { createArtboard, createProject } from '../store/factory'
import { NEUTRAL_THEME } from '../theme/neutral'
import { buildExport } from './bundle'
import { mixOklab } from './designMd'

const comp = (name: string, component: ComponentNode['component'], x: number, y: number, extra: Partial<ComponentNode> = {}): ComponentNode => ({
  id: name, name, kind: 'component', component, x, y, width: 120, height: 40, props: {}, overrides: {}, ...extra,
})

function sample(): Project {
  const p = createProject('Shop')
  const page = p.pages[0]!
  page.name = 'Home'
  const desk = page.artboards[0]!
  desk.name = 'Desktop'
  desk.nodes.push(
    comp('Logo', 'Avatar', 24, 16),
    comp('Login', 'Button', 200, 16, { props: { variant: 'outline', size: 'lg', text: '登入' } }),
    comp('Promo', 'Card', 24, 120, { overrides: { background: { token: 'colors.primaryForeground' }, paddingX: 32 } }),
    comp('Sale', 'Badge', 300, 120, { props: { variant: 'danger' } }),
    comp('Secret', 'Input', 400, 300, { hidden: true }),
  )
  groupSiblings(desk.nodes, [0, 1], 'Header').layout = { direction: 'row', gap: 16, align: 'center', narrow: 'stack', note: '登入按鈕靠右' }
  const mobile = createArtboard('mobile', 1600, 0)
  mobile.name = 'Mobile'
  mobile.nodes.push(comp('Login m', 'Button', 16, 16))
  page.artboards.push(mobile)
  return p
}

const all = (p: Project) => new Set(p.pages.flatMap((pg) => pg.artboards.map((a) => a.id)))
const designOf = (p: Project) => buildExport(p, { artboardIds: all(p), name: p.name }).files['shop/DESIGN.md']!

describe('DESIGN.md', () => {
  const doc = designOf(sample())

  it('has YAML front matter matching the spec schema', () => {
    const yaml = parse(doc.split('---\n')[1]!)
    expect(yaml.version).toBe('alpha')
    expect(yaml.name).toBe('Neutral')
    expect(Object.keys(yaml.colors)).toContain('primary-foreground')
    expect(yaml.typography.body).toEqual({ fontFamily: expect.any(String), fontSize: '16px', fontWeight: 400, lineHeight: 1.5 })
    expect(yaml.rounded).toEqual({ sm: '4px', md: '8px', lg: '12px', full: '9999px' })
    expect(Object.keys(yaml.spacing)).toEqual(['xs', 'sm', 'md', 'lg', 'xl'])
    expect(Object.keys(yaml.components).sort()).toEqual(['avatar-circle', 'badge-danger', 'button-lg', 'button-outline', 'button-primary', 'card-default'])
    expect(yaml.components['button-outline']).toMatchObject({ backgroundColor: '{colors.background}', textColor: '{colors.text}', rounded: '{rounded.md}' })
    expect(yaml.components['button-lg']).toMatchObject({ rounded: '{rounded.lg}', typography: '{typography.label-lg}' })
  })

  it('passes the official linter without errors', () => {
    const report = lint(doc)
    expect(report.findings.filter((f) => f.severity === 'error')).toEqual([])
    expect(report.sections.slice(0, 8)).toEqual(['Overview', 'Colors', 'Typography', 'Layout', 'Elevation & Depth', 'Shapes', 'Components', 'Screens'])
  })

  it('describes groups in Layout and keeps hidden nodes out', () => {
    expect(doc).toContain('- **Header**：橫向（row），間距 16px，對齊 center，窄螢幕：改為直向堆疊')
    expect(doc).toContain('備註：登入按鈕靠右')
    expect(doc).toContain('- desktop：1440px')
    expect(doc).toContain('- mobile：390px')
    expect(doc).not.toContain('Secret')
    expect(doc).toContain('不同畫板中名稱相同的元素是同一個元素')
    expect(doc).toContain('- Mobile（390px）隱藏：Header、Logo、Login、Promo、Sale')
    expect(doc).toContain('- Mobile（390px）才出現：Login m')
    expect(doc).toContain('`@home/desktop-1440.html`')
  })

  it('lists screens with non-default props and overrides', () => {
    expect(doc).toContain('Login：Button（text: 「登入」；variant: 「outline」；size: 「lg」）')
    expect(doc).toContain('Promo：Card（')
    expect(doc).toContain('override：background = `colors.primary-foreground`、paddingX = 32')
  })

  it('describes the Card window variant with its chrome and action buttons', () => {
    const p = sample()
    p.pages[0]!.artboards[0]!.nodes.push(comp('Dialog', 'Card', 24, 400, { props: { variant: 'window', showControls: false, actions: '略過, 套用' } }))
    const d = designOf(p)
    const yaml = parse(d.split('---\n')[1]!)
    expect(yaml.components['card-window']).toMatchObject({ backgroundColor: '{colors.surface}', textColor: '{colors.text}' })
    expect(yaml.components['card-window-chrome'].backgroundColor).toMatch(/^#[0-9A-F]{6}$/i)
    expect(yaml.components['button-sm']).toMatchObject({ rounded: '{rounded.sm}' })
    expect(yaml.components['button-outline']).toBeDefined()
    expect(yaml.components['button-primary']).toBeDefined()
    expect(d).toContain('variant: 「window」；showControls: false；actions: 「略過, 套用」）')
    expect(lint(d).findings.filter((f) => f.severity === 'error')).toEqual([])
  })

  it('lists Progress with its track and per-variant fill tokens', () => {
    const p = sample()
    p.pages[0]!.artboards[0]!.nodes.push(comp('Upload', 'Progress', 24, 500, { props: { label: '上傳', value: 150, variant: 'warning' } }))
    const d = designOf(p)
    const yaml = parse(d.split('---\n')[1]!)
    expect(yaml.components['progress-warning']).toMatchObject({ backgroundColor: '{colors.warning}' })
    expect(yaml.components['progress-track']).toMatchObject({ backgroundColor: '{colors.secondary}', rounded: '{rounded.full}' })
    expect(d).toMatch(/Upload.*Progress/)
    expect(d).toContain('label: 「上傳」；value: 150；variant: 「warning」')
    expect(lint(d).findings.filter((f) => f.severity === 'error')).toEqual([])
  })

  it('lists Navbar with its bar, link and CTA tokens', () => {
    const p = sample()
    p.pages[0]!.artboards[0]!.nodes.push(comp('TopNav', 'Navbar', 0, 600, { width: 640, height: 56, props: { brand: 'Acme', variant: 'filled' } }))
    const d = designOf(p)
    const yaml = parse(d.split('---\n')[1]!)
    expect(yaml.components['navbar-filled']).toMatchObject({ backgroundColor: '{colors.primary}', textColor: '{colors.primary-foreground}' })
    expect(yaml.components['button-secondary']).toBeDefined()
    expect(d).toMatch(/TopNav.*Navbar/)
    expect(lint(d).findings.filter((f) => f.severity === 'error')).toEqual([])
  })

  it('lists Text with a typography level per variant', () => {
    const p = sample()
    p.pages[0]!.artboards[0]!.nodes.push(comp('Intro', 'Text', 24, 700, { props: { text: 'Hello', variant: 'h2', tone: 'muted' } }))
    const d = designOf(p)
    const yaml = parse(d.split('---\n')[1]!)
    expect(yaml.components['text-h2-muted']).toEqual({ textColor: '{colors.text-muted}', typography: '{typography.h2}' })
    expect(lint(d).findings.filter((f) => f.severity === 'error')).toEqual([])
  })

  it('mixes colors like CSS color-mix in oklab', () => {
    expect(mixOklab('#FF0000', '#0000FF', 1)).toBe('#FF0000')
    expect(mixOklab('#FF0000', '#0000FF', 0)).toBe('#0000FF')
    expect(mixOklab('#000000', '#FFFFFF', 0.5)).toBe('#636363')
  })

  it('carries the image analysis rationale into Overview', () => {
    const p = sample()
    p.themes = [{ ...NEUTRAL_THEME, id: 't2', name: 'Sunset', source: 'image', rationale: { colors: '主色取自按鈕', shape: '中等圓角', typography: '無襯線' } }]
    p.activeThemeId = 't2'
    const d = designOf(p)
    expect(d).toContain('由參考圖片分析產生')
    expect(d).toContain('- 色彩：主色取自按鈕')
  })
})
