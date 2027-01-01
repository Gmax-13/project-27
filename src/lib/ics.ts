import ICAL from 'ical.js'
import { COLORS, type Color } from '../state/model'
import { addDays, iso, type ISO } from './dates'

export interface Imported { title: string; date: ISO; start?: number; end?: number; uid: string; repeat?: 'daily'; until?: ISO; color?: Color; note?: string }
/** Turns a calendar export into plans, repeating ones included, within the given days. */
export function readIcs(text: string, from: ISO, to: ISO): Imported[] {
  const root = new ICAL.Component(ICAL.parse(text) as ConstructorParameters<typeof ICAL.Component>[0])
  for (const tz of root.getAllSubcomponents('vtimezone')) {
    const zone = new ICAL.Timezone(tz)
    if (!ICAL.TimezoneService.has(zone.tzid)) ICAL.TimezoneService.register(zone)
  }
  const out: Imported[] = []
  const events = root.getAllSubcomponents('vevent').map(c => new ICAL.Event(c))
  const extra = (ev: InstanceType<typeof ICAL.Event>) => {
    const tint = String(ev.component.getFirstPropertyValue('color') ?? '').toLowerCase(), note = (ev.description ?? '').trim().slice(0, 1000)
    return { ...(COLORS.includes(tint as Color) && { color: tint as Color }), ...(note && { note }) }
  }
  const add = (ev: InstanceType<typeof ICAL.Event>, s: InstanceType<typeof ICAL.Time>, e: InstanceType<typeof ICAL.Time>) => {
    const title = ev.summary || 'Untitled', key = `${ev.uid}|${s.toString()}`
    if (s.isDate) {
      const last = addDays(e.toString().slice(0, 10), -1)
      let day = s.toString().slice(0, 10)
      do { if (day >= from && day <= to) out.push({ title, date: day, uid: `${key}|${day}`, ...extra(ev) }); day = addDays(day, 1) } while (day <= last && day <= to)
      return
    }
    const a = s.toJSDate(), b = e.toJSDate()
    let day = iso(a)
    for (let first = true; day <= iso(b) && day <= to; first = false, day = addDays(day, 1)) {
      const start = first ? a.getHours() * 60 + a.getMinutes() : 0
      const end = day === iso(b) ? b.getHours() * 60 + b.getMinutes() : 1440
      if (end <= start && !first) break
      if (day >= from) out.push({ title, date: day, start, end: Math.min(1440, Math.max(end, start + 15)), uid: `${key}|${day}`, ...extra(ev) })
    }
  }
  for (const ev of events) {
    if (ev.isRecurrenceException() || !ev.startDate || ev.component.getFirstPropertyValue('status') === 'CANCELLED') continue
    for (const x of events) if (x.uid === ev.uid && x.isRecurrenceException()) ev.relateException(x)
    if (!ev.isRecurring()) { add(ev, ev.startDate, ev.endDate); continue }
    // A plain "every day" event stays one repeating plan, so it can be changed in one go.
    const c = ev.component, rule = c.getFirstPropertyValue('rrule') as { freq: string; interval: number; count: number | null; until: { toString(): string } | null; parts: object } | null, s = ev.startDate, e = ev.endDate
    const simple = rule?.freq === 'DAILY' && rule.interval === 1 && !rule.count && !Object.keys(rule.parts).length && !s.isDate && s.zone === ICAL.Timezone.localTimezone && s.toString().slice(0, 10) === e.toString().slice(0, 10)
    if (simple && c.getAllProperties('rrule').length === 1 && !c.getAllProperties('exdate').length && !c.getAllProperties('rdate').length && !events.some(x => x.uid === ev.uid && x.isRecurrenceException())) {
      out.push({ title: ev.summary || 'Untitled', date: s.toString().slice(0, 10), start: s.hour * 60 + s.minute, end: e.hour * 60 + e.minute, uid: `${ev.uid}|daily`, repeat: 'daily', ...(rule.until && { until: rule.until.toString().slice(0, 10) }), ...extra(ev) })
      continue
    }
    const it = ev.iterator()
    for (let i = 0, n = it.next(); n && i < 20000; i++, n = it.next()) {
      if (n.toString().slice(0, 10) > to) break
      if (n.toString().slice(0, 10) < addDays(from, -40)) continue
      const o = ev.getOccurrenceDetails(n)
      if (o.item.component.getFirstPropertyValue('status') !== 'CANCELLED') add(o.item, o.startDate, o.endDate)
    }
  }
  return out
}
