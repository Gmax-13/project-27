import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Lock } from 'lucide-react'
import { addDays, fmt, type ISO } from '../lib/dates'
import { toast, useToday } from '../state/store'
import { DiaryBook } from './art'
import { Modal } from './ui'

const IDLE = 5 * 60_000
const clean = (e: unknown) => String((e as Error).message ?? e).replace(/^Error invoking remote method '[^']+': (Error: )?/, '')

function Pages({ first, onLock }: { first: Record<ISO, string>; onLock: () => void }) {
  const today = useToday(), [day, setDay] = useState(today), [book, setBook] = useState(first), [err, setErr] = useState(''), [change, setChange] = useState(false)
  const now = useRef(first), dirty = useRef(false), timer = useRef<ReturnType<typeof setTimeout>>(undefined), idle = useRef<ReturnType<typeof setTimeout>>(undefined)
  const flush = async () => {
    clearTimeout(timer.current)
    if (!dirty.current) return true
    dirty.current = false
    try { await window.planner.diary.save(JSON.stringify(now.current)); setErr(''); return true } catch (e) { dirty.current = true; setErr(`Not saved: ${clean(e)}`); return false }
  }
  const lock = async () => { if (await flush()) onLock() }
  const lockRef = useRef(lock); lockRef.current = lock
  const poke = () => { clearTimeout(idle.current); idle.current = setTimeout(() => lockRef.current(), IDLE) }
  useEffect(() => { poke(); return () => { clearTimeout(idle.current); clearTimeout(timer.current) } }, [])
  const write = (text: string) => {
    const next = { ...now.current, [day]: text }
    if (!text.trim()) delete next[day]
    now.current = next; setBook(next); dirty.current = true
    clearTimeout(timer.current); timer.current = setTimeout(flush, 400)
  }
  const written = Object.keys(book).sort().reverse()
  return <Modal title="My diary" onClose={lock}><div className="stack diary" onKeyDown={poke} onPointerDown={poke}>
    <div className="row"><button className="btn small" aria-label="Previous day" onClick={() => setDay(addDays(day, -1))}><ChevronLeft /></button><b className="grow" style={{ textAlign: 'center' }}>{fmt(day, { weekday: 'long', day: 'numeric', month: 'long' })}</b><button className="btn small" aria-label="Next day" disabled={day >= today} onClick={() => setDay(addDays(day, 1))}><ChevronRight /></button></div>
    <textarea key={day} className="paper" autoFocus defaultValue={book[day] ?? ''} aria-label="Diary entry" placeholder="Dear diary…" onChange={e => write(e.target.value)} />
    {err && <p role="alert" className="bad">{err}</p>}
    {written.length > 0 && <div className="row wrap past">{written.slice(0, 12).map(d => <button key={d} className="btn small" aria-pressed={d === day} onClick={() => setDay(d)}>{fmt(d, { day: 'numeric', month: 'short' })}</button>)}</div>}
    {change ? <Change onDone={() => setChange(false)} before={flush} /> : <div className="row"><button className="link" onClick={() => setChange(true)}>Change password</button><span className="grow" /><button className="btn dark" onClick={lock}><Lock />Lock diary</button></div>}
  </div></Modal>
}
function Change({ onDone, before }: { onDone: () => void; before: () => Promise<boolean> }) {
  const [a, setA] = useState(''), [b, setB] = useState(''), [err, setErr] = useState('')
  return <form className="stack" onSubmit={async e => {
    e.preventDefault()
    try { if (!(await before())) return; if (await window.planner.diary.change(a, b)) { toast('Diary password changed'); onDone() } else setErr('The current password is wrong.') } catch (x) { setErr(clean(x)) }
  }}><div className="two"><label className="lab">Current password<input className="field" type="password" value={a} onChange={e => setA(e.target.value)} /></label><label className="lab">New password<input className="field" type="password" value={b} onChange={e => setB(e.target.value)} /></label></div>
    {err && <p role="alert" className="bad">{err}</p>}<div className="row end"><button type="button" className="btn" onClick={onDone}>Cancel</button><button className="btn dark" disabled={!a || b.length < 4}>Change</button></div></form>
}
/** The diary corner on Today. It stays shut until the password is entered. */
export function DiaryCorner() {
  const [exists, setExists] = useState<boolean | null>(null), [pass, setPass] = useState(''), [again, setAgain] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [book, setBook] = useState<Record<ISO, string> | null>(null)
  useEffect(() => { window.planner.diary.exists().then(setExists) }, [])
  const open = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('')
    if (!exists && pass !== again) { setErr('The two passwords don’t match.'); return }
    setBusy(true)
    try {
      if (!exists) { await window.planner.diary.create(pass); setExists(true); setBook({}) }
      else { const t = await window.planner.diary.unlock(pass); if (t === null) { setErr('That password is wrong.'); return } setBook(JSON.parse(t)) }
      setPass(''); setAgain('')
    } catch (x) { setErr(clean(x)) } finally { setBusy(false) }
  }
  return <div className="corner"><DiaryBook open={!!book} />
    {exists !== null && <form className="stack grow" onSubmit={open}>
      <p className="muted">{exists ? 'Locked. Enter your password to open it.' : 'Choose a password. It can’t be recovered if you forget it.'}</p>
      <input className="field" type="password" value={pass} aria-label="Diary password" placeholder="Password" onChange={e => setPass(e.target.value)} />
      {!exists && <input className="field" type="password" value={again} aria-label="Repeat password" placeholder="Repeat password" onChange={e => setAgain(e.target.value)} />}
      {err && <p role="alert" className="bad">{err}</p>}
      <button className="btn dark" disabled={busy || pass.length < (exists ? 1 : 4)}>{busy ? 'Opening…' : exists ? 'Open diary' : 'Create diary'}</button>
    </form>}
    {book && <Pages first={book} onLock={() => { window.planner.diary.lock(); setBook(null) }} />}
  </div>
}
