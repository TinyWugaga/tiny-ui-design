import { strFromU8, unzipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { groupSiblings, type ComponentNode, type Project } from '../model'
import { createArtboard, createProject } from '../store/factory'
import { allArtboardIds, buildExport, exportDesignMd, slugify, uniqueSlug, zipBundle } from './bundle'
import { COMPONENT_CSS_FILES } from '../components/css'

const comp = (name: string, component: ComponentNode['component'], x: number, extra: Partial<ComponentNode> = {}): ComponentNode => ({
  id: name, name, kind: 'component', component, x, y: 10, width: 120, height: 40, props: {}, overrides: {}, ...extra,
})

function sample(): Project {
  const p = createProject('My App 設計')
  const page = p.pages[0]!
  page.name = '首頁'
  const desk = page.artboards[0]!
  desk.nodes.push(comp('Logo', 'Avatar', 10), comp('Login', 'Button', 200, { props: { text: '<b>登入</b>' } }), comp('Secret', 'Input', 400, { hidden: true }))
  groupSiblings(desk.nodes, [0, 1], 'Header').layout = { direction: 'row', gap: 16, narrow: 'stack' }
  const mobile = createArtboard('mobile', 1600, 0)
  mobile.name = 'Mobile'
  page.artboards.push(mobile)
  p.pages.push({ id: 'p2', name: 'Settings', artboards: [{ ...createArtboard('desktop'), name: 'Desktop' }] })
  return p
}

describe('slugs', () => {
  it('slugifies and falls back for non-ASCII names, de-duplicating', () => {
    expect(slugify('My App 設計!')).toBe('my-app')
    const used = new Set<string>()
    expect(uniqueSlug('首頁', 'page-1', used)).toBe('page-1')
    expect(uniqueSlug('Home', 'page-2', used)).toBe('home')
    expect(uniqueSlug('home', 'page-3', used)).toBe('home-2')
  })
})

describe('buildExport', () => {
  const p = sample()
  const all = new Set(p.pages.flatMap((pg) => pg.artboards.map((a) => a.id)))

  it('produces the documented zip layout', () => {
    const files = unzipSync(zipBundle(buildExport(p, { artboardIds: all, name: p.name })))
    expect(Object.keys(files).sort()).toEqual(['my-app/DESIGN.md', 'my-app/page-1/desktop-1440.html', 'my-app/page-1/mobile-390.html', 'my-app/settings/desktop-1440.html'])
  })

  it('exports only the selected artboards', () => {
    const only = new Set([p.pages[1]!.artboards[0]!.id])
    expect(Object.keys(buildExport(p, { artboardIds: only, name: 'x' }).files).sort()).toEqual(['x/DESIGN.md', 'x/settings/desktop-1440.html'])
  })

  it('writes self-contained HTML without scripts, external resources or hidden nodes', () => {
    const html = strFromU8(unzipSync(zipBundle(buildExport(p, { artboardIds: all, name: p.name })))['my-app/page-1/desktop-1440.html']!)
    expect(html).not.toMatch(/<script/i)
    expect(html).not.toMatch(/(src|href)=|url\(|@import|https?:\/\//i)
    expect(html).not.toContain('Secret')
    expect(html).toContain('data-name="Header" data-layout-direction="row" data-layout-gap="16" data-layout-narrow="stack"')
    expect(html).toContain('data-node="Login"')
    expect(html).toContain('&lt;b&gt;登入&lt;/b&gt;')
    expect(html).toContain('--tui-color-primary: #171717;')
    expect(html).toContain(COMPONENT_CSS_FILES.button!.slice(0, 40))
    expect(html).not.toContain(COMPONENT_CSS_FILES.field!.slice(0, 40))
  })
})

describe('exportDesignMd', () => {
  const zipDesignMd = (p: Project) => {
    const bundle = buildExport(p, { artboardIds: allArtboardIds(p), name: p.name })
    return bundle.files[`${bundle.root}/DESIGN.md`]
  }

  it('matches the DESIGN.md in the default zip byte for byte', () => {
    const p = sample()
    expect(exportDesignMd(p)).toBe(zipDesignMd(p))
  })

  it('matches the zip for a project without artboards', () => {
    const p = createProject('Empty')
    p.pages[0]!.artboards = []
    expect(exportDesignMd(p)).toBe(zipDesignMd(p))
  })
})
