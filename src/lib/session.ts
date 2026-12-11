import type { Phase, Session, SetLog, Template, Load } from '../types'
import { EXERCISE_BY_ID } from '../data/exercises'
import { addSet, deleteSet, kvGet, lastHistory, saveSession, setsOfSession } from './db'
import { planSession, SET_SECONDS } from './progression'
import { loadValue } from './load'

export const OWNED_KEY = 'ownedEquipment'

export async function loadOwned(): Promise<Set<string> | null> {
  const v = await kvGet<string[] | null>(OWNED_KEY)
  return v ? new Set(v) : null // null = всё доступно
}

export const uid = () =>
  (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`)

export async function buildPlan(tpl: Template, phase: Phase, date: string) {
  const [history, owned] = await Promise.all([lastHistory(), loadOwned()])
  return { plan: planSession(tpl, phase, history, owned, date), history }
}

export async function startSession(tpl: Template, phase: Phase, date: string): Promise<Session> {
  const { plan } = await buildPlan(tpl, phase, date)
  const s: Session = {
    id: uid(), templateId: tpl.id, title: tpl.title, phaseId: phase.id,
    startedAt: Date.now(), status: 'in_progress', plan, exIndex: -1
  }
  await saveSession(s)
  return s
}

/** Каждый подход пишется в БД сразу; вместе с ним — состояние таймера отдыха */
export async function logSet(
  s: Session, exerciseId: string, setIndex: number, load: Load, reps: number, durationMs: number
): Promise<{ session: Session; log: SetLog }> {
  const log: SetLog = {
    sessionId: s.id, exerciseId, setIndex, load, reps, doneAt: Date.now(), durationMs
  }
  log.id = await addSet(log)
  const planned = s.plan.find(p => p.exerciseId === exerciseId)
  const rest = planned?.rest ?? 60
  const session: Session = { ...s, restEndsAt: Date.now() + rest * 1000, restTotal: rest }
  await saveSession(session)
  return { session, log }
}

export async function removeSet(id: number) { await deleteSet(id) }

export async function patchSession(s: Session, patch: Partial<Session>): Promise<Session> {
  const next = { ...s, ...patch }
  await saveSession(next)
  return next
}

export async function finishSession(s: Session): Promise<Session> {
  const next: Session = { ...s, status: 'completed', endedAt: Date.now(), restEndsAt: undefined }
  await saveSession(next)
  return next
}

export const avgSetSeconds = (sets: SetLog[]): number => {
  const d = sets.filter(x => x.durationMs > 5000 && x.durationMs < 300000).map(x => x.durationMs / 1000)
  return d.length ? d.reduce((a, b) => a + b, 0) / d.length : SET_SECONDS
}

export async function summary(s: Session) {
  const sets = (await setsOfSession(s.id)).filter(x => !x.warmup)
  let volume = 0
  for (const st of sets) {
    const ex = EXERCISE_BY_ID[st.exerciseId]
    if (ex?.unit === 'sec') continue
    const kg = st.load.kind === 'per_side' ? st.load.base + 2 * st.load.perSide : st.load.kind === 'total' ? st.load.kg : 0
    volume += kg * st.reps
  }
  return { sets, volume, minutes: Math.round(((s.endedAt ?? Date.now()) - s.startedAt) / 60000) }
}

export const sameLoad = (a: Load, b: Load) => a.kind === b.kind && loadValue(a) === loadValue(b)
