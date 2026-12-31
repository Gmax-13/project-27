import { useState } from 'react'
import { fmt, monthDays, monthName, monthOf, shiftMonth } from '../lib/dates'
import { MOODS } from '../state/model'
import { activeHabits, habitOn, monthMoney } from '../state/rules'
import { update, useData, useToday } from '../state/store'
import { Blocks, Head, Stepper } from '../components/ui'
import { useMoney } from './Finances'
import { Recap } from '../recap/Recap'

export function Reset() {
  const data = useData(), today = useToday(), money = useMoney(), [m, setM] = useState(monthOf(today)), days = monthDays(m).filter(d => d <= today), next = shiftMonth(m, 1), r = data.resets[m] ?? {}, focus = data.resets[shiftMonth(m, -1)]?.focus, t = monthMoney(data, m)
  const habits = activeHabits(data).map(h => ({ h, n: days.filter(d => habitOn(data, h.id, d)).length })), ticks = habits.reduce((a, x) => a + x.n, 0), moods = days.map(d => data.days[d]?.mood).filter((x): x is number => x !== undefined), common = MOODS[MOODS.map((_, i) => moods.filter(x => x === i).length).reduce((best, n, i, a) => (n > a[best] ? i : best), 0)]
  const steps = [...data.goals.flatMap(g => g.steps), ...data.bucket].filter(s => s.done && s.doneOn?.startsWith(m)).length, tasks = data.tasks.filter(x => x.done && x.doneOn?.startsWith(m)).length
  const write = (k: 'well' | 'change' | 'focus') => (e: React.ChangeEvent<HTMLTextAreaElement>) => { const v = e.target.value; update(d => { (d.resets[m] ??= {})[k] = v }) }
  const facts: [string, string][] = [[`${days.length && habits.length ? Math.round((ticks / (days.length * habits.length)) * 100) : 0}%`, 'of habits kept'], [moods.length ? common : '–', 'most common mood'], [String(data.workouts.filter(w => w.date.startsWith(m)).length), 'workouts'], [String(steps), 'goal steps done'], [String(tasks), 'tasks finished'], [String(days.filter(d => data.days[d]?.noSpend).length), 'no-spend days'], [money(t.out), 'spent'], [money(t.left), 'left over']]
  return <><Head eyebrow="Look back, then begin again" title={monthName(m)}><Stepper what="month" onPrev={() => setM(shiftMonth(m, -1))} onNext={() => setM(next)} /></Head>
    <Blocks page="reset" blocks={[
      ...(focus ? [{ id: 'focus', title: 'This month’s focus', span: 12, body: <p style={{ font: 'italic 500 24px/1.35 var(--serif)', whiteSpace: 'pre-wrap' }}>{focus}</p> }] : []),
      { id: 'facts', title: 'Your month in numbers', span: 12, body: <div className="facts">{facts.map(([n, l]) => <div className="panel" key={l}><div className="num">{n}</div><span className="muted">{l}</span></div>)}</div> },
      { id: 'film', title: `${monthName(m).split(' ')[0]}, the video`, hint: 'made with Claude', span: 12, body: <Recap key={m} m={m} /> },
      { id: 'habits', title: 'Habits', hint: `${days.length} day${days.length === 1 ? '' : 's'} so far`, span: 5, body: days.length ? <div className="stack">{habits.map(({ h, n }) => <div key={h.id} data-c={h.color}><div className="row"><span className="grow">{h.name}</span><span className="num">{n}/{days.length}</span></div><div className="meter"><i style={{ width: `${(n / days.length) * 100}%`, background: 'var(--c)' }} /></div></div>)}</div> : <p className="empty">This month hasn’t started yet.</p> },
      { id: 'write', title: 'Reset', hint: 'saves as you type', span: 7, body: <div className="stack" style={{ gap: 14 }} key={m}><label className="lab">What went well?<textarea className="field" defaultValue={r.well ?? ''} onChange={write('well')} /></label><label className="lab">What do I want to change?<textarea className="field" defaultValue={r.change ?? ''} onChange={write('change')} /></label><label className="lab">My focus for {fmt(`${next}-01`, { month: 'long' })}<textarea className="field" defaultValue={r.focus ?? ''} onChange={write('focus')} /></label></div> },
    ]} /></>
}
