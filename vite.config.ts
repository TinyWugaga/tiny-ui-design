/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { tuiBridge } from './bridge/vitePlugin'

export default defineConfig(({ mode }) => {
  const target = mode === 'artifact' ? 'artifact' : 'local'
  return {
    plugins: [react(), tailwindcss(), ...(target === 'artifact' ? [viteSingleFile()] : [tuiBridge()])],
    resolve: {
      alias: {
        '#platform-impl': fileURLToPath(new URL(`./src/platform/${target}/index.ts`, import.meta.url)),
      },
    },
    define: { __BUILT_AT__: JSON.stringify(new Date().toISOString()) },
    server: { host: '127.0.0.1' },
    test: { css: true },
  }
})
