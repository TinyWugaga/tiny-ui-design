import { describe, expect, it } from 'vitest'
import { produce } from 'immer'
import { createProject, createArtboard } from '../../store/factory'
import { newId, type ComponentNode, type Project } from '../../model'
import { StorageError } from '../ports'
import { createFakeDb } from './fakeDb'
import { createDbStorage, MAX_ARTBOARD_BYTES } from './dbStorage'

const UID = 'u1'
const ROOT = `data/users/${UID}`

function setup() {
  const fake = createFakeDb()
  const storage = createDbStorage(async () => ({ db: fake.db, uid: UID }), { timeoutMs: 200, retryDelayMs: 0 })
  return { fake, storage }
}

function twoArtboards(): Project {
  const p = createProject('Demo', new Date('2026-12-19T00:00:00Z'))
  return produce(p, (d) => {
    d.pages[0]!.artboards.push(createArtboard('mobile', 1600, 0))
  })
}

const node = (name: string): ComponentNode => ({
  id: newId(), name, kind: 'component', component: 'Button', x: 0, y: 0, width: 100, height: 40, props: { label: name }, overrides: {},
})

const artboardPath = (p: Project, i: number) => `${ROOT}/${p.id}/artboards/${p.pages[0]!.artboards[i]!.id}`

describe('artifact db storage', () => {
  it('saves a project and loads it back unchanged', async () => {
    const { storage } = setup()
    const p = twoArtboards()
    await storage.saveProject(p)
    expect(await storage.loadProject(p.id)).toEqual(p)
  })

  it('stores meta and each artboard as separate documents under the private path', async () => {
    const { fake, storage } = setup()
    const p = twoArtboards()
    await storage.saveProject(p)
    expect([...fake.docs.keys()].sort()).toEqual([`${ROOT}/${p.id}`, artboardPath(p, 0), artboardPath(p, 1)].sort())
    const meta = fake.docs.get(`${ROOT}/${p.id}`)!
    expect(meta.pages).toEqual([{ id: p.pages[0]!.id, name: 'Page 1', artboardIds: p.pages[0]!.artboards.map((a) => a.id) }])
  })

  it('lists project meta only', async () => {
    const { storage } = setup()
    const p = twoArtboards()
    await storage.saveProject(p)
    expect(await storage.listProjects()).toEqual([{ id: p.id, name: 'Demo', updatedAt: p.updatedAt }])
  })

  it('writes only changed artboards, then meta last', async () => {
    const { fake, storage } = setup()
    const p = twoArtboards()
    await storage.saveProject(p)
    fake.log.length = 0
    const next = produce(p, (d) => void d.pages[0]!.artboards[1]!.nodes.push(node('Go')))
    await storage.saveProject(next)
    expect(fake.log).toEqual([
      { op: 'set', path: artboardPath(p, 1) },
      { op: 'set', path: `${ROOT}/${p.id}` },
    ])
  })

  it('keeps the previous version readable when an artboard write fails mid-save', async () => {
    const { fake, storage } = setup()
    const p = twoArtboards()
    await storage.saveProject(p)
    const next = produce(p, (d) => {
      d.name = 'Renamed'
      d.pages[0]!.artboards[0]!.nodes.push(node('A'))
      d.pages[0]!.artboards.push(createArtboard('tablet', 3200, 0))
    })
    fake.fail({ op: 'set', match: (path) => path.endsWith(next.pages[0]!.artboards[2]!.id), code: 'unavailable', times: 2 })
    await expect(storage.saveProject(next)).rejects.toBeInstanceOf(StorageError)
    const fresh = createDbStorage(async () => ({ db: fake.db, uid: UID }))
    const loaded = await fresh.loadProject(p.id)
    expect(loaded?.name).toBe('Demo')
    expect(loaded?.pages[0]!.artboards.map((a) => a.id)).toEqual(p.pages[0]!.artboards.map((a) => a.id))
  })

  it('retries a transient failure once', async () => {
    const { fake, storage } = setup()
    const p = twoArtboards()
    fake.fail({ op: 'set', match: (path) => path === `${ROOT}/${p.id}`, code: 'unavailable', times: 1 })
    await storage.saveProject(p)
    expect(await storage.loadProject(p.id)).toEqual(p)
  })

  it('deletes removed artboards after writing meta', async () => {
    const { fake, storage } = setup()
    const p = twoArtboards()
    await storage.saveProject(p)
    fake.log.length = 0
    const removed = artboardPath(p, 1)
    const next = produce(p, (d) => void d.pages[0]!.artboards.pop())
    await storage.saveProject(next)
    expect(fake.log).toEqual([
      { op: 'set', path: `${ROOT}/${p.id}` },
      { op: 'delete', path: removed },
    ])
    expect(await storage.loadProject(p.id)).toEqual(next)
  })

  it('rejects an oversized artboard before writing anything', async () => {
    const { fake, storage } = setup()
    const p = produce(twoArtboards(), (d) => {
      const n = node('big')
      n.props.label = 'x'.repeat(MAX_ARTBOARD_BYTES)
      d.pages[0]!.artboards[0]!.nodes.push(n)
    })
    const err = await storage.saveProject(p).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(StorageError)
    expect((err as StorageError).code).toBe('TOO_LARGE')
    expect((err as StorageError).message).toContain('Desktop')
    expect(fake.log).toEqual([])
  })

  it('serializes overlapping saves and ends with the latest state', async () => {
    const { fake, storage } = setup()
    fake.setLatency(5)
    const p = twoArtboards()
    const a = produce(p, (d) => void (d.name = 'A'))
    const b = produce(p, (d) => void (d.name = 'B'))
    const c = produce(p, (d) => void (d.name = 'C'))
    await Promise.all([storage.saveProject(a), storage.saveProject(b), storage.saveProject(c)])
    expect(fake.overlaps).toEqual([])
    expect((await storage.loadProject(p.id))?.name).toBe('C')
    expect(fake.log.filter((x) => x.path === `${ROOT}/${p.id}`).length).toBeLessThanOrEqual(2)
  })

  it('deletes a project with its artboards', async () => {
    const { fake, storage } = setup()
    const p = twoArtboards()
    await storage.saveProject(p)
    await storage.deleteProject(p.id)
    expect(fake.docs.size).toBe(0)
    expect(await storage.loadProject(p.id)).toBeNull()
  })

  it('reports unavailable storage instead of an empty list when db is missing', async () => {
    const storage = createDbStorage(async () => null)
    const err = await storage.listProjects().catch((e: unknown) => e)
    expect(err).toBeInstanceOf(StorageError)
    expect((err as StorageError).code).toBe('UNAVAILABLE')
  })

  it('does not treat an unconfirmed empty cache as no projects', async () => {
    const { fake, storage } = setup()
    fake.setFromCache(true)
    await expect(storage.listProjects()).rejects.toMatchObject({ code: 'NOT_CONFIRMED' })
    await expect(storage.loadProject('missing')).rejects.toMatchObject({ code: 'NOT_CONFIRMED' })
  })

  it('times out a read that never answers', async () => {
    const { fake, storage } = setup()
    fake.setLatency(1000)
    await expect(storage.listProjects()).rejects.toMatchObject({ code: 'TIMEOUT' })
  })

  it('reports a project whose meta references a missing artboard as corrupt', async () => {
    const { fake, storage } = setup()
    const p = twoArtboards()
    await storage.saveProject(p)
    fake.docs.delete(artboardPath(p, 1))
    await expect(createDbStorage(async () => ({ db: fake.db, uid: UID })).loadProject(p.id)).rejects.toMatchObject({ code: 'CORRUPT' })
  })

  it('maps quota errors to a readable message', async () => {
    const { fake, storage } = setup()
    fake.fail({ op: 'set', match: () => true, code: 'quota_exceeded' })
    await expect(storage.saveProject(twoArtboards())).rejects.toMatchObject({ code: 'QUOTA', message: expect.stringContaining('空間') })
  })
})
