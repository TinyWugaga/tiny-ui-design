import { describe, expect, it } from 'vitest'
import { NEUTRAL_THEME } from '../theme/neutral'
import { NodeSchema, ProjectSchema, StyleValueSchema, ThemeSchema, type Project } from '.'

const now = '2026-12-14T00:00:00.000Z'

const validProject = (): Project => ({
  schemaVersion: 1,
  id: 'p1',
  name: 'Demo',
  themes: [NEUTRAL_THEME],
  activeThemeId: NEUTRAL_THEME.id,
  createdAt: now,
  updatedAt: now,
  pages: [
    {
      id: 'pg1',
      name: 'Home',
      artboards: [
        {
          id: 'ab1', name: 'Desktop', breakpoint: 'desktop', width: 1440, height: 1024, canvasX: 0, canvasY: 0,
          nodes: [
            {
              id: 'g1', name: 'Actions', kind: 'group', x: 10, y: 10, width: 260, height: 40,
              layout: { direction: 'row', gap: 8, narrow: 'stack' },
              children: [
                { id: 'b1', name: 'Save', kind: 'component', component: 'Button', x: 0, y: 0, width: 120, height: 40,
                  props: { text: 'Save', variant: 'primary' }, overrides: { background: { token: 'colors.primary' }, borderWidth: 1 } },
                { id: 'b2', name: 'Cancel', kind: 'component', component: 'Button', x: 140, y: 0, width: 120, height: 40,
                  props: { text: 'Cancel', disabled: false }, overrides: { shadow: { raw: 'none' } } },
              ],
            },
          ],
        },
      ],
    },
  ],
})

describe('ProjectSchema', () => {
  it('accepts a valid project with nested groups', () => {
    expect(ProjectSchema.safeParse(validProject()).success).toBe(true)
  })

  it('rejects a missing field', () => {
    const p: Record<string, unknown> = { ...validProject() }
    delete p.pages
    const r = ProjectSchema.safeParse(p)
    expect(r.success).toBe(false)
    expect(r.error?.issues[0]?.path).toEqual(['pages'])
  })

  it('rejects a wrong type deep in the tree', () => {
    const p = validProject() as any
    p.pages[0].artboards[0].nodes[0].children[0].width = '120'
    const r = ProjectSchema.safeParse(p)
    expect(r.success).toBe(false)
  })

  it('rejects an unknown component type', () => {
    const p = validProject() as any
    p.pages[0].artboards[0].nodes[0].children[0].component = 'Carousel'
    expect(ProjectSchema.safeParse(p).success).toBe(false)
  })

  it('rejects a future schemaVersion', () => {
    expect(ProjectSchema.safeParse({ ...validProject(), schemaVersion: 2 }).success).toBe(false)
  })

  it('rejects an activeThemeId that matches no theme', () => {
    const r = ProjectSchema.safeParse({ ...validProject(), activeThemeId: 'nope' })
    expect(r.success).toBe(false)
    expect(r.error?.issues[0]?.path).toEqual(['activeThemeId'])
  })
})

describe('ThemeSchema', () => {
  it('accepts the Neutral preset', () => {
    expect(ThemeSchema.safeParse(NEUTRAL_THEME).success).toBe(true)
  })

  it('rejects a font stack outside FONT_STACKS', () => {
    const t = { ...NEUTRAL_THEME, typography: { ...NEUTRAL_THEME.typography, fontFamily: 'Comic Sans' } }
    expect(ThemeSchema.safeParse(t).success).toBe(false)
  })

  it('rejects a missing color role', () => {
    const { info: _info, ...colors } = NEUTRAL_THEME.colors
    expect(ThemeSchema.safeParse({ ...NEUTRAL_THEME, colors }).success).toBe(false)
  })
})

describe('StyleValueSchema / NodeSchema', () => {
  it('rejects an unknown token path and a value with both token and raw', () => {
    expect(StyleValueSchema.safeParse({ token: 'colors.brand' }).success).toBe(false)
    expect(StyleValueSchema.safeParse({ token: 'colors.primary', raw: '#000' }).success).toBe(false)
  })

  it('rejects an unknown node kind', () => {
    expect(NodeSchema.safeParse({ id: 'x', name: 'x', kind: 'frame', x: 0, y: 0, width: 1, height: 1 }).success).toBe(false)
  })
})
