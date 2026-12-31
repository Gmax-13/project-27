import { useCallback, useEffect, useState } from 'react'
import { BookOpen, Dices, Plus, RefreshCw } from 'lucide-react'
import type { Chapter, GitHubDay } from '../planner'
import { isChapter, passage, randomChapter } from '../lib/bible'
import { QUOTES } from '../lib/quotes'
import { diffDays, fmt } from '../lib/dates'
import { dayOf, edit, remove, update, useApp, useData, useToday } from '../state/store'
import { toggleHabit } from '../state/actions'
import { habitOn } from '../state/rules'
import { Del, Modal } from './ui'

const clean = (e: unknown) => String((e as Error).message ?? e).replace(/^Error invoking remote method '[^']+': (Error|TypeError|DOMException|TimeoutError)?:? ?/, '')

/** Today's random Bible chapter. The pick stays the same all day unless it is changed. */
export function BibleReader({ habit, onClose }: { habit?: string; onClose: () => void }) {
  const data = useData(), today = useToday(), saved = dayOf(data, today).bible, ref = isChapter(saved) ? saved! : null
  const [text, setText] = useState<Chapter | null>(null), [err, setErr] = useState(''), [go, retry] = useState(0), [book, n] = ref ?? []
  const pick = () => update(d => {
    const read = Object.entries(d.days).filter(([k, x]) => x.bible && k !== today && x.habits.some(h => d.habits.find(q => q.id === h)?.kind === 'bible')).map(([, x]) => x.bible!)
    edit(d, today).bible = randomChapter(ref ? [...read, ref] : read)
  })
  useEffect(() => {
    if (!book) { pick(); return }
    let on = true
    setText(null); setErr('')
    window.planner.chapter(book, n!).then(c => on && setText(c), e => on && setErr(clean(e)))
    return () => { on = false }
  }, [book, n, go])
  const read = !!habit && habitOn(data, habit, today)
  return <Modal title={ref ? passage(ref) : 'Today’s chapter'} onClose={onClose}>
    {err ? <div className="stack" role="alert"><p>The chapter couldn’t be loaded. Check your internet connection.</p><p className="muted">{err}</p><button className="btn" onClick={() => retry(go + 1)}><RefreshCw />Try again</button></div>
      : !text ? <p className="muted" role="status">Finding your chapter…</p>
        : <div className="scripture" key={`${book}${n}`} tabIndex={0}>{text.verses.map((v, i) => <span key={i} className={v.poem ? 'poem' : ''}><sup>{v.n}</sup>{v.text} </span>)}</div>}
    <div className="row wrap"><button className="btn" onClick={pick}><Dices />Another chapter</button><span className="muted grow">World English Bible, Catholic edition</span>{habit && <button className="btn dark" disabled={!text} onClick={() => { if (!read) toggleHabit(habit, today); onClose() }}>{read ? 'Close' : 'I’ve read it'}</button>}</div>
  </Modal>
}

