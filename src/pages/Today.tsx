import { useState } from 'react'
import { Check, Moon, Sun, Sunrise, Sunset, Zap } from 'lucide-react'
import { addDays, fmt, hm } from '../lib/dates'
import { MOODS, TIMES, uid, type Habit, type Tod } from '../state/model'
import { activeHabits, dayStreak, goalPct, habitOn, habitStreak, habitsDone, level, points, todayGoals } from '../state/rules'
import { dayOf, edit, go, realTod, remove, update, useApp, useData, useTod, useToday } from '../state/store'
import { bank, todosFor, toggleHabit, toggleTodo, toggleTop } from '../state/actions'
import { Adder, arrows, Blocks, Del, Editable, Modal, Ring, Seg, Tick, useSlide } from '../components/ui'
import { TaskIcon, Weather } from '../components/art'
import { Trail } from '../components/Trail'
import { HabitEditor } from '../components/HabitEditor'
import { ScenePicker, thumb } from '../components/ScenePicker'
import { BibleButton, BibleReader, GitHubCard, Quote } from '../components/Daily'
import { Medal } from '../medal/Medal'
import { DiaryCorner } from '../components/Diary'

const GREET: Record<Tod, string> = { sunrise: 'Good morning', day: 'Good day', sunset: 'Good evening', night: 'Good night' }
const ICON = { sunrise: Sunrise, day: Sun, sunset: Sunset, night: Moon }

