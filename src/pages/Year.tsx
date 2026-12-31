import { useState } from 'react'
import { fmt, monthDays, type ISO } from '../lib/dates'
import { MOODS, YEAR } from '../state/model'
import { dayOf, edit, update, useData, useToday } from '../state/store'
import { Head, Modal } from '../components/ui'
import { Weather } from '../components/art'

export function Year() {
  const data = useData(), today = useToday(), [open, setOpen] = useState<ISO | null>(null), months = Array.from({ length: 12 }, (_, i) => `${YEAR}-${String(i + 1).padStart(2, '0')}`)
  const moods = Object.entries(data.days).filter(([d, x]) => d.startsWith(String(YEAR)) && x.mood !== undefined), d = open ? dayOf(data, open) : null, names = d ? data.habits.filter(h => d.habits.includes(h.id)).map(h => h.name) : []
  return <><Head eyebrow="365 days, one dot a day" title="Year in dots" figure={`${moods.length}/365`} />
    <section className="card glass"><div className="legend">{MOODS.map((m, i) => <span key={m} data-m={i}><i />{m} · {moods.filter(([, x]) => x.mood === i).length}</span>)}</div>
      <div className="stack" style={{ gap: 5 }}>{months.map(m => <div className="dotrow" key={m}>{fmt(`${m}-01`, { month: 'short' })}{monthDays(m).map(x => { const mood = data.days[x]?.mood; return <button key={x} data-m={mood} className={x === today ? 'now' : ''} disabled={x > today} style={{ animationDelay: `${+x.slice(8) * 9}ms` }} aria-label={`${fmt(x, { day: 'numeric', month: 'long' })}${mood === undefined ? '' : `, ${MOODS[mood]}`}`} title={`${fmt(x, { day: 'numeric', month: 'short' })}${mood === undefined ? '' : ` · ${MOODS[mood]}`}`} onClick={() => setOpen(x)} /> })}</div>)}</div>{!moods.length && <p className="empty">Pick a mood on Today and your first dot fills in.</p>}</section>
    {open && d && <Modal title={fmt(open, { weekday: 'long', day: 'numeric', month: 'long' })} onClose={() => setOpen(null)}><div className="moods" role="radiogroup" aria-label="Mood">{MOODS.map((m, i) => <button key={m} role="radio" aria-checked={d.mood === i} onClick={() => update(x => { edit(x, open).mood = d.mood === i ? undefined : i })}><Weather mood={i} />{m}</button>)}</div>
      <div className="stack"><p><b>Habits:</b> {names.length ? names.join(', ') : 'none ticked'}</p>{d.top.some(Boolean) && <p><b>Top 3:</b> {d.top.filter(Boolean).map(t => `${t!.text}${t!.done ? ' ✓' : ''}`).join(', ')}</p>}{(d.sleep || d.water || d.steps) && <p className="muted">{[d.sleep && `${d.sleep} h sleep`, d.water && `${d.water} glasses of water`, d.steps && `${d.steps.toLocaleString('en-GB')} steps`].filter(Boolean).join(' · ')}</p>}</div></Modal>}</>
}
