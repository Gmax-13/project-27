import { useEffect, useRef, useState } from 'react'
import { Clapperboard, Download, RefreshCw, Sparkles } from 'lucide-react'
import { monthName } from '../lib/dates'
import { toast, update, useApp, useData } from '../state/store'
import { useMoney } from '../pages/Finances'
import { Tick } from '../components/ui'
import { available, facts, plainScript, prompt, schema, SYSTEM, tidy, type Script } from './facts'
import { makeVideo } from './video'

const why = (e: unknown) => String((e as Error).message ?? e).replace(/^Error invoking remote method '[^']+': (\w*Error: )?/, '')
/** Makes the monthly recap video: Claude writes the words, this PC draws the video. */
export function Recap({ m }: { m: string }) {
  const data = useData(), money = useMoney(), saved = data.recaps[m], [withMoney, setMoney] = useState(false), [step, setStep] = useState<'' | 'write' | 'draw'>(''), [pct, setPct] = useState(0), [err, setErr] = useState(''), [film, setFilm] = useState<{ url: string; blob: Blob } | null>(null), stop = useRef<AbortController | null>(null)
  useEffect(() => () => { stop.current?.abort(); }, [])
  useEffect(() => () => { if (film) URL.revokeObjectURL(film.url) }, [film])
  const run = async (how: 'claude' | 'again' | 'plain') => {
    const s = useApp.getState(), f = facts(s.data, m, s.today, withMoney), c = new AbortController(); stop.current = c
    setErr(''); setFilm(null); setPct(0)
    try {
      let script: Script
      if (how === 'claude') { setStep('write'); script = tidy(await window.planner.askClaude(SYSTEM, prompt(f), schema(f)), f); if (c.signal.aborted) return; update(d => { d.recaps[m] = script }) }
      else script = how === 'again' ? tidy(saved, f) : plainScript(f)
      setStep('draw')
      const { blob } = await makeVideo(f, script, { scene: s.data.settings.scene, face: s.data.profile.face, money }, setPct, c.signal)
      if (!c.signal.aborted) setFilm({ url: URL.createObjectURL(blob), blob })
    } catch (e) { if (!c.signal.aborted) setErr(why(e)) } finally { if (stop.current === c) setStep('') }
  }
  const save = async () => { try { if (await window.planner.saveVideo(`${monthName(m)} recap.mp4`, new Uint8Array(await film!.blob.arrayBuffer()))) toast('Video saved') } catch (e) { toast(`Couldn’t save the video: ${why(e)}`) } }
  if (!available(facts(data, m, useApp.getState().today, true)).length) return <p className="empty">Tick a habit or log a mood this month, then come back to make its video.</p>
  return <div className="recap"><div className="screen">{film ? <video src={film.url} controls autoPlay aria-label={`${monthName(m)} recap`} /> : <div className={`still ${step ? 'on' : ''}`}><Clapperboard />{step === 'write' ? <p role="status">Claude is writing your {monthName(m).split(' ')[0]}…</p> : step === 'draw' ? <><p role="status">Drawing your video… {Math.round(pct * 100)}%</p><div className="meter"><i style={{ width: `${pct * 100}%` }} /></div></> : <p>{saved ? `“${saved.title}”` : `${monthName(m)}, as a short film`}</p>}</div>}</div>
    <div className="stack" style={{ gap: 14 }}><p>Claude picks the moments and writes the words. Your planner draws the video, with music, on this PC.</p>
      <div className="row"><Tick on={withMoney} label="Include money" onClick={() => setMoney(!withMoney)} /><span>Include money</span></div>
      <p className="muted">This sends the month’s totals to Claude through your Claude Code login, with your name and word, your habit, goal, finished step and project names, and your Reset notes{withMoney ? ', plus income and spending totals' : ''}. Your diary is never sent.</p>
      {err && <div role="alert"><p className="bad">{err}</p></div>}
      <div className="row wrap">{step ? <button className="btn" onClick={() => { stop.current?.abort(); setStep('') }}>Cancel</button> : <><button className={`btn ${film ? '' : 'dark'}`} onClick={() => run('claude')}>{saved ? <RefreshCw /> : <Sparkles />}{saved ? 'Write a new version' : 'Make my video'}</button>{film ? <button className="btn dark" onClick={save}><Download />Save video</button> : saved && <button className="btn" onClick={() => run('again')}>Make this one again</button>}{err && <button className="btn" onClick={() => run('plain')}>Make it without Claude</button>}</>}</div></div></div>
}
