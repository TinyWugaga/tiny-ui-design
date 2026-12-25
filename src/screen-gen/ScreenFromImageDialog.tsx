import { useEffect, useMemo, useRef, useState, type CSSProperties, type DragEvent } from 'react'
import { styleValueToCss } from '../components/style'
import { insertArtboard } from '../editor/actions'
import { activeTheme } from '../editor/tree'
import { StaticNode } from '../export/html'
import { FONT_STACKS, type Artboard, type Theme } from '../model'
import { platform } from '../platform'
import type { AiStatus } from '../platform/ports'
import { useEditor } from '../store/editor'
import { ARTBOARD_PRESETS } from '../store/factory'
import { themeToCssVars } from '../theme/cssVars'
import { NEUTRAL_THEME, NEUTRAL_THEME_ID } from '../theme/neutral'
import { analyzeImages } from '../theme-gen/analyze'
import { draftToTheme } from '../theme-gen/draft'
import { ACCEPTED_TYPES, prepareImage, validateFiles, type PreparedImage } from '../theme-gen/image'
import { extractPalette } from '../theme-gen/palette'
import { Elapsed } from '../theme-gen/ThemeFromImageDialog'
import { RetroDialog } from '../ui/RetroDialog'
import { analyzeScreenImage, NO_ELEMENTS, visionSize } from './analyze'
import { flatColors, matchTheme } from './style'
import { buildScreen, estimateText, type Breakpoint, type MeasureText, type ScreenDraft } from './layout'

const LONG_RATIO = 2.6

interface Result {
  draft: ScreenDraft
  theme?: Theme
}

function canvasMeasure(theme: Theme): MeasureText {
  const ctx = document.createElement('canvas').getContext('2d')
  if (!ctx) return estimateText
  const t = theme.typography
  return (text, { size, heading, bold }) => {
    ctx.font = `${bold ? t.weightBold : t.weightRegular} ${size}px ${FONT_STACKS[heading ? t.headingFontFamily : t.fontFamily]}`
    return ctx.measureText(text).width
  }
}

function ArtboardPreview({ artboard, theme }: { artboard: Artboard; theme: Theme }) {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    if (!ref.current) return
    const ro = new ResizeObserver(([e]) => e && setWidth(e.contentRect.width))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  const scale = width / artboard.width
  return (
    <div ref={ref} data-testid="screen-preview" className="w-full overflow-hidden border border-retro-cobalt" style={{ height: artboard.height * scale }}>
      <div
        className="tui-artboard"
        style={{
          ...(themeToCssVars(theme) as CSSProperties),
          position: 'relative',
          width: artboard.width,
          height: artboard.height,
          transform: `scale(${scale})`,
          transformOrigin: '0 0',
          background: artboard.background ? styleValueToCss(artboard.background) : 'var(--tui-color-background)',
        }}
      >
        {artboard.nodes.map((n) => <StaticNode key={n.id} node={n} />)}
      </div>
    </div>
  )
}

