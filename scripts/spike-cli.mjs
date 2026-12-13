// T-001 throwaway spike: does `claude -p` read images via Read and return a ThemeDraft?
// Usage: node scripts/spike-cli.mjs <image> [<image> ...]   (each image is analysed in its own run)
import { spawn } from 'node:child_process'
import { mkdtemp, copyFile, rm, writeFile, mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, extname, basename, resolve } from 'node:path'

const HEX = { type: 'string', pattern: '^#[0-9A-Fa-f]{6}$' }
const FONT_STACKS = ['system-sans', 'humanist', 'geometric', 'grotesque', 'serif', 'slab', 'mono', 'rounded']
const colorKeys = ['primary', 'primaryForeground', 'secondary', 'secondaryForeground', 'background', 'surface', 'text', 'textMuted', 'border', 'success', 'warning', 'danger', 'info']
const obj = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false })

const schema = obj({
  name: { type: 'string' },
  colors: obj(Object.fromEntries(colorKeys.map((k) => [k, HEX]))),
  rounded: obj({ sm: { type: 'number', minimum: 0, maximum: 64 }, md: { type: 'number', minimum: 0, maximum: 64 }, lg: { type: 'number', minimum: 0, maximum: 64 } }),
  shadow: obj({ sm: { type: 'string' }, md: { type: 'string' }, lg: { type: 'string' } }),
  typography: obj({
    fontFamily: { type: 'string', enum: FONT_STACKS },
    headingFontFamily: { type: 'string', enum: FONT_STACKS },
    baseSize: { type: 'number', minimum: 12, maximum: 20 },
    scaleRatio: { type: 'number', minimum: 1.05, maximum: 1.6 },
    weightRegular: { type: 'number', enum: [300, 400, 500] },
    weightBold: { type: 'number', enum: [500, 600, 700, 800] },
  }),
  spacing: obj({ unit: { type: 'number', enum: [4, 8] }, density: { type: 'string', enum: ['compact', 'comfortable', 'spacious'] } }),
  rationale: obj({ colors: { type: 'string' }, shape: { type: 'string' }, typography: { type: 'string' } }),
})

function validate(s, v, path = '$') {
  const errs = []
  if (s.type === 'object') {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) return [`${path}: not object`]
    for (const k of s.required ?? []) if (!(k in v)) errs.push(`${path}.${k}: missing`)
    if (s.additionalProperties === false) for (const k of Object.keys(v)) if (!s.properties[k]) errs.push(`${path}.${k}: extra`)
    for (const [k, sub] of Object.entries(s.properties)) if (k in v) errs.push(...validate(sub, v[k], `${path}.${k}`))
    return errs
  }
  if (s.type === 'string' && typeof v !== 'string') return [`${path}: not string`]
  if (s.type === 'number' && typeof v !== 'number') return [`${path}: not number`]
  if (s.enum && !s.enum.includes(v)) errs.push(`${path}: ${JSON.stringify(v)} not in enum`)
  if (s.pattern && !new RegExp(s.pattern).test(v)) errs.push(`${path}: ${v} fails pattern`)
  if (s.minimum !== undefined && v < s.minimum) errs.push(`${path}: < min`)
  if (s.maximum !== undefined && v > s.maximum) errs.push(`${path}: > max`)
  return errs
}

const prompt = `你是 UI 設計系統分析師。根據參考圖的視覺風格產生一組 UI theme token。
- 色彩角色優先取自圖中實際出現的顏色；*Foreground 要與底色有足夠對比；圖中沒有的狀態色（success/warning/danger/info）選與整體色調協調的顏色。
- rounded 依圖中按鈕、輸入框、卡片的轉角估計（px）。
- shadow 用 CSS box-shadow 字串，風格是無陰影就寫 "none"。
- typography.fontFamily／headingFontFamily 從列舉中選最接近的字型氣質。
- rationale 用繁體中文，各 1–2 句。
只輸出符合 schema 的結果。`

function runClaude(cwd, fullPrompt) {
  return new Promise((res) => {
    const args = ['-p', fullPrompt, '--output-format', 'json', '--json-schema', JSON.stringify(schema), '--allowedTools', 'Read',
      '--no-session-persistence', '--strict-mcp-config', '--disable-slash-commands']
    const t0 = Date.now()
    const child = spawn('claude', args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] })
    let out = '', err = ''
    child.stdout.on('data', (d) => (out += d))
    child.stderr.on('data', (d) => (err += d))
    const timer = setTimeout(() => child.kill('SIGTERM'), 180_000)
    child.on('close', (code, signal) => { clearTimeout(timer); res({ code, signal, out, err, ms: Date.now() - t0 }) })
  })
}

const outDir = resolve('scripts/.spike-out')
await mkdir(outDir, { recursive: true })
const summary = []
for (const img of process.argv.slice(2)) {
  const dir = await mkdtemp(join(tmpdir(), 'tui-'))
  const name = `ref-1${extname(img).toLowerCase()}`
  try {
    await copyFile(img, join(dir, name))
    const r = await runClaude(dir, `${prompt}\n\n請用 Read 工具讀取下列檔案：./${name}`)
    await writeFile(join(outDir, `${basename(img)}.stdout.json`), r.out)
    let parsed, keys = [], structured, errs = ['no parse']
    try {
      parsed = JSON.parse(r.out)
      keys = Object.keys(parsed)
      structured = parsed.structured_output ?? parsed.structuredOutput
      if (structured === undefined && typeof parsed.result === 'string') { try { structured = JSON.parse(parsed.result) } catch {} }
      errs = structured === undefined ? ['structured output not found'] : validate(schema, structured)
    } catch (e) { errs = [`stdout not JSON: ${e.message}`] }
    summary.push({ img: basename(img), exit: r.code, signal: r.signal, seconds: +(r.ms / 1000).toFixed(1), topLevelKeys: keys,
      numTurns: parsed?.num_turns, costUsd: parsed?.total_cost_usd, valid: errs.length === 0, errors: errs.slice(0, 10),
      stderrTail: r.err.split('\n').slice(-5).join('\n'), theme: structured })
    console.error(`[${basename(img)}] exit=${r.code} ${(r.ms / 1000).toFixed(1)}s valid=${errs.length === 0}`)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}
await writeFile(join(outDir, 'summary.json'), JSON.stringify(summary, null, 2))
console.log(JSON.stringify(summary.map(({ theme, ...s }) => s), null, 2))
