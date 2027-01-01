import { expect, test } from 'vitest'
import { plansOn } from '../../src/state/rules'
import { readIcs } from '../../src/lib/ics'
import type { Plan } from '../../src/state/model'
const p = (o: Partial<Plan>): Plan => ({ id: 'a', title: 'x', date: '2027-01-01', start: 60, end: 120, color: 'blue', ...o })
const on = (o: Partial<Plan>, days: string[]) => days.filter(d => plansOn([p(o)], d).length)
test('plans repeat on the right days', () => {
  const week = ['2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04', '2027-01-08']
  expect(on({}, week)).toEqual(['2027-01-01']); expect(on({ repeat: 'daily' }, week)).toEqual(week.slice(1)); expect(on({ repeat: 'weekdays' }, week)).toEqual(['2027-01-01', '2027-01-04', '2027-01-08']); expect(on({ repeat: 'weekly' }, week)).toEqual(['2027-01-01', '2027-01-08'])
  expect(on({ repeat: 'daily', skip: ['2027-01-02'], until: '2027-01-03' }, week)).toEqual(['2027-01-01', '2027-01-03']); expect(plansOn([p({ repeat: 'daily' })], '2027-03-05')[0].date).toBe('2027-03-05')
})
test('a simple daily event is imported as one repeating plan, others day by day', () => {
  const ics = (...l: string[]) => ['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', 'UID:1', 'SUMMARY:Gym', 'DTSTART:20270101T091500', 'DTEND:20270101T103000', ...l, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'), read = (...l: string[]) => readIcs(ics(...l), '2027-01-01', '2027-01-10')
  const one = read('RRULE:FREQ=DAILY', 'COLOR:coral'); expect(one).toHaveLength(1); expect(one[0]).toMatchObject({ date: '2027-01-01', start: 555, end: 630, repeat: 'daily', color: 'coral' })
  expect(read('RRULE:FREQ=DAILY;UNTIL=20270105T235959', 'DESCRIPTION:Leg day')).toMatchObject([{ repeat: 'daily', until: '2027-01-05', note: 'Leg day' }])
  expect(read('RRULE:FREQ=DAILY;COUNT=3')).toHaveLength(3); expect(read('RRULE:FREQ=DAILY', 'EXDATE:20270102T091500')).toHaveLength(9); expect(read('RRULE:FREQ=DAILY;INTERVAL=2')).toHaveLength(5)
})
