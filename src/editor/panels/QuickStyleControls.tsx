import type { StyleOverrides, StyleValue, Theme } from '../../model'
import { BG_SWATCHES, RADIUS_MAX, SHADOW_PRESETS } from '../quickStyle'

const sameValue = (a: StyleValue | undefined, b: StyleValue) => a !== undefined && JSON.stringify(a) === JSON.stringify(b)

function radiusPx(value: StyleValue | undefined, theme: Theme | undefined) {
  if (value && 'raw' in value) {
    const n = Number.parseFloat(value.raw)
    if (Number.isFinite(n)) return n
  }
  const key = value && 'token' in value ? (value.token.split('.')[1] as keyof Theme['rounded']) : 'md'
  return theme?.rounded[key] ?? 0
}

export function QuickStyleControls({
  overrides: o,
  theme,
  onBackground,
  onShadow,
  onRadius,
  onRadiusStart,
  onRadiusEnd,
}: {
  overrides: StyleOverrides
  theme: Theme | undefined
  onBackground: (v: StyleValue) => void
  onShadow: (v: StyleValue) => void
  onRadius: (px: number) => void
  onRadiusStart?: () => void
  onRadiusEnd?: () => void
}) {
  const radius = Math.min(RADIUS_MAX, Math.max(0, Math.round(radiusPx(o.radius, theme))))
  return (
    <div className="flex flex-col gap-2.5 rounded-xs border border-retro-cobalt bg-retro-surface p-2" data-testid="quick-style">
      <div className="flex flex-col gap-1">
        <span className="retro-label">背景色票</span>
        <div className="flex gap-1.5">
          {BG_SWATCHES.map((k) => {
            const value: StyleValue = { token: `colors.${k}` }
            const active = sameValue(o.background, value)
            return (
              <button
                key={k}
                type="button"
                data-swatch={k}
                title={k}
                aria-label={`背景：${k}`}
                aria-pressed={active}
                className={`h-6 w-6 rounded-xs border border-retro-cobalt ${active ? 'shadow-retro-sm ring-2 ring-retro-cobalt ring-offset-1' : ''}`}
                style={{ background: theme?.colors[k] }}
                onClick={() => onBackground(value)}
              />
            )
          })}
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <span className="retro-label">陰影預設</span>
        <div className="grid grid-cols-4 gap-1">
          {SHADOW_PRESETS.map((p) => {
            const active = sameValue(o.shadow, p.value)
            return (
              <button
                key={p.id}
                type="button"
                data-shadow-preset={p.id}
                aria-pressed={active}
                className={`rounded-xs border border-retro-cobalt px-1 py-1 font-mono text-[11px] leading-tight ${active ? 'bg-retro-cobalt text-white' : 'bg-white text-retro-cobalt hover:bg-retro-lavender'}`}
                onClick={() => onShadow(p.value)}
              >
                {p.label}
              </button>
            )
          })}
        </div>
      </div>
      <label className="flex flex-col gap-1">
        <span className="flex justify-between">
          <span className="retro-label">圓角</span>
          <span className="font-mono text-xs text-retro-cobalt" data-testid="radius-value">{radius}px</span>
        </span>
        <input
          type="range"
          min={0}
          max={RADIUS_MAX}
          step={1}
          data-testid="radius-slider"
          className="w-full accent-retro-cobalt"
          value={radius}
          onPointerDown={onRadiusStart}
          onChange={(e) => onRadius(e.target.valueAsNumber)}
          onBlur={onRadiusEnd}
        />
      </label>
    </div>
  )
}
