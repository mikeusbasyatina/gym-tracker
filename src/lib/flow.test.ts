import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { IDBFactory } from 'fake-indexeddb'
import { resetDbForTests, getActiveSession, lastHistory, setsOfSession, exportAll, importAll } from './db'
import { buildPlan, finishSession, logSet, startSession } from './session'
import { findTemplate } from '../data/program'
import { targetFor, remaining, isTaper } from './progression'
import { EXERCISE_BY_ID } from '../data/exercises'
import { formatLoad, totalKg } from './load'
import type { SetLog } from '../types'
import { PHASES } from '../data/program'

beforeEach(() => { (globalThis as unknown as { indexedDB: IDBFactory }).indexedDB = new IDBFactory(); resetDbForTests() })

const mass = PHASES[1]
const tpl = mass.templates.find(t => t.id === 'm_a')!

describe('сквозной сценарий', () => {
  it('сессия восстанавливается, подходы сохраняются сразу, следующая цель объяснена', async () => {
    let s = await startSession(tpl, mass, '2026-12-28')
    expect(s.plan[0].calibration).toBe(true)
    // подход записан → «закрываем приложение» (сбрасываем соединение) → всё на месте
    const r = await logSet(s, 'bb_bench', 0, { kind: 'per_side', perSide: 20, base: 20 }, 7, 40000)
    s = r.session
    resetDbForTests()
    const restored = await getActiveSession()
    expect(restored?.id).toBe(s.id)
    expect(restored?.restEndsAt).toBeGreaterThan(Date.now())
    expect((await setsOfSession(s.id)).length).toBe(1)
    // завершаем и планируем следующее занятие
    for (let i = 1; i < 3; i++) await logSet(restored!, 'bb_bench', i, { kind: 'per_side', perSide: 20, base: 20 }, 7, 40000)
    await finishSession(restored!)
    expect(await getActiveSession()).toBeUndefined()
    const { plan } = await buildPlan(tpl, mass, '2026-12-31')
    const bench = plan[0]
    expect(bench.calibration).toBe(false)
    expect(bench.target).toEqual({ kind: 'per_side', perSide: 20, base: 20 })
    expect(bench.explain).toMatch(/Прошлый раз/)
    expect((await lastHistory()).bb_bench).toHaveLength(3)
  })
  it('экспорт → импорт сохраняет данные', async () => {
    const s = await startSession(tpl, mass, '2026-12-28')
    await logSet(s, 'lat_pd', 0, { kind: 'stack', mark: 7 }, 10, 30000)
    const json = await exportAll();
    (globalThis as unknown as { indexedDB: IDBFactory }).indexedDB = new IDBFactory(); resetDbForTests()
    await importAll(json)
    expect((await setsOfSession(s.id))[0].load).toEqual({ kind: 'stack', mark: 7 })
  })
})

describe('прогрессия', () => {
  const mk = (load: SetLog['load'], reps: number[]): SetLog[] => reps.map((r, i) => ({ sessionId: 'x', exerciseId: 'x', setIndex: i, load, reps: r, doneAt: 0, durationMs: 0 }))
  it('стек: все подходы на верху диапазона → +1 отметка', () => {
    const ex = EXERCISE_BY_ID.lat_pd
    const t = targetFor(ex, 3, ex.repMin, ex.repMax, mk({ kind: 'stack', mark: 7 }, [12, 12, 12]))
    expect(t.target).toEqual({ kind: 'stack', mark: 8 }); expect(t.reps).toBe(ex.repMin)
  })
  it('штанга: +2.5 кг на сторону, суммарный вес считается с грифом', () => {
    const ex = EXERCISE_BY_ID.bb_bench
    const t = targetFor(ex, 3, 5, 8, mk({ kind: 'per_side', perSide: 20, base: 20 }, [8, 8, 8]))
    expect(t.target).toEqual({ kind: 'per_side', perSide: 22.5, base: 20 })
    expect(totalKg(t.target!)).toBe(65)
    expect(formatLoad(t.target)).toContain('всего 65')
  })
  it('резинка: следующий уровень; не добрал → тот же вес', () => {
    const ex = EXERCISE_BY_ID.band_row
    expect(targetFor(ex, 3, 12, 20, mk({ kind: 'band', level: 2 }, [20, 20, 20])).target).toEqual({ kind: 'band', level: 3 })
    const t = targetFor(ex, 3, 12, 20, mk({ kind: 'band', level: 2 }, [14, 11, 10]))
    expect(t.target).toEqual({ kind: 'band', level: 2 }); expect(t.explain).toMatch(/ниже 12/)
  })
  it('осталось времени считается по оставшимся подходам', () => {
    const plan = [{ sets: 3, rest: 60 }, { sets: 2, rest: 90 }] as never
    const r = remaining(plan, 0, 1, 40)
    expect(r.sets).toBe(4); expect(r.seconds).toBe(2 * 100 + 2 * 130 + 60)
  })
  it('разгрузка ног за 3 дня до турнира', () => {
    expect(isTaper(PHASES[0], '2026-12-21')).toBe(true)
    expect(isTaper(PHASES[0], '2026-12-15')).toBe(false)
    expect(findTemplate('t_a')).toBeTruthy()
  })
})
