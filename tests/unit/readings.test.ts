import { expect, test } from 'vitest'
import { chaptersOf, findBook, inReading, label, parseReadings, tidyPlanner } from '../../src/lib/readings'
import { CHAPTERS, passage } from '../../src/lib/bible'
const show = (s: string) => parseReadings(s)?.map(label)
test('readings are understood the way planners print them', () => {
  expect(show('Is 49 : 1 - 6 // 2 Tim 2 : 16 - 26')).toEqual(['Isaiah 49:1-6', '2 Timothy 2:16-26']); expect(show('Eph 2:19 – 3:7')).toEqual(['Ephesians 2:19-3:7']); expect(show('3 Jn 1:1-8')).toEqual(['3 John 1:1-8']); expect(show('Ps 23')).toEqual(['Psalm 23']); expect(show('Rom 1:1-6, 9-12')).toEqual(['Romans 1:1-6, 9-12'])
  expect(show('I Cor. 13:4a')).toEqual(['1 Corinthians 13:4']); expect(show('Phil 1:27-30; Phlm 1:3')).toEqual(['Philippians 1:27-30', 'Philemon 1:3']); expect(show('Gen 1-2')).toEqual(['Genesis 1-2']); expect(show('Dan 3:5')).toEqual(['Daniel 3:5'])
  for (const s of ['', 'Holy Mass', 'Xyz 3:4', 'Eph 9:1', 'Jo 1:1', 'Rom 5:9-3', 'Is 49']) s === 'Is 49' ? expect(show(s)).toEqual(['Isaiah 49']) : expect(parseReadings(s), s).toBe(null)
})
test('every book is found by its own name', () => { for (const c of new Set(CHAPTERS.map(x => x[0]))) expect(findBook(passage([c, 1]).replace(/ 1$/, ''))).toBe(c) })
test('the right verses are marked across chapters', () => {
  const r = parseReadings('Is 45:18 - 46:4')![0]; expect(chaptersOf(r)).toEqual([['ISA', 45], ['ISA', 46]]); expect([[45, 17], [45, 18], [45, 25], [46, 1], [46, 4], [46, 5]].map(([c, v]) => inReading(r, c, v))).toEqual([false, true, true, true, true, false])
})
test('what Claude copies is checked', () => { expect(tidyPlanner({ month: 'January', days: [{ day: 1, reading: 'Col 1 : 1 - 9', feast: 'First  Friday' }, { day: 40, reading: 'x', feast: '' }, null] })).toEqual({ month: '', days: { 1: { text: 'Col 1:1-9', feast: 'First Friday' } } }); expect(tidyPlanner(null).days).toEqual({}) })
