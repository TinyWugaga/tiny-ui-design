import { useEffect, useState, type ReactNode } from 'react'
import { COLOR_KEYS, type StyleValue, type TokenPath } from '../../model'

export function Row({ label, children, onReset, compact }: { label: string; children: ReactNode; onReset?: () => void; compact?: boolean }) {
  if (compact)
    return (
      <label className="grid grid-cols-[12px_1fr] items-center gap-1.5 text-xs">
        <span className="font-mono text-retro-muted">{label}</span>
        <div className="min-w-0">{children}</div>
      </label>
    )
  return (
    <label className="grid grid-cols-[72px_1fr_auto] items-center gap-2 text-xs">
      <span className="truncate text-retro-muted">{label}</span>
      <div className="min-w-0">{children}</div>
      {onReset ? (
        <button type="button" title="回到 theme" data-reset className="rounded-xs px-1 text-retro-muted hover:bg-retro-lavender hover:text-retro-cobalt" onClick={(e) => (e.preventDefault(), onReset())}>
          ↺
        </button>
      ) : (
        <span className="w-4" />
      )}
    </label>
  )
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 border-b border-retro-outline p-3">
      <h3 className="font-display text-xs font-bold tracking-[0.04em] text-retro-cobalt uppercase">{title}</h3>
      {children}
    </section>
  )
}

export const inputCls = 'w-full rounded-xs border border-retro-outline bg-white px-1.5 py-1 text-xs text-retro-ink outline-none focus:border-retro-cobalt focus:ring-1 focus:ring-retro-cobalt'

/** Typing past max commits max; below min is ignored because it can be a half-typed number ("1" on the way to "16"). */
export function acceptNumber(n: number, min: number | undefined, max: number | undefined): number | undefined {
  if (!Number.isFinite(n) || (min !== undefined && n < min)) return undefined
  return max !== undefined && n > max ? max : n
}

export function NumberField({ value, onChange, min, max, placeholder, field }: { value: number | undefined; onChange: (v: number) => void; min?: number; max?: number; placeholder?: string; field?: string }) {
  const [draft, setDraft] = useState(value === undefined ? '' : String(value))
  useEffect(() => setDraft(value === undefined ? '' : String(value)), [value])
  return (
    <input
      type="number"
      data-field={field}
      className={inputCls}
      value={draft}
      min={min}
      max={max}
      placeholder={placeholder}
      onChange={(e) => {
        setDraft(e.target.value)
        const n = acceptNumber(e.target.valueAsNumber, min, max)
        if (n !== undefined) onChange(n)
      }}
      onBlur={() => setDraft(value === undefined ? '' : String(value))}
    />
  )
}

export function TextField({ value, onChange, field, multiline }: { value: string; onChange: (v: string) => void; field?: string; multiline?: boolean }) {
  if (multiline) return <textarea data-field={field} className={`${inputCls} min-h-12`} value={value} onChange={(e) => onChange(e.target.value)} />
  return <input data-field={field} className={inputCls} value={value} onChange={(e) => onChange(e.target.value)} />
}

export function SelectField<T extends string>({ value, options, onChange, field, labels }: { value: T | undefined; options: readonly T[]; onChange: (v: T) => void; field?: string; labels?: Partial<Record<T, string>> }) {
  return (
    <select data-field={field} className={inputCls} value={value ?? ''} onChange={(e) => onChange(e.target.value as T)}>
      {value === undefined && <option value="">（theme）</option>}
      {options.map((o) => (
        <option key={o} value={o}>
          {labels?.[o] ?? o}
        </option>
      ))}
    </select>
  )
}

const HEX = /^#[0-9a-f]{6}$/i

/** Theme color token or a custom hex. */
export function ColorField({ value, onChange, field, resolve }: { value: StyleValue | undefined; onChange: (v: StyleValue) => void; field?: string; resolve: (token: TokenPath) => string }) {
  const isToken = value !== undefined && 'token' in value
  const current = value === undefined ? '' : 'token' in value ? value.token : 'custom'
  const hex = value && 'raw' in value && HEX.test(value.raw) ? value.raw : value && 'token' in value ? resolve(value.token) : '#000000'
  const [text, setText] = useState(value && 'raw' in value ? value.raw : '')
  useEffect(() => setText(value && 'raw' in value ? value.raw : ''), [value])
  return (
    <div className="flex items-center gap-1" data-field={field}>
      <input
        type="color"
        className="h-6 w-6 shrink-0 cursor-pointer rounded-xs border border-retro-cobalt p-0"
        value={HEX.test(hex) ? hex : '#000000'}
        onChange={(e) => onChange({ raw: e.target.value })}
      />
      <select
        className={inputCls}
        value={current}
        onChange={(e) => {
          const v = e.target.value
          if (v === 'custom') onChange({ raw: hex })
          else if (v) onChange({ token: v as TokenPath })
        }}
      >
        {value === undefined && <option value="">（theme）</option>}
        {COLOR_KEYS.map((k) => (
          <option key={k} value={`colors.${k}`}>
            {k}
          </option>
        ))}
        <option value="custom">自訂…</option>
      </select>
      {!isToken && value !== undefined && (
        <input
          className={`${inputCls} w-20 shrink-0 font-mono`}
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            if (HEX.test(e.target.value)) onChange({ raw: e.target.value })
          }}
        />
      )}
    </div>
  )
}

export function PanelTabs<K extends string>({ tabs, value, onChange, attr }: { tabs: readonly (readonly [K, string])[]; value: K; onChange: (k: K) => void; attr: string }) {
  return (
    <div className="flex gap-1 border-b border-retro-cobalt bg-retro-surface-low px-2 pt-2" role="tablist">
      {tabs.map(([k, label]) => (
        <button
          key={k}
          type="button"
          role="tab"
          aria-selected={value === k}
          {...{ [attr]: k }}
          className={`-mb-px flex-1 rounded-t-xs border px-2 py-1.5 font-mono text-xs font-medium ${value === k ? 'border-retro-cobalt border-b-white bg-white text-retro-cobalt' : 'border-transparent text-retro-muted hover:text-retro-cobalt'}`}
          onClick={() => onChange(k)}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
