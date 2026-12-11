import { useCallback, useEffect, useState } from 'react'
import type { PlannedExercise, Session, SetLog } from './types'
import { PHASES, TOURNAMENT_DATE, daysUntil, findTemplate, isoDate, phaseFor } from './data/program'
import { EXERCISE_BY_ID } from './data/exercises'
import { EQUIPMENT_BY_ID } from './data/equipment'
import { getActiveSession, listSessions, setsOfSession } from './lib/db'
import { buildPlan, finishSession, startSession, summary } from './lib/session'
import { isTaper, plannedMinutes, targetFor } from './lib/progression'
import { formatLoad, formatLoadShort, unitOf } from './lib/load'
import { Workout } from './screens/Workout'
import { Catalog, Settings } from './screens/Catalog'

type View =
  | { n: 'home' } | { n: 'plan'; tpl: string } | { n: 'workout' } | { n: 'summary'; id: string }
  | { n: 'catalog' } | { n: 'history' } | { n: 'settings' }

export function App() {
  const [view, setView] = useState<View>({ n: 'home' })
  const [active, setActive] = useState<Session | undefined>()
  const [ready, setReady] = useState(false)

  useEffect(() => { getActiveSession().then(s => { setActive(s); setReady(true) }) }, [])
  if (!ready) return null

  const home = () => setView({ n: 'home' })
  if (view.n === 'plan') return <Plan tplId={view.tpl} onBack={home} onStart={async s => { setActive(s); setView({ n: 'workout' }) }} />
  if (view.n === 'workout' && active) return (
    <Workout session={active} onChange={setActive} onExit={home}
      onFinish={async s => { const d = await finishSession(s); setActive(undefined); setView({ n: 'summary', id: d.id }) }} />
  )
  if (view.n === 'summary') return <Summary id={view.id} onBack={home} />
  if (view.n === 'catalog') return <Catalog onBack={home} />
  if (view.n === 'history') return <History onBack={home} />
  if (view.n === 'settings') return <Settings onBack={home} />
  return <Home active={active} onOpen={setView} />
}

