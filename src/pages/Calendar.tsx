import { useEffect, useMemo, useRef, useState } from 'react'
import { Download, Plus } from 'lucide-react'
import { addDays, addMonths, fmt, hm, monthDays, monthName, monthOf, short, toMin, weekDays, weekStart, type ISO } from '../lib/dates'
import { readIcs } from '../lib/ics'
import { uid, YEAR, type Color, type Plan, type PlanRepeat } from '../state/model'
import { billsBetween, columns, plansOn } from '../state/rules'
import { go, remove, toast, update, useApp, useData, useToday } from '../state/store'
import { Head, Modal, Seg, Stepper, Swatches } from '../components/ui'

const PX = 52
type Draft = Plan & { fresh?: boolean; k?: string }
const key = (p: Plan) => `${p.id}|${p.date}`
const REPEATS: [PlanRepeat | '', string][] = [['', 'Doesn’t repeat'], ['daily', 'Every day'], ['weekdays', 'Monday to Friday'], ['weekly', 'Every week']]
function PlanForm({ start, onClose }: { start: Draft; onClose: () => void }) {
  // `start` is the day that was tapped; `base` is the repeating plan behind it.
  const base = useData().plans.find(x => x.id === start.id), series = !start.fresh && !!base?.repeat, [scope, setScope] = useState<'Every time' | 'Only this day'>('Every time'), all = series && scope === 'Every time'
  const [p, set] = useState<Draft>(series ? { ...start, date: base!.date } : start), [err, setErr] = useState(''), timed = p.start !== undefined
  return <Modal title={start.fresh ? 'New plan' : 'Edit plan'} onClose={onClose}><form className="stack" style={{ gap: 14 }} onSubmit={e => {
    e.preventDefault()
    if (!p.title.trim()) return setErr('Give the plan a name.')
    if (timed && p.end! <= p.start!) return setErr('The end time needs to be after the start.')
    if (p.repeat && p.until && p.until < p.date) return setErr('The last day needs to be after the first.')
    const { fresh, k, ...plan } = { ...p, title: p.title.trim() }
    if (series && !all) {
      const { repeat, until, skip, uid: _u, ...one } = plan
      update(d => { const b = d.plans.find(x => x.id === start.id)!; (b.skip ??= []).push(start.date); d.plans.push({ ...one, id: uid() }) }); onClose(); return
    }
    update(d => { const i = d.plans.findIndex(x => x.id === plan.id); if (i < 0) d.plans.push(plan); else d.plans[i] = plan }); onClose()
  }}>
    {series && <div className="lab">Change<Seg label="Change" options={['Every time', 'Only this day'] as const} value={scope} onChange={v => { setScope(v); set({ ...p, date: v === 'Every time' ? base!.date : start.date }) }} /></div>}
    <label className="lab">Plan<input className="field" autoFocus value={p.title} maxLength={80} onChange={e => set({ ...p, title: e.target.value })} /></label>
    <div className="two"><label className="lab">{p.repeat && (all || !series) ? 'Starts on' : 'Day'}<input className="field" type="date" required value={p.date} onChange={e => e.target.value && set({ ...p, date: e.target.value })} /></label>
      <label className="lab">All day<select className="field" value={timed ? 'no' : 'yes'} onChange={e => set({ ...p, start: e.target.value === 'no' ? 540 : undefined, end: e.target.value === 'no' ? 600 : undefined })}><option value="no">No, set a time</option><option value="yes">Yes</option></select></label></div>
    {timed && <div className="two"><label className="lab">Starts<input className="field" type="time" required value={hm(p.start!)} onChange={e => { if (e.target.value) { const s = toMin(e.target.value); set({ ...p, start: s, end: Math.min(1439, s + Math.max(15, p.end! - p.start!)) }) } }} /></label><label className="lab">Ends<input className="field" type="time" required value={p.end === 1440 ? '23:59' : hm(p.end!)} onChange={e => e.target.value && set({ ...p, end: toMin(e.target.value) })} /></label></div>}
    {(all || !series) && <label className="lab">Repeats<select className="field" value={p.repeat ?? ''} onChange={e => set({ ...p, repeat: (e.target.value || undefined) as PlanRepeat | undefined })}>{REPEATS.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>}
    {(all || !series) && p.repeat && <label className="lab">Until (optional)<input className="field" type="date" min={p.date} value={p.until ?? ''} onChange={e => set({ ...p, until: e.target.value || undefined })} /></label>}
    <label className="lab">Note<textarea className="field" value={p.note ?? ''} onChange={e => set({ ...p, note: e.target.value || undefined })} /></label>
    <Swatches value={p.color} onChange={(color: Color) => set({ ...p, color })} />{err && <p role="alert" className="bad">{err}</p>}
    <div className="row">{!start.fresh && <button type="button" className="btn danger" onClick={() => { remove('Plan deleted', d => { if (series && !all) (d.plans.find(x => x.id === start.id)!.skip ??= []).push(start.date); else d.plans = d.plans.filter(x => x.id !== p.id) }); onClose() }}>{series ? (all ? 'Delete every time' : 'Delete this day') : 'Delete'}</button>}<span className="grow" /><button type="button" className="btn" onClick={onClose}>Cancel</button><button className="btn dark">Save plan</button></div>
  </form></Modal>
}
export function Calendar() {
  const data = useData(), today = useToday(), now = useApp(s => s.now), [at, setAt] = useState(today), [view, setView] = useState<'Week' | 'Month'>('Week'), [open, setOpen] = useState<Draft | null>(null)
  const [drag, setDrag] = useState<{ key: string; date: ISO; start: number; end: number } | null>(null), box = useRef<HTMLDivElement>(null)
  const days = weekDays(at), month = monthOf(at)
  const grid = useMemo(() => { const a = weekStart(`${month}-01`), last = monthDays(month).at(-1)!; const out: ISO[] = []; for (let d = a; d <= last || out.length % 7; d = addDays(d, 1)) out.push(d); return out }, [month])
  const range = view === 'Week' ? days : grid
  const extras = useMemo(() => {
    const m: Record<ISO, { id: string; text: string; color: Color; page: 'finances' | 'work' }[]> = {}
    for (const b of billsBetween(data, range[0], range.at(-1)!)) (m[b.day] ??= []).push({ id: b.bill.id + b.day, text: `${b.paid ? '✓ ' : ''}${b.bill.name} bill`, color: 'orange', page: 'finances' })
    for (const p of data.projects) if (p.deadline && p.status !== 'Done') (m[p.deadline] ??= []).push({ id: p.id, text: `${p.name} deadline`, color: 'lilac', page: 'work' })
    return m
  }, [data.bills, data.projects, range])
  useEffect(() => { box.current?.scrollTo(0, 7 * PX - 6) }, [view])
  const fresh = (date: ISO, start?: number): Draft => ({ id: uid(), title: '', date, start, end: start === undefined ? undefined : Math.min(1440, start + 60), color: 'blue', fresh: true })
  const down = (e: React.PointerEvent<HTMLButtonElement>, p: Plan, resize: boolean) => {
    if (e.button) return
    e.preventDefault(); e.stopPropagation()
    const el = e.currentTarget.closest('button')!, cols = [...box.current!.querySelectorAll<HTMLElement>('.slot')], x0 = e.clientX, y0 = e.clientY, s0 = box.current!.scrollTop
    el.setPointerCapture(e.pointerId)
    let cur: typeof drag = null
    const mv = (ev: PointerEvent) => {
      if (!cur && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 5) return
      const by = Math.round(((ev.clientY - y0 + box.current!.scrollTop - s0) / PX) * 4) * 15, len = p.end! - p.start!
      const col = cols.findIndex(c => { const r = c.getBoundingClientRect(); return ev.clientX >= r.left && ev.clientX < r.right }), start = resize ? p.start! : Math.max(0, Math.min(1440 - len, p.start! + by))
      cur = { key: key(p), date: resize || col < 0 ? cur?.date ?? p.date : days[col], start, end: resize ? Math.max(start + 15, Math.min(1440, p.end! + by)) : start + len }
      setDrag(cur)
    }
    const up = (ev: PointerEvent) => {
      el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); setDrag(null)
      if (cur && ev.type === 'pointerup') { const c = cur; update(d => {
        const b = d.plans.find(x => x.id === p.id)!, to = { date: c.date, start: c.start, end: c.end }
        if (!b.repeat) { Object.assign(b, to); return }
        // Dragging a repeating plan moves that one day.
        const { repeat, until, skip, uid: _u, ...one } = b
        d.plans.push({ ...one, ...to, id: uid() }); (b.skip ??= []).push(p.date)
      })
        if (p.repeat) toast('Moved just this day. Tap the plan to change every day.')
       } else if (!cur && ev.type === 'pointerup') setOpen(p)
    }
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up)
  }
  const load = async () => {
    try {
      const text = await window.planner.openIcs()
      if (!text) return
      const have = new Set(data.plans.map(p => p.uid)), list = readIcs(text, `${YEAR - 1}-12-28`, `${YEAR + 1}-01-03`).filter(x => !have.has(x.uid))
      update(d => { for (const x of list) d.plans.push({ color: 'teal', ...x, id: uid() }) })
      toast(list.length ? `${list.length} plans imported` : 'No new plans for 2027 in that file.')
    } catch { toast('That calendar file couldn’t be read. Export it again as .ics and retry.') }
  }
  // The month view leaves out plans that happen every day, so the special ones stand out.
  const routine = view === 'Month' && data.plans.some(p => p.repeat === 'daily' || p.repeat === 'weekdays')
  const plans = range.flatMap(d => plansOn(data.plans, d)).filter(p => view === 'Week' || !p.repeat || p.repeat === 'weekly').map(p => { const k = key(p); return { ...p, k, ...(drag?.key === k && { date: drag.date, start: drag.start, end: drag.end }) } })
  const allDay = (d: ISO) => <>{plans.filter(p => p.date === d && p.start === undefined).map(p => <button key={p.k} className="tag" data-c={p.color} onClick={e => { e.stopPropagation(); setOpen(p) }}>{p.title}</button>)}{(extras[d] ?? []).map(x => <button key={x.id} className="tag" data-c={x.color} title={x.text} onClick={e => { e.stopPropagation(); go(x.page) }}>{x.text}</button>)}</>
  return <>
    <Head eyebrow={view === 'Week' ? 'Your whole week, side by side' : 'The month at a glance'} title={view === 'Week' ? `${short(days[0])} to ${short(days[6])}` : monthName(month)}>
      <Seg options={['Week', 'Month'] as const} value={view} onChange={setView} label="View" /><button className="btn" onClick={() => setAt(today)}>Today</button><Stepper what={view.toLowerCase()} onPrev={() => setAt(view === 'Week' ? addDays(at, -7) : addMonths(`${month}-01`, -1))} onNext={() => setAt(view === 'Week' ? addDays(at, 7) : addMonths(`${month}-01`, 1))} /></Head>
    <section className="card glass"><div className="row wrap" style={{ marginBottom: 14 }}><span className="muted grow">{view === 'Week' ? 'Tap an hour to add a plan. Tap a plan to change it, or just drag it.' : `Tap a day to add a plan. Tap a number to see that week.${routine ? ' Your daily routine shows in Week.' : ''}`}</span><button className="btn" onClick={() => setOpen(fresh(days.includes(today) ? today : days[0], 540))}><Plus />Add plan</button><button className="btn" onClick={load}><Download />Import my calendar</button></div>
      {view === 'Week' ? <div className="cal" ref={box}>
        <div className="wk top"><span />{days.map(d => <div className="dayhead" key={d}><span className="d">{fmt(d, { weekday: 'short' })}<span className={`num ${d === today ? 'now' : ''}`}>{+d.slice(8)}</span></span>{allDay(d)}</div>)}</div>
        <div className="wk"><div className="hours">{Array.from({ length: 24 }, (_, h) => <span key={h}>{h ? hm(h * 60) : ''}</span>)}</div>
          {days.map(d => <div key={d} data-day={d} className={`slot ${d === today ? 'now' : ''}`} style={{ height: 24 * PX }} onClick={e => { if (e.target === e.currentTarget) setOpen(fresh(d, Math.floor((e.clientY - e.currentTarget.getBoundingClientRect().top) / (PX / 2)) * 30)) }}>
            {d === today && <div className="nowline" style={{ top: ((now.getHours() * 60 + now.getMinutes()) / 60) * PX }} />}
            {columns(plans.filter(p => p.date === d)).map(({ plan: p, col, cols }) => <button key={(p as Draft).k} className={`plan ${drag?.key === (p as Draft).k ? 'moving' : ''}`} data-c={p.color} title={p.note} aria-label={`${p.title}, ${hm(p.start!)} to ${hm(p.end!)}`} onPointerDown={e => down(e, p, (e.target as HTMLElement).className === 'rs')} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(p) } }}
              style={{ top: (p.start! / 60) * PX + 1, height: Math.max(22, ((p.end! - p.start!) / 60) * PX - 3), left: `calc(${(col / cols) * 100}% + 2px)`, width: `calc(${100 / cols}% - 5px)` }}>{p.title}{p.end! - p.start! >= 45 && <small>{hm(p.start!)} to {hm(p.end!)}</small>}<span className="rs" /></button>)}
          </div>)}</div></div>
        : <><div className="month" style={{ marginBottom: 6 }}>{days.map(d => <span key={d} className="muted" style={{ textAlign: 'center' }}>{fmt(d, { weekday: 'short' })}</span>)}</div>
          <div className="month">{grid.map(d => { const t = plans.filter(p => p.date === d && p.start !== undefined).sort((a, b) => a.start! - b.start!); return <div key={d} data-day={d} className={`cell ${monthOf(d) !== month ? 'out' : ''} ${d === today ? 'now' : ''}`} onClick={() => setOpen(fresh(d, 540))}><button className="num" aria-label={`See the week of ${short(d)}`} onClick={e => { e.stopPropagation(); setAt(d); setView('Week') }}>{+d.slice(8)}</button>{allDay(d)}{t.slice(0, 3).map(p => <button key={p.id} className="tag" data-c={p.color} onClick={e => { e.stopPropagation(); setOpen(p) }}>{hm(p.start!)} {p.title}</button>)}{t.length > 3 && <span className="muted">+{t.length - 3} more</span>}</div> })}</div></>}
    </section>{open && <PlanForm start={open} onClose={() => setOpen(null)} />}</>
}
