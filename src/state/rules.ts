import { addDays, addMonths, monthOf, parse, type ISO } from '../lib/dates'
import type { Bill, Data, Goal, Plan, Step } from './model'

export const POINTS = { habit: 10, todo: 5, top: 5, step: 20, big: 250 }

export const habitOn = (d: Data, id: string, day: ISO) => !!d.days[day]?.habits.includes(id)
const run = (hit: (day: ISO) => boolean, today: ISO) => {
  let day = hit(today) ? today : addDays(today, -1), n = 0
  while (hit(day)) { n++; day = addDays(day, -1) }
  return n
}
/** Days in a row, still alive if today isn't ticked yet. */
export const habitStreak = (d: Data, id: string, today: ISO) => run(day => habitOn(d, id, day), today)
export const dayStreak = (d: Data, today: ISO) => run(day => !!d.days[day]?.habits.length, today)

export function points(d: Data) {
  let p = d.banked
  for (const day of Object.values(d.days)) p += day.habits.length * POINTS.habit + day.top.filter(t => t?.done).length * POINTS.top
  p += d.todos.filter(t => t.done).length * POINTS.todo
  p += [...d.goals.flatMap(g => g.steps), ...d.bucket].filter(s => s.done).length * POINTS.step
  p += d.big.filter(g => g.done).length * POINTS.big
  return p
}
/** Level n starts at 140·n·(n−1) points, so every level needs more than the last. */
export const levelStart = (n: number) => 140 * n * (n - 1)
export const level = (p: number) => { let n = 1; while (levelStart(n + 1) <= p) n++; return n }

const ratio = (s: Step[]) => (s.length ? s.filter(x => x.done).length / s.length : 0)
export const goalPct = (g: Goal) => Math.round(ratio(g.steps) * 100)
/** The goals shown on Today, in the order they have on the Goals page. */
export const todayGoals = (d: Data) => (d.settings.todayGoals ? d.goals.filter(g => d.settings.todayGoals!.includes(g.id)) : d.goals).slice(0, 3)
export const overallPct = (d: Data) => (d.goals.length ? Math.round((d.goals.reduce((a, g) => a + ratio(g.steps), 0) / d.goals.length) * 100) : 0)
export const activeHabits = (d: Data) => d.habits.filter(h => !h.archived)
export const habitsDone = (d: Data, day: ISO) => activeHabits(d).filter(h => habitOn(d, h.id, day)).length
/** Goal and bucket steps climb for good; today's habits lift the climber up to 5% more. */
export const climb = (d: Data, today: ISO) => {
  const lift = activeHabits(d).length ? habitsDone(d, today) / activeHabits(d).length : 0
  return Math.min(1, ratio([...d.goals.flatMap(g => g.steps), ...d.bucket]) + lift * 0.05)
}

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100
const sum = (a: number[]) => round2(a.reduce((x, y) => x + y, 0))
/** Reads "1,250", "12,50", "12.50" and "1.250,00". Returns null for anything that isn't a positive amount. */
export function readAmount(s: string): number | null {
  let t = s.replace(/[^\d.,-]/g, '')
  if (!t || t.includes('-')) return null
  const last = Math.max(t.lastIndexOf('.'), t.lastIndexOf(','))
  if (last >= 0) {
    const kinds = new Set(t.replace(/\d/g, '')), count = t.replace(/\d/g, '').length, tail = t.length - last - 1
    const decimal = kinds.size === 2 || (count === 1 && tail !== 3)
    t = decimal ? t.slice(0, last).replace(/[.,]/g, '') + '.' + t.slice(last + 1) : t.replace(/[.,]/g, '')
  }
  const n = Number(t)
  return Number.isFinite(n) && n > 0 ? round2(n) : null
}

export function occurrences(b: Bill, from: ISO, to: ISO): ISO[] {
  if (b.ended) return Object.keys(b.paid).filter(x => x >= from && x <= to).sort()
  const out: ISO[] = []
  const step = { none: 0, weekly: 0, monthly: 1, quarterly: 3, yearly: 12 }[b.repeat]
  for (let i = 0; i < 2000; i++) {
    const day = b.repeat === 'weekly' ? addDays(b.due, i * 7) : addMonths(b.due, i * step)
    if (day > to) break
    if (day >= from) out.push(day)
    if (b.repeat === 'none') break
  }
  for (const p of Object.keys(b.paid)) if (p >= from && p <= to && !out.includes(p)) out.push(p)
  return out.sort()
}
export const billsBetween = (d: Data, from: ISO, to: ISO) =>
  d.bills.flatMap(b => occurrences(b, from, to).map(day => ({ bill: b, day, paid: day in b.paid, amount: b.paid[day] ?? b.amount })))
    .sort((a, b) => a.day.localeCompare(b.day))

export const subsIn = (d: Data, m: string) => d.subs.filter(s => s.from <= m && (!s.until || s.until >= m))
export function monthMoney(d: Data, m: string) {
  const spends = d.spends.filter(s => monthOf(s.date) === m)
  const income = sum(d.income.filter(i => i.month === m).map(i => i.amount))
  const spent = sum(spends.map(s => s.amount))
  const subs = sum(subsIn(d, m).map(s => s.amount))
  const bills = sum(billsBetween(d, `${m}-01`, `${m}-31`).filter(b => b.paid).map(b => b.amount))
  const byCat = Object.fromEntries(d.cats.map(c => [c.id, sum(spends.filter(s => s.cat === c.id).map(s => s.amount))]))
  const out = sum([spent, subs, bills])
  return { income, spent, subs, bills, out, left: round2(income - out), byCat }
}

/** Everything planned for a day. Repeating plans come back with that day as their date. */
export const plansOn = (plans: Plan[], day: ISO): Plan[] => plans.filter(p => {
  if (!p.repeat) return p.date === day
  if (day < p.date || (p.until && day > p.until) || p.skip?.includes(day)) return false
  const wd = parse(day).getDay()
  return p.repeat === 'daily' || (p.repeat === 'weekdays' ? wd > 0 && wd < 6 : wd === parse(p.date).getDay())
}).map(p => (p.repeat ? { ...p, date: day } : p))

/** Places overlapping plans side by side. */
export function columns(plans: Plan[]) {
  const list = plans.filter(p => p.start !== undefined).sort((a, b) => a.start! - b.start! || b.end! - a.end!)
  const out: { plan: Plan; col: number; cols: number }[] = []
  let group: typeof out = [], end = -1
  const close = () => { const cols = Math.max(0, ...group.map(g => g.col)) + 1; group.forEach(g => (g.cols = cols)); out.push(...group); group = [] }
  for (const plan of list) {
    if (plan.start! >= end) { close(); end = -1 }
    const busy = new Set(group.filter(g => g.plan.end! > plan.start!).map(g => g.col))
    let col = 0
    while (busy.has(col)) col++
    group.push({ plan, col, cols: 1 })
    end = Math.max(end, plan.end!)
  }
  close()
  return out
}
