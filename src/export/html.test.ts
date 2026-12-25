import { describe, expect, it } from 'vitest'
import { COMPONENT_CSS_FILES } from '../components/css'
import type { Artboard, ComponentNode } from '../model'
import { createArtboard } from '../store/factory'
import { componentCss, usedComponentTypes } from './html'

const card = (props: ComponentNode['props']): ComponentNode => ({
  id: 'c', name: 'c', kind: 'component', component: 'Card', x: 0, y: 0, width: 320, height: 200, props, overrides: {},
})
const board = (...nodes: ComponentNode[]): Artboard => ({ ...createArtboard('desktop'), nodes })
const has = (css: string, file: string) => css.includes(COMPONENT_CSS_FILES[file]!.slice(0, 60))

describe('component CSS in exported HTML', () => {
  it('includes only display CSS for a Card without actions', () => {
    const css = componentCss(usedComponentTypes([board(card({ variant: 'window' }))]))
    expect(has(css, 'display')).toBe(true)
    expect(has(css, 'button')).toBe(false)
    expect(has(css, 'field')).toBe(false)
  })

  it('pulls in Button CSS when a Card renders an actions row', () => {
    const css = componentCss(usedComponentTypes([board(card({ variant: 'window', actions: '略過, 套用' }))]))
    expect(has(css, 'display')).toBe(true)
    expect(has(css, 'button')).toBe(true)
    expect(has(css, 'choice')).toBe(false)
  })

  it('ignores actions made of separators only', () => {
    expect(usedComponentTypes([board(card({ actions: ' , ' }))]).has('Button')).toBe(false)
  })

  it('ships only display CSS for Text', () => {
    const text: ComponentNode = { ...card({}), component: 'Text', props: { text: 'Hello', variant: 'h2' } }
    const css = componentCss(usedComponentTypes([board(text)]))
    expect(css).toContain('.tui-text')
    for (const f of ['button', 'field', 'choice']) expect(has(css, f)).toBe(false)
  })

  it('ships only display CSS for a Progress bar', () => {
    const progress: ComponentNode = { ...card({}), component: 'Progress', props: { variant: 'success' } }
    const types = usedComponentTypes([board(progress)])
    expect([...types]).toEqual(['Progress'])
    const css = componentCss(types)
    expect(has(css, 'display')).toBe(true)
    expect(css).toContain('.tui-progress__fill')
    for (const f of ['button', 'field', 'choice']) expect(has(css, f)).toBe(false)
  })

  it('ships Button CSS with a Navbar only when it has a CTA', () => {
    const navbar = (props: ComponentNode['props']): ComponentNode => ({ ...card({}), component: 'Navbar', props })
    const withCta = usedComponentTypes([board(navbar({}))])
    expect([...withCta].sort()).toEqual(['Button', 'Navbar'])
    const css = componentCss(withCta)
    expect(css).toContain('.tui-navbar__links')
    expect(has(css, 'button')).toBe(true)
    for (const f of ['field', 'choice']) expect(has(css, f)).toBe(false)
    const without = usedComponentTypes([board(navbar({ cta: '' }))])
    expect([...without]).toEqual(['Navbar'])
    expect(has(componentCss(without), 'button')).toBe(false)
  })
})
