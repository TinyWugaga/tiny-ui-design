import { readFileSync } from 'node:fs'
function norm(text) {
  const j = JSON.parse(text), ids = new Map()
  const idOf = (v) => (ids.has(v) || ids.set(v, `#${ids.size}`), ids.get(v))
  const walk = (o) => {
    if (Array.isArray(o)) return o.map(walk)
    if (o && typeof o === 'object') {
      const r = {}
      for (const k of Object.keys(o).sort()) {
        if (k === 'createdAt' || k === 'updatedAt') continue
        r[k] = k === 'id' ? idOf(o[k]) : walk(o[k])
      }
      return r
    }
    return o
  }
  const r = walk(j)
  r.activeThemeId = ids.get(j.activeThemeId) ?? `missing:${j.activeThemeId}`
  return JSON.stringify(r)
}
const [a, b] = process.argv.slice(2).map((f) => norm(readFileSync(f, 'utf8')))
console.log(a === b ? 'SAME (ignoring ids/timestamps)' : 'DIFFERENT')
if (a !== b) { let i = 0; while (a[i] === b[i]) i++; console.log(a.slice(i - 80, i + 80)); console.log(b.slice(i - 80, i + 80)) }
