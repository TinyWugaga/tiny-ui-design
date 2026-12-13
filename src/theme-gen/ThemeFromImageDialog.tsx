import { produce } from 'immer'
import { useEffect, useRef, useState, type DragEvent } from 'react'
import { getComponent } from '../components/registry'
import { RenderComponent } from '../components/RenderNode'
import { resolveProps } from '../components/types'
import { COMPONENT_TYPES, type PaletteEntry, type Theme } from '../model'
import { platform } from '../platform'
import type { AiStatus } from '../platform/ports'
import { themeToCssVars } from '../theme/cssVars'
import { TokenEditor } from '../editor/panels/ThemePanel'
import { addTheme } from '../editor/themeCommands'
import { analyzeImages, type AnalysisError } from './analyze'
import { contrastWarnings, draftToTheme, FALLBACK_RATIONALE, type ThemeDraft } from './draft'
import { prepareImage, validateFiles, MAX_FILES, ACCEPTED_TYPES, type PreparedImage } from './image'
import { extractPalette } from './palette'

type EditableDraft = Theme & { rationale: ThemeDraft['rationale'] }

const toEditable = (d: ThemeDraft): EditableDraft => ({ ...d, id: 'draft', source: 'image' })
const toDraft = ({ id: _i, source: _s, ...d }: EditableDraft): ThemeDraft => d

function Samples({ theme }: { theme: Theme }) {
  return (
    <div data-testid="theme-samples" className="flex flex-wrap items-start gap-4 rounded-lg p-4" style={{ ...(themeToCssVars(theme) as React.CSSProperties), background: 'var(--tui-color-background)' }}>
      {COMPONENT_TYPES.map((t) => {
        const def = getComponent(t)
        return (
          <div key={t} data-sample={t} style={{ width: Math.min(def.defaultSize.width, 260), height: def.defaultSize.height, maxWidth: "100%" }}>
            <RenderComponent type={t} props={resolveProps(def.props, {})} overrides={{}} />
          </div>
        )
      })}
    </div>
  )
}

function Elapsed({ since }: { since: number }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(t)
  }, [])
  return <span data-testid="elapsed">{Math.floor((now - since) / 1000)} 秒</span>
}

