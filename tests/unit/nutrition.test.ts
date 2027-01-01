import { expect, test } from 'vitest'
import { blank, blankDay } from '../../src/state/model'
import { addDays } from '../../src/lib/dates'
import { checkBody, currentWeight, dayFood, pace, prompt, resting, stale, stepGoal, stepWhy, targets, tidyMeals, trend, weightAvg, type Body } from '../../src/lib/nutrition'
const T = '2027-06-30', man: Body = { height: 180, born: 1997, sex: 'male', activity: 'medium', target: 75 }
const weigh = (list: [number, number][]) => { const d = blank(); for (const [ago, kg] of list) d.days[addDays(T, -ago)] = { ...blankDay(), weight: kg }; return d }
test('targets follow the formula', () => {
  expect(resting(man, 80, 30)).toBe(1780); expect(resting({ ...man, sex: 'female', height: 165 }, 60, 30)).toBe(1320.25)
  expect(targets(man, 80, T)).toEqual({ burn: 2760, kcal: 2350, protein: 150, why: 'deficit' }); expect(targets(man, 75, T)).toMatchObject({ burn: 2680, kcal: 2680, why: 'hold' })
  expect(targets({ ...man, kcal: 2000, protein: 170 }, 80, T)).toMatchObject({ kcal: 2000, protein: 170 })
})
test('targets stay safe', () => {
  expect(targets({ ...man, born: 2011 }, 80, T)).toMatchObject({ why: 'young' }); const t = targets({ ...man, born: 2011 }, 80, T); expect(t.kcal).toBe(t.burn)
  expect(targets({ height: 150, born: 1950, sex: 'female', activity: 'low', target: 45 }, 50, T)).toMatchObject({ kcal: 1200, why: 'floor' }); expect(targets({ height: 155, born: 1940, sex: 'male', activity: 'low', target: 48 }, 52, T).kcal).toBe(1500)
  expect(checkBody(man, 80, T)).toBe(null); expect(checkBody({ ...man, target: 55 }, 80, T)).toContain('60 kg'); expect(checkBody({ ...man, height: 1.8 }, 80, T)).toContain('height'); expect(checkBody(man, NaN, T)).toContain('weight')
})
test('weight is averaged and the trend needs enough weigh-ins', () => {
  const d = weigh([[0, 80], [2, 81], [6, 82], [7, 100]]); expect(weightAvg(d, T)).toBe(81); expect(weightAvg(d, addDays(T, -20))).toBe(null); expect(trend(d, T)).toBe(null); expect(currentWeight(weigh([[40, 77]]), T)).toBe(77)
  expect(trend(weigh(Array.from({ length: 20 }, (_, i) => [i, 80 + i * .07])), T)).toBe(-.49); expect(trend(weigh([[0, 80], [1, 80], [2, 80], [3, 80], [4, 81]]), T)).toBe(null)
  expect(pace(-.4, 80, 72).tone).toBe('good'); expect(pace(-1, 80, 72).text).toContain('muscle'); expect(pace(.3, 80, 72).text).toContain('up'); expect(pace(.02, 72, 72).tone).toBe('good')
})
test('only changed meals are estimated, and body details are never sent', () => {
  const day = { ...blankDay(), meals: { Breakfast: ' 2 eggs ', Lunch: 'rice', Dinner: '' }, food: { Breakfast: { from: '2 eggs', items: [] } }, weight: 81.3 }; expect(stale(day)).toEqual({ Lunch: 'rice' })
  const p = prompt(stale(day), { rice: { portion: '1 cup', kcal: 210, protein: 4 }, 'protein shake': { portion: '1', kcal: 120, protein: 24 } }); expect(p).toContain('1 cup = 210 kcal'); expect(p).not.toContain('shake'); expect(p).not.toContain('81')
})
test('odd answers are thrown away', () => {
  const asked = { Lunch: 'rice' }, r = tidyMeals({ meals: [{ meal: 'Lunch', items: [{ name: 'Rice', portion: '1 cup', kcal: 205.4, protein: 4.26 }, { name: 'Magic', portion: '', kcal: 50, protein: 90 }, { name: 'Huge', portion: '', kcal: 99999, protein: 1 }, { name: '', kcal: 1, protein: 0 }, { name: 'x', kcal: 'abc', protein: 1 }] }, { meal: 'Tea', items: [] }] }, asked)
  expect(r).toEqual({ Lunch: { from: 'rice', items: [{ name: 'Rice', portion: '1 cup', kcal: 205, protein: 4.3 }] } }); expect(tidyMeals(null, asked)).toEqual({}); expect(dayFood({ ...blankDay(), food: r })).toEqual({ kcal: 205, protein: 4.3 }); expect(dayFood(blankDay())).toBe(null)
})
test('the step goal follows weight and calories, within limits', () => {
  const d = weigh(Array.from({ length: 20 }, (_, i) => [i, 80 + i * .057])), eat = (kcal: number) => { d.days[T].food = { Lunch: { from: 'x', items: [{ name: 'x', portion: '', kcal, protein: 1 }] } }; return stepGoal(d, T) }; expect(stepGoal(d, T).goal).toBe(8000); d.body = [man]
  const goal = targets(man, currentWeight(d, T)!, T).kcal; expect(eat(goal - 900)).toMatchObject({ goal: 8000, food: 0 }); expect(eat(goal + 20).food).toBe(0); expect(eat(goal + 90)).toMatchObject({ goal: 11000, food: 3000, over: 90 }); expect(eat(goal + 3000).goal).toBe(12000); expect(stepWhy(eat(goal + 90))).toContain('3,000 more')
  const light = weigh([[0, 55]]); light.body = [{ ...man, height: 160, target: 50 }]; light.days[T].food = { Lunch: { from: 'x', items: [{ name: 'x', portion: '', kcal: targets(light.body[0], 55, T).kcal + 60, protein: 1 }] } }; expect(stepGoal(light, T).food).toBe(3000)
  const still = weigh(Array.from({ length: 20 }, (_, i) => [i, 80])); still.body = [man]; expect(stepGoal(still, T)).toMatchObject({ goal: 9000, trend: 1000 }); const fast = weigh(Array.from({ length: 20 }, (_, i) => [i, 80 + i * .2])); fast.body = [man]; expect(stepGoal(fast, T).goal).toBe(7000)
  eat(goal + 900); d.settings.autoSteps = false; expect(stepGoal(d, T).goal).toBe(8000); d.settings.autoSteps = true; d.body = [{ ...man, born: 2012 }]; expect(stepGoal(d, T).goal).toBe(8000)
})