export function ScreenFromImageDialog({ onClose }: { onClose: () => void }) {
  const current = useEditor((s) => (s.doc ? activeTheme(s.doc) : NEUTRAL_THEME))
  const [image, setImage] = useState<PreparedImage | null>(null)
  const [fileErrors, setFileErrors] = useState<string[]>([])
  const [ai, setAi] = useState<AiStatus | null>(null)
  const [breakpoint, setBreakpoint] = useState<Breakpoint | 'auto'>('auto')
  const [withTheme, setWithTheme] = useState(current.id === NEUTRAL_THEME_ID)
  const [busy, setBusy] = useState<{ since: number; ctrl: AbortController } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [themeNote, setThemeNote] = useState<string | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let alive = true
    platform.ai.status().then((s) => alive && setAi(s), (e: unknown) => alive && setAi({ ok: false, reason: String(e) }))
    return () => {
      alive = false
    }
  }, [])
  useEffect(() => () => void (image && URL.revokeObjectURL(image.url)), [image])
  useEffect(() => () => busy?.ctrl.abort(), [busy])

  const flat = useMemo(() => (image ? flatColors(image.pixels) : []), [image])
  const theme = useMemo(() => {
    if (!withTheme || !result?.theme || !image) return current
    const width = ARTBOARD_PRESETS[breakpoint === 'auto' ? result.draft.breakpoint : breakpoint].width
    return matchTheme(result.theme, result.draft, width / image.pixels.width, flat)
  }, [withTheme, result, image, current, breakpoint, flat])
  const screen = useMemo(
    () => (result && image ? buildScreen(result.draft, { image: image.pixels, theme, measure: canvasMeasure(theme), breakpoint: breakpoint === 'auto' ? undefined : breakpoint }) : null),
    [result, image, theme, breakpoint],
  )

  const pick = async (files: File[]) => {
    const { accepted, errors } = validateFiles(files.slice(0, 1), 0)
    if (files.length > 1) errors.push('一次處理一張圖，已使用第一張。')
    try {
      if (accepted[0]) {
        setImage(await prepareImage(accepted[0], visionSize))
        setResult(null)
        setError(null)
        setThemeNote(null)
      }
    } catch (e) {
      errors.push(`「${accepted[0]!.name}」無法讀取：${e instanceof Error ? e.message : String(e)}`)
    }
    setFileErrors(errors)
  }

  const run = async () => {
    if (!image) return
    const ctrl = new AbortController()
    setError(null)
    setThemeNote(null)
    setBusy({ since: Date.now(), ctrl })
    const { width, height } = image.pixels
    const [screenResult, themeResult] = await Promise.all([
      analyzeScreenImage({ image: image.blob, width, height, flatColors: flat }, ctrl.signal),
      withTheme ? analyzeImages({ images: [image.blob], palette: extractPalette([image.pixels]), useAi: true, signal: ctrl.signal }) : undefined,
    ])
    setBusy(null)
    if (ctrl.signal.aborted) return
    if (screenResult.error) return setError(screenResult.error.message)
    if (themeResult?.error) setThemeNote(`theme 分析失敗，已改用只取色結果：${themeResult.error.message}`)
    setResult({ draft: screenResult.draft, theme: themeResult && draftToTheme(themeResult.draft) })
  }

  const apply = () => {
    if (!screen) return
    insertArtboard(screen.artboard, theme === current ? undefined : theme)
    onClose()
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    if (!busy) void pick([...e.dataTransfer.files])
  }

  const tooLong = image && image.pixels.height / image.pixels.width > LONG_RATIO

  return (
    <RetroDialog
      title="screen_extractor — 從圖片產生畫面"
      testId="screen-from-image"
      className="h-full w-full max-w-6xl"
      onClose={onClose}
      closeTestId="screen-dialog-cancel"
      headerExtra={
        <span className="font-mono text-xs text-retro-lavender" data-testid="screen-ai-status">
          {ai === null ? '檢查 AI 狀態…' : ai.ok ? 'AI 分析可用' : `AI 不可用：${ai.reason}`}
        </span>
      }
    >
      <div className="grid min-h-0 flex-1 grid-cols-[1fr_260px] overflow-hidden" onDragOver={(e) => e.preventDefault()} onDrop={onDrop}>
        <main className="bg-retro-backdrop min-h-0 overflow-y-auto p-4">
          {!image ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 border border-dashed border-retro-cobalt bg-white p-6 text-center text-sm text-retro-muted">
              <p>拖曳一張 UI 截圖或設計圖到這裡（PNG／JPEG／WebP，10MB 以內）</p>
              <button type="button" data-testid="screen-pick-image" className="retro-btn" onClick={() => fileInput.current?.click()}>選擇圖片…</button>
            </div>
          ) : (
            <div className="grid grid-cols-2 items-start gap-4">
              <figure className="flex flex-col gap-1">
                <figcaption className="retro-label">原圖</figcaption>
                <img src={image.url} alt={image.name} data-testid="screen-source" className="w-full border border-retro-cobalt" />
              </figure>
              <div className="flex flex-col gap-1">
                <span className="retro-label">產生的畫面</span>
                {busy ? (
                  <div className="flex flex-col items-center gap-3 border border-retro-cobalt bg-white p-10 text-sm" data-testid="screen-analyzing">
                    <span>分析中…（通常 15 秒～2 分鐘，元件越多越久）<Elapsed since={busy.since} /></span>
                    <button type="button" data-testid="screen-cancel-analysis" className="retro-btn" onClick={() => busy.ctrl.abort()}>取消分析</button>
                  </div>
                ) : screen ? (
                  <ArtboardPreview artboard={screen.artboard} theme={theme} />
                ) : (
                  <p className="border border-dashed border-retro-cobalt bg-white p-10 text-center text-sm text-retro-muted">按「分析圖片」後在這裡預覽。</p>
                )}
              </div>
            </div>
          )}
          <input ref={fileInput} type="file" hidden accept={ACCEPTED_TYPES.join(',')} data-testid="screen-image-input" onChange={(e) => (void pick([...(e.target.files ?? [])]), (e.target.value = ''))} />
        </main>

        <aside className="flex min-h-0 flex-col gap-3 overflow-y-auto border-l border-retro-cobalt p-3 text-xs">
          {image && <button type="button" className="retro-btn" disabled={!!busy} onClick={() => fileInput.current?.click()}>更換圖片…</button>}
          {fileErrors.map((m) => <p key={m} className="text-retro-error" data-testid="screen-upload-error">{m}</p>)}
          {tooLong && <p className="border border-retro-outline bg-amber-50 p-2 text-amber-900" data-testid="screen-long-warning">這張圖很長，縮小後小字可能看不清楚。建議分段截圖，各自產生一個畫板。</p>}
          <label className="flex flex-col gap-1">
            <span className="retro-label">畫板寬度</span>
            <select data-testid="screen-breakpoint" className="retro-input text-xs" value={breakpoint} onChange={(e) => setBreakpoint(e.target.value as Breakpoint | 'auto')}>
              <option value="auto">自動判斷{result ? `（${ARTBOARD_PRESETS[result.draft.breakpoint].name}）` : ''}</option>
              {(Object.keys(ARTBOARD_PRESETS) as Breakpoint[]).map((k) => <option key={k} value={k}>{ARTBOARD_PRESETS[k].name} {ARTBOARD_PRESETS[k].width}px</option>)}
            </select>
          </label>
          <label className="flex items-start gap-2">
            <input type="checkbox" data-testid="screen-with-theme" className="mt-0.5" checked={withTheme} disabled={!!busy} onChange={(e) => setWithTheme(e.target.checked)} />
            <span>
              同時從圖片產生新 theme
              <span className="mt-0.5 block text-retro-muted">{withTheme && result && !result.theme ? '按「重新分析」後才會產生。' : withTheme ? '加入後會成為目前的 theme，其他畫板也會跟著換色。' : `沿用目前的 theme「${current.name}」。`}</span>
            </span>
          </label>
          <button type="button" data-testid="screen-analyze" className={screen ? 'retro-btn' : 'retro-btn-primary'} disabled={!image || !!busy || !ai?.ok} onClick={() => void run()}>
            {screen ? '重新分析' : '分析圖片'}
          </button>
          {ai && !ai.ok && <p className="text-retro-error" data-testid="screen-ai-unavailable">這個功能需要 AI：{ai.reason}</p>}
          {error && <p className="text-retro-error whitespace-pre-line" data-testid="screen-error">{error}</p>}
          {themeNote && <p className="text-retro-error" data-testid="screen-theme-note">{themeNote}</p>}
          {screen && (
            <div className="mt-auto flex flex-col gap-2 border-t border-retro-outline pt-3">
              <p data-testid="screen-summary">
                {screen.artboard.name}：{screen.count} 個元件，{screen.artboard.width}×{screen.artboard.height}
                {screen.dropped > 0 && `，略過 ${screen.dropped} 個無法使用的項目`}
              </p>
              {screen.count === 0
                ? <p className="text-retro-error" data-testid="screen-empty">{NO_ELEMENTS.message}</p>
                : <p className="text-retro-muted">這是可編輯的初稿。圖片與圖表以空白卡片佔位，位置可能有幾 px 誤差。</p>}
              <button type="button" data-testid="screen-apply" className="retro-btn-primary" disabled={screen.count === 0} onClick={apply}>加入畫布</button>
            </div>
          )}
        </aside>
      </div>
    </RetroDialog>
  )
}
