import { create } from 'zustand'
import type { ISO } from '../lib/dates'
import { prompt, SCHEMA, stale, SYSTEM, tidyMeals } from '../lib/nutrition'
import { edit, update, useApp } from './store'

const WAIT = 4000
/** What the meal estimates are doing. It lives outside the page, so an estimate finishes even if you leave it. */
export const useEstimate = create<{ busy: ISO | null; err: { day: ISO; text: string } | null }>(() => ({ busy: null, err: null }))
const queue = new Map<ISO, ReturnType<typeof setTimeout>>()
/** Estimates a day's changed meals shortly. Calling again while typing starts the wait over. */
export function estimateSoon(day: ISO, wait = WAIT) {
  clearTimeout(queue.get(day))
  if (!useApp.getState().data.settings.autoFood) return
  queue.set(day, setTimeout(() => run(day), wait))
}
async function run(day: ISO) {
  if (useEstimate.getState().busy) return estimateSoon(day, 1500) // one at a time
  queue.delete(day)
  const { data } = useApp.getState(), asked = stale(data.days[day])
  if (!Object.keys(asked).length) return
  useEstimate.setState({ busy: day, err: null })
  try {
    const got = tidyMeals(await window.planner.askClaude(SYSTEM, prompt(asked, data.foods), SCHEMA), asked)
    // A meal with no food in it is kept as empty, so it isn't asked about again.
    update(d => { const x = edit(d, day); for (const k in asked) (x.food ??= {})[k] = got[k] ?? { from: asked[k], items: [] } })
    useEstimate.setState({ busy: null })
    if (Object.keys(stale(useApp.getState().data.days[day])).length) estimateSoon(day) // the text changed meanwhile
  } catch (e) { useEstimate.setState({ busy: null, err: { day, text: String((e as Error).message ?? e).replace(/^Error invoking remote method '[^']+': (\w*Error: )?/, '') } }) }
}
