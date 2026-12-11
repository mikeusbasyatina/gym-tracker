import { useEffect, useState } from 'react'
import { EQUIPMENT } from '../data/equipment'
import { EXERCISES } from '../data/exercises'
import { exportAll, importAll, kvGet, kvSet } from '../lib/db'
import { OWNED_KEY } from '../lib/session'
import { ALWAYS_OWNED } from '../lib/progression'
import { loadTypeOf } from '../lib/load'

const LT: Record<string, string> = {
  per_side: 'кг на сторону', total: 'суммарный вес', stack: 'отметка стека', band: 'резинка', bodyweight: 'свой вес ±', time: 'время'
}

export function Catalog({ onBack }: { onBack: () => void }) {
  const [owned, setOwned] = useState<Set<string> | null>(null)
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const [tab, setTab] = useState<'gym' | 'home'>('gym')
  useEffect(() => { kvGet<string[]>(OWNED_KEY).then(v => setOwned(v ? new Set(v) : new Set(EQUIPMENT.map(e => e.id)))) }, [])
  if (!owned) return null
  const toggle = async (id: string) => {
    const n = new Set(owned); n.has(id) ? n.delete(id) : n.add(id); setOwned(n); await kvSet(OWNED_KEY, [...n])
  }
  const list = EQUIPMENT.filter(e => e.place === tab && (e.ru + e.en).toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      <button className="ghost" onClick={onBack}>← Назад</button>
      <h1>Оборудование и упражнения</h1>
      <div className="mut">Отметь то, что есть в твоём зале. План сам заменит упражнения, для которых нет оборудования. База: {EQUIPMENT.length} позиций, {EXERCISES.length} упражнений.</div>
      <div className="tabs"><button className={tab === 'gym' ? 'on' : ''} onClick={() => setTab('gym')}>Зал</button><button className={tab === 'home' ? 'on' : ''} onClick={() => setTab('home')}>Дом</button></div>
      <input className="txt" placeholder="Поиск" value={q} onChange={e => setQ(e.target.value)} />
      {list.map(e => {
        const exs = EXERCISES.filter(x => x.equipment === e.id)
        return (
          <div className="card" key={e.id}>
            <div className="row sp">
              <label className="row grow" style={{ gap: 10 }}>
                <input type="checkbox" style={{ width: 22, height: 22 }} checked={ALWAYS_OWNED.has(e.id) || owned.has(e.id)} disabled={ALWAYS_OWNED.has(e.id)} onChange={() => toggle(e.id)} />
                <div><b>{e.ru}</b><div className="tiny">{e.en} · {LT[e.load]}{e.base ? ` · гриф/база ${e.base} кг` : ''}</div></div>
              </label>
              <button className="ghost" onClick={() => setOpen(open === e.id ? null : e.id)}>{exs.length}</button>
            </div>
            {open === e.id && <div style={{ marginTop: 8 }}>
              {e.settings.length > 0 && <div className="tiny">Настройки: {e.settings.join(', ')}</div>}
              {exs.map(x => <div className="set" key={x.id}><span>{x.ru}<div className="tiny">{LT[loadTypeOf(x)]}</div></span><span className="mut">{x.sets}×{x.repMin}–{x.repMax}{x.unit === 'sec' ? ' с' : ''} · {x.rest} с</span></div>)}
              {exs.length === 0 && <div className="tiny">Упражнений пока нет</div>}
            </div>}
          </div>
        )
      })}
    </>
  )
}

export function Settings({ onBack }: { onBack: () => void }) {
  const [msg, setMsg] = useState('')
  const doExport = async () => {
    const blob = new Blob([await exportAll()], { type: 'application/json' })
    const file = new File([blob], `gym-backup-${new Date().toISOString().slice(0, 10)}.json`, { type: 'application/json' })
    try {
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); setMsg('Копия отправлена'); return }
    } catch { /* пользователь закрыл меню */ }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click()
    setMsg('Файл сохранён')
  }
  const doImport = async (f?: File) => {
    if (!f) return
    try { await importAll(await f.text()); setMsg('Импортировано. Перезапусти приложение.') } catch (e) { setMsg('Ошибка: ' + (e as Error).message) }
  }
  return (
    <>
      <button className="ghost" onClick={onBack}>← Назад</button>
      <h1>Копия данных</h1>
      <div className="card"><div className="mut">Данные живут только в этом телефоне. Делай копию раз в неделю: если Safari очистит хранилище, ты ничего не потеряешь.</div>
        <div style={{ height: 10 }} /><button className="pri big" onClick={doExport}>Экспорт JSON</button>
        <div className="lab" style={{ marginTop: 14 }}>Импорт (заменит текущие данные)</div>
        <input type="file" accept="application/json" onChange={e => doImport(e.target.files?.[0])} />
        {msg && <div style={{ marginTop: 10 }}>{msg}</div>}
      </div>
    </>
  )
}
