/** The subset of the artifact `db` capability (runtime contract 0.2.111) that the storage port uses. */
export interface DocSnap {
  id: string
  exists: boolean
  data(): Record<string, unknown> | undefined
  metadata: { fromCache: boolean; hasPendingWrites: boolean }
}

export interface QuerySnap {
  docs: DocSnap[]
  size: number
  empty: boolean
  metadata: { fromCache: boolean; hasPendingWrites: boolean }
}

export interface DocRef {
  id: string
  path: string
  get(): Promise<DocSnap>
  set(data: Record<string, unknown>): Promise<void>
  delete(): Promise<void>
  collection(path: string): CollectionRef
}

export interface CollectionRef {
  path: string
  doc(id: string): DocRef
  get(): Promise<QuerySnap>
}

export interface DbLike {
  doc(path: string): DocRef
  collection(path: string): CollectionRef
}

export interface DbError {
  code: string
  message: string
}

export const isDbError = (e: unknown): e is DbError =>
  typeof e === 'object' && e !== null && typeof (e as DbError).code === 'string' && !(e instanceof Error)
