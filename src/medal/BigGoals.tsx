import { useEffect, useRef, useState } from 'react'
import { Check, Download, Play } from 'lucide-react'
import { short } from '../lib/dates'
import { uid, YEAR } from '../state/model'
import { bank } from '../state/actions'
import { remove, update, useData, useToday } from '../state/store'
import { Adder, Del, Editable } from '../components/ui'
import { Medal } from './Medal'
import { Celebrate, saveMedal } from './Celebrate'

const HOLD = 1300
/** Press and hold, with the mouse or Space/Enter, so a year's work is never ticked by accident. */
function Hold({ label, onDone }: { label: string; onDone: () => void }) {
  const [on, set] = useState(false), t = useRef<ReturnType<typeof setTimeout>>(undefined)
  const stop = () => { clearTimeout(t.current); set(false) }, start = () => { if (on) return; set(true); t.current = setTimeout(() => { set(false); onDone() }, HOLD) }
  useEffect(() => () => clearTimeout(t.current), [])
  return <button type="button" className={`hold ${on ? 'on' : ''}`} style={{ '--hold': `${HOLD}ms` } as React.CSSProperties} aria-label={`Hold to complete: ${label}`} onPointerDown={e => { if (!e.button) start() }} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onBlur={stop} onContextMenu={e => e.preventDefault()}
    onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) start() } }} onKeyUp={stop}><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" /><circle className="go" cx="18" cy="18" r="15" pathLength="100" /></svg><Check /><span>{on ? 'Keep holding…' : 'Hold to complete'}</span></button>
}
export function BigGoals() {
  const data = useData(), today = useToday(), big = data.big, won = big.map(g => g.done), n = big.length, done = won.filter(Boolean).length, full = n > 0 && done === n, [show, setShow] = useState<string | null>(null), stage = useRef<HTMLDivElement>(null)
  const set = (id: string, v: Partial<(typeof big)[number]>) => update(d => { Object.assign(d.big.find(g => g.id === id)!, v) }), star = big.findIndex(g => g.id === show)
  const tilt = (e: React.PointerEvent) => { const r = stage.current!.getBoundingClientRect(); stage.current!.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - .5) * 34}deg`); stage.current!.style.setProperty('--rx', `${(.5 - (e.clientY - r.top) / r.height) * 26}deg`) }
  return <div className="bigones">
    <div className="stack" style={{ gap: 11 }}>{big.map((g, i) => <article key={g.id} className={`bigone ${g.done ? 'won' : ''}`}><span className="no">{g.done ? <Check /> : i + 1}</span>
      <div className="grow"><h3><Editable label="yearly goal" value={g.title} onSave={v => set(g.id, { title: v })} /></h3>{g.done ? <span className="muted">Completed {short(g.doneOn ?? today)}. Shard won.</span> : <input className="whyline" defaultValue={g.why ?? ''} maxLength={120} placeholder="Why it matters to me" aria-label={`Why ${g.title} matters`} onBlur={e => { const v = e.target.value.trim(); if (v !== (g.why ?? '')) set(g.id, { why: v || undefined }) }} />}</div>
      {g.done ? <><button className="btn small" aria-label={`Replay ${g.title}`} onClick={() => setShow(g.id)}><Play />Replay</button><button className="link" aria-label={`${g.title} is not done yet`} onClick={() => remove('Marked as not done. The shard went back.', d => { const x = d.big.find(y => y.id === g.id)!; x.done = false; x.doneOn = undefined })}>Not done</button></> : <Hold label={g.title} onDone={() => { set(g.id, { done: true, doneOn: today }); setShow(g.id) }} />}
      <Del label={`Delete ${g.title}`} onClick={() => remove('Yearly goal deleted', d => { bank(d, g.done, 'big'); d.big = d.big.filter(x => x.id !== g.id) })} /></article>)}
      {!n && <p className="empty">What do you want to have done by the end of {YEAR}? Add the big ones. Each is worth a shard of your medal.</p>}
      {n < 12 ? <Adder placeholder="Add a big goal for the year" max={70} button="Add" dark onAdd={t => update(d => { d.big.push({ id: uid(), title: t, done: false }) })} /> : <p className="muted">Twelve big goals is the most one medal can hold.</p>}{full && <p className="muted">Adding another goal breaks the medal again until you finish it.</p>}</div>
    <div className="showcase"><div className={`stage3 ${full ? 'full' : ''}`} ref={stage} onPointerMove={tilt} onPointerLeave={() => { stage.current!.style.setProperty('--ry', '0deg'); stage.current!.style.setProperty('--rx', '0deg') }} role="img" aria-label={full ? 'Your full medal' : `Medal, ${done} of ${n} shards won`}><Medal n={Math.max(1, n)} won={won} whole={full} /></div>
      <b className="num">{full ? 'COMPLETE' : `${done}/${n || 0}`}</b><span className="muted">{full ? `Every big goal of ${YEAR}` : n ? 'shards won' : 'your medal is waiting'}</span>{full && <button className="btn small" onClick={() => saveMedal(n, data.profile.name)}><Download />Save my medal</button>}</div>
    {star >= 0 && <Celebrate key={show} title={big[star].title} index={star} won={won} name={data.profile.name} onClose={() => setShow(null)} />}
  </div>
}