function HabitCard({ h }: { h: Habit }) {
  const data = useData(), today = useToday(), on = habitOn(data, h.id, today), n = habitStreak(data, h.id, today)
  return <button type="button" role="checkbox" aria-checked={on} aria-label={h.name} className="habit" data-c={h.color} onClick={() => toggleHabit(h.id, today)}>
    <span className="emoji">{h.kind ? <TaskIcon kind={h.kind} /> : h.icon}</span><span className="ok"><Check /></span><b>{h.name}</b>
    <span className="foot">{n ? `🔥 ${n} day${n > 1 ? 's' : ''}` : 'Start today'}<span className="dots">{Array.from({ length: 7 }, (_, i) => <i key={i} className={habitOn(data, h.id, addDays(today, i - 6)) ? 'on' : ''} />)}</span></span>
  </button>
}
function TopThree() {
  const data = useData(), today = useToday(), [which, set] = useState<'Today' | 'Tomorrow'>('Today'), day = which === 'Today' ? today : addDays(today, 1), top = dayOf(data, day).top
  return <><div style={{ position: 'absolute', top: 18, right: 18 }}><Seg options={['Today', 'Tomorrow'] as const} value={which} onChange={set} label="Day" /></div>
    <div className="stack" key={day} style={{ marginTop: 8 }}>{['orange', 'lilac', 'blue'].map((c, i) => {
      const t = top[i]
      return <div key={i} className={`tri ${t?.done ? 'done' : ''}`} data-c={c}><button type="button" className="n" role="checkbox" aria-checked={!!t?.done} disabled={!t} aria-label={`Priority ${i + 1}`} onClick={() => toggleTop(day, i, today)}>{t?.done ? <Check /> : i + 1}</button>
        {t ? <><Editable className="grow" label="priority" value={t.text} onSave={v => update(d => { edit(d, day).top[i]!.text = v })} /><Del label="Remove priority" onClick={() => remove('Priority removed', d => { bank(d, t.done, 'top'); edit(d, day).top[i] = null })} /></>
          : <input className="field" placeholder={`Priority ${i + 1}`} aria-label={`Priority ${i + 1} text`} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }} onBlur={e => { const v = e.target.value.trim(); if (v) update(d => { edit(d, day).top[i] = { text: v, done: false } }) }} />}</div>
    })}</div><p className="muted" style={{ marginTop: 14 }}>If only these get done, {which === 'Today' ? 'today was' : 'tomorrow is'} a good day.</p></>
}
function Feel() {
  const data = useData(), today = useToday(), { mood, energy } = dayOf(data, today), set = (n: number) => update(d => { edit(d, today).energy = Math.round(n) })
  const slide = useSlide((x, _y, r) => set(Math.max(0, Math.min(100, ((x - r.left) / r.width) * 100))))
  return <><div className="moods" role="radiogroup" aria-label="Mood">{MOODS.map((m, i) => <button type="button" key={m} role="radio" aria-checked={mood === i} onClick={() => update(d => { edit(d, today).mood = mood === i ? undefined : i })}><Weather mood={i} />{m}</button>)}</div>
    <div className="row" style={{ margin: '22px 0 9px' }}><h3 className="grow">Energy</h3><span className="muted">{energy === undefined ? 'drag the battery' : energy > 66 ? 'Charged' : energy > 33 ? 'Steady' : 'Running low'}</span></div>
    <div className="battery" role="slider" tabIndex={0} aria-label="Energy" aria-valuemin={0} aria-valuemax={100} aria-valuenow={energy ?? 0} {...slide} onKeyDown={arrows(energy ?? 0, 5, 0, 100, set)}><i style={{ width: `${energy ?? 0}%` }}>{(energy ?? 0) > 9 && <Zap fill="currentColor" />}</i></div></>
}
function GoalGlance() {
  const data = useData()
  if (!data.goals.length) return <><p className="empty">Your first three goals will show here.</p><button className="btn" onClick={() => go('goals')}>Add a goal</button></>
  if (!todayGoals(data).length) return <p className="empty">No goals picked. Click choose to put up to three here.</p>
  return <div className="glance">{todayGoals(data).map(g => <div key={g.id} data-c={g.color}><div className="row"><b className="grow">{g.title}</b><span className="num">{goalPct(g)}%</span></div><Trail goal={g} /></div>)}</div>
}
function PickGoals({ onClose }: { onClose: () => void }) {
  const data = useData(), on = todayGoals(data).map(g => g.id), full = on.length >= 3
  return <Modal title="Goals on Today" onClose={onClose}><p className="muted">{full ? 'Three picked. Untick one to swap it.' : `Pick up to three. ${on.length} picked.`}</p>
    <ul className="stack">{data.goals.map(g => { const has = on.includes(g.id); return <li key={g.id} className="line" data-c={g.color} style={{ opacity: full && !has ? .5 : 1 }}><button type="button" role="checkbox" aria-checked={has} aria-label={g.title} disabled={full && !has} className="tick" onClick={() => update(d => { d.settings.todayGoals = has ? on.filter(x => x !== g.id) : [...on, g.id] })}><Check /></button><b className="grow">{g.title}</b><span className="num">{goalPct(g)}%</span></li> })}</ul>
    <div className="row end"><button className="btn dark" onClick={onClose}>Done</button></div></Modal>
}
function Todos() {
  const data = useData(), today = useToday(), list = todosFor(data, today)
  return <>{!list.length && <p className="empty">Nothing on the list yet.</p>}
    <ul className="stack">{list.map(t => <li key={t.id} className={`line ${t.done ? 'done' : ''}`} data-c="green"><Tick on={t.done} label={t.text} onClick={() => toggleTodo(t.id, today)} /><Editable className="grow" label="to-do" value={t.text} onSave={v => update(d => { d.todos.find(x => x.id === t.id)!.text = v })} />{!t.done && t.date < today && <span className="muted">from {fmt(t.date, { day: 'numeric', month: 'short' })}</span>}<Del label={`Delete ${t.text}`} onClick={() => remove('To-do deleted', d => { bank(d, t.done, 'todo'); d.todos = d.todos.filter(x => x.id !== t.id) })} /></li>)}</ul>
    <Adder placeholder="Add a to-do" dark onAdd={text => update(d => { d.todos.push({ id: uid(), text, date: today, done: false }) })} /></>
}
export function Today() {
  const data = useData(), today = useToday(), now = useApp(s => s.now), tod = useTod(), [filter, setFilter] = useState<'All' | 'To do' | 'Done'>('All'), [open, setOpen] = useState<'habits' | 'scene' | 'bible' | 'goals' | null>(null)
  const habits = activeHabits(data), done = habitsDone(data, today), p = points(data), bible = habits.find(h => h.kind === 'bible')
  const shown = habits.filter(h => filter === 'All' || habitOn(data, h.id, today) === (filter === 'Done'))
  return <>
    <div className="hero">
      <div className="eyebrow">{fmt(today, { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '')}<span style={{ opacity: .5, margin: '0 9px' }}>|</span>{hm(now.getHours() * 60 + now.getMinutes())}</div>
      <h1>{GREET[tod]}, {data.profile.name}</h1>{data.profile.word && <p className="my">My word for 2027 is <em>{data.profile.word}</em></p>}<Quote />
      <div className="stats"><div>{data.big.length > 0 && <button type="button" className="chip medalchip" aria-label={`Yearly goals: ${data.big.filter(g => g.done).length} of ${data.big.length} done`} onClick={() => go('goals')}><Medal n={data.big.length} won={data.big.map(g => g.done)} whole={data.big.every(g => g.done)} shine={false} /><b>{data.big.filter(g => g.done).length}/{data.big.length}</b> shards</button>}<span className="chip">🔥 <b>{dayStreak(data, today)}</b> day streak</span><span className="chip" title="10 points a habit, 5 a to-do, 20 a goal step, 250 a yearly goal"><span className="orb" /><b>{p.toLocaleString('en-GB')}</b> points <span className="sep" /><span style={{ opacity: .7 }}>level {level(p)}</span></span></div>
        <div><div className="chip bar"><Ring pct={habits.length ? done / habits.length : 0} size={46} stroke={5} color="#f0a263"><b style={{ fontSize: 14 }}>{done}</b></Ring><span style={{ margin: '0 2px 0 4px' }}><b style={{ fontSize: 14.5 }}>{done} of {habits.length}</b> done</span><span className="sep" />
          {TIMES.map(t => { const I = ICON[t]; return <button key={t} type="button" className={`round ${realTod(now.getHours()) === t ? 'real' : ''}`} aria-label={`Show ${t}`} title={t} aria-pressed={tod === t} onClick={() => useApp.setState({ tod: realTod(now.getHours()) === t ? null : t })}><I /></button> })}
          <span className="sep" /><button type="button" className="scenebtn" onClick={() => setOpen('scene')}><img src={thumb(data.settings.scene, tod)} alt="" />Scene</button></div></div></div>
    </div>
    <Blocks page="today" blocks={[
      { id: 'habits', title: "Today's habits", hint: <>every tick takes you higher &nbsp; <b>{done} of {habits.length} done</b></>, span: 12, body: <>
        <div className="row wrap"><Seg options={['All', 'To do', 'Done'] as const} value={filter} onChange={setFilter} label="Show" /><span className="grow" />{bible && <BibleButton onClick={() => setOpen('bible')} />}<button className="btn" onClick={() => setOpen('habits')}>Edit</button></div>
        <div className="habits">{shown.map(h => <HabitCard key={h.id} h={h} />)}</div>{!shown.length && <p className="empty">{!habits.length ? 'No habits yet. Press Edit to add one.' : filter === 'Done' ? 'None ticked yet today.' : 'All done for today.'}</p>}</> },
      { id: 'top', title: 'Top 3', span: 4, mid: 6, body: <TopThree /> },
      { id: 'feel', title: 'How do you feel?', hint: MOODS[dayOf(data, today).mood ?? -1], span: 4, mid: 6, body: <Feel /> },
      { id: 'goals', title: 'Your goals', hint: <span className="row" style={{ gap: 14 }}>{data.goals.length > 0 && <button className="link" aria-label="Choose goals for Today" onClick={() => setOpen('goals')}>choose</button>}<button className="link" onClick={() => go('goals')}>all steps</button></span>, span: 4, body: <GoalGlance /> },
      { id: 'todos', title: 'To-dos', hint: `${todosFor(data, today).filter(t => !t.done).length} left`, span: 5, body: <Todos /> },
      { id: 'github', title: 'Project work', hint: 'GitHub', span: 3, mid: 6, body: <GitHubCard /> },
      { id: 'diary', title: 'Diary corner', hint: 'only you', span: 4, mid: 6, body: <DiaryCorner /> },
    ]} />
    {open === 'goals' && <PickGoals onClose={() => setOpen(null)} />}{open === 'habits' && <HabitEditor onClose={() => setOpen(null)} />}{open === 'scene' && <ScenePicker onClose={() => setOpen(null)} />}{open === 'bible' && <BibleReader habit={bible?.id} onClose={() => setOpen(null)} />}
  </>
}
