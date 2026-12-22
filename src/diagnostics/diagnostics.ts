import type { Node, Project } from '../model'
import type { Capabilities } from '../platform/ports'
import type { ErrorRecord } from './errorLog'

export interface Diagnostics {
  schema: 1
  at: string
  env: {
    target: 'local' | 'artifact'
    builtAt: string
    capabilities: Omit<Capabilities, 'sampleImages'>
    sampleImages: boolean
  }
  project: { pages: number; themes: number; artboards: { nodes: number; bytes: number }[] } | null
  errors: ErrorRecord[]
}

export interface DiagnosticsInput {
  at: string
  target: 'local' | 'artifact'
  builtAt: string
  capabilities: Capabilities
  project: Project | null
  errors: ErrorRecord[]
}

const countNodes = (nodes: Node[]): number => nodes.reduce((n, node) => n + 1 + (node.kind === 'group' ? countNodes(node.children) : 0), 0)
const utf8Bytes = (s: string) => new TextEncoder().encode(s).length

/** Diagnostics hold counts and sizes only: no names, props, text or theme values (SPEC-006). */
export function buildDiagnostics({ at, target, builtAt, capabilities, project, errors }: DiagnosticsInput): Diagnostics {
  const { sampleImages, ...caps } = capabilities
  return {
    schema: 1,
    at,
    env: { target, builtAt, capabilities: caps, sampleImages },
    project: project && {
      pages: project.pages.length,
      themes: project.themes.length,
      artboards: project.pages.flatMap((p) => p.artboards.map((a) => ({ nodes: countNodes(a.nodes), bytes: utf8Bytes(JSON.stringify(a)) }))),
    },
    errors,
  }
}
