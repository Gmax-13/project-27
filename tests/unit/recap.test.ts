import { expect, test } from 'vitest'
import { blankDay, blank } from '../../src/state/model'
import { available, facts, plainScript, prompt, tidy } from '../../src/recap/facts'
const month = () => { const d = blank(); d.profile.name = 'A'; for (let i = 1; i <= 4; i++) d.days[`2027-01-0${i}`] = { ...blankDay(), habits: i === 3 ? [] : ['daily-gym'], mood: i % 2 }; d.income = [{ id: 'i', name: 'Pay', amount: 777, month: '2027-01' }]; return d }
test('facts cover only the month so far', () => {
  const f = facts(month(), '2027-01', '2027-01-04', false)
  expect([f.daysSoFar, f.habits.percent, f.habits.bestRun, f.mood.logged]).toEqual([4, 25, 2, 4]); expect(available(f)).toEqual(['habits', 'mood']); expect(facts(month(), '2027-02', '2027-01-04', false).habits.percent).toBe(0)
})
test('money is only sent when asked for', () => {
  expect(prompt(facts(month(), '2027-01', '2027-01-04', false))).not.toContain('777'); const f = facts(month(), '2027-01', '2027-01-04', true); expect(prompt(f)).toContain('777'); expect(available(f)).toContain('money')
})
test('the script is checked before it is drawn', () => {
  const f = facts(month(), '2027-01', '2027-01-04', false)
  const s = tidy({ title: 'Steady 🎉 start', opening: 'You did 99 things', scenes: [{ kind: 'mood', headline: 'Sun and cloud', caption: 'x '.repeat(200) }, { kind: 'mood', headline: 'again', caption: '' }, { kind: 'money', headline: 'no', caption: 'no' }], closing: 'On we go', tune: 'metal' }, f)
  expect(s.title).toBe('Steady start'); expect(s.opening).toBe(plainScript(f).opening); expect(s.scenes.map(x => x.kind)).toEqual(['mood']); expect(s.scenes[0].caption.length).toBeLessThan(152); expect(s.tune).toBe('hopeful'); expect(tidy(null, f).scenes.length).toBe(2)
})
