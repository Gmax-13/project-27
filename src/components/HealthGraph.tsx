import { useEffect, useMemo, useRef, useState } from 'react'
import { addDays, fmt, short, type ISO } from '../lib/dates'
import { currentWeight, dayFood, pace, stepGoal, trend, weightAvg } from '../lib/nutrition'
import type { Data } from '../state/model'
import { useData, useToday } from '../state/store'
import { Seg } from './ui'
import { useTargets } from './Fuel'

const RANGES = ['Week', 'Month', 'Year'] as const
type Range = (typeof RANGES)[number]
interface Spot { from: ISO; to: ISO; weight: number | null; avg: number | null; kcal: number | null; protein: number | null; sleep: number | null; water: number | null; steps: number | null; stepGoal: number; gym: number }
const mean = (a: (number | undefined | null)[]) => { const v = a.filter((x): x is number => x !== undefined && x !== null); return v.length ? v.reduce((x, y) => x + y, 0) / v.length : null }
/** One spot per day, or per week for a year. Anything not logged stays null, never zero. */
export function spots(d: Data, today: ISO, range: Range): Spot[] {
  const n = range === 'Week' ? 7 : range === 'Month' ? 30 : 52, size = range === 'Year' ? 7 : 1
  return Array.from({ length: n }, (_, i) => {
    const to = addDays(today, -(n - 1 - i) * size), days = Array.from({ length: size }, (_, k) => addDays(to, k - size + 1)), x = days.map(k => d.days[k]), food = x.map(dayFood)
    return { from: days[0], to, weight: mean(x.map(q => q?.weight)), avg: weightAvg(d, to), kcal: mean(food.map(f => f?.kcal)), protein: mean(food.map(f => f?.protein)), sleep: mean(x.map(q => q?.sleep)), water: mean(x.map(q => q?.water || undefined)), steps: mean(x.map(q => q?.steps || undefined)), stepGoal: mean(days.map(k => stepGoal(d, k).goal))!, gym: d.workouts.filter(w => w.date >= days[0] && w.date <= to).length }
  })
}
const step = (max: number) => { const p = 10 ** Math.floor(Math.log10(max)), f = max / p; return (f > 5 ? 2.5 : f > 2 ? 1 : .5) * p }
const num = (n: number, dec = 0) => n.toLocaleString('en-GB', { maximumFractionDigits: dec })
export function HealthGraph() {
  const data = useData(), today = useToday(), goal = useTargets(today), body = data.body[0], s = data.settings, [range, setRange] = useState<Range>('Week'), [hot, setHot] = useState<number | null>(null), [table, setTable] = useState(false), box = useRef<HTMLDivElement>(null), [W, setW] = useState(1000)
  useEffect(() => { const o = new ResizeObserver(([e]) => setW(Math.max(420, e.contentRect.width))); if (box.current) o.observe(box.current); return () => o.disconnect() }, [table])
  const pts = useMemo(() => spots(data, today, range), [data.days, data.workouts, data.body, data.settings, today, range]), L = 62, R = 104, slot = (W - L - R) / pts.length, cx = (i: number) => L + slot * (i + .5), when = (p: Spot) => (range === 'Year' ? `${short(p.from)} to ${short(p.to)}` : fmt(p.to, { weekday: 'short', day: 'numeric', month: 'short' }))
  const kgs = pts.flatMap(p => [p.weight, p.avg]).filter((x): x is number => x !== null), any = kgs.length || pts.some(p => p.kcal !== null || p.sleep !== null || p.water !== null || p.steps !== null || p.gym)
  // Target weight is drawn when it's close enough not to flatten the line.
  const near = !!body && kgs.length > 0 && Math.min(...kgs.map(k => Math.abs(k - body.target))) < 5, all = near ? [...kgs, body.target] : kgs, pad = Math.max(.6, (Math.max(...all) - Math.min(...all)) * .12), lo = Math.floor(Math.min(...all) - pad), hi = Math.ceil(Math.max(...all) + pad)
  const wy = (k: number) => 166 - ((k - lo) / (hi - lo || 1)) * 126, kgStep = hi - lo > 12 ? 5 : hi - lo > 5 ? 2 : 1, tick0 = Math.ceil(lo / kgStep) * kgStep, ticks = Array.from({ length: Math.floor((hi - tick0) / kgStep) + 1 }, (_, i) => tick0 + i * kgStep)
  const line = pts.map((p, i) => (p.avg === null ? null : `${cx(i).toFixed(1)} ${wy(p.avg).toFixed(1)}`)), path = line.map((p, i) => (p ? `${i && line[i - 1] ? 'L' : 'M'}${p}` : '')).join(''), lastAvg = pts.findLastIndex(p => p.avg !== null)
  const bars = (k: 'kcal' | 'protein', title: string, unit: string, top: number, h: number, color: string, target?: number) => {
    const max = Math.max(target ?? 0, ...pts.map(p => p[k] ?? 0)) * 1.12 || 1, by = top + 30 + h, y = (v: number) => by - (v / max) * h, st = step(max), w = Math.min(24, Math.max(3, slot * .62))
    return <g><text className="gt" x="0" y={top + 14}>{title}</text>{Array.from({ length: Math.floor(max / st) + 1 }, (_, i) => i * st).map(v => <g key={v}><line className="gl" x1={L} x2={W - R} y1={y(v)} y2={y(v)} /><text className="ga" x={L - 9} y={y(v) + 4} textAnchor="end">{num(v)}</text></g>)}
      {pts.map((p, i) => { const v = p[k]; if (!v) return null; const t = y(v), r = Math.min(4, w / 2, by - t); return <path key={i} className={hot === null || hot === i ? '' : 'dim'} fill={color} d={`M${cx(i) - w / 2} ${by}V${t + r}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}V${by}z`} /> })}
      {target && <><line className="gr" x1={L} x2={W - R} y1={y(target)} y2={y(target)} /><text className="ga strong" x={W - R + 8} y={y(target) + 4}>target {num(target)}{unit}</text></>}{!pts.some(p => p[k]) && <text className="ga" x={L + 12} y={by - h / 2}>No meals counted in this time</text>}</g>
  }
  const rows: [string, 'sleep' | 'water' | 'steps', number, (v: number) => string][] = [['Sleep', 'sleep', s.sleepGoal, v => `${num(v, 1)} h`], ['Water', 'water', s.waterGoal, v => `${num(v, 1)} glasses`], ['Steps', 'steps', s.stepGoal, v => num(v)]], A = 478, cell = Math.min(22, Math.max(4, slot - 2)), H = A + 30 + 4 * 27 + 26
  const every = range === 'Week' ? 1 : range === 'Month' ? (slot < 24 ? 5 : 3) : 4, tip = hot === null ? null : pts[hot], past = pts.filter(p => p.to !== today || range === 'Year'), eaten = (past.some(p => p.kcal !== null) ? past : pts).filter(p => p.kcal !== null), hit = goal ? eaten.filter(p => (p.protein ?? 0) >= goal.protein * .97).length : 0, rate = trend(data, today), now = currentWeight(data, today), unit = range === 'Year' ? 'week' : 'day'
  const find = (e: React.PointerEvent) => { const i = Math.floor((e.clientX - e.currentTarget.getBoundingClientRect().left - L) / slot); setHot(i >= 0 && i < pts.length ? i : null) }
  const facts = (p: Spot): [string, string, string][] => [['var(--hw)', p.weight === null ? '–' : `${num(p.weight, 1)} kg`, range === 'Year' ? 'average weight' : 'weight'], ['var(--hw)', p.avg === null ? '–' : `${num(p.avg, 1)} kg`, '7-day average'], ['var(--hk)', p.kcal === null ? '–' : `${num(p.kcal)} kcal`, 'eaten'], ['var(--hp)', p.protein === null ? '–' : `${num(p.protein)} g`, 'protein'], ...rows.map(([n, k, , f]): [string, string, string] => ['var(--ha)', p[k] === null ? '–' : f(p[k]!), k === 'steps' ? `of ${num(p.stepGoal)} steps` : n.toLowerCase()]), ['var(--ha)', String(p.gym), p.gym === 1 ? 'workout' : 'workouts']]
  return <><div className="row wrap" style={{ marginBottom: 14 }}><Seg label="Time shown" options={RANGES} value={range} onChange={r => { setRange(r); setHot(null) }} /><span className="grow" /><button className="link" aria-pressed={table} onClick={() => setTable(!table)}>{table ? 'Show the graph' : 'Show as a table'}</button></div>
    {!any ? <p className="empty">Log a meal, your weight or anything else on this page, and your graph starts here.</p> : table ? <div className="gtable"><table><thead><tr><th>{range === 'Year' ? 'Week' : 'Day'}</th><th>Weight</th><th>7-day avg</th><th>Calories</th><th>Protein</th><th>Sleep</th><th>Water</th><th>Steps</th><th>Workouts</th></tr></thead><tbody>{pts.slice().reverse().map(p => <tr key={p.to}><th>{when(p)}</th>{facts(p).map(([, v], i) => <td key={i}>{v}</td>)}</tr>)}</tbody></table></div>
      : <div className="graph" ref={box}><svg width={W} height={H} tabIndex={0} role="img" aria-label={`Health graph by ${unit}. Use the left and right arrow keys to read each ${unit}.`} onPointerMove={find} onPointerLeave={() => setHot(null)} onBlur={() => setHot(null)} onKeyDown={e => { const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (by) { e.preventDefault(); setHot(Math.max(0, Math.min(pts.length - 1, (hot ?? pts.length - (by < 0 ? 0 : 1)) + by))) } }}>
        {hot !== null && <rect className="band" x={cx(hot) - slot / 2} width={slot} y="22" height={H - 46} rx="6" />}
        <text className="gt" x="0" y="14">Weight, kg</text>
        {kgs.length ? <>{ticks.map(v => <g key={v}><line className="gl" x1={L} x2={W - R} y1={wy(v)} y2={wy(v)} /><text className="ga" x={L - 9} y={wy(v) + 4} textAnchor="end">{v}</text></g>)}
          {near && <><line className="gr" x1={L} x2={W - R} y1={wy(body.target)} y2={wy(body.target)} /><text className="ga strong" x={W - R + 8} y={wy(body.target) + 4}>target {num(body.target, 1)}</text></>}
          {pts.map((p, i) => p.weight !== null && range !== 'Year' && <circle key={i} className="gd" cx={cx(i)} cy={wy(p.weight)} r={range === 'Week' ? 4.5 : 3.5} />)}<path d={path} fill="none" stroke="var(--hw)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          {lastAvg >= 0 && <><circle cx={cx(lastAvg)} cy={wy(pts[lastAvg].avg!)} r="5" fill="var(--hw)" stroke="#fff" strokeWidth="2" />{(!near || Math.abs(wy(pts[lastAvg].avg!) - wy(body.target)) > 15) && <text className="ga strong" x={W - R + 8} y={wy(pts[lastAvg].avg!) + 4}>{num(pts[lastAvg].avg!, 1)} average</text>}</>}</> : <text className="ga" x={L + 12} y="100">No weigh-ins in this time</text>}
        {bars('kcal', 'Calories eaten', '', 186, 104, 'var(--hk)', goal?.kcal)}{bars('protein', 'Protein, g', ' g', 334, 96, 'var(--hp)', goal?.protein)}
        <text className="gt" x="0" y={A + 14}>Towards your daily goals</text>
        {rows.map(([n, k, g], r) => <g key={k}><text className="ga" x={L - 9} y={A + 45 + r * 27} textAnchor="end">{n}</text>{pts.map((p, i) => { const v = p[k], q = v === null ? 0 : Math.min(1, v / (k === 'steps' ? p.stepGoal : g)); return <rect key={i} className={v === null ? 'gap' : ''} x={cx(i) - cell / 2} y={A + 30 + r * 27} width={cell} height="21" rx={Math.min(6, cell / 3)} fill={v === null ? 'none' : 'var(--ha)'} fillOpacity={v === null ? undefined : q >= 1 ? 1 : .14 + q * .5} /> })}</g>)}
        <text className="ga" x={L - 9} y={A + 45 + 81} textAnchor="end">Workout</text>{pts.map((p, i) => p.gym ? <rect key={i} x={cx(i) - cell / 2} y={A + 30 + 81} width={cell} height="21" rx={Math.min(6, cell / 3)} fill="var(--ha)" /> : <rect key={i} className="gap" x={cx(i) - cell / 2} y={A + 30 + 81} width={cell} height="21" rx={Math.min(6, cell / 3)} fill="none" />)}
        <g transform={`translate(${W - R + 8} ${A + 34})`}>{[['1', 'goal reached'], ['.4', 'part way'], ['', 'not logged']].map(([o, t], i) => <g key={t} transform={`translate(0 ${i * 24})`}><rect className={o ? '' : 'gap'} width="13" height="13" rx="4" fill={o ? 'var(--ha)' : 'none'} fillOpacity={o || undefined} /><text className="ga" x="19" y="11">{t}</text></g>)}</g>
        {pts.map((p, i) => (pts.length - 1 - i) % every === 0 && <text key={i} className={`ga ${p.to === today ? 'strong' : ''}`} x={cx(i)} y={H - 6} textAnchor="middle">{range === 'Week' ? fmt(p.to, { weekday: 'short' }) : range === 'Month' ? +p.to.slice(8) : short(p.to)}</text>)}
      </svg>{tip && <div className="gtip" role="status" style={{ left: Math.min(W - 190, Math.max(4, cx(hot!) + (cx(hot!) > W / 2 ? -206 : 22))) }}><b>{when(tip)}{tip.to === today && range !== 'Year' ? ', so far' : ''}</b>{facts(tip).map(([c, v, n], i) => <span key={i}><i style={{ background: c }} /><b>{v}</b> {n}</span>)}</div>}</div>}
    {any && <div className="facts" style={{ marginTop: 16 }}>
      <div className="panel"><div className="num">{eaten.length ? num(mean(eaten.map(p => p.kcal))!) : '–'}</div><span className="muted">calories a day on average{goal ? `, target ${num(goal.kcal)}` : ''}</span></div>
      <div className="panel"><div className="num">{goal && eaten.length ? `${hit}/${eaten.length}` : '–'}</div><span className="muted">{range === 'Year' ? 'weeks averaging' : 'days with'} enough protein</span></div>
      <div className="panel"><div className="num">{rate === null ? '–' : `${rate > 0 ? '+' : rate < 0 ? '−' : ''}${Math.abs(rate)} kg`}</div><span className="muted">a week, over the last 4 weeks{rate === null ? '. Needs about two weeks of weigh-ins' : body && now ? `. ${pace(rate, now, body.target).text}` : ''}</span></div></div>}
    {any && eaten.length > 0 && range !== 'Year' && <p className="muted" style={{ marginTop: 10 }}>Averages use days with meals written down{past.some(p => p.kcal !== null) ? ', and leave out today' : ''}.</p>}</>
}
