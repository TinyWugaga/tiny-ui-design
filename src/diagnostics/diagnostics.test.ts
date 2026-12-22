import { describe, expect, it } from 'vitest'
import type { Project } from '../model'
import { NEUTRAL_THEME } from '../theme/neutral'
import { buildDiagnostics } from './diagnostics'

const now = '2026-12-20T00:00:00.000Z'

const project: Project = {
  schemaVersion: 1,
  id: 'p1',
  name: 'Secret Client Redesign',
  themes: [NEUTRAL_THEME],
  activeThemeId: NEUTRAL_THEME.id,
  createdAt: now,
  updatedAt: now,
  pages: [
    {
      id: 'pg1',
      name: 'Checkout',
      artboards: [
        {
          id: 'ab1', name: 'Desktop', breakpoint: 'desktop', width: 1440, height: 1024, canvasX: 0, canvasY: 0,
          nodes: [
            {
              id: 'g1', name: 'Actions', kind: 'group', x: 0, y: 0, width: 260, height: 40,
              layout: { direction: 'row', gap: 8, narrow: 'stack' },
              children: [
                { id: 'b1', name: 'Pay', kind: 'component', component: 'Button', x: 0, y: 0, width: 120, height: 40,
                  props: { text: 'Pay with card 4242' }, overrides: { background: { raw: '#ff00aa' } } },
              ],
            },
          ],
        },
        { id: 'ab2', name: 'Mobile', breakpoint: 'mobile', width: 390, height: 844, canvasX: 1500, canvasY: 0, nodes: [] },
      ],
    },
  ],
}

const base = {
  at: now,
  target: 'artifact' as const,
  builtAt: '2026-12-19T00:00:00.000Z',
  capabilities: { db: true, user: true, sample: true, downloads: false, sampleImages: true },
  errors: [{ at: now, port: 'storage' as const, op: 'saveProject', code: 'TIMEOUT', message: '沒有回應' }],
}

describe('buildDiagnostics', () => {
  it('summarizes the environment, project shape and errors', () => {
    const d = buildDiagnostics({ ...base, project })
    expect(d).toMatchObject({
      schema: 1,
      at: now,
      env: { target: 'artifact', builtAt: base.builtAt, capabilities: { db: true, user: true, sample: true, downloads: false }, sampleImages: true },
      project: { pages: 1, themes: 1 },
      errors: base.errors,
    })
    expect(d.project!.artboards.map((a) => a.nodes)).toEqual([2, 0])
    expect(d.project!.artboards[0]!.bytes).toBeGreaterThan(d.project!.artboards[1]!.bytes)
  })

  it('leaves out names, props, text and theme values', () => {
    const json = JSON.stringify(buildDiagnostics({ ...base, project }))
    for (const secret of ['Secret Client', 'Checkout', 'Desktop', 'Pay with card', '4242', '#ff00aa', 'Actions', NEUTRAL_THEME.name]) {
      expect(json).not.toContain(secret)
    }
    const themeColors = Object.values(NEUTRAL_THEME.colors).map(String)
    for (const c of themeColors) expect(json).not.toContain(c)
  })

  it('reports no project outside the editor', () => {
    expect(buildDiagnostics({ ...base, project: null }).project).toBeNull()
  })
})
