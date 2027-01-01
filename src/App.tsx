import { useEffect, useRef, type ComponentType } from 'react'
import { Briefcase, CalendarDays, CircleDollarSign, Grip, HeartPulse, LayoutDashboard, MountainSnow, NotebookText, Palette, Sun, type LucideIcon } from 'lucide-react'
import { go, undo, useApp, useTod, type Page } from './state/store'
import { YEAR } from './state/model'
import { activeHabits, habitsDone } from './state/rules'
import { Backdrop } from './scenes/Backdrop'
import { Setup } from './components/Setup'
import { Today } from './pages/Today'
import { Calendar } from './pages/Calendar'
import { Health } from './pages/Health'
import { Goals } from './pages/Goals'
import { Finances } from './pages/Finances'
import { Work } from './pages/Work'
import { Vision } from './pages/Vision'
import { Year } from './pages/Year'
import { Reset } from './pages/Reset'
import { Settings } from './pages/Settings'

/** An optional extra, used when its folder is there. */
const Extra = Object.values(import.meta.glob<{ default: ComponentType }>('./extra/index.tsx', { eager: true }))[0]?.default
const PAGES: [Page, string, LucideIcon, ComponentType][] = [
  ['today', 'Today', Sun, Today], ['calendar', 'Calendar', CalendarDays, Calendar], ['health', 'Health', HeartPulse, Health], ['goals', 'Goals', MountainSnow, Goals],
  ['finances', 'Finances', CircleDollarSign, Finances], ['work', 'Work', Briefcase, Work], ['vision', 'Vision board', LayoutDashboard, Vision],
  ['year', 'Year in dots', Grip, Year], ['reset', 'Monthly reset', NotebookText, Reset], ['settings', 'Settings', Palette, Settings],
]
export function App() {
  const { data, page, today, toast, saveError } = useApp(), tod = useTod(), scroll = useRef<HTMLDivElement>(null)
  useEffect(() => { document.documentElement.dataset.tod = tod; window.planner.night(tod === 'night' || tod === 'sunset') }, [tod])
  useEffect(() => { document.documentElement.dataset.theme = data.settings.theme }, [data.settings.theme])
  useEffect(() => { scroll.current?.scrollTo(0, 0) }, [page])
  const habits = activeHabits(data).length, View = PAGES.find(p => p[0] === page)![3]
  return <>
    <div className="dragbar" />
    <Backdrop t={habits ? habitsDone(data, today) / habits : 0} show={page === 'today' && data.ready} />
    {data.ready ? <>
      <aside className="side glass">
        <div className="year">{YEAR}</div><div className="word">{data.profile.word || 'Planner'}</div>
        <nav aria-label="Pages">{PAGES.filter(p => p[0] !== 'calendar' || data.settings.calendar).map(([id, name, Icon]) => <button key={id} title={name} aria-label={name} aria-current={page === id ? 'page' : undefined} onClick={() => go(id)}><Icon /><span>{name}</span></button>)}</nav>
      </aside>
      <main className="scroll" ref={scroll}><div className="page" key={page}><View /></div></main>
      {Extra && page === 'today' && <Extra />}
    </> : <Setup />}
    {(saveError || toast) && <div className="toast" role="status">{saveError ? `Couldn't save: ${saveError}` : toast!.text}{!saveError && toast?.undo && <button onClick={undo}>Undo</button>}</div>}
  </>
}
