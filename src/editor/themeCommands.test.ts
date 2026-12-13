import { beforeEach, describe, expect, it } from 'vitest'
import { useEditor } from '../store/editor'
import { createProject } from '../store/factory'
import { NEUTRAL_THEME_ID } from '../theme/neutral'
import { deleteTheme, duplicateTheme, editTheme, setActiveTheme } from './themeCommands'

const doc = () => useEditor.getState().doc!

beforeEach(() => useEditor.getState().loadProject(createProject('T')))

describe('theme commands', () => {
  it('duplicates and activates a copy; Neutral cannot be deleted', () => {
    const id = duplicateTheme(NEUTRAL_THEME_ID)!
    expect(doc().activeThemeId).toBe(id)
    expect(doc().themes.find((t) => t.id === id)?.source).toBe('import')
    deleteTheme(NEUTRAL_THEME_ID)
    expect(doc().themes).toHaveLength(2)
  })

  it('deleting the active theme falls back to Neutral, and undo restores it', () => {
    const id = duplicateTheme(NEUTRAL_THEME_ID)!
    deleteTheme(id)
    expect(doc().activeThemeId).toBe(NEUTRAL_THEME_ID)
    useEditor.getState().undo()
    expect(doc().activeThemeId).toBe(id)
  })

  it('merges rapid token edits into one history entry', () => {
    const before = useEditor.getState().past.length
    editTheme(NEUTRAL_THEME_ID, 'colors.primary', (t) => void (t.colors.primary = '#111111'))
    editTheme(NEUTRAL_THEME_ID, 'colors.primary', (t) => void (t.colors.primary = '#222222'))
    expect(useEditor.getState().past.length - before).toBe(1)
    useEditor.getState().undo()
    expect(doc().themes[0]!.colors.primary).toBe('#171717')
    setActiveTheme('missing')
    expect(doc().activeThemeId).toBe(NEUTRAL_THEME_ID)
  })
})
