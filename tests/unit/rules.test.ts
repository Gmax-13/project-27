import { expect, test } from 'vitest'
import { blank, blankDay, restore, type Bill } from '../../src/state/model'
import { climb, columns, dayStreak, habitStreak, level, levelStart, monthMoney, occurrences, points, readAmount } from '../../src/state/rules'
import { addDays, addMonths, monthDays, weekDays } from '../../src/lib/dates'
import { CHAPTERS, isChapter, passage, randomChapter } from '../../src/lib/bible'
import { shards } from '../../src/medal/shards'
import { readIcs } from '../../src/lib/ics'
import { readContributions, readVerses } from '../../electron/online'

const bill = (o: Partial<Bill>): Bill => ({ id: 'b', name: 'x', amount: 10, due: '2027-01-31', repeat: 'monthly', paid: {}, ...o })
test('dates cross months, years and leap days', () => {
  expect(addDays('2027-12-31', 1)).toBe('2028-01-01'); expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
  expect(addMonths('2027-01-31', 1)).toBe('2027-02-28'); expect(addMonths('2027-01-15', -1)).toBe('2026-12-15')
  expect(weekDays('2027-01-01')).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'])
  expect(Array.from({ length: 12 }, (_, i) => monthDays(`2027-${String(i + 1).padStart(2, '0')}`).length).reduce((a, b) => a + b)).toBe(365)
})
test('streaks survive until the day is over', () => {
  const d = blank()
  for (const x of ['2026-12-30', '2026-12-31']) d.days[x] = { ...blankDay(), habits: ['a'] }
  expect(dayStreak(d, '2027-01-01')).toBe(2); expect(dayStreak(d, '2027-01-02')).toBe(0)
  d.days['2027-01-01'] = { ...blankDay(), habits: ['b'] }
  expect(dayStreak(d, '2027-01-01')).toBe(3); expect(habitStreak(d, 'a', '2027-01-01')).toBe(2)
})
test('points go back when unticked and levels get harder', () => {
  const d = blank(); d.days['2027-01-01'] = { ...blankDay(), habits: ['a', 'b'], top: [{ text: 'x', done: true }, null, null] }
  expect(points(d)).toBe(25); d.days['2027-01-01'].habits.pop(); expect(points(d)).toBe(15)
  expect([level(0), level(279), level(280), level(5913)]).toEqual([1, 1, 2, 7])
  for (let n = 2; n < 20; n++) expect(levelStart(n + 1) - levelStart(n)).toBeGreaterThan(levelStart(n) - levelStart(n - 1))
})
test('the climber never passes the top', () => {
  const d = blank(); d.bucket = [{ id: '1', text: '', done: true }]; d.habits.forEach(h => (d.days['2027-01-01'] ??= blankDay()).habits.push(h.id)); expect(climb(d, '2027-01-01')).toBe(1)
})
test('bills repeat, including month ends', () => {
  expect(occurrences(bill({}), '2027-01-01', '2027-04-30')).toEqual(['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30'])
  expect(occurrences(bill({ repeat: 'weekly', due: '2027-01-01' }), '2027-01-01', '2027-01-31')).toHaveLength(5)
  expect(occurrences(bill({ repeat: 'quarterly' }), '2027-01-01', '2027-12-31')).toEqual(['2027-01-31', '2027-04-30', '2027-07-31', '2027-10-31'])
  expect(occurrences(bill({ repeat: 'none' }), '2027-02-01', '2027-02-28')).toEqual([])
  expect(occurrences(bill({ ended: true, paid: { '2027-01-31': 9 } }), '2027-01-01', '2027-12-31')).toEqual(['2027-01-31'])
})
test('month money adds up without rounding drift', () => {
  const d = blank(); d.income = [{ id: 'i', name: '', amount: 100, month: '2027-01' }]
  d.spends = [.1, .2, 10].map((amount, i) => ({ id: `${i}`, name: '', amount, date: '2027-01-05', cat: 'food' }))
  d.subs = [{ id: 's', name: '', amount: 5, from: '2027-01', until: '2027-01' }]; d.bills = [bill({ paid: { '2027-01-31': 12.5 }, amount: 99 })]
  const t = monthMoney(d, '2027-01'); expect(t.byCat.food).toBe(10.3); expect(t.out).toBe(27.8); expect(t.left).toBe(72.2); expect(monthMoney(d, '2027-02').out).toBe(0)
})
test('amounts are read the way people type them', () => {
  expect(['1,250', '12,50', '12.5', '1.250,00', '1,250.75', '€ 40', '1,000,000'].map(readAmount)).toEqual([1250, 12.5, 12.5, 1250, 1250.75, 40, 1000000])
  expect(['', 'abc', '-5', '0'].map(readAmount)).toEqual([null, null, null, null])
})
test('medal shards cover the whole medal exactly once, for any number of goals', () => {
  const inside = ([x, y]: number[], p: number[][]) => { let on = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) on = !on; return on }
  for (let n = 1; n <= 12; n++) {
    const s = shards(n), hits = s.map(() => 0); expect(s).toHaveLength(n)
    for (let x = 52.3; x < 350; x += 7.1) for (let y = 72.7; y < 370; y += 7.3) if (Math.hypot(x - 200, y - 220) < 149) { const h = s.map((q, i) => (inside([x, y], q.points) ? i : -1)).filter(i => i >= 0); expect(h, `${n} pieces at ${x},${y}`).toHaveLength(1); hits[h[0]]++ }
    expect(Math.min(...hits)).toBeGreaterThan((hits.reduce((a, b) => a + b) / n) * .55)
  }
})
test('overlapping plans sit side by side', () => {
  const p = (id: string, start: number, end: number) => ({ id, title: id, date: '', start, end, color: 'blue' as const })
  const r = Object.fromEntries(columns([p('a', 0, 120), p('b', 60, 90), p('c', 90, 150), p('d', 200, 210)]).map(x => [x.plan.id, [x.col, x.cols]]))
  expect(r).toEqual({ a: [0, 2], b: [1, 2], c: [1, 2], d: [0, 1] })
})
test('random chapters cover the Bible without repeats', () => {
  expect(CHAPTERS).toHaveLength(1328); const read: [string, number][] = []
  for (let i = 0; i < 1328; i++) read.push(randomChapter(read)); expect(new Set(read.map(String)).size).toBe(1328); expect(randomChapter(read)).toHaveLength(2)
})
test('the Bible is the Catholic one, with readable names', () => {
  expect(new Set(CHAPTERS.map(passage)).size).toBe(1328); expect(new Set(CHAPTERS.map(c => c[0])).size).toBe(73)
  for (const b of ['TOB', 'JDT', '1MA', '2MA', 'WIS', 'SIR', 'BAR']) expect(isChapter([b, 1])).toBe(true)
  expect([['PSA', 23], ['JUD', 1], ['1CO', 13], ['2MA', 7], ['DAG', 13]].map(r => passage(r as [string, number]))).toEqual(['Psalm 23', 'Jude', '1 Corinthians 13', '2 Maccabees 7', 'Daniel 13'])
  expect([isChapter(['DAN', 1]), isChapter(['PSA', 151]), isChapter(undefined)]).toEqual([false, false, false])
})
test('verses keep poetry lines and drop footnotes', () => {
  expect(readVerses([{ type: 'heading', content: ['x'] }, { type: 'verse', number: 1, content: ['One,', { noteId: 1 } as object, 'two.'] }, { type: 'verse', number: 2, content: [{ text: 'A', poem: 1 }, { lineBreak: true }, { text: 'B', poem: 2 }] }])).toEqual([{ n: 1, text: 'One, two.', poem: false }, { n: 2, text: 'A\nB', poem: true }])
})
test('calendar files: repeats, exceptions, time zones and all-day events', () => {
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', 'UID:1', 'SUMMARY:Standup', 'DTSTART:20270104T090000', 'DTEND:20270104T093000', 'RRULE:FREQ=WEEKLY;COUNT=3', 'EXDATE:20270111T090000', 'END:VEVENT', 'BEGIN:VEVENT', 'UID:2', 'SUMMARY:Trip', 'DTSTART;VALUE=DATE:20270201', 'DTEND;VALUE=DATE:20270203', 'END:VEVENT', 'BEGIN:VEVENT', 'UID:3', 'SUMMARY:Call', 'DTSTART:20270301T120000Z', 'DTEND:20270301T130000Z', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
  const r = readIcs(ics, '2027-01-01', '2027-12-31'), local = new Date(Date.UTC(2027, 2, 1, 12))
  expect(r.filter(x => x.title === 'Standup').map(x => [x.date, x.start, x.end])).toEqual([['2027-01-04', 540, 570], ['2027-01-18', 540, 570]])
  expect(r.filter(x => x.title === 'Trip').map(x => [x.date, x.start])).toEqual([['2027-02-01', undefined], ['2027-02-02', undefined]])
  expect(r.find(x => x.title === 'Call')!.start).toBe(local.getHours() * 60 + local.getMinutes()); expect(() => readIcs('nope', '2027-01-01', '2027-12-31')).toThrow()
})
test('GitHub calendar is read correctly', () => {
  const td = (i: number, d: string, l: number) => `<td data-ix="0" data-date="${d}" id="c-${i}" data-level="${l}" class="ContributionCalendar-day"></td>`, tip = (i: number, t: string) => `<tool-tip id="t" for="c-${i}" class="x">${t}</tool-tip>`
  expect(readContributions(td(1, '2027-01-02', 4) + tip(1, '1,204 contributions on January 2nd.') + td(0, '2027-01-01', 0) + tip(0, 'No contributions on January 1st.'))).toEqual([{ date: '2027-01-01', level: 0, count: 0 }, { date: '2027-01-02', level: 4, count: 1204 }])
})
test('bad save files are refused, older ones are filled in', () => {
  expect(() => restore({})).toThrow(); expect(() => restore({ version: 99 })).toThrow(); expect(() => restore({ version: 1, habits: {} })).toThrow()
  expect(restore({ version: 1, ready: true, profile: { name: 'A' } }).profile.currency).toBe('EUR')
})
