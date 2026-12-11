import { describe, expect, it } from 'vitest'
import { EQUIPMENT, EQUIPMENT_BY_ID } from './equipment'
import { EXERCISES, EXERCISE_BY_ID } from './exercises'
import { PHASES, phaseFor } from './program'
import { CUES } from './cues'

describe('каталог', () => {
  it('id уникальны', () => {
    expect(new Set(EQUIPMENT.map(e => e.id)).size).toBe(EQUIPMENT.length)
    expect(new Set(EXERCISES.map(e => e.id)).size).toBe(EXERCISES.length)
  })
  it('ссылки на оборудование и замены существуют', () => {
    for (const x of EXERCISES) {
      expect(EQUIPMENT_BY_ID[x.equipment], `${x.id} -> ${x.equipment}`).toBeTruthy()
      for (const a of x.alt ?? []) expect(EXERCISE_BY_ID[a], `${x.id} alt ${a}`).toBeTruthy()
      expect(x.repMin).toBeLessThanOrEqual(x.repMax)
    }
  })
  it('в каждой программе существуют упражнения', () => {
    for (const p of PHASES) for (const t of p.templates) for (const e of t.exercises) expect(EXERCISE_BY_ID[e.id], `${t.id}:${e.id}`).toBeTruthy()
  })
  it('у каждого упражнения есть краткое описание', () => {
    for (const x of EXERCISES) expect(CUES[x.id] ?? x.cue, x.id).toBeTruthy()
  })
  it('фазы переключаются по дате', () => {
    expect(phaseFor('2026-12-11').id).toBe('tournament')
    expect(phaseFor('2026-12-24').id).toBe('tournament')
    expect(phaseFor('2026-12-25').id).toBe('mass')
  })
  it('есть все 4 группы верха в массонаборной программе', () => {
    const m = new Set<string>()
    for (const t of PHASES[1].templates) for (const e of t.exercises) EXERCISE_BY_ID[e.id].muscles.forEach(x => m.add(x))
    for (const g of ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'quads', 'hams', 'abs']) expect(m.has(g)).toBe(true)
  })
})
