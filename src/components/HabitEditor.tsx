import { useState } from 'react'
import { DAILY, uid, type Color, type Habit } from '../state/model'
import { remove, update, useData } from '../state/store'
import { Del, Modal, Swatches } from './ui'

const ICONS = '🌿 💧 📖 ✏️ 📵 🧘 💊 😴 🏃 🚶 🏋️ 🍎 🥗 🧹 🎨 🎸 🧠 🙏 ☀️ 🌙 🦷 📞 💛 🐕 🌱 💰 🎧 🚭 ☕ 🗣️'.split(' ')
export function HabitForm({ start, onSave, onCancel }: { start?: Habit; onSave: (h: Habit) => void; onCancel?: () => void }) {
  const [h, set] = useState<Habit>(start ?? { id: uid(), name: '', icon: '🌿', color: 'green' })
  return <form className="stack" style={{ gap: 14 }} onSubmit={e => { e.preventDefault(); if (h.name.trim()) onSave({ ...h, name: h.name.trim() }) }}>
    <label className="lab">Task or habit<input className="field" autoFocus value={h.name} maxLength={40} onChange={e => set({ ...h, name: e.target.value })} /></label>
    {!h.kind && <div className="lab">Icon<div className="icons">{ICONS.map(i => <button type="button" key={i} aria-pressed={h.icon === i} aria-label={`Icon ${i}`} onClick={() => set({ ...h, icon: i })}>{i}</button>)}</div></div>}
    <div className="lab">Colour<Swatches value={h.color} onChange={(color: Color) => set({ ...h, color })} /></div>
    <div className="row end">{onCancel && <button type="button" className="btn" onClick={onCancel}>Cancel</button>}<button className="btn dark" disabled={!h.name.trim()}>Save</button></div>
  </form>
}
export function HabitEditor({ onClose }: { onClose: () => void }) {
  const list = useData().habits.filter(h => !h.archived), [on, set] = useState<Habit | 'new' | null>(null)
  const missing = DAILY.filter(x => !list.some(h => h.kind === x.kind))
  const save = (h: Habit) => { update(d => { const i = d.habits.findIndex(x => x.id === h.id); if (i < 0) d.habits.push(h); else d.habits[i] = h }); set(null) }
  const move = (i: number) => update(d => { const a = list[i].id, b = list[i - 1].id, x = d.habits.findIndex(h => h.id === a), y = d.habits.findIndex(h => h.id === b); [d.habits[x], d.habits[y]] = [d.habits[y], d.habits[x]] })
  return <Modal title={on ? (on === 'new' ? 'New habit' : 'Edit habit') : 'Everyday tasks and habits'} onClose={onClose}>
    {on ? <HabitForm start={on === 'new' ? undefined : on} onSave={save} onCancel={() => set(null)} /> : <>
      <ul className="stack">{list.map((h, i) => <li key={h.id} className="line" data-c={h.color}><span style={{ fontSize: 20 }}>{h.icon}</span><b className="grow">{h.name}</b>{i > 0 && <button className="link" aria-label={`Move ${h.name} up`} onClick={() => move(i)}>Up</button>}<button className="link" aria-label={`Edit ${h.name}`} onClick={() => set(h)}>Edit</button><Del label={`Delete ${h.name}`} onClick={() => remove(`${h.name} deleted`, d => { d.habits.find(x => x.id === h.id)!.archived = true })} /></li>)}</ul>
      <div className="row wrap">{missing.map(m => <button key={m.id} className="btn" onClick={() => update(d => { const old = d.habits.find(x => x.id === m.id); if (old) old.archived = false; else d.habits.push({ ...m }) })}>Bring back “{m.name}”</button>)}<button className="btn dark" onClick={() => set('new')}>Add a habit</button></div></>}
  </Modal>
}
