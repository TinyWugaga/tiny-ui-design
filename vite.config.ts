/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url'
import { defineConfig, type BuildOptions, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { tuiBridge } from './bridge/vitePlugin'

/** ADR-003: publish_files accepted 524,289 bytes per file and refused 600,000 without naming the size. */
const MAX_ARTIFACT_FILE_BYTES = 500_000

function artifactFileSizeLimit(): Plugin {
  return {
    name: 'artifact-file-size-limit',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const tooLarge = Object.values(bundle)
          .map((f) => ({ name: f.fileName, bytes: Buffer.byteLength(f.type === 'chunk' ? f.code : f.source) }))
          .filter((f) => f.bytes > MAX_ARTIFACT_FILE_BYTES)
        if (tooLarge.length)
          this.error(
            `超過 artifact 單檔上限 ${MAX_ARTIFACT_FILE_BYTES} bytes，請調整 codeSplitting：${tooLarge.map((f) => `${f.name}（${f.bytes}）`).join('、')}`,
          )
      },
    },
  }
}

const artifactBuild: BuildOptions = {
  assetsInlineLimit: Number.MAX_SAFE_INTEGER,
  rolldownOptions: {
    output: {
      entryFileNames: 'assets/app.js',
      chunkFileNames: 'assets/[name].js',
      assetFileNames: 'assets/[name][extname]',
      codeSplitting: {
        groups: [
          { name: 'react', test: /node_modules\/(react|react-dom|scheduler)\//, priority: 1 },
          { name: 'vendor', test: /node_modules\// },
        ],
      },
    },
  },
}

export default defineConfig(({ mode }) => {
  const target = mode === 'artifact' ? 'artifact' : 'local'
  return {
    ...(target === 'artifact' && { base: './', build: artifactBuild }),
    plugins: [react(), tailwindcss(), ...(target === 'artifact' ? [artifactFileSizeLimit()] : [tuiBridge()])],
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
