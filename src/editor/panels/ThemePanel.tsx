import { useState } from 'react'
import { COLOR_KEYS, FONT_STACKS, parseThemeJson, serialize, themeFilename, type FontStackId, type Theme } from '../../model'
import { useEditor } from '../../store/editor'
import { downloadText, pickFile } from '../files'
import { addTheme, canDeleteTheme, deleteTheme, duplicateTheme, editTheme, setActiveTheme } from '../themeCommands'
import { activeTheme } from '../tree'
import { ThemeFromImageDialog } from '../../theme-gen/ThemeFromImageDialog'
import { NumberField, Row, Section, SelectField, TextField } from './fields'
import { confirmDialog } from '../../ui/dialogs'

export const FONT_LABELS: Record<FontStackId, string> = {
  'system-sans': '系統無襯線',
  humanist: '人文無襯線',
  geometric: '幾何無襯線',
  grotesque: 'Grotesque',
  serif: '襯線',
  slab: '粗襯線',
  mono: '等寬',
  rounded: '圓體',
}
const FONT_IDS = Object.keys(FONT_STACKS) as FontStackId[]
const HEX = /^#[0-9a-f]{6}$/i

type OnEdit = (field: string, fn: (t: Theme) => void) => void

function ColorToken({ theme, k, onEdit }: { theme: Theme; k: (typeof COLOR_KEYS)[number]; onEdit: OnEdit }) {
  const value = theme.colors[k]
  return (
    <Row label={k}>
      <div className="flex items-center gap-1" data-token={`colors.${k}`}>
        <input
          type="color"
          className="h-6 w-6 shrink-0 cursor-pointer rounded-xs border border-retro-cobalt p-0"
          value={HEX.test(value) ? value : '#000000'}
          onChange={(e) => onEdit(`colors.${k}`, (t) => void (t.colors[k] = e.target.value.toUpperCase()))}
        />
        <TextField value={value} onChange={(v) => v.trim() && onEdit(`colors.${k}`, (t) => void (t.colors[k] = v.trim()))} />
      </div>
    </Row>
  )
}

export function TokenEditor<T extends Theme>({ theme, onEdit }: { theme: T; onEdit: (field: string, fn: (t: T) => void) => void }) {
  const edit = onEdit as OnEdit
  return (
    <>
      <Section title="色彩">
        {COLOR_KEYS.map((k) => <ColorToken key={k} theme={theme} k={k} onEdit={edit} />)}
      </Section>
      <Section title="圓角">
        {(['sm', 'md', 'lg'] as const).map((k) => (
          <Row key={k} label={k}>
            <NumberField field={`rounded.${k}`} value={theme.rounded[k]} min={0} onChange={(v) => edit(`rounded.${k}`, (t) => void (t.rounded[k] = v))} />
          </Row>
        ))}
      </Section>
      <Section title="陰影">
        {(['sm', 'md', 'lg'] as const).map((k) => (
          <Row key={k} label={k}>
            <TextField field={`shadow.${k}`} value={theme.shadow[k]} onChange={(v) => edit(`shadow.${k}`, (t) => void (t.shadow[k] = v))} />
          </Row>
        ))}
      </Section>
      <Section title="字型">
        <Row label="內文字型">
          <SelectField field="typography.fontFamily" value={theme.typography.fontFamily} options={FONT_IDS} labels={FONT_LABELS} onChange={(v) => edit('typography.fontFamily', (t) => void (t.typography.fontFamily = v))} />
        </Row>
        <Row label="標題字型">
          <SelectField field="typography.headingFontFamily" value={theme.typography.headingFontFamily} options={FONT_IDS} labels={FONT_LABELS} onChange={(v) => edit('typography.headingFontFamily', (t) => void (t.typography.headingFontFamily = v))} />
        </Row>
        <Row label="基準字級">
          <NumberField field="typography.baseSize" value={theme.typography.baseSize} min={8} max={32} onChange={(v) => edit('typography.baseSize', (t) => void (t.typography.baseSize = v))} />
        </Row>
        <Row label="字級比例">
          <NumberField field="typography.scaleRatio" value={theme.typography.scaleRatio} min={1} max={2} onChange={(v) => edit('typography.scaleRatio', (t) => void (t.typography.scaleRatio = v))} />
        </Row>
        <Row label="一般字重">
          <NumberField field="typography.weightRegular" value={theme.typography.weightRegular} min={100} max={900} onChange={(v) => edit('typography.weightRegular', (t) => void (t.typography.weightRegular = Math.round(v)))} />
        </Row>
        <Row label="粗體字重">
          <NumberField field="typography.weightBold" value={theme.typography.weightBold} min={100} max={900} onChange={(v) => edit('typography.weightBold', (t) => void (t.typography.weightBold = Math.round(v)))} />
        </Row>
      </Section>
      <Section title="間距">
        <Row label="基本單位">
          <NumberField field="spacing.unit" value={theme.spacing.unit} min={1} max={16} onChange={(v) => edit('spacing.unit', (t) => void (t.spacing.unit = v))} />
        </Row>
        <Row label="密度">
          <SelectField
            field="spacing.density"
            value={theme.spacing.density}
            options={['compact', 'comfortable', 'spacious'] as const}
            labels={{ compact: '緊湊', comfortable: '標準', spacious: '寬鬆' }}
            onChange={(v) => edit('spacing.density', (t) => void (t.spacing.density = v))}
          />
        </Row>
      </Section>
    </>
  )
}

