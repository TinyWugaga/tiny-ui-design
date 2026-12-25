import type { Plugin } from 'vite'
import { createBridgeHandler } from './handler'

/** Dev-server middleware that runs `claude -p` for image → theme and image → screen analysis (SPEC-004, SPEC-009). Not part of any build output. */
export function tuiBridge(): Plugin {
  return {
    name: 'tui-bridge',
    apply: 'serve',
    configureServer(server) {
      const handler = createBridgeHandler({
        port: () => {
          const a = server.httpServer?.address()
          return typeof a === 'object' && a ? a.port : undefined
        },
      })
      server.middlewares.use((req, res, next) => void handler(req, res, next))
    },
  }
}
