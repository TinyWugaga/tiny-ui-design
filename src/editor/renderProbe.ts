type Probe = Record<string, number>

/** Dev-only render counter used by performance checks: set `globalThis.__tuiRenders = {}` to start counting. */
export function renderProbe(key: string) {
  if (!import.meta.env.DEV) return
  const probe = (globalThis as { __tuiRenders?: Probe }).__tuiRenders
  if (probe) probe[key] = (probe[key] ?? 0) + 1
}
