/** All dates are local calendar days written as YYYY-MM-DD. */
export type ISO = string
const pad = (n: number) => String(n).padStart(2, '0')
export const iso = (d: Date): ISO => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const parse = (s: ISO): Date => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d, 12)
}
export const addDays = (s: ISO, n: number): ISO => {
  const d = parse(s)
  d.setDate(d.getDate() + n)
  return iso(d)
}
export const daysIn = (year: number, month0: number) => new Date(year, month0 + 1, 0).getDate()
/** Adds months from an anchor day, clamping to the end of shorter months. */
export const addMonths = (s: ISO, n: number): ISO => {
  const [y, m, d] = s.split('-').map(Number)
  const t = y * 12 + (m - 1) + n
  const yy = Math.floor(t / 12), mm = t % 12
  return `${yy}-${pad(mm + 1)}-${pad(Math.min(d, daysIn(yy, mm)))}`
}
export const monthOf = (s: ISO) => s.slice(0, 7)
export const shiftMonth = (m: string, n: number) => monthOf(addMonths(`${m}-01`, n))
export const monthDays = (m: string): ISO[] => {
  const [y, mm] = m.split('-').map(Number)
  return Array.from({ length: daysIn(y, mm - 1) }, (_, i) => `${m}-${pad(i + 1)}`)
}
/** Monday of the week containing the day. */
export const weekStart = (s: ISO) => addDays(s, -((parse(s).getDay() + 6) % 7))
export const weekDays = (s: ISO) => Array.from({ length: 7 }, (_, i) => addDays(weekStart(s), i))
export const diffDays = (a: ISO, b: ISO) => Math.round((parse(b).getTime() - parse(a).getTime()) / 864e5)
export const fmt = (s: ISO, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', o).format(parse(s))
export const short = (s: ISO) => fmt(s, { day: 'numeric', month: 'short' })
export const monthName = (m: string) => fmt(`${m}-01`, { month: 'long', year: 'numeric' })
export const hm = (min: number) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`
export const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m }
