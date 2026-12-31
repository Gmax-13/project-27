import { useState } from 'react'
import { DAILY, uid, type Color, type Habit } from '../state/model'
import { update } from '../state/store'
import { party } from '../lib/fx'
import { Climber } from '../scenes/Climber'
import { TaskIcon } from './art'
import { Del, Tick } from './ui'

export const CURRENCIES = ['EUR', 'USD', 'GBP', 'INR', 'AED', 'AUD', 'CAD', 'CHF', 'JPY', 'SGD', 'NZD', 'ZAR', 'SEK', 'NOK', 'DKK', 'PLN', 'BRL', 'MXN']
const IDEAS: [string, string, Color][] = [['2 litres of water', '💧', 'yellow'], ['Morning walk', '🌿', 'green'], ['Stretch', '🧘', 'pink'], ['Vitamins', '💊', 'teal'], ['In bed by 11', '😴', 'orange'], ['No phone before 9', '📵', 'lilac']]
const GOAL_COLORS: Color[] = ['coral', 'yellow', 'green']
export function Setup() {
  const [step, go] = useState(0), [p, setP] = useState({ name: import.meta.env.VITE_MY_NAME ?? '', word: '', vision: '', currency: 'EUR', github: '' }), [face, setFace] = useState<string>()
  const [goals, setGoals] = useState(['', '', '']), [habits, setHabits] = useState<Habit[]>(DAILY), [own, setOwn] = useState('')
  const flip = (h: Habit) => setHabits(habits.some(x => x.name === h.name) ? habits.filter(x => x.name !== h.name) : [...habits, h])
  const finish = () => {
    update(d => {
      d.profile = { name: p.name.trim(), word: p.word.trim(), vision: p.vision.trim(), currency: p.currency, face, github: p.github.trim().replace(/^@/, '') || undefined }
      d.goals = goals.map((title, i) => ({ id: uid(), title: title.trim(), color: GOAL_COLORS[i], steps: [] })).filter(g => g.title)
      d.habits = habits.map(h => ({ ...h })); d.ready = true
    })
    party()
  }
  const steps = [
    <><div><div className="eyebrow" style={{ color: 'var(--accent)', marginBottom: 6 }}>Project 27</div><h2>Let’s set up your <em className="accent">2027</em></h2></div>
      <label className="lab">Your name<input className="field" autoFocus value={p.name} maxLength={30} onChange={e => setP({ ...p, name: e.target.value })} /></label>
      <label className="lab">Your word for 2027<input className="field" value={p.word} maxLength={18} placeholder="One word to come back to" onChange={e => setP({ ...p, word: e.target.value })} /></label>
      <div className="two"><label className="lab">Currency<select className="field" value={p.currency} onChange={e => setP({ ...p, currency: e.target.value })}>{CURRENCIES.map(c => <option key={c}>{c}</option>)}</select></label><label className="lab">GitHub username (optional)<input className="field" value={p.github} onChange={e => setP({ ...p, github: e.target.value })} /></label></div></>,
    <><h2>Where are you <em className="accent">climbing?</em></h2>
      <label className="lab">Who do you want to be by December?<input className="field" autoFocus value={p.vision} maxLength={120} placeholder="Someone who…" onChange={e => setP({ ...p, vision: e.target.value })} /></label>
      {goals.map((g, i) => <label className="lab" key={i}>Goal {i + 1}<input className="field" value={g} maxLength={60} onChange={e => setGoals(goals.map((x, j) => (j === i ? e.target.value : x)))} /></label>)}</>,
    <><h2>What do you do <em className="accent">every day?</em></h2><p className="muted">Each one you tick takes your climber higher. You can change these later.</p>
      <ul className="stack">{DAILY.map(h => <li key={h.id} className="line" data-c={h.color}><Tick on={habits.some(x => x.id === h.id)} label={h.name} onClick={() => flip(h)} /><TaskIcon kind={h.kind!} /><b>{h.name}</b></li>)}
        {habits.filter(h => !h.kind && !IDEAS.some(i => i[0] === h.name)).map(h => <li key={h.id} className="line"><span style={{ fontSize: 20 }}>{h.icon}</span><b className="grow">{h.name}</b><Del label={`Remove ${h.name}`} onClick={() => flip(h)} /></li>)}</ul>
      <div className="row wrap">{IDEAS.map(([name, icon, color]) => <button key={name} className="btn" aria-pressed={habits.some(h => h.name === name)} onClick={() => flip({ id: uid(), name, icon, color })}>{icon} {name}</button>)}</div>
      <form className="adder" onSubmit={e => { e.preventDefault(); if (own.trim() && !habits.some(h => h.name === own.trim())) flip({ id: uid(), name: own.trim(), icon: '🌱', color: 'green' }); setOwn('') }}><input className="field" value={own} maxLength={40} placeholder="Add your own" aria-label="Add your own" onChange={e => setOwn(e.target.value)} /><button className="btn">Add</button></form></>,
    <><h2>Meet your <em className="accent">climber</em></h2><svg viewBox="-70 -100 140 112" height="210" style={{ margin: 'auto' }}><g className="breathe"><Climber face={face} happy /></g></svg><p className="muted" style={{ textAlign: 'center' }}>Use your own photo for the face, or keep the drawn one. Photos stay on this PC.</p>
      <div className="row" style={{ justifyContent: 'center' }}><button className="btn" onClick={async () => { const [f] = await window.planner.addPhotos(false); if (f) setFace(f) }}>Use my photo</button>{face && <button className="btn" onClick={() => setFace(undefined)}>Use the drawn one</button>}</div></>,
  ]
  return <main className="setup"><section className="sheet" key={step} aria-label="Set up your planner">{steps[step]}
    <div className="row"><span className="pips">{steps.map((_, i) => <i key={i} className={i <= step ? 'on' : ''} />)}</span><span className="grow" />{step > 0 && <button className="btn" onClick={() => go(step - 1)}>Back</button>}
      <button className="btn dark" disabled={!p.name.trim()} onClick={() => (step < steps.length - 1 ? go(step + 1) : finish())}>{step < steps.length - 1 ? 'Next' : 'Start my year'}</button></div></section></main>
}
