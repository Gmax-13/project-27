import type { ISO } from '../lib/dates'
import type { Script } from '../recap/facts'
import type { ChurchDay } from '../lib/readings'
import type { Body, KnownFood, Meal } from '../lib/nutrition'

export const VERSION = 1
export const YEAR = 2027
export const COLORS = ['coral', 'yellow', 'green', 'blue', 'lilac', 'pink', 'teal', 'orange'] as const
export type Color = (typeof COLORS)[number]
export const MOODS = ['Glowing', 'Good', 'Okay', 'Low', 'Stormy'] as const
export const AREAS = ['Health', 'Mind', 'Love', 'Friends', 'Career', 'Money', 'Growth', 'Fun'] as const
export const SCENES = ['mountain', 'lake', 'coast', 'desert', 'forest'] as const
export type Scene = (typeof SCENES)[number]
export const TIMES = ['sunrise', 'day', 'sunset', 'night'] as const
export type Tod = (typeof TIMES)[number]
export const THEMES = ['alpine', 'lavender', 'rose', 'sage', 'ocean', 'honey', 'graphite'] as const
export type Theme = (typeof THEMES)[number]
export const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snack'] as const
export const WORKOUTS = ['Walk', 'Run', 'Gym', 'Yoga', 'Pilates', 'Dance', 'Cycle', 'Swim', 'Other']

export interface Habit { id: string; name: string; icon: string; color: Color; archived?: boolean; kind?: 'bible' | 'gym' | 'project' }
export interface Todo { id: string; text: string; date: ISO; done: boolean; doneOn?: ISO; taskId?: string }
export interface Top { text: string; done: boolean; taskId?: string }
export interface Day {
  habits: string[]; top: (Top | null)[]; meals: Record<string, string>
  mood?: number; energy?: number; bible?: [string, number]; water?: number; sleep?: number; steps?: number; noSpend?: boolean; auto?: boolean
  /** In kg. */
  weight?: number; food?: Record<string, Meal>
}
export interface Step { id: string; text: string; done: boolean; doneOn?: ISO }
export interface Goal { id: string; title: string; color: Color; steps: Step[] }
export interface BigGoal { id: string; title: string; why?: string; done: boolean; doneOn?: ISO }
export type PlanRepeat = 'daily' | 'weekdays' | 'weekly'
/** `date` is the first day of a repeating plan; `skip` lists days it doesn't happen. */
export interface Plan { id: string; title: string; date: ISO; start?: number; end?: number; color: Color; note?: string; uid?: string; repeat?: PlanRepeat; until?: ISO; skip?: ISO[] }
export interface Workout { id: string; date: ISO; type: string; mins: number }
export interface Money { id: string; name: string; amount: number; month: string }
export interface Spend { id: string; name: string; amount: number; date: ISO; cat: string }
export interface Category { id: string; name: string; limit: number }
export interface Subscription { id: string; name: string; amount: number; from: string; until?: string }
export type Repeat = 'none' | 'weekly' | 'monthly' | 'quarterly' | 'yearly'
export interface Bill { id: string; name: string; amount: number; due: ISO; repeat: Repeat; paid: Record<ISO, number>; ended?: boolean }
export interface Wish { id: string; name: string; price: number; saved: number; bought?: boolean }
export const STATUSES = ['Idea', 'Active', 'Paused', 'Done'] as const
export type Status = (typeof STATUSES)[number]
export interface Project { id: string; name: string; status: Status; deadline?: ISO; color: Color; note?: string }
export interface Task { id: string; text: string; projectId?: string; due?: ISO; priority: 1 | 2 | 3; done: boolean; doneOn?: ISO }
export interface BoardItem {
  id: string; kind: 'photo' | 'note' | 'word' | 'tape' | 'sticker'
  x: number; y: number; rot: number; z: number; w: number
  text?: string; photo?: string; color?: Color
}
export interface Reset { well?: string; change?: string; focus?: string }
export interface Layout { order: string[]; wide: string[] }