export function ThemeFromImageDialog({ onClose }: { onClose: () => void }) {
  const [images, setImages] = useState<PreparedImage[]>([])
  const [errors, setErrors] = useState<string[]>([])
  const [ai, setAi] = useState<AiStatus | null>(null)
  const [palette, setPalette] = useState<PaletteEntry[]>([])
  const [draft, setDraft] = useState<EditableDraft | null>(null)
  const [busy, setBusy] = useState<{ since: number; ctrl: AbortController } | null>(null)
  const [aiError, setAiError] = useState<AnalysisError | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let alive = true
    platform.ai.status().then((s) => alive && setAi(s), (e: unknown) => alive && setAi({ ok: false, reason: String(e) }))
    return () => {
      alive = false
    }
  }, [])
  useEffect(() => () => images.forEach((i) => URL.revokeObjectURL(i.url)), [images])
  useEffect(() => () => busy?.ctrl.abort(), [busy])

  const addFiles = async (files: File[]) => {
    const { accepted, errors } = validateFiles(files, images.length)
    const prepared: PreparedImage[] = []
    for (const f of accepted) {
      try {
        prepared.push(await prepareImage(f))
      } catch (e) {
        errors.push(`「${f.name}」無法讀取：${e instanceof Error ? e.message : String(e)}`)
      }
    }
    setErrors(errors)
    if (prepared.length) setImages((cur) => [...cur, ...prepared])
  }

  const run = async (useAi: boolean) => {
    const pal = extractPalette(images.map((i) => i.pixels))
    setPalette(pal)
    setAiError(null)
    const ctrl = new AbortController()
    setBusy({ since: Date.now(), ctrl })
    const r = await analyzeImages({ images: images.map((i) => i.blob), palette: pal, useAi, signal: ctrl.signal })
    setBusy(null)
    if (r.error?.code === 'CANCELLED') return
    if (r.error) setAiError(r.error)
    setDraft(toEditable(r.draft))
  }

  const apply = () => {
    if (!draft) return
    addTheme(draftToTheme(toDraft(draft)))
    onClose()
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    void addFiles([...e.dataTransfer.files])
  }

  const warnings = draft ? contrastWarnings(draft.colors) : []
  const aiOk = ai?.ok === true

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-6" data-testid="theme-from-image">
      <div className="flex max-h-full w-full max-w-6xl flex-col overflow-hidden rounded-lg bg-white text-zinc-900 shadow-xl">
        <header className="flex items-center gap-3 border-b border-zinc-200 px-4 py-3">
          <h2 className="text-sm font-semibold">從圖片產生 theme</h2>
          <span className="text-xs text-zinc-500" data-testid="ai-status">
            {ai === null ? '檢查 AI 狀態…' : ai.ok ? 'AI 分析可用（Claude Code）' : `AI 不可用：${ai.reason}`}
          </span>
          <button type="button" className="ml-auto text-sm text-zinc-500 hover:text-zinc-900" onClick={onClose} data-testid="dialog-cancel">
            取消
          </button>
        </header>

        <div className="grid min-h-0 flex-1 grid-cols-[220px_1fr_300px] overflow-hidden">
          <aside className="flex min-h-0 flex-col gap-3 overflow-y-auto border-r border-zinc-200 p-3">
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={onDrop}
              className="flex flex-col items-center gap-2 rounded border border-dashed border-zinc-300 p-3 text-center text-xs text-zinc-500"
            >
              <span>拖曳 PNG／JPEG／WebP 到這裡（最多 {MAX_FILES} 張，單檔 10MB）</span>
              <button type="button" data-testid="pick-images" className="rounded border border-zinc-300 px-2 py-1 text-zinc-900 hover:bg-zinc-100" disabled={images.length >= MAX_FILES || !!busy} onClick={() => fileInput.current?.click()}>
                選擇圖片…
              </button>
              <input ref={fileInput} type="file" multiple hidden accept={ACCEPTED_TYPES.join(',')} data-testid="image-input" onChange={(e) => (void addFiles([...(e.target.files ?? [])]), (e.target.value = ''))} />
            </div>
            {errors.map((m) => (
              <p key={m} className="text-xs text-red-600" data-testid="upload-error">{m}</p>
            ))}
            {images.map((img, i) => (
              <figure key={img.url} className="relative" data-testid="ref-image">
                <img src={img.url} alt={img.name} className="w-full rounded border border-zinc-200" />
                <figcaption className="truncate text-[11px] text-zinc-500">{img.name}（{img.pixels.width}×{img.pixels.height}）</figcaption>
                {!busy && (
                  <button type="button" className="absolute top-1 right-1 rounded bg-white/90 px-1 text-xs" onClick={() => setImages((cur) => cur.filter((_, j) => j !== i))}>
                    ✕
                  </button>
                )}
              </figure>
            ))}
            {palette.length > 0 && (
              <div className="flex flex-wrap gap-1" data-testid="palette">
                {palette.map((p) => (
                  <span key={p.hex} title={`${p.hex} ${(p.share * 100).toFixed(1)}%`} className="h-5 w-5 rounded border border-zinc-200" style={{ background: p.hex }} />
                ))}
              </div>
            )}
          </aside>

          <main className="min-h-0 overflow-y-auto bg-zinc-50 p-4">
            {busy ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-sm" data-testid="analyzing">
                <span>分析中…（約 10～20 秒）<Elapsed since={busy.since} /></span>
                <button type="button" data-testid="cancel-analysis" className="rounded border border-zinc-300 px-3 py-1 text-xs hover:bg-zinc-100" onClick={() => busy.ctrl.abort()}>
                  取消分析
                </button>
              </div>
            ) : draft ? (
              <Samples theme={draft} />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-sm text-zinc-500">
                <p>加入參考圖後開始分析。</p>
              </div>
            )}
          </main>

          <aside className="flex min-h-0 flex-col overflow-y-auto border-l border-zinc-200">
            <div className="flex flex-col gap-2 border-b border-zinc-200 p-3">
              <button type="button" data-testid="analyze-ai" className="rounded bg-zinc-900 px-3 py-1.5 text-xs text-white disabled:opacity-40" disabled={!images.length || !!busy || !aiOk} onClick={() => run(true)}>
                {draft && !draft.rationale.colors.startsWith(FALLBACK_RATIONALE) ? '重新分析' : '用 AI 分析'}
              </button>
              <button type="button" data-testid="analyze-palette" className="rounded border border-zinc-300 px-3 py-1.5 text-xs disabled:opacity-40" disabled={!images.length || !!busy} onClick={() => run(false)}>
                只取色（不使用 AI）
              </button>
              {aiError && (
                <p className="text-xs text-red-600" data-testid="ai-error">
                  {aiError.message}　已改用只取色結果。
                </p>
              )}
            </div>
            {draft && (
              <>
                {warnings.length > 0 && (
                  <div className="flex flex-col gap-1 border-b border-zinc-200 bg-amber-50 p-3 text-xs text-amber-900" data-testid="contrast-warning">
                    {warnings.map((w) => (
                      <p key={w.pair.join('/')}>⚠ {w.pair[0]}／{w.pair[1]} 對比 {w.ratio}:1，低於 4.5:1</p>
                    ))}
                  </div>
                )}
                <div className="flex flex-col gap-1 border-b border-zinc-200 p-3 text-xs" data-testid="rationale">
                  <label className="flex items-center gap-2">
                    <span className="w-12 text-zinc-500">名稱</span>
                    <input data-field="draft.name" className="w-full rounded border border-zinc-300 px-1.5 py-1" value={draft.name} onChange={(e) => setDraft(produce(draft, (d) => void (d.name = e.target.value)))} />
                  </label>
                  <p><b>色彩：</b>{draft.rationale.colors}</p>
                  <p><b>形狀：</b>{draft.rationale.shape}</p>
                  <p><b>字型：</b>{draft.rationale.typography}</p>
                </div>
                <TokenEditor theme={draft} onEdit={(_field, fn) => setDraft((cur) => (cur ? produce(cur, fn) : cur))} />
                <div className="sticky bottom-0 border-t border-zinc-200 bg-white p-3">
                  <button type="button" data-testid="apply-theme" className="w-full rounded bg-blue-600 px-3 py-1.5 text-xs text-white disabled:opacity-40" disabled={!draft.name.trim()} onClick={apply}>
                    套用為新 theme
                  </button>
                </div>
              </>
            )}
          </aside>
        </div>
      </div>
    </div>
  )
}
