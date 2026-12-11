import type { Equipment, Exercise, Load, LoadType } from '../types'
import { EQUIPMENT_BY_ID } from '../data/equipment'

export const loadTypeOf = (ex: Exercise): LoadType => ex.load ?? EQUIPMENT_BY_ID[ex.equipment]?.load ?? 'total'
export const unitOf = (ex: Exercise) => ex.unit ?? 'reps'

export const totalKg = (l: Load): number | null => {
  switch (l.kind) {
    case 'per_side': return l.base + 2 * l.perSide
    case 'total': return l.kg
    default: return null
  }
}

const n = (v: number) => String(Math.round(v * 100) / 100).replace('.', ',')

export function formatLoad(l: Load | null): string {
  if (!l) return '—'
  switch (l.kind) {
    case 'per_side':
      return l.base > 0
        ? `${n(l.perSide)} кг/сторону · всего ${n(l.base + 2 * l.perSide)} кг (гриф ${n(l.base)})`
        : `${n(l.perSide)} кг/сторону · всего ${n(2 * l.perSide)} кг (без каретки)`
    case 'total': return `${n(l.kg)} кг`
    case 'stack': return `отметка ${l.mark}`
    case 'band': return `резинка ур. ${l.level}`
    case 'bodyweight': return l.added === 0 ? 'свой вес' : l.added > 0 ? `свой вес +${n(l.added)} кг` : `помощь ${n(-l.added)} кг`
    case 'time': return 'на время'
  }
}

export const formatLoadShort = (l: Load | null): string => {
  if (!l) return '—'
  switch (l.kind) {
    case 'per_side': return l.base > 0 ? `${n(l.perSide)}×2+${n(l.base)}` : `${n(l.perSide)}×2`
    case 'total': return `${n(l.kg)} кг`
    case 'stack': return `№${l.mark}`
    case 'band': return `рез.${l.level}`
    case 'bodyweight': return l.added === 0 ? 'св.вес' : l.added > 0 ? `+${n(l.added)}` : `−${n(-l.added)}`
    case 'time': return ''
  }
}

/** Число для сравнения «тяжелее / легче» внутри одного упражнения */
export const loadValue = (l: Load): number => {
  switch (l.kind) {
    case 'per_side': return l.perSide
    case 'total': return l.kg
    case 'stack': return l.mark
    case 'band': return l.level
    case 'bodyweight': return l.added
    case 'time': return 0
  }
}

export const defaultStep = (ex: Exercise, kind: LoadType): number => {
  if (ex.step) return ex.step
  switch (kind) {
    case 'per_side': return 2.5
    case 'total': return 2
    case 'stack': return 1
    case 'band': return 1
    case 'bodyweight': return 2.5
    default: return 0
  }
}

/** Пустая стартовая нагрузка нужного типа */
export function emptyLoad(ex: Exercise, eq: Equipment | undefined): Load {
  const kind = loadTypeOf(ex)
  switch (kind) {
    case 'per_side': return { kind, perSide: 0, base: eq?.base ?? 0 }
    case 'total': return { kind, kg: 0 }
    case 'stack': return { kind, mark: 1 }
    case 'band': return { kind, level: 1 }
    case 'bodyweight': return { kind, added: 0 }
    default: return { kind: 'time' }
  }
}

export const withValue = (l: Load, v: number): Load => {
  switch (l.kind) {
    case 'per_side': return { ...l, perSide: v }
    case 'total': return { kind: 'total', kg: v }
    case 'stack': return { kind: 'stack', mark: Math.max(1, Math.round(v)) }
    case 'band': return { kind: 'band', level: Math.max(1, Math.round(v)) }
    case 'bodyweight': return { kind: 'bodyweight', added: v }
    default: return l
  }
}

/** Коротко: «10×2+20 × 8», «№7 × 10», «40 кг × 8» */
export const formatSet = (l: Load, reps: number, sec = false): string =>
  `${formatLoadShort(l)}${l.kind === 'time' ? '' : ' × '}${reps}${sec ? ' с' : ''}`.trim()
