import { useId } from 'react'
import { C, R, shards } from './shards'

const [X, Y] = C
const DIGITS: Record<string, string[]> = { 2: ['111', '001', '111', '100', '111'], 0: ['111', '101', '101', '101', '111'], 7: ['111', '001', '010', '010', '010'] }
const at = (a: number, r: number) => [X + Math.cos((a * Math.PI) / 180) * r, Y + Math.sin((a * Math.PI) / 180) * r]

function Face({ u }: { u: string }) {
  const f = (k: string) => `url(#${u}${k})`
  return <g>
    <circle cx={X} cy={Y} r={R} fill={f('rim')} />
    {Array.from({ length: 72 }, (_, i) => { const [a, b] = at(i * 5, R - 1), [c, d] = at(i * 5, R - 9); return <line key={i} x1={a} y1={b} x2={c} y2={d} stroke="#8a5a12" strokeWidth="1.6" opacity=".5" /> })}
    <circle cx={X} cy={Y} r={R - 11} fill={f('gold')} stroke="#fff3bf" strokeWidth="1.5" />
    {[1, -1].map(s => <g key={s} transform={s < 0 ? `translate(${2 * X} 0) scale(-1 1)` : undefined}>{Array.from({ length: 13 }, (_, i) => { const a = 78 - i * 11, [x, y] = at(a, 123); return <g key={i} transform={`translate(${x} ${y}) rotate(${a - 90 - 24})`}><path d="M0 0q7 -9 0 -21q-7 12 0 21z" fill="#fff0b0" stroke="#9c6a17" strokeWidth=".9" /></g> })}</g>)}
    <circle cx={X} cy={Y} r="104" fill="#8a5a12" /><circle cx={X} cy={Y} r="101" fill={f('sky')} />
    <g clipPath={f('disc')}>
      {[[140, 160, 1.8], [168, 142, 1.2], [246, 150, 2], [272, 182, 1.3], [128, 196, 1.2], [226, 134, 1.1]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#fff" />)}
      <circle cx="256" cy="196" r="17" fill="#ffe9a6" /><circle cx="256" cy="196" r="27" fill="#ffe9a6" opacity=".22" />
      <path d="M84 284L146 206L196 284zM214 284L268 218L322 284z" fill="#7068b8" />
      <path d="M104 290L197 156L206 208L192 240L212 290z" fill="#6f6bc0" /><path d="M197 156L206 208L192 240L212 290H296z" fill="#c9bdf0" />
      <path d="M197 156L165 202L179 196L188 214L199 192L210 212L221 194L229 206z" fill="#fff" /><path d="M197 156L165 202L179 196L188 214L199 192L203 182z" fill="#d4cff2" />
      <path d="M197 157v-23" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" /><path d="M198 134q11 -5 21 1l-6 7q-8 -2 -15 2z" fill="#f2806f" />
      <path d="M90 272Q200 254 310 272V340H90z" fill={f('plate')} /><path d="M90 272Q200 254 310 272" fill="none" stroke="#fff3bf" strokeWidth="2" />
    </g>
    {'2027'.split('').map((d, k) => DIGITS[d].flatMap((row, r) => [...row].map((on, c) => on === '1' && <circle key={`${k}${r}${c}`} cx={164 + k * 21 + c * 5.2} cy={277 + r * 5.6} r="2.35" fill="#5b3908" />)))}
  </g>
}
function Defs({ u, n }: { u: string; n: number }) {
  const stops = (list: [number, string][]) => list.map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)
  return <defs>
    <linearGradient id={`${u}rim`} x1="0" y1="0" x2="1" y2="1">{stops([[0, '#fff1b0'], [.25, '#d99a2b'], [.5, '#ffe58d'], [.75, '#b87718'], [1, '#ffe9a0']])}</linearGradient>
    <linearGradient id={`${u}gold`} x1=".1" y1="0" x2=".9" y2="1">{stops([[0, '#ffe693'], [.35, '#f0b83c'], [.55, '#fff0b4'], [.8, '#d18f22'], [1, '#f5cc62']])}</linearGradient>
    <linearGradient id={`${u}sky`} x2="0" y2="1">{stops([[0, '#232b6e'], [.45, '#6a58b4'], [.75, '#e08aa0'], [1, '#fbc58f']])}</linearGradient>
    <linearGradient id={`${u}plate`} x2="0" y2="1">{stops([[0, '#ffeaa0'], [1, '#d9982c']])}</linearGradient>
    <linearGradient id={`${u}ghost`} x2="1" y2="1">{stops([[0, '#8f9be0'], [1, '#3c4a9c']])}</linearGradient>
    <linearGradient id={`${u}red`} x2="1">{stops([[0, '#5b5cc0'], [.33, '#5b5cc0'], [.34, '#fff'], [.42, '#fff'], [.43, '#f2806f'], [.57, '#f2806f'], [.58, '#fff'], [.66, '#fff'], [.67, '#5b5cc0'], [1, '#5b5cc0']])}</linearGradient>
    <linearGradient id={`${u}sheen`} x2="1">{stops([[0, '#ffffff00'], [.5, '#ffffffd0'], [1, '#ffffff00']])}</linearGradient>
    <clipPath id={`${u}disc`}><circle cx={X} cy={Y} r="101" /></clipPath><clipPath id={`${u}round`}><circle cx={X} cy={Y} r={R} /></clipPath>
    {shards(n).map((s, i) => <clipPath key={i} id={`${u}s${i}`}><polygon points={s.points.map(p => p.map(v => v.toFixed(2)).join()).join(' ')} /></clipPath>)}
  </defs>
}
const line = (pts: [number, number][]) => pts.map(p => p.map(v => v.toFixed(2)).join()).join(' ')
/** The medal so far. `won` says which pieces are in place; `whole` shows it fused, on its ribbon. */
export function Medal({ n, won, whole, only, className = '', shine = true }: { n: number; won: boolean[]; whole?: boolean; only?: number; className?: string; shine?: boolean }) {
  const u = useId().replace(/[^\w]/g, ''), cut = shards(n), url = (k: string) => `url(#${u}${k})`
  return <svg viewBox="0 0 400 400" className={`medal ${className}`} aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><Defs u={u} n={n} />
    {whole && <g className="ribbon2"><path d="M58 -224H118L222 92L196 100z" fill={url('red')} /><path d="M342 -224H282L178 92L204 100z" fill={url('red')} /><path d="M184 66h32v18q0 8 -8 8h-16q-8 0 -8 -8z" fill={url('gold')} stroke="#8a5a12" strokeWidth="1.5" /></g>}
    {whole ? <g><Face u={u} /></g> : <>
      {only === undefined && <g clipPath={url('round')}><circle cx={X} cy={Y} r={R} fill={url('ghost')} opacity=".3" /><circle cx={X} cy={Y} r="102" fill="none" stroke="#c5d0ff" strokeWidth="1.5" opacity=".5" />
        {n > 1 && cut.map((s, i) => <polygon key={i} points={line(s.points)} fill="none" stroke="#dfe5ff" strokeWidth="2" strokeDasharray="5 6" opacity=".6" />)}</g>}
      {only === undefined && <circle cx={X} cy={Y} r={R - 1} fill="none" stroke="#c5d0ff" strokeWidth="2" strokeDasharray="5 6" opacity=".7" />}
      {cut.map((s, i) => (only === undefined ? won[i] : i === only) && <g key={i} clipPath={url(`s${i}`)}><Face u={u} />{n > 1 && <g clipPath={url('round')}><polygon points={line(s.points)} fill="none" stroke="#7a4d0c" strokeWidth="5" opacity=".65" /><polygon points={line(s.points)} fill="none" stroke="#fff6d0" strokeWidth="2.2" /></g>}</g>)}</>}
    {shine && (whole || won.some(Boolean)) && only === undefined && <g clipPath={url('round')}><rect className="sheen" x="-150" y="40" width="90" height="360" fill={url('sheen')} opacity=".5" transform="skewX(-20)" /></g>}
  </svg>
}