export function ThemePanel() {
  const doc = useEditor((s) => s.doc)
  const [error, setError] = useState<string | null>(null)
  const [fromImage, setFromImage] = useState(false)
  if (!doc) return null
  const active = activeTheme(doc)

  const importTheme = async () => {
    const file = await pickFile('.json,application/json')
    if (!file) return
    const r = parseThemeJson(await file.text())
    if (!r.ok) return setError(`匯入失敗：${r.error}`)
    setError(null)
    addTheme(r.value)
  }

  return (
    <div data-testid="theme-panel">
      <Section title="Theme">
        <ul className="flex flex-col gap-1">
          {doc.themes.map((t) => (
            <li key={t.id} data-theme-id={t.id} className={`flex items-center gap-1 rounded-xs border px-1 py-0.5 text-xs ${t.id === doc.activeThemeId ? 'border-retro-cobalt bg-retro-lavender text-retro-cobalt' : 'border-transparent text-retro-ink'}`}>
              <button type="button" data-theme-activate className="flex min-w-0 flex-1 items-center gap-1.5 text-left" onClick={() => setActiveTheme(t.id)}>
                <span className="flex shrink-0 overflow-hidden rounded-xs border border-retro-cobalt">
                  {(['primary', 'secondary', 'background', 'text'] as const).map((k) => (
                    <span key={k} className="h-3 w-2" style={{ background: t.colors[k] }} />
                  ))}
                </span>
                <span className="truncate">{t.name}</span>
              </button>
              <button type="button" data-theme-duplicate className="px-1 text-retro-muted hover:text-retro-cobalt" title="複製" onClick={() => duplicateTheme(t.id)}>⧉</button>
              <button type="button" data-theme-export className="px-1 text-retro-muted hover:text-retro-cobalt" title="匯出 JSON" onClick={() => void downloadText(themeFilename(t), serialize(t))}>↓</button>
              <button
                type="button"
                data-theme-delete
                className="px-1 text-retro-muted hover:text-retro-error disabled:opacity-30"
                title={canDeleteTheme(doc, t.id) ? '刪除' : '預設 theme 不可刪除'}
                disabled={!canDeleteTheme(doc, t.id)}
                onClick={() => void confirmDialog({ title: `刪除 theme「${t.name}」？`, danger: true }).then((ok) => ok && deleteTheme(t.id))}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
        <button type="button" data-testid="theme-from-image-open" className="retro-btn-primary self-start px-2 py-1 text-xs" onClick={() => setFromImage(true)}>
          從圖片產生…
        </button>
        {fromImage && <ThemeFromImageDialog onClose={() => setFromImage(false)} />}
        <button type="button" data-testid="import-theme" className="retro-btn self-start px-2 py-1 text-xs" onClick={importTheme}>
          匯入 theme JSON…
        </button>
        {error && <p className="text-xs text-retro-error" data-testid="theme-import-error">{error}</p>}
      </Section>
      {active && (
        <>
          <Section title="名稱">
            <TextField field="theme.name" value={active.name} onChange={(v) => v.trim() && editTheme(active.id, 'name', (t) => void (t.name = v))} />
          </Section>
          <TokenEditor key={active.id} theme={active} onEdit={(field, fn) => editTheme(active.id, field, fn)} />
        </>
      )}
    </div>
  )
}