let cache: { user: string; at: number; days: GitHubDay[] } | null = null
export function useGitHub(user?: string) {
  const [days, setDays] = useState<GitHubDay[] | null>(cache && cache.user === user ? cache.days : null), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const load = useCallback(async (force = false) => {
    if (!user) return
    if (!force && cache?.user === user && Date.now() - cache.at < 9 * 60_000) { setDays(cache.days); return }
    setBusy(true)
    try { const d = await window.planner.contributions(user); cache = { user, at: Date.now(), days: d }; setDays(d); setErr('') }
    catch (e) { setErr(clean(e) === 'Not found' ? `GitHub has no user called “${user}”.` : clean(e)) } finally { setBusy(false) }
  }, [user])
  useEffect(() => { setDays(cache && cache.user === user ? cache.days : null); setErr(''); load(); const t = setInterval(() => load(), 10 * 60_000); return () => clearInterval(t) }, [load])
  return { days, err, busy, load }
}
/** GitHub contributions. A contribution today ticks the project-work task for you, once a day. */
export function GitHubCard() {
  const data = useData(), today = useToday(), user = data.profile.github, { days, err, busy, load } = useGitHub(user), [name, setName] = useState('')
  const habit = data.habits.find(h => h.kind === 'project' && !h.archived), count = days?.find(d => d.date === today)?.count ?? 0
  useEffect(() => {
    const s = useApp.getState().data
    if (count > 0 && habit && !habitOn(s, habit.id, today) && s.days[today]?.auto !== true) { toggleHabit(habit.id, today); update(d => { edit(d, today).auto = true }) }
  }, [count, habit?.id, today])
  if (!user) return <form className="stack" onSubmit={e => { e.preventDefault(); const v = name.trim().replace(/^@/, ''); if (v) update(d => { d.profile.github = v }) }}><p className="muted">Enter your GitHub username to see your contributions. No password needed.</p><input className="field" value={name} aria-label="GitHub username" placeholder="GitHub username" onChange={e => setName(e.target.value)} /><button className="btn dark">Connect</button></form>
  const past = (days ?? []).filter(d => d.date <= today), shown = past.slice(-(16 * 7 + new Date(`${today}T12:00`).getDay() + 1))
  let run = 0
  for (let i = past.length - 1; i >= 0; i--) { if (past[i].count) run++; else if (past[i].date !== today) break }
  return <div className="stack">
    <div className="row"><span className="num" style={{ fontSize: 38, lineHeight: 1 }}>{days ? count : '–'}</span><span className="muted grow">contributions today<br />{run} day streak</span><button className="icon" aria-label="Refresh GitHub" title="Refresh" onClick={() => load(true)}><RefreshCw className={busy ? 'spin' : ''} /></button></div>
    {days && <div className="gh" role="img" aria-label={`GitHub contributions, last 17 weeks. ${count} today.`}>{shown.map((d, i) => <i key={d.date} data-l={d.level} style={{ animationDelay: `${i * 4}ms` }} title={`${d.count} on ${fmt(d.date, { day: 'numeric', month: 'short' })}`} />)}</div>}
    {err && <p role="alert" className="bad">{err}</p>}
    <div className="row"><span className="muted grow">@{user}</span><button className="link" onClick={() => remove('GitHub disconnected', d => { d.profile.github = undefined })}>Change</button></div>
  </div>
}
export function Quote() {
  const mine = useData().quotes, today = useToday(), [shift, setShift] = useState(0), [add, setAdd] = useState(false), all = [...mine, ...QUOTES]
  const i = (Math.abs(diffDays('2027-01-01', today)) + shift) % all.length, q = all[i]
  return <div className="quote"><div key={i} className="says"><p>“{q.text}”</p>{q.by && <span>{q.by}</span>}</div>
    <div className="row" style={{ gap: 0 }}><button className="icon" aria-label="Another quote" title="Another quote" onClick={() => setShift(shift + 1)}><RefreshCw /></button><button className="icon" aria-label="Add my own quote" title="Add my own quote" onClick={() => setAdd(true)}><Plus /></button>{i < mine.length && <Del label="Delete this quote" onClick={() => remove('Quote deleted', d => { d.quotes.splice(i, 1) })} />}</div>
    {add && <Modal title="Add a quote" onClose={() => setAdd(false)}><form className="stack" onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget), text = String(f.get('t')).trim(); if (text) { update(d => { d.quotes.unshift({ text, by: String(f.get('b')).trim() }) }); setAdd(false) } }}><label className="lab">Quote<textarea className="field" name="t" autoFocus maxLength={280} /></label><label className="lab">Who said it<input className="field" name="b" maxLength={80} /></label><button className="btn dark">Add quote</button></form></Modal>}
  </div>
}
export const BibleButton = ({ onClick }: { onClick: () => void }) => <button type="button" className="btn small" onClick={onClick}><BookOpen />Open chapter</button>
