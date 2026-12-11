import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { Session, SetLog } from '../types'

interface Schema extends DBSchema {
  sessions: { key: string; value: Session; indexes: { byStart: number; byStatus: string } }
  sets: { key: number; value: SetLog; indexes: { bySession: string; byExercise: string } }
  kv: { key: string; value: unknown }
}

let dbp: Promise<IDBPDatabase<Schema>> | null = null
export const getDb = () =>
  (dbp ??= openDB<Schema>('gym-tracker', 1, {
    upgrade(db) {
      const s = db.createObjectStore('sessions', { keyPath: 'id' })
      s.createIndex('byStart', 'startedAt')
      s.createIndex('byStatus', 'status')
      const sets = db.createObjectStore('sets', { keyPath: 'id', autoIncrement: true })
      sets.createIndex('bySession', 'sessionId')
      sets.createIndex('byExercise', 'exerciseId')
      db.createObjectStore('kv')
    }
  }))

export const resetDbForTests = () => { dbp = null }

export async function saveSession(s: Session) { await (await getDb()).put('sessions', s) }
export async function getSession(id: string) { return (await getDb()).get('sessions', id) }
export async function getActiveSession(): Promise<Session | undefined> {
  const all = await (await getDb()).getAllFromIndex('sessions', 'byStatus', 'in_progress')
  return all.sort((a, b) => b.startedAt - a.startedAt)[0]
}
export async function listSessions(): Promise<Session[]> {
  return (await (await getDb()).getAllFromIndex('sessions', 'byStart')).reverse()
}
export async function addSet(log: SetLog): Promise<number> { return (await (await getDb()).add('sets', log)) as number }
export async function updateSet(log: SetLog) { await (await getDb()).put('sets', log) }
export async function deleteSet(id: number) { await (await getDb()).delete('sets', id) }
export async function setsOfSession(sessionId: string): Promise<SetLog[]> {
  const rows = await (await getDb()).getAllFromIndex('sets', 'bySession', sessionId)
  return rows.sort((a, b) => a.doneAt - b.doneAt)
}

/** Последние завершённые рабочие подходы по каждому упражнению (из последней завершённой сессии, где оно было) */
export async function lastHistory(): Promise<Record<string, SetLog[]>> {
  const db = await getDb()
  const sessions = (await db.getAllFromIndex('sessions', 'byStart')).filter(s => s.status === 'completed').reverse()
  const out: Record<string, SetLog[]> = {}
  for (const s of sessions) {
    const sets = (await db.getAllFromIndex('sets', 'bySession', s.id)).filter(x => !x.warmup)
    const byEx = new Map<string, SetLog[]>()
    for (const st of sets) byEx.set(st.exerciseId, [...(byEx.get(st.exerciseId) ?? []), st])
    for (const [ex, list] of byEx) if (!out[ex]) out[ex] = list.sort((a, b) => a.setIndex - b.setIndex)
  }
  return out
}

export async function kvGet<T>(key: string): Promise<T | undefined> { return (await (await getDb()).get('kv', key)) as T | undefined }
export async function kvSet(key: string, v: unknown) { await (await getDb()).put('kv', v, key) }

export async function exportAll(): Promise<string> {
  const db = await getDb()
  const kv: Record<string, unknown> = {}
  for (const k of await db.getAllKeys('kv')) kv[String(k)] = await db.get('kv', k)
  return JSON.stringify({
    app: 'gym-tracker', version: 1, exportedAt: new Date().toISOString(),
    sessions: await db.getAll('sessions'), sets: await db.getAll('sets'), kv
  }, null, 2)
}
export async function importAll(json: string) {
  const d = JSON.parse(json)
  if (d.app !== 'gym-tracker') throw new Error('Это не файл Gym Tracker')
  const db = await getDb()
  const tx = db.transaction(['sessions', 'sets', 'kv'], 'readwrite')
  await Promise.all([tx.objectStore('sessions').clear(), tx.objectStore('sets').clear(), tx.objectStore('kv').clear()])
  for (const s of d.sessions) await tx.objectStore('sessions').put(s)
  for (const s of d.sets) await tx.objectStore('sets').put(s)
  for (const [k, v] of Object.entries(d.kv ?? {})) await tx.objectStore('kv').put(v, k)
  await tx.done
}
