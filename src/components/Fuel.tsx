import { useState } from 'react'
import { addDays, fmt, type ISO } from '../lib/dates'
import { ACTIVITY, checkBody, currentWeight, dayFood, lastWeight, pace, stepGoal, stepWhy, targets, trend, type Activity, type Body, type Sex } from '../lib/nutrition'
import { edit, toast, update, useData, useToday } from '../state/store'
import { Modal, Ring, Stepper } from './ui'

export const readKg = (s: string) => { const n = Number(s.trim().replace(',', '.')); return n >= 30 && n <= 300 ? Math.round(n * 10) / 10 : null }
export function DayNav({ at, go }: { at: ISO; go: (d: ISO) => void }) {
  const today = useToday()
  return <div className="daynav"><Stepper what="day" onPrev={() => go(addDays(at, -1))} onNext={() => at < today && go(addDays(at, 1))} /><span>{at === today ? 'Today' : at === addDays(today, -1) ? 'Yesterday' : fmt(at, { weekday: 'short', day: 'numeric', month: 'short' })}</span></div>
}
export const useTargets = (day: ISO) => { const d = useData(), b = d.body[0], kg = currentWeight(d, day) ?? currentWeight(d, '9999-12-31'); return b && kg ? targets(b, kg, day) : null }

/** The details the targets come from. They stay on this PC. */
export function BodyForm({ onClose }: { onClose: () => void }) {
  const data = useData(), today = useToday(), b = data.body[0], [f, set] = useState({ height: b ? String(b.height) : '', born: b ? String(b.born) : '', sex: (b?.sex ?? '') as Sex | '', activity: (b?.activity ?? 'light') as Activity, target: b ? String(b.target) : '', kg: String(lastWeight(data, today)?.kg ?? ''), kcal: b?.kcal ? String(b.kcal) : '', protein: b?.protein ? String(b.protein) : '' }), [err, setErr] = useState('')
  const num = (s: string) => Number(s.trim().replace(',', '.')), kg = num(f.kg), body: Body | null = f.sex ? { height: num(f.height), born: num(f.born), sex: f.sex, activity: f.activity, target: num(f.target), ...(num(f.kcal) > 0 && { kcal: Math.round(num(f.kcal)) }), ...(num(f.protein) > 0 && { protein: Math.round(num(f.protein)) }) } : null
  const fine = body && !checkBody(body, kg, today), auto = fine ? targets({ ...body, kcal: undefined, protein: undefined }, kg, today) : null
  const box = (k: 'height' | 'born' | 'target' | 'kg' | 'kcal' | 'protein', label: string, ph: string) => <label className="lab">{label}<input className="field" inputMode="decimal" value={f[k]} placeholder={ph} onChange={e => { set({ ...f, [k]: e.target.value }); setErr('') }} /></label>
  return <Modal title="Your targets" onClose={onClose}><form className="stack" style={{ gap: 14 }} noValidate onSubmit={e => {
    e.preventDefault()
    const bad = !body ? 'Choose male or female. The formula needs it.' : checkBody(body, kg, today) ?? (body.kcal && (body.kcal < (body.sex === 'male' ? 1500 : 1200) || body.kcal > 6000) ? `Keep calories at ${body.sex === 'male' ? '1,500' : '1,200'} or more a day.` : body.protein && body.protein > 350 ? 'That is more protein than anyone needs in a day.' : null)
    if (bad) return setErr(bad)
    update(d => { d.body = [body!]; d.settings.autoFood = true; if (lastWeight(d, today)?.kg !== kg) edit(d, today).weight = Math.round(kg * 10) / 10 }); toast('Targets saved'); onClose()
  }}>
    <p className="muted">These stay on your PC. They are never sent to Claude.</p>
    <div className="two">{box('height', 'Height (cm)', '172')}{box('born', 'Year you were born', '1999')}</div>
    <div className="two">{box('kg', 'Weight now (kg)', '78.5')}{box('target', 'Target weight (kg)', '70')}</div>
    <div className="two"><label className="lab">Sex (for the formula)<select className="field" value={f.sex} onChange={e => set({ ...f, sex: e.target.value as Sex })}><option value="">Choose…</option><option value="male">Male</option><option value="female">Female</option></select></label><label className="lab">A normal week<select className="field" value={f.activity} onChange={e => set({ ...f, activity: e.target.value as Activity })}>{Object.entries(ACTIVITY).map(([k, [n]]) => <option key={k} value={k}>{n}</option>)}</select></label></div>
    {auto && <div className="panel"><b>{auto.kcal.toLocaleString('en-GB')} calories and {auto.protein} g protein a day</b><p className="muted">{{ deficit: `You burn about ${auto.burn.toLocaleString('en-GB')}. Eating a little less, with plenty of protein, lets weight come off while you build muscle.`, hold: 'You’re at your target weight, so this keeps you there.', young: 'Under 18, your body needs fuel to grow, so this doesn’t cut calories.', floor: 'This is the lowest target the planner will set. Talk to a doctor before eating less.' }[auto.why]}</p></div>}
    <div className="two">{box('kcal', 'Use my own calories (optional)', auto ? String(auto.kcal) : '')}{box('protein', 'Use my own protein, g (optional)', auto ? String(auto.protein) : '')}</div>
    {err && <p className="bad" role="alert">{err}</p>}
    <p className="muted">A guide, not medical advice. If you have a health condition, check these with a doctor.</p>
    <div className="row end"><button type="button" className="btn" onClick={onClose}>Cancel</button><button className="btn dark">Save targets</button></div>
  </form></Modal>
}
function Gauge({ what, unit, got, goal, color }: { what: string; unit: string; got: number | null; goal?: number; color: string }) {
  const left = goal && got !== null ? Math.round(goal - got) : 0
  return <div className="gauge"><Ring pct={goal && got ? got / goal : 0} size={136} color={color}><span className="num" style={{ fontSize: 26, lineHeight: 1.1 }}>{got === null ? '–' : Math.round(got).toLocaleString('en-GB')}</span><span className="muted">{goal ? `of ${goal.toLocaleString('en-GB')}${unit}` : unit.trim() || 'kcal'}</span></Ring><b>{what}</b><span className="muted">{got === null ? 'nothing yet' : !goal ? 'no target yet' : left > 0 ? `${left.toLocaleString('en-GB')}${unit} to go` : left === 0 ? 'right on target' : what !== 'Calories' ? 'reached' : `${(-left).toLocaleString('en-GB')} over`}</span></div>
}
export function Fuel({ at, go }: { at: ISO; go: (d: ISO) => void }) {
  const data = useData(), today = useToday(), day = data.days[at], food = dayFood(day), goal = useTargets(at), [open, setOpen] = useState(false), [kg, setKg] = useState(''), [bad, setBad] = useState(false), rate = trend(data, today), now = currentWeight(data, today), b = data.body[0], steps = stepGoal(data, at), note = rate !== null && now && b ? pace(rate, now, b.target) : null
  return <><DayNav at={at} go={d => { go(d); setKg(''); setBad(false) }} /><div className="fuel"><Gauge what="Calories" unit="" got={food?.kcal ?? null} goal={goal?.kcal} color="var(--hk)" /><Gauge what="Protein" unit=" g" got={food?.protein ?? null} goal={goal?.protein} color="var(--hp)" /><Gauge what="Steps" unit="" got={day?.steps ?? null} goal={steps.goal} color="var(--ha)" />
    <div className="stack weigh"><span className="lab">Weight</span><span className="num big">{day?.weight ?? '–'}<small> kg</small></span>
      <form className="adder" style={{ margin: 0 }} onSubmit={e => { e.preventDefault(); const n = readKg(kg); if (!n) return setBad(true); update(d => { edit(d, at).weight = n }); setKg('') }}><input className="field" inputMode="decimal" value={kg} placeholder={day?.weight ? 'Change it' : 'e.g. 78.5'} aria-label="Weight in kg" aria-invalid={bad} onChange={e => { setKg(e.target.value); setBad(false) }} /><button className="btn">Save</button></form>{bad && <span className="bad" role="alert">Enter kg, like 78.5</span>}
      {note ? <p><b>{Math.abs(rate!) < .05 ? 'No change' : `${Math.abs(rate!)} kg ${rate! < 0 ? 'down' : 'up'} a week`}</b><br /><span className={note.tone === 'note' ? '' : 'muted'}>{note.text}</span></p> : <p className="muted">Weigh yourself most mornings. Your trend shows after about two weeks.</p>}</div></div>
    {stepWhy(steps) && <p className="muted" style={{ marginTop: 14 }}>Steps: {stepWhy(steps)}</p>}
    <div className="row" style={{ marginTop: 14 }}>{b ? <button className="link" onClick={() => setOpen(true)}>Change my targets</button> : <button className="btn dark" onClick={() => setOpen(true)}>Set my targets</button>}</div>{open && <BodyForm onClose={() => setOpen(false)} />}</>
}
