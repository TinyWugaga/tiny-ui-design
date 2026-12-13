#!/usr/bin/env node
// Test double for the `claude` CLI. Behaviour is chosen by FAKE_CLAUDE_MODE; a JSON log is written to FAKE_CLAUDE_LOG.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const mode = process.env.FAKE_CLAUDE_MODE ?? 'success'
if (process.argv[2] === '--version') {
  console.log('9.9.9 (Fake Claude)')
  process.exit(0)
}
if (process.env.FAKE_CLAUDE_LOG) writeFileSync(process.env.FAKE_CLAUDE_LOG, JSON.stringify({ pid: process.pid, cwd: process.cwd(), files: readdirSync(process.cwd()), argv: process.argv.slice(2) }))
if (mode === 'sleep') setInterval(() => {}, 1000)
else if (mode === 'error') console.log(readFileSync(join(here, 'claude-error.json'), 'utf8'))
else if (mode === 'garbage') {
  console.error('something exploded')
  console.log('not json')
} else console.log(readFileSync(join(here, 'claude-success.json'), 'utf8'))
