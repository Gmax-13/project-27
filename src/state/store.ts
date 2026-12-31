import { create } from 'zustand'
import { produce } from 'immer'
import { iso, type ISO } from '../lib/dates'
import { blank, blankDay, restore, YEAR, type Data, type Day, type Scene, type Tod } from './model'

export type Page = 'today' | 'calendar' | 'health' | 'goals' | 'finances' | 'work' | 'vision' | 'year' | 'reset' | 'settings'
interface UI {
  data: Data; loaded: boolean; page: Page; now: Date; today: ISO; tod: Tod | null; peek: Scene | null
  toast: { text: string; undo?: Data; id: number } | null
  cheer: number; saveError: string | null
}
export const useApp = create<UI>(() => ({
  data: blank(), loaded: false, page: 'today', now: new Date(), today: iso(new Date()), tod: null, peek: null, toast: null, cheer: 0, saveError: null,
}))
export const useData = () => useApp(s => s.data)
export const useToday = () => useApp(s => s.today)

let timer: ReturnType<typeof setTimeout> | undefined, dirty = false
const save = async () => {
  clearTimeout(timer)
  if (!dirty) return
  dirty = false
  try { await window.planner.save(JSON.stringify(useApp.getState().data)); useApp.setState({ saveError: null }) }
  catch (e) { dirty = true; useApp.setState({ saveError: String((e as Error).message ?? e) }) }
}
const changed = () => { dirty = true; clearTimeout(timer); timer = setTimeout(save, 250) }

export function update(fn: (d: Data) => void) {
  useApp.setState(s => ({ data: produce(s.data, d => { fn(d) }), toast: s.toast?.undo ? null : s.toast }))
  changed()
}
let toastId = 0
export function toast(text: string, undo?: Data) {
  const id = ++toastId
  useApp.setState({ toast: { text, undo, id } })
  setTimeout(() => useApp.getState().toast?.id === id && useApp.setState({ toast: null }), 7000)
}
/** For deletes: applies the change and offers to undo it. */
export function remove(text: string, fn: (d: Data) => void) {
  const before = useApp.getState().data
  update(fn)
  toast(text, before)
}
export function undo() {
  const t = useApp.getState().toast
  if (t?.undo) { useApp.setState({ data: t.undo, toast: null }); changed() }
}
export function replaceData(d: Data) { useApp.setState({ data: d, toast: null }); changed() }
export const dayOf = (d: Data, day: ISO): Day => d.days[day] ?? blankDay()
/** Gets a day ready to be changed. Only use inside update(). */
export const edit = (d: Data, day: ISO): Day => (d.days[day] ??= blankDay())
export const go = (page: Page) => useApp.setState({ page })

export const clampYear = (day: ISO) => (day < `${YEAR}-01-01` ? `${YEAR}-01-01` : day > `${YEAR}-12-31` ? `${YEAR}-12-31` : day)
export const realTod = (h: number): Tod => (h >= 5 && h < 10 ? 'sunrise' : h >= 10 && h < 17 ? 'day' : h >= 17 && h < 21 ? 'sunset' : 'night')
export const useTod = (): Tod => useApp(s => s.tod ?? realTod(s.now.getHours()))

export async function boot() {
  const res = await window.planner.load()
  let data = blank(), note = res.note
  for (const text of res.candidates) {
    try { data = restore(JSON.parse(text)); break } catch { note = 'Your last save was damaged, so an earlier backup was opened.' }
  }
  useApp.setState({ data, loaded: true })
  if (note) toast(note)
  const tick = () => {
    const now = new Date(), s = useApp.getState()
    if (now.getMinutes() !== s.now.getMinutes() || iso(now) !== s.today) useApp.setState({ now, today: iso(now) })
  }
  setInterval(tick, 1000)
  window.addEventListener('focus', tick)
  window.addEventListener('beforeunload', () => { if (dirty) window.planner.saveNow(JSON.stringify(useApp.getState().data)) })
}
