import { useEffect, useState, type ReactNode } from 'react'
import { COLOR_KEYS, type StyleValue, type TokenPath } from '../../model'

export function Row({ label, children, onReset, compact }: { label: string; children: ReactNode; onReset?: () => void; compact?: boolean }) {
  if (compact)
    return (
      <label className="grid grid-cols-[12px_1fr] items-center gap-1.5 text-xs">
        <span className="text-zinc-500">{label}</span>
        <div className="min-w-0">{children}</div>
      </label>
    )
  return (
    <label className="grid grid-cols-[72px_1fr_auto] items-center gap-2 text-xs">
      <span className="truncate text-zinc-500">{label}</span>
      <div className="min-w-0">{children}</div>
      {onReset ? (
        <button type="button" title="回到 theme" data-reset className="rounded px-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900" onClick={(e) => (e.preventDefault(), onReset())}>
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
    <section className="flex flex-col gap-2 border-b border-zinc-200 p-3">
      <h3 className="text-xs font-semibold text-zinc-900">{title}</h3>
      {children}
    </section>
  )
}

const inputCls = 'w-full rounded border border-zinc-300 px-1.5 py-1 text-xs outline-none focus:border-blue-500'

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
        const n = e.target.valueAsNumber
        if (Number.isFinite(n) && (min === undefined || n >= min) && (max === undefined || n <= max)) onChange(n)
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
        className="h-6 w-6 shrink-0 cursor-pointer rounded border border-zinc-300 p-0"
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
