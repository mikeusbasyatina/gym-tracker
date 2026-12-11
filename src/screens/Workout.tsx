import { useEffect, useMemo, useRef, useState } from 'react'
import type { Load, Session, SetLog } from '../types'
import { EXERCISE_BY_ID } from '../data/exercises'
import { EQUIPMENT_BY_ID } from '../data/equipment'
import { findTemplate } from '../data/program'
import { CUES } from '../data/cues'
import { getPhoto, savePhoto } from '../lib/photo'
import { kvGet, kvSet, lastHistory, setsOfSession } from '../lib/db'
import { avgSetSeconds, logSet, patchSession, removeSet } from '../lib/session'
import { remaining } from '../lib/progression'
import { defaultStep, emptyLoad, formatLoad, formatLoadShort, loadTypeOf, totalKg, unitOf, withValue } from '../lib/load'

const mmss = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, Math.ceil(s) % 60)).padStart(2, '0')}`
const num = (v: string) => { const n = parseFloat(v.replace(',', '.')); return Number.isFinite(n) ? n : 0 }

function beep() {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const c = new AC(); const o = c.createOscillator(); const g = c.createGain()
    o.connect(g); g.connect(c.destination); g.gain.value = 0.2; o.frequency.value = 880
    o.start(); o.stop(c.currentTime + 0.25)
  } catch { /* звук необязателен */ }
  navigator.vibrate?.([200, 100, 200])
}

function Stepper(p: { label: string; value: number; step: number; onChange: (v: number) => void; min?: number }) {
  const [txt, setTxt] = useState(String(p.value).replace('.', ','))
  useEffect(() => setTxt(String(p.value).replace('.', ',')), [p.value])
  const set = (v: number) => p.onChange(Math.round(Math.max(p.min ?? -999, v) * 100) / 100)
  return (
    <div>
      <div className="lab">{p.label}</div>
      <div className="step sm">
        <button onClick={() => set(p.value - p.step)} aria-label="минус">−</button>
        <input inputMode="decimal" value={txt} onChange={e => setTxt(e.target.value)} onBlur={() => set(num(txt))} />
        <button onClick={() => set(p.value + p.step)} aria-label="плюс">+</button>
      </div>
    </div>
  )
}

export function Workout({ session, onChange, onFinish, onExit }: {
  session: Session; onChange: (s: Session) => void; onFinish: (s: Session) => void; onExit: () => void
}) {
  const [sets, setSets] = useState<SetLog[]>([])
  const [loaded, setLoaded] = useState(false)
  const [history, setHistory] = useState<Record<string, SetLog[]>>({})
  const [now, setNow] = useState(Date.now())
  const [warm, setWarm] = useState<boolean[]>([])
  const [eqSet, setEqSet] = useState<Record<string, string>>({})
  const [photo, setPhoto] = useState<string | undefined>()
  const tpl = findTemplate(session.templateId)?.template
  const idx = session.exIndex
  const planned = idx >= 0 ? session.plan[idx] : undefined
  const ex = planned ? EXERCISE_BY_ID[planned.exerciseId] : undefined
  const eq = ex ? EQUIPMENT_BY_ID[ex.equipment] : undefined
  const kind = ex ? loadTypeOf(ex) : 'total'
  const [load, setLoad] = useState<Load>({ kind: 'time' })
  const [reps, setReps] = useState(0)
  const setStart = useRef(Date.now())
  const sess = useRef(session); sess.current = session

  useEffect(() => { setsOfSession(session.id).then(r => { setSets(r); setLoaded(true) }); lastHistory().then(setHistory) }, [session.id])
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t) }, [])

  // подставляем значения при смене упражнения
  useEffect(() => {
    if (!ex || !planned || !loaded) return
    const mine = sets.filter(s => s.exerciseId === ex.id)
    const lastMine = mine[mine.length - 1]
    setLoad(lastMine?.load ?? planned.target ?? emptyLoad(ex, eq))
    setReps(lastMine?.reps ?? planned.targetReps)
    setStart.current = Date.now()
    if (eq) kvGet<Record<string, string>>('eqset:' + eq.id).then(v => setEqSet(v ?? {}))
    setPhoto(undefined)
    if (eq) getPhoto(eq.id).then(setPhoto)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, ex?.id, loaded])

  const restLeft = session.restEndsAt ? (session.restEndsAt - now) / 1000 : 0
  const resting = restLeft > 0
  const beeped = useRef<number | null>(null)
  useEffect(() => {
    if (session.restEndsAt && restLeft <= 0 && beeped.current !== session.restEndsAt) {
      beeped.current = session.restEndsAt
      if (Date.now() - session.restEndsAt < 5000) beep()
      setStart.current = Date.now()
    }
  }, [restLeft, session.restEndsAt])

  const doneHere = ex ? sets.filter(s => s.exerciseId === ex.id) : []
  const last = ex ? history[ex.id] : undefined
  const avg = useMemo(() => avgSetSeconds(sets), [sets])
  const rem = remaining(session.plan, Math.max(0, idx), doneHere.length, avg)
  const totalSets = session.plan.reduce((a, p) => a + p.sets, 0)
  const doneTotal = sets.filter(s => !s.warmup).length
  const finishAt = new Date(now + rem.seconds * 1000)

  const go = async (i: number) => onChange(await patchSession(sess.current, { exIndex: i, restEndsAt: undefined }))

  async function done() {
    if (!ex || !planned) return
    const { session: ns, log } = await logSet(sess.current, ex.id, doneHere.length, load, reps, Date.now() - setStart.current)
    setSets(prev => [...prev, log]); onChange(ns)
  }
  async function del(s: SetLog) { if (s.id != null) { await removeSet(s.id); setSets(prev => prev.filter(x => x.id !== s.id)) } }
  async function skipRest() { onChange(await patchSession(sess.current, { restEndsAt: undefined })); setStart.current = Date.now() }
  async function addRest() { onChange(await patchSession(sess.current, { restEndsAt: Math.max(Date.now(), sess.current.restEndsAt ?? 0) + 30000 })) }
  async function saveEq(k: string, v: string) { if (!eq) return; const n = { ...eqSet, [k]: v }; setEqSet(n); await kvSet('eqset:' + eq.id, n) }

  // ---- разминка ----
  if (idx === -1) {
    const w = tpl?.warmup ?? []
    return (
      <>
        <h1>{session.title}</h1>
        <div className="card"><h3>Разминка</h3>
          {w.map((t, i) => (
            <label className="chk" key={i}><input type="checkbox" checked={!!warm[i]} onChange={e => setWarm(x => { const c = [...x]; c[i] = e.target.checked; return c })} /><span>{t}</span></label>
          ))}
        </div>
        <button className="pri big" onClick={() => go(0)}>К упражнениям</button>
        <div style={{ height: 10 }} />
        <button className="ghost" onClick={onExit}>Свернуть (тренировка сохранена)</button>
      </>
    )
  }

  // ---- конец списка ----
  if (!ex || !planned) {
    return (
      <>
        <h1>Все упражнения пройдены</h1>
        <div className="card">Подходов выполнено: {doneTotal} из {totalSets}.</div>
        <button className="pri big" onClick={() => onFinish(session)}>Сохранить и завершить</button>
        <div style={{ height: 10 }} />
        <button onClick={() => go(session.plan.length - 1)}>← Назад к последнему</button>
      </>
    )
  }

  const unit = unitOf(ex) === 'sec' ? 'сек' : 'повторы'
  const step = defaultStep(ex, kind)
  const setDone = doneHere.length >= planned.sets
  const tk = totalKg(load)

  return (
    <>
      <div className="row sp"><span className="mut">Упражнение {idx + 1} из {session.plan.length}</span><button className="ghost" onClick={onExit}>Свернуть</button></div>
      <label className="photo">
        {photo ? <img src={photo} alt={eq?.ru} /> : <span>📷 Добавить фото тренажёра из твоего зала</span>}
        <input type="file" accept="image/*" hidden onChange={async e => { const f = e.target.files?.[0]; if (f && eq) setPhoto(await savePhoto(eq.id, f)) }} />
      </label>
      <h1 style={{ marginTop: 10 }}>{ex.ru}</h1>
      <div className="mut">{eq?.ru}{planned.substitutedFrom && <span className="chip warn">замена</span>}</div>
      {(CUES[ex.id] ?? ex.cue) && <div className="cue">{CUES[ex.id] ?? ex.cue}</div>}

      {resting && (
        <div className="card acc">
          <div className="mut">Отдых</div>
          <div className="rest">{mmss(restLeft)}</div>
          <div className="bar"><i style={{ width: `${Math.max(0, Math.min(100, 100 - (restLeft / (session.restTotal ?? 60)) * 100))}%` }} /></div>
          <div className="row" style={{ marginTop: 10 }}><button className="grow" onClick={addRest}>+30 с</button><button className="grow pri" onClick={skipRest}>Пропустить</button></div>
        </div>
      )}

      <div className="card">
        <div className="row sp"><b>Цель: {planned.sets} × {planned.repMin}–{planned.repMax}{unitOf(ex) === 'sec' ? ' с' : ''}</b><span className="chip">отдых {planned.rest} с</span></div>
        <div style={{ marginTop: 6 }}>{planned.target ? <b>Сегодня: {formatLoad(planned.target)} × {planned.targetReps}</b> : <b>Подбор веса</b>}</div>
        <div className="mut" style={{ marginTop: 4 }}>{planned.explain}</div>
        <div className="mut" style={{ marginTop: 8 }}>
          Прошлый раз: {last?.length ? <>{last.map(s => `${formatLoadShort(s.load)}×${s.reps}`).join(' · ')} <span className="tiny">({new Date(last[0].doneAt).toLocaleDateString('ru')})</span></> : 'нет данных'}
        </div>
      </div>

      {eq && eq.settings.length > 0 && (
        <details className="card"><summary>Настройки тренажёра</summary>
          {eq.settings.map(k => (
            <div key={k}><div className="lab">{k}</div>
              <input className="txt" defaultValue={eqSet[k] ?? ''} key={eq.id + k + (eqSet[k] ?? '')} onBlur={e => saveEq(k, e.target.value)} placeholder="например, 4" />
            </div>
          ))}
        </details>
      )}

      <div className="card">
        <b>Подход {Math.min(doneHere.length + 1, planned.sets)} из {planned.sets}{setDone && ' · план выполнен'}</b>
        <div className="two">
          {kind === 'per_side' && load.kind === 'per_side' && <Stepper label="На сторону, кг" value={load.perSide} step={step} min={0} onChange={v => setLoad(withValue(load, v))} />}
          {kind === 'total' && load.kind === 'total' && <Stepper label={eq?.note ? `Вес, кг (${eq.note.replace('кг ', '')})` : 'Вес, кг'} value={load.kg} step={step} min={0} onChange={v => setLoad(withValue(load, v))} />}
          {kind === 'stack' && load.kind === 'stack' && <Stepper label="Отметка стека" value={load.mark} step={1} min={1} onChange={v => setLoad(withValue(load, v))} />}
          {kind === 'band' && load.kind === 'band' && <Stepper label="Резинка, уровень" value={load.level} step={1} min={1} onChange={v => setLoad(withValue(load, v))} />}
          {kind === 'bodyweight' && load.kind === 'bodyweight' && <Stepper label="Доп. вес (− помощь)" value={load.added} step={step} onChange={v => setLoad(withValue(load, v))} />}
          <Stepper label={unit === 'сек' ? 'Секунды' : 'Повторы'} value={reps} step={unit === 'сек' ? 5 : 1} min={0} onChange={setReps} />
        </div>
        {kind === 'per_side' && load.kind === 'per_side' && <div className="mut">Всего: <b>{tk} кг</b> {load.base > 0 ? `(гриф ${load.base} + 2×${load.perSide})` : '(без веса каретки)'}</div>}
        <button className="pri big" style={{ marginTop: 10 }} onClick={done} disabled={reps <= 0}>Готово — записать подход</button>
      </div>

      {doneHere.length > 0 && <div className="card"><h3>Выполнено</h3>
        {doneHere.map((s, i) => (
          <div className="set" key={s.id}><span>{i + 1}. {formatLoad(s.load)} × {s.reps}{unitOf(ex) === 'sec' ? ' с' : ''}</span><button className="ghost dng" style={{ minHeight: 32, padding: '2px 10px' }} onClick={() => del(s)}>×</button></div>
        ))}
      </div>}

      <div className="row">
        <button className="grow" onClick={() => go(idx - 1)}>←</button>
        <button className="grow" onClick={() => go(idx + 1)}>{setDone ? 'Дальше →' : 'Пропустить →'}</button>
      </div>

      <div className="fixed"><div>
        <div className="row sp"><b>Осталось: {rem.sets} подх. · ≈ {Math.max(1, Math.round(rem.seconds / 60))} мин</b><span className="mut">финиш ≈ {finishAt.toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' })}</span></div>
        <div className="bar" style={{ marginTop: 6 }}><i style={{ width: `${totalSets ? (doneTotal / totalSets) * 100 : 0}%` }} /></div>
        <div className="tiny">Сделано {doneTotal} из {totalSets} · темп: подход ≈ {Math.round(avg)} с</div>
      </div></div>
    </>
  )
}
