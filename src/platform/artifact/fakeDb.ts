import type { DbLike, DocRef, CollectionRef, DocSnap, QuerySnap } from './dbTypes'

type Fail = { op: 'set' | 'delete' | 'get'; match: (path: string) => boolean; code: string; times?: number }

/** In-memory stand-in for the artifact `db` capability, with failure injection and a write log. */
export function createFakeDb() {
  const docs = new Map<string, Record<string, unknown>>()
  const log: { op: 'set' | 'delete'; path: string }[] = []
  const inFlight = new Set<string>()
  const overlaps: string[] = []
  const fails: Fail[] = []
  let fromCache = false
  let latency = 0

  const maybeFail = (op: Fail['op'], path: string) => {
    const f = fails.find((x) => x.op === op && x.match(path) && (x.times ?? 1) > 0)
    if (!f) return
    f.times = (f.times ?? 1) - 1
    throw { code: f.code, message: `fake ${f.code}` }
  }
  const tick = () => new Promise((r) => setTimeout(r, latency))

  const snap = (path: string): DocSnap => {
    const d = docs.get(path)
    return { id: path.split('/').at(-1)!, exists: !!d, data: () => (d ? structuredClone(d) : undefined), metadata: { fromCache, hasPendingWrites: false } }
  }

  const doc = (path: string): DocRef => ({
    id: path.split('/').at(-1)!,
    path,
    async get() {
      await tick()
      maybeFail('get', path)
      return snap(path)
    },
    async set(data) {
      if (inFlight.has(path)) overlaps.push(path)
      inFlight.add(path)
      try {
        await tick()
        maybeFail('set', path)
        docs.set(path, structuredClone(data))
        log.push({ op: 'set', path })
      } finally {
        inFlight.delete(path)
      }
    },
    async delete() {
      await tick()
      maybeFail('delete', path)
      docs.delete(path)
      log.push({ op: 'delete', path })
    },
    collection: (sub) => collection(`${path}/${sub}`),
  })

  const collection = (path: string): CollectionRef => ({
    path,
    doc: (id) => doc(`${path}/${id}`),
    async get(): Promise<QuerySnap> {
      await tick()
      maybeFail('get', path)
      const depth = path.split('/').length + 1
      const list = [...docs.keys()].filter((k) => k.startsWith(path + '/') && k.split('/').length === depth).sort().map(snap)
      return { docs: list, size: list.length, empty: list.length === 0, metadata: { fromCache, hasPendingWrites: false } }
    },
  })

  const db: DbLike = { doc, collection }
  return {
    db,
    docs,
    log,
    overlaps,
    fail: (f: Fail) => fails.push(f),
    setFromCache: (v: boolean) => void (fromCache = v),
    setLatency: (ms: number) => void (latency = ms),
  }
}
