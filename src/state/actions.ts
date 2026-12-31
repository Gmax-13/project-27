import { cheer, party, sound } from '../lib/fx'
import type { ISO } from '../lib/dates'
import type { Data } from './model'
import { edit, update, useApp } from './store'
import { POINTS } from './rules'

/** To-dos that belong to a day: that day's own, plus unfinished ones carried over to today. */
export const todosFor = (d: Data, day: ISO) => d.todos.filter(t => (t.done ? t.doneOn === day : t.date <= day))
const linked = (d: Data, id: string | undefined, done: boolean, today: ISO) => {
  if (!id) return
  const t = d.tasks.find(x => x.id === id)
  if (t) { t.done = done; t.doneOn = done ? today : undefined }
  for (const x of d.todos) if (x.taskId === id) { x.done = done; x.doneOn = done ? today : undefined }
  for (const day of Object.values(d.days)) for (const x of day.top) if (x?.taskId === id) x.done = done
}
export function toggleHabit(id: string, day: ISO) {
  const on = !useApp.getState().data.days[day]?.habits.includes(id)
  update(d => { const x = edit(d, day); x.habits = on ? [...x.habits, id] : x.habits.filter(h => h !== id) })
  sound(on ? 'tick' : 'untick'); if (on) cheer()
}
export function toggleTodo(id: string, today: ISO) {
  const on = !useApp.getState().data.todos.find(t => t.id === id)?.done
  update(d => { const t = d.todos.find(x => x.id === id)!; t.done = on; t.doneOn = on ? today : undefined; linked(d, t.taskId, on, today) })
  sound(on ? 'tick' : 'untick')
  if (on && todosFor(useApp.getState().data, today).every(t => t.done)) party()
}
export function toggleTop(day: ISO, i: number, today: ISO) {
  const on = !useApp.getState().data.days[day]?.top[i]?.done
  update(d => { const t = edit(d, day).top[i]; if (t) { t.done = on; linked(d, t.taskId, on, today) } })
  sound(on ? 'tick' : 'untick'); if (on) cheer()
}
export function toggleTask(id: string, today: ISO) {
  const on = !useApp.getState().data.tasks.find(t => t.id === id)?.done
  update(d => linked(d, id, on, today))
  sound(on ? 'tick' : 'untick')
}
/** Ticks a goal or bucket-list step. Returns true when it was just completed. */
export function toggleStep(list: (d: Data) => { id: string; done: boolean; doneOn?: ISO }[], id: string, today: ISO) {
  let on = false
  update(d => { const s = list(d).find(x => x.id === id)!; on = s.done = !s.done; s.doneOn = on ? today : undefined })
  sound(on ? 'tada' : 'untick'); if (on) cheer()
  return on
}
export const bank = (d: Data, done: boolean, kind: keyof typeof POINTS) => { if (done) d.banked += POINTS[kind] }
