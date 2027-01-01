import { useState } from 'react'
import { ImageUp } from 'lucide-react'
import { fmt, monthDays, monthName, monthOf } from '../lib/dates'
import { PROMPT, parseReadings, SCHEMA, SYSTEM, label, tidyPlanner, type ChurchDay } from '../lib/readings'
import { toast, update, useData, useToday } from '../state/store'
import { Modal } from './ui'

const why = (e: unknown) => String((e as Error).message ?? e).replace(/^Error invoking remote method '[^']+': (\w*Error: )?/, '')
/** Turns a picture of the church's monthly planner into a reading for each day, checked by the person before it is saved. */
export function ChurchPlanner({ onClose }: { onClose: () => void }) {
  const data = useData(), today = useToday(), now = monthOf(today), [pic, setPic] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [month, setMonth] = useState(now), [days, setDays] = useState<Record<number, ChurchDay> | null>(null)
  const edit = (m: string) => { setMonth(m); setDays(Object.fromEntries(monthDays(m).map((d, i) => [i + 1, data.readings[d] ?? { text: '' }]))) }
  const upload = async () => {
    setErr('')
    try {
      const img = await window.planner.openPicture()
      if (!img) return
      setPic(`data:${img.type};base64,${img.data}`); setBusy(true); setDays(null)
      const r = tidyPlanner(await window.planner.askClaude(SYSTEM, PROMPT, SCHEMA, img))
      if (!Object.values(r.days).some(d => d.text)) throw new Error('No Bible readings were found in that picture. Try a sharper one.')
      setMonth(r.month || now); setDays(r.days)
    } catch (e) { setErr(why(e)) } finally { setBusy(false) }
  }
  const list = monthDays(month), bad = days ? list.filter((_, i) => days[i + 1]?.text && !parseReadings(days[i + 1].text)).length : 0, full = days ? list.filter((_, i) => days[i + 1]?.text && parseReadings(days[i + 1].text)).length : 0
  const save = () => { update(d => { list.forEach((x, i) => { const v = days![i + 1]; if (v?.text.trim() || v?.feast) d.readings[x] = { text: v.text.trim(), ...(v.feast && { feast: v.feast }) }; else delete d.readings[x] }) }); toast(`${monthName(month)} readings saved`); onClose() }
  return <Modal title="Church readings" onClose={onClose}>
    {busy ? <div className="reading-pic"><img src={pic} alt="Your planner" /><p role="status">Claude is reading your planner. This takes about 15 seconds…</p></div> : !days ? <>
      <p>Upload a photo or picture of your church’s monthly planner. Each day’s reading will then open from <b>Today</b>.</p><p className="muted">The picture is sent to Claude through your Claude Code login to be read. You check the list before it’s saved.</p>
      {err && <p className="bad" role="alert">{err}</p>}
      <div className="row wrap"><button className="btn dark" autoFocus onClick={upload}><ImageUp />Upload planner</button><button className="btn" onClick={() => edit(now)}>{data.readings[today] ? 'See this month’s list' : 'Type them in myself'}</button></div></> : <>
      <div className="row wrap"><label className="lab">Month<input className="field" type="month" value={month} onChange={e => e.target.value && (pic ? setMonth(e.target.value) : edit(e.target.value))} /></label><p className="grow muted">{full} readings ready.{bad > 0 && <b className="bad"> {bad} to fix.</b>}<br />Check them against your planner. Use // between two readings.</p></div>
      <div className="reading-list">{list.map((x, i) => { const v = days[i + 1] ?? { text: '' }, r = parseReadings(v.text), wrong = !!v.text.trim() && !r; return <label key={x} className={wrong ? 'wrong' : ''}><b>{fmt(x, { weekday: 'short', day: 'numeric' })}</b><input className="field" value={v.text} aria-label={`Reading for ${fmt(x, { day: 'numeric', month: 'long' })}`} aria-invalid={wrong} placeholder="No reading" onChange={e => setDays({ ...days, [i + 1]: { ...v, text: e.target.value } })} /><span className="muted">{wrong ? 'I can’t read this one' : r?.map(label).join(' and ')}</span></label> })}</div>
      <div className="row wrap"><button className="btn" onClick={upload}><ImageUp />{pic ? 'Another picture' : 'Upload planner'}</button><span className="grow" /><button className="btn dark" disabled={bad > 0} onClick={save}>Save readings</button></div></>}
  </Modal>
}
