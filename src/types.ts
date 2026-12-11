export type LoadType = 'per_side' | 'total' | 'stack' | 'band' | 'bodyweight' | 'time'
export type Muscle =
  | 'chest' | 'back' | 'shoulders' | 'biceps' | 'triceps' | 'quads' | 'hams'
  | 'glutes' | 'calves' | 'abs' | 'forearms' | 'fullbody'
export type Place = 'gym' | 'home'
export type Goal = 'dunk' | 'mass'

export interface Equipment {
  id: string
  ru: string
  en: string
  place: Place
  /** основной тип нагрузки на этом оборудовании */
  load: LoadType
  /** поля настроек, которые запоминаются (сиденье, упор...) */
  settings: string[]
  /** вес грифа/каретки для per_side, кг */
  base?: number
  /** подпись единицы: «кг в каждой гантели» и т.п. */
  note?: string
}

export interface Exercise {
  id: string
  ru: string
  en: string
  equipment: string
  muscles: Muscle[]
  sets: number
  repMin: number
  repMax: number
  /** для time-упражнений повторы = секунды */
  unit?: 'reps' | 'sec'
  rest: number // сек
  goals: Goal[]
  /** замены, если оборудования нет */
  alt?: string[]
  /** как выполнять, одна строка */
  cue?: string
  /** переопределение типа нагрузки (например подтягивания с гравитроном) */
  load?: LoadType
  /** шаг прогрессии: per_side кг/сторону, total кг, stack отметки, bodyweight кг */
  step?: number
  explosive?: boolean
}

export type Load =
  | { kind: 'per_side'; perSide: number; base: number }
  | { kind: 'total'; kg: number }
  | { kind: 'stack'; mark: number }
  | { kind: 'band'; level: number }
  | { kind: 'bodyweight'; added: number }
  | { kind: 'time' }

export interface SetLog {
  id?: number
  sessionId: string
  exerciseId: string
  setIndex: number
  load: Load
  reps: number
  doneAt: number
  durationMs: number
  warmup?: boolean
}

export interface PlannedExercise {
  exerciseId: string
  /** фактически используемое упражнение после замены */
  substitutedFrom?: string
  sets: number
  repMin: number
  repMax: number
  rest: number
  target: Load | null
  targetReps: number
  explain: string
  calibration: boolean
}

export type SessionStatus = 'in_progress' | 'completed'

export interface Session {
  id: string
  templateId: string
  title: string
  startedAt: number
  endedAt?: number
  status: SessionStatus
  plan: PlannedExercise[]
  exIndex: number
  /** момент окончания отдыха — для восстановления таймера */
  restEndsAt?: number
  restTotal?: number
  phaseId: string
}

export interface TemplateExercise { id: string; sets?: number; repMin?: number; repMax?: number }
export interface Template {
  id: string
  title: string
  place: Place
  optional?: boolean
  focus: string
  warmup: string[]
  exercises: TemplateExercise[]
}
export interface Phase {
  id: string
  title: string
  from: string // YYYY-MM-DD
  to?: string
  goal: string
  note: string
  templates: Template[]
}