function Home({ active, onOpen }: { active?: Session; onOpen: (v: View) => void }) {
  const today = isoDate()
  const phase = phaseFor(today)
  const d = daysUntil(TOURNAMENT_DATE, today)
  const [mins, setMins] = useState<Record<string, number>>({})
  useEffect(() => {
    (async () => {
      const out: Record<string, number> = {}
      for (const t of phase.templates) { const { plan } = await buildPlan(t, phase, today); out[t.id] = plannedMinutes(plan) }
      setMins(out)
    })()
  }, [phase, today])
  const gym = phase.templates.filter(t => t.place === 'gym')
  const home = phase.templates.filter(t => t.place === 'home')
  return (
    <>
      <h1>Сегодня</h1>
      {active && (
        <div className="card warn">
          <b>Незавершённая тренировка</b>
          <div className="mut">{active.title} · начата {new Date(active.startedAt).toLocaleString('ru', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>
          <div style={{ height: 8 }} /><button className="pri big" onClick={() => onOpen({ n: 'workout' })}>Продолжить</button>
        </div>
      )}
      <div className="card acc">
        <b>{phase.title}</b>
        <div className="mut">{phase.goal}</div>
        {d >= 0 && phase.id === 'tournament' && <div style={{ marginTop: 6 }}>До турнира: <b>{d} дн.</b>{isTaper(phase, today) && <span className="chip warn">разгрузка ног</span>}</div>}
        <div className="tiny" style={{ marginTop: 6 }}>{phase.note}</div>
      </div>
      <h2>Зал (3 обязательные + 1 по желанию)</h2>
      {gym.map(t => (
        <div className="card" key={t.id} onClick={() => onOpen({ n: 'plan', tpl: t.id })}>
          <div className="row sp"><b>{t.title}</b><span className="mut">~{mins[t.id] ?? '…'} мин</span></div>
          <div className="mut">{t.focus}</div>
          {t.optional && <span className="chip">по желанию</span>}
        </div>
      ))}
      <h2>Дом (когда захочешь)</h2>
      {home.map(t => (
        <div className="card" key={t.id} onClick={() => onOpen({ n: 'plan', tpl: t.id })}>
          <div className="row sp"><b>{t.title}</b><span className="mut">~{mins[t.id] ?? '…'} мин</span></div>
          <div className="mut">{t.focus}</div>
        </div>
      ))}
      <div className="row" style={{ marginTop: 14 }}>
        <button className="grow" onClick={() => onOpen({ n: 'history' })}>История</button>
        <button className="grow" onClick={() => onOpen({ n: 'catalog' })}>Оборудование</button>
        <button className="grow" onClick={() => onOpen({ n: 'settings' })}>Копия</button>
      </div>
      <div className="tiny" style={{ marginTop: 14 }}>Фаз в программе: {PHASES.map(p => `${p.title} (с ${p.from})`).join('; ')}</div>
    </>
  )
}

function Plan({ tplId, onBack, onStart }: { tplId: string; onBack: () => void; onStart: (s: Session) => void }) {
  const found = findTemplate(tplId)
  const today = isoDate()
  const [plan, setPlan] = useState<PlannedExercise[] | null>(null)
  useEffect(() => { if (found) buildPlan(found.template, found.phase, today).then(r => setPlan(r.plan)) }, [tplId])
  if (!found) return null
  const { template, phase } = found
  return (
    <>
      <button className="ghost" onClick={onBack}>← Назад</button>
      <h1>{template.title}</h1>
      <div className="mut">{template.focus}{plan && <> · ≈ {plannedMinutes(plan)} мин · {plan.reduce((a, p) => a + p.sets, 0)} подходов</>}</div>
      <div className="card"><h3>Разминка (~6 мин)</h3><ul>{template.warmup.map((w, i) => <li key={i}>{w}</li>)}</ul></div>
      {plan?.map((p, i) => {
        const ex = EXERCISE_BY_ID[p.exerciseId]
        return (
          <div className="card" key={i}>
            <b>{i + 1}. {ex.ru}</b>
            <div className="mut">{EQUIPMENT_BY_ID[ex.equipment]?.ru}{p.substitutedFrom && <span className="chip warn">замена</span>}</div>
            <div style={{ marginTop: 4 }}>{p.sets} × {p.repMin}–{p.repMax}{ex.unit === 'sec' ? ' с' : ''} · отдых {p.rest} с</div>
            <div className="mut">{p.target ? `Цель: ${formatLoad(p.target)} × ${p.targetReps}` : 'Вес подберём в зале'}</div>
            <div className="tiny">{p.explain}</div>
          </div>
        )
      })}
      <div className="fixed"><div><button className="pri big" disabled={!plan} onClick={async () => onStart(await startSession(template, phase, today))}>Начать тренировку</button></div></div>
    </>
  )
}

function Summary({ id, onBack }: { id: string; onBack: () => void }) {
  const [data, setData] = useState<{ s: Session; sets: SetLog[]; volume: number; minutes: number } | null>(null)
  useEffect(() => {
    (async () => {
      const all = await listSessions(); const s = all.find(x => x.id === id)!
      const r = await summary(s); setData({ s, ...r })
    })()
  }, [id])
  if (!data) return null
  const groups = data.s.plan.map(p => ({ p, ex: EXERCISE_BY_ID[p.exerciseId], sets: data.sets.filter(x => x.exerciseId === p.exerciseId) })).filter(g => g.sets.length)
  return (
    <>
      <h1>Тренировка сохранена</h1>
      <div className="card acc"><b>{data.s.title}</b><div className="mut">{data.minutes} мин · {data.sets.length} подходов · объём {Math.round(data.volume)} кг</div></div>
      {groups.map(({ p, ex, sets }) => {
        const next = targetFor(ex, p.sets, p.repMin, p.repMax, sets)
        return (
          <div className="card" key={ex.id}>
            <b>{ex.ru}</b>
            <div className="mut">{sets.map(s => `${formatLoadShort(s.load)}×${s.reps}`).join(' · ')}</div>
            <div style={{ marginTop: 6 }}>Следующий раз: {next.target ? `${formatLoad(next.target)} × ${next.reps}` : `${next.reps}+ ${unitOf(ex) === 'sec' ? 'с' : 'повт.'}`}</div>
            <div className="tiny">{next.explain}</div>
          </div>
        )
      })}
      <button className="pri big" onClick={onBack}>На главный экран</button>
    </>
  )
}

function History({ onBack }: { onBack: () => void }) {
  const [list, setList] = useState<Session[]>([])
  const [open, setOpen] = useState<string | null>(null)
  const [sets, setSets] = useState<SetLog[]>([])
  const load = useCallback(async () => setList(await listSessions()), [])
  useEffect(() => { load() }, [load])
  const toggle = async (id: string) => { if (open === id) return setOpen(null); setOpen(id); setSets(await setsOfSession(id)) }
  return (
    <>
      <button className="ghost" onClick={onBack}>← Назад</button>
      <h1>История</h1>
      {list.length === 0 && <div className="mut">Пока пусто.</div>}
      {list.map(s => (
        <div className="card" key={s.id} onClick={() => toggle(s.id)}>
          <div className="row sp"><b>{s.title}</b><span className="mut">{new Date(s.startedAt).toLocaleDateString('ru')}</span></div>
          <div className="tiny">{s.status === 'completed' ? 'завершена' : 'не завершена'}</div>
          {open === s.id && s.plan.map(p => {
            const ss = sets.filter(x => x.exerciseId === p.exerciseId)
            return ss.length ? <div key={p.exerciseId} style={{ marginTop: 8 }}><b>{EXERCISE_BY_ID[p.exerciseId].ru}</b><div className="mut">{ss.map(x => `${formatLoadShort(x.load)}×${x.reps}`).join(' · ')}</div></div> : null
          })}
        </div>
      ))}
    </>
  )
}