export interface Data {
  version: number
  ready: boolean
  profile: { name: string; word: string; vision: string; currency: string; face?: string; github?: string }
  settings: {
    theme: Theme; scene: Scene; sound: boolean; layouts: Record<string, Layout>
    waterGoal: number; sleepGoal: number; stepGoal: number; workoutGoal: number
    /** Whether meals are estimated by Claude as they are written. */
    autoFood: boolean
    /** Whether the Calendar page is in the menu. Its plans are kept either way. */
    calendar: boolean
    /** Goals picked for Today, up to three. Until some are picked, the first three show. */
    todayGoals?: string[]
    /** Whether the step goal moves with weight and calories. Needs the body details. */
    autoSteps: boolean
  }
  /** Points kept from finished items that were later deleted. */
  banked: number
  quotes: { text: string; by: string }[]
  habits: Habit[]
  days: Record<ISO, Day>
  todos: Todo[]
  goals: Goal[]
  /** The big yearly goals. Each one is a shard of the medal. */
  big: BigGoal[]
  bucket: Step[]
  wheel: number[]
  plans: Plan[]
  workouts: Workout[]
  /** Details the calorie and protein targets come from. Empty until they are filled in. */
  body: Body[]
  foods: Record<string, KnownFood>
  groceries: Step[]
  jar: { saved: number; goal: number }
  income: Money[]
  spends: Spend[]
  cats: Category[]
  subs: Subscription[]
  bills: Bill[]
  wishes: Wish[]
  projects: Project[]
  tasks: Task[]
  board: BoardItem[]
  resets: Record<string, Reset>
  /** Each day's reading from the church's monthly planner. */
  readings: Record<ISO, ChurchDay>
  /** The words Claude wrote for each month's video. */
  recaps: Record<string, Script>
}

/** Built-in everyday tasks. */
export const DAILY: Habit[] = [
  { id: 'daily-bible', name: 'Read a Bible chapter', icon: '📖', color: 'lilac', kind: 'bible' },
  { id: 'daily-gym', name: 'Go to the gym', icon: '🏋️', color: 'coral', kind: 'gym' },
  { id: 'daily-project', name: 'Project work', icon: '💻', color: 'blue', kind: 'project' },
]
export const uid = () => crypto.randomUUID().slice(0, 13)
export const blankDay = (): Day => ({ habits: [], top: [null, null, null], meals: {} })
export const blank = (): Data => ({
  version: VERSION, ready: false,
  profile: { name: '', word: '', vision: '', currency: 'EUR' },
  settings: { theme: 'alpine', scene: 'mountain', sound: true, layouts: {}, waterGoal: 8, sleepGoal: 8, stepGoal: 8000, workoutGoal: 3, autoFood: false, calendar: false, autoSteps: true },
  banked: 0, quotes: [], habits: DAILY.map(h => ({ ...h })), days: {}, todos: [], goals: [], big: [], bucket: [], wheel: AREAS.map(() => 5),
  plans: [], workouts: [], body: [], foods: {}, groceries: [], jar: { saved: 0, goal: 0 }, income: [], spends: [],
  cats: ['Home', 'Food', 'Transport', 'Shopping', 'Fun', 'Health', 'Other'].map(n => ({ id: n.toLowerCase(), name: n, limit: 0 })),
  subs: [], bills: [], wishes: [], projects: [], tasks: [], board: [], resets: {}, readings: {}, recaps: {},
})

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

/** Checks a saved file and fills in anything an older version didn't have. Throws if it isn't planner data. */
export function restore(raw: unknown): Data {
  if (!isObj(raw) || typeof raw.version !== 'number') throw new Error('This is not a planner file.')
  if (raw.version > VERSION) throw new Error('This file was made by a newer version of the planner.')
  const base = blank() as unknown as Record<string, unknown>
  const out: Record<string, unknown> = { ...base }
  for (const k of Object.keys(base)) {
    const v = raw[k]
    if (v === undefined) continue
    if (Array.isArray(base[k]) !== Array.isArray(v) || typeof base[k] !== typeof v || v === null) throw new Error(`The "${k}" section is damaged.`)
    out[k] = k === 'profile' || k === 'settings' || k === 'jar' ? { ...(base[k] as object), ...(v as object) } : v
  }
  out.version = VERSION
  const data = out as unknown as Data
  for (const [k, d] of Object.entries(data.days)) data.days[k] = { ...blankDay(), ...d }
  return data
}
