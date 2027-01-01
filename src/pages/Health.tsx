import { useState } from 'react'
import { fmt, weekDays, type ISO } from '../lib/dates'
import { uid, WORKOUTS } from '../state/model'
import { dayOf, edit, remove, update, useData, useToday } from '../state/store'
import { sound } from '../lib/fx'
import { arrows, Blocks, Del, Head, Ring, useSlide } from '../components/ui'
import { stepGoal, stepWhy } from '../lib/nutrition'
import { DayNav, Fuel } from '../components/Fuel'
import { Meals } from '../components/Meals'
import { HealthGraph } from '../components/HealthGraph'
import { Walk, WaterGlass } from '../components/art'

function Sleep({ at }: { at: ISO }) {
  const data = useData(), h = dayOf(data, at).sleep, goal = data.settings.sleepGoal
  const set = (n: number) => update(d => { edit(d, at).sleep = Math.round(Math.max(4, Math.min(12, n)) * 2) / 2 })
  const slide = useSlide((x, y, r) => { const s = r.width / 240, a = Math.atan2(-(y - r.top - 124 * s), x - r.left - 120 * s), t = 1 - (a < -Math.PI / 2 ? Math.PI : Math.max(0, a)) / Math.PI; set(4 + t * 8) })
  const pt = (v: number, r = 88) => { const a = Math.PI * (1 - (v - 4) / 8); return [120 + Math.cos(a) * r, 124 - Math.sin(a) * r] }, v = h ?? 4, [x, y] = pt(v), len = Math.PI * 88
  return <><svg className="dial" viewBox="0 0 240 150" role="slider" tabIndex={0} aria-label="Hours of sleep" aria-valuemin={4} aria-valuemax={12} aria-valuenow={v} {...slide} onKeyDown={arrows(h ?? goal, .5, 4, 12, set)}>
    <path d="M32 124A88 88 0 0 1 208 124" fill="none" stroke="#fff" strokeWidth="28" strokeLinecap="round" opacity=".8" /><path d="M32 124A88 88 0 0 1 208 124" fill="none" stroke="var(--track)" strokeWidth="24" strokeLinecap="round" />
    {h !== undefined && <path d="M32 124A88 88 0 0 1 208 124" fill="none" stroke="#2d3364" strokeWidth="24" strokeLinecap="round" strokeDasharray={`${(len * (v - 4)) / 8} 999`} />}
    {Array.from({ length: 9 }, (_, i) => { const [a, b] = pt(4 + i); return <circle key={i} cx={a} cy={b} r="2" fill="#fff" /> })}
    <text x={pt(goal, 60)[0]} y={pt(goal, 60)[1]} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--ink2)">{goal}h</text><text x="32" y="149" textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--ink2)">4h</text><text x="208" y="149" textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--ink2)">12h</text>
    <g className="idle"><circle cx="120" cy="106" r="19" fill="#ffe9a8" /><circle cx="128" cy="100" r="17" fill="var(--glass)" /><circle cx="113" cy="109" r="2.4" fill="#e9c766" /></g>
    <circle cx={x} cy={y} r="16" fill="#fff" style={{ filter: 'drop-shadow(0 3px 5px #0004)' }} /></svg>
    <div className="row" style={{ marginTop: 8, alignItems: 'baseline' }}><span className="num big">{h ?? '–'}</span><span className="muted">hours · goal {goal} · drag the dial</span></div></>
}
export function Health() {
  const data = useData(), today = useToday(), week = weekDays(today), s = data.settings,  [type, setType] = useState('Gym'), [mins, setMins] = useState(45), [beat, setBeat] = useState(0), [other, setOther] = useState<ISO | null>(null), at = other && other < today ? other : today, go = (d: ISO) => setOther(d), day = dayOf(data, at), sg = stepGoal(data, at), nav = <DayNav at={at} go={go} />
  const water = day.water ?? 0, steps = day.steps ?? 0, mine = data.workouts.filter(w => week.includes(w.date))
  const drink = (n: number) => { update(d => { edit(d, at).water = Math.max(0, Math.min(20, water + n)) }); if (n > 0) sound('water') }
  const step = (n: number) => { update(d => { edit(d, at).steps = Math.max(0, n) }); setBeat(b => b + 1) }
  return <><Head eyebrow={fmt(today, { weekday: 'long', day: 'numeric', month: 'long' })} title="Health" figure={`${mine.length}/${s.workoutGoal} workouts`} />
    <Blocks page="health" blocks={[
      { id: 'fuel', title: 'Fuel', span: 12, body: <Fuel at={at} go={go} /> },
      { id: 'water', title: 'Water', span: 4, mid: 6, body: <>{nav}<div className="bigrow"><button className="glassbtn" aria-label="Drink a glass of water" onClick={() => drink(1)}><WaterGlass pct={water / s.waterGoal} /></button><div className="stack"><span className="num big">{water}</span><span className="muted">of {s.waterGoal} glasses<br />tap the glass to add</span><button className="btn" disabled={!water} onClick={() => drink(-1)}>Undo</button></div></div><div className="drops8">{Array.from({ length: Math.max(s.waterGoal, water) }, (_, i) => <i key={i} className={i < water ? 'on' : ''} />)}</div></> },
      { id: 'sleep', title: 'Sleep', span: 4, mid: 6, body: <>{nav}<Sleep at={at} /></> },
      { id: 'week', title: 'This week', hint: 'sleep and water', span: 4, body: <><div className="tubes" role="img" aria-label={week.map(d => `${fmt(d, { weekday: 'long' })}: ${data.days[d]?.sleep ?? 'no'} hours sleep, ${data.days[d]?.water ?? 0} glasses`).join('. ')}>{week.map(d => { const x = data.days[d]; return <div key={d}><span className="pair" title={`${x?.sleep ?? '–'} h sleep, ${x?.water ?? 0} glasses`}><span className="tube"><i style={{ height: `${Math.min(100, ((x?.sleep ?? 0) / 10) * 100)}%` }} /></span><span className="tube w"><i style={{ height: `${Math.min(100, ((x?.water ?? 0) / s.waterGoal) * 100)}%` }} /></span></span>{fmt(d, { weekday: 'narrow' })}</div> })}</div><div className="row muted" style={{ marginTop: 14 }}><span className="key"><i style={{ background: '#a27bdf' }} />Sleep</span><span className="key"><i style={{ background: '#6bb2ea' }} />Water</span></div></> },
      { id: 'steps', title: 'Steps', span: 4, mid: 5, body: <>{nav}<div className="bigrow"><Ring pct={steps / sg.goal} size={148}><span className="num" style={{ fontSize: 25, lineHeight: 1.2 }}>{steps.toLocaleString('en-GB')}</span><span className="muted">of {sg.goal.toLocaleString('en-GB')}</span></Ring><div className="stack"><button className="btn" onClick={() => step(steps + 1000)}>+ 1,000</button><button className="btn" disabled={!steps} onClick={() => step(0)}>Reset</button></div></div>{stepWhy(sg) && <p className="muted" style={{ marginTop: 10 }}>{stepWhy(sg)}</p>}
        <form className="adder" onSubmit={e => { e.preventDefault(); const f = e.currentTarget, n = parseInt(String(new FormData(f).get('n')).replace(/\D/g, '')); if (n >= 0 && n < 200000) { step(n); f.reset() } }}><input className="field" name="n" inputMode="numeric" placeholder={at === today ? 'Or type today’s total' : 'Type the day’s total'} aria-label="Total steps" /><button className="btn">Set</button></form><button aria-label="Walk 1,000 steps" style={{ marginTop: 'auto', paddingTop: 14 }} onClick={() => step(steps + 1000)}><Walk pct={steps / sg.goal} beat={beat} /></button></> },
      { id: 'workouts', title: 'Workouts', hint: `goal ${s.workoutGoal} a week`, span: 8, mid: 7, body: <><div className="bigrow" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}><Ring pct={mine.length / s.workoutGoal} size={132}><span className="num" style={{ fontSize: 27, lineHeight: 1.1 }}>{mine.length}</span><span className="muted">this week</span></Ring><div className="stack" style={{ gap: 14 }}><div className="row wrap" role="group" aria-label="Workout">{WORKOUTS.map(w => <button key={w} className="btn" aria-pressed={w === type} onClick={() => setType(w)}>{w}</button>)}</div><div className="row wrap" role="group" aria-label="Length">{[15, 30, 45, 60, 90].map(m => <button key={m} className="btn" aria-pressed={m === mins} onClick={() => setMins(m)}>{m} min</button>)}<button className="btn dark" onClick={() => {
        const gym = data.habits.find(h => h.kind === 'gym' && !h.archived)
        update(d => { d.workouts.push({ id: uid(), date: today, type, mins }); if (type === 'Gym' && gym && !edit(d, today).habits.includes(gym.id)) edit(d, today).habits.push(gym.id) }); sound('tada')
      }}>Log workout</button></div></div></div><div className="row wrap" style={{ marginTop: 18 }}>{mine.map(w => <span key={w.id} className="line" style={{ borderRadius: 99, paddingLeft: 16 }}>{fmt(w.date, { weekday: 'short' })} · {w.type} {w.mins}m<Del label={`Delete ${w.type}`} onClick={() => remove('Workout deleted', d => { d.workouts = d.workouts.filter(x => x.id !== w.id) })} /></span>)}{!mine.length && <p className="empty">No workouts logged this week. Logging Gym also ticks your gym task.</p>}</div></> },
      { id: 'meals', title: 'Meals and groceries', span: 12, body: <Meals at={at} go={go} /> },
      { id: 'graph', title: 'Your health, lined up', hint: 'hover over a day', span: 12, body: <HealthGraph /> },
    ]} /></>
}
