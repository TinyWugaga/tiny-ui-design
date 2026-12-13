import { useEffect, useState, type CSSProperties } from 'react'
import { platform } from './platform'
import { LibraryPage } from './pages/LibraryPage'
import { useHashRoute } from './useHashRoute'
import { COLOR_KEYS } from './model'
import { NEUTRAL_THEME } from './theme/neutral'
import { TEXT_STEPS, themeToCssVars } from './theme/cssVars'

const vars = themeToCssVars(NEUTRAL_THEME)

export function App() {
  const route = useHashRoute()
  if (route === '/library') return <LibraryPage />
  return <PipelinePage />
}

function PipelinePage() {
  const [status, setStatus] = useState('檢查中…')
  useEffect(() => {
    Promise.all([platform.storage.listProjects(), platform.ai.status()])
      .then(([projects, ai]) => setStatus(`儲存：${projects.length} 個專案；AI：${ai.ok ? '可用' : ai.reason}`))
      .catch((e: unknown) => setStatus(`平台錯誤：${String(e)}`))
  }, [])

  return (
    <main className="min-h-screen bg-zinc-100 p-8 text-zinc-900">
      <h1 className="mb-1 text-xl font-semibold">Tiny UI Design</h1>
      <a href="#/library" className="text-sm text-blue-600 underline">元件庫 →</a>
      <p className="mb-6 text-sm text-zinc-500">管線檢查：{NEUTRAL_THEME.name} theme → CSS variables</p>
      <p data-testid="platform-status" className="mb-6 text-sm text-zinc-500">{status}</p>
      <section
        data-testid="theme-preview"
        style={{ ...vars, background: 'var(--tui-color-background)', color: 'var(--tui-color-text)', fontFamily: 'var(--tui-font-family)', padding: 'var(--tui-space-6)', borderRadius: 'var(--tui-radius-lg)', boxShadow: 'var(--tui-shadow-md)' } as CSSProperties}
      >
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 'var(--tui-space-3)' }}>
          {COLOR_KEYS.map((k) => (
            <figure key={k} style={{ margin: 0 }}>
              <div style={{ height: 48, background: `var(--tui-color-${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)})`, border: '1px solid var(--tui-color-border)', borderRadius: 'var(--tui-radius-md)' }} />
              <figcaption style={{ fontSize: 'var(--tui-text-sm)', color: 'var(--tui-color-text-muted)', marginTop: 'var(--tui-space-1)' }}>
                {k} {NEUTRAL_THEME.colors[k]}
              </figcaption>
            </figure>
          ))}
        </div>
        <div style={{ marginTop: 'var(--tui-space-6)', display: 'flex', alignItems: 'baseline', gap: 'var(--tui-space-4)', flexWrap: 'wrap' }}>
          {Object.keys(TEXT_STEPS).map((k) => (
            <span key={k} style={{ fontSize: `var(--tui-text-${k})`, fontWeight: 'var(--tui-font-weight-bold)' as CSSProperties['fontWeight'] }}>
              text-{k}
            </span>
          ))}
        </div>
      </section>
    </main>
  )
}
