import type { Exercise, Load, PlannedExercise, Phase, SetLog, Template } from '../types'
import { EXERCISE_BY_ID } from '../data/exercises'
import { EQUIPMENT_BY_ID } from '../data/equipment'
import { TOURNAMENT_DATE, daysUntil } from '../data/program'
import { defaultStep, formatLoad, loadTypeOf, loadValue, unitOf, withValue } from './load'

export const ALWAYS_OWNED = new Set(['floor', 'mat', 'band', 'pullup_bar_home'])
export const SET_SECONDS = 40 // средняя длительность подхода для оценки
export const SETUP_SECONDS = 60
export const WARMUP_SECONDS = 6 * 60

export type History = Record<string, SetLog[]> // последние рабочие подходы по упражнению

export const isTaper = (phase: Phase, date: string): boolean => {
  if (phase.id !== 'tournament') return false
  const d = daysUntil(TOURNAMENT_DATE, date)
  return d >= 0 && d <= 3
}

const LEG = new Set(['quads', 'hams', 'glutes', 'calves'])
const isLegWork = (ex: Exercise) => ex.muscles.some(m => LEG.has(m))

/** Заменяет упражнение, если оборудования нет у пользователя */
export function resolveExercise(id: string, owned: Set<string> | null): { id: string; from?: string } {
  const has = (ex: Exercise) =>
    !owned || ALWAYS_OWNED.has(ex.equipment) || owned.has(ex.equipment)
  const ex = EXERCISE_BY_ID[id]
  if (!ex || has(ex)) return { id }
  for (const altId of ex.alt ?? []) {
    const alt = EXERCISE_BY_ID[altId]
    if (alt && has(alt)) return { id: altId, from: id }
  }
  const same = Object.values(EXERCISE_BY_ID).find(
    c => c.id !== id && c.muscles[0] === ex.muscles[0] && has(c) &&
      EQUIPMENT_BY_ID[c.equipment]?.place === EQUIPMENT_BY_ID[ex.equipment]?.place &&
      c.goals.some(g => ex.goals.includes(g)) && !!c.explosive === !!ex.explosive
  )
  return same ? { id: same.id, from: id } : { id }
}

const min = (a: number[]) => a.reduce((x, y) => Math.min(x, y), Infinity)

export function targetFor(
  ex: Exercise, planSets: number, repMin: number, repMax: number, last: SetLog[] | undefined
): { target: Load | null; reps: number; explain: string; calibration: boolean } {
  const unit = unitOf(ex) === 'sec' ? 'с' : 'повт.'
  const kind = loadTypeOf(ex)
  if (!last || last.length === 0) {
    const how = kind === 'stack' ? 'отметку стека' : kind === 'band' ? 'уровень резинки' : kind === 'time' ? 'время' : 'вес'
    return {
      target: null, reps: repMin, calibration: true,
      explain: kind === 'time'
        ? `Первый раз: держи ${repMin} ${unit}, остановись за 2 секунды до отказа.`
        : `Первый раз: подбери ${how}, с которым в запасе остаётся 2–3 повтора (${repMin}–${repMax} ${unit}). Это стартовая точка для прогрессии.`
    }
  }
  const lastLoad = last[0].load
  const repsList = last.map(s => s.reps)
  const lo = min(repsList)
  const topHit = last.length >= planSets && lo >= repMax
  const step = defaultStep(ex, kind)

  if (kind === 'time') {
    return topHit
      ? { target: lastLoad, reps: lo + 5, calibration: false, explain: `Прошлый раз во всех подходах ≥ ${repMax} с → +5 с.` }
      : { target: lastLoad, reps: Math.max(repMin, lo + 2), calibration: false, explain: `Прошлый раз минимум ${lo} с → пробуй +2 с.` }
  }
  if (topHit) {
    const next = withValue(lastLoad, loadValue(lastLoad) + step)
    const inc = kind === 'stack' ? '+1 отметка' : kind === 'band' ? 'следующий уровень резинки' : kind === 'bodyweight' ? `+${step} кг к свободному весу` : kind === 'per_side' ? `+${step} кг на сторону` : `+${step} кг`
    return {
      target: next, reps: repMin, calibration: false,
      explain: `Прошлый раз все ${last.length} подхода(ов) ≥ ${repMax} ${unit} → ${inc}, снова с ${repMin}.`
    }
  }
  if (lo < repMin) {
    return {
      target: lastLoad, reps: repMin, calibration: false,
      explain: `Прошлый раз минимум ${lo} ${unit}, ниже ${repMin} → тот же вес (${formatLoad(lastLoad)}), добиваем до ${repMin}+.`
    }
  }
  return {
    target: lastLoad, reps: Math.min(repMax, lo + 1), calibration: false,
    explain: `Прошлый раз минимум ${lo} ${unit} → тот же вес, цель минимум ${Math.min(repMax, lo + 1)} в каждом подходе; при ${repMax} во всех — прибавим.`
  }
}

export function planSession(
  tpl: Template, phase: Phase, history: History, owned: Set<string> | null, date: string
): PlannedExercise[] {
  const taper = isTaper(phase, date)
  return tpl.exercises.map(te => {
    const r = resolveExercise(te.id, owned)
    const ex = EXERCISE_BY_ID[r.id]
    let sets = te.sets ?? ex.sets
    const repMin = te.repMin ?? ex.repMin
    const repMax = te.repMax ?? ex.repMax
    let extra = ''
    if (taper && isLegWork(ex)) {
      sets = Math.max(1, Math.round(sets * 0.6))
      extra = ' Турнир близко: объём ног снижен, без отказа.'
    }
    const t = targetFor(ex, sets, repMin, repMax, history[ex.id])
    return {
      exerciseId: ex.id, substitutedFrom: r.from, sets, repMin, repMax, rest: ex.rest,
      target: t.target, targetReps: t.reps, calibration: t.calibration,
      explain: t.explain + extra + (r.from ? ` (замена: нет оборудования для «${EXERCISE_BY_ID[r.from].ru}»)` : '')
    }
  })
}

export const plannedSeconds = (p: PlannedExercise): number => SETUP_SECONDS + p.sets * (SET_SECONDS + p.rest)
export const plannedMinutes = (plan: PlannedExercise[], withWarmup = true): number =>
  Math.round((plan.reduce((s, p) => s + plannedSeconds(p), 0) + (withWarmup ? WARMUP_SECONDS : 0)) / 60)

/** Сколько осталось: оставшиеся подходы × (средний подход + отдых). */
export function remaining(
  plan: PlannedExercise[], exIndex: number, doneInCurrent: number, avgSetSec = SET_SECONDS
): { sets: number; seconds: number } {
  let sets = 0
  let seconds = 0
  plan.forEach((p, i) => {
    if (i < exIndex) return
    const left = i === exIndex ? Math.max(0, p.sets - doneInCurrent) : p.sets
    sets += left
    seconds += left * (avgSetSec + p.rest) + (i > exIndex ? SETUP_SECONDS : 0)
  })
  return { sets, seconds }
}
