import { useId } from 'react'

/** Mood weather, from a glowing sun to a storm. */
export function Weather({ mood }: { mood: number }) {
  const id = useId(), g = (k: string) => `url(#${id}${k})`
  const cloud = (x: number, y: number, s: number, f: string) => <path transform={`translate(${x} ${y}) scale(${s})`} d="M-19 9a8 8 0 0 1 1-16a12 12 0 0 1 22-5a9 9 0 0 1 14 8a7 7 0 0 1 0 13z" fill={f} />
  return <svg viewBox="0 0 60 56" className={`weather w${mood}`} aria-hidden="true">
    <defs>
      <radialGradient id={`${id}s`} cx=".35" cy=".3"><stop stopColor="#fff2b0" /><stop offset=".6" stopColor="#fbcb52" /><stop offset="1" stopColor="#f0a53a" /></radialGradient>
      <linearGradient id={`${id}c`} x2="0" y2="1"><stop stopColor="#fff" /><stop offset="1" stopColor="#c3cfea" /></linearGradient>
      <linearGradient id={`${id}d`} x2="0" y2="1"><stop stopColor="#b9bfd9" /><stop offset="1" stopColor="#737ba8" /></linearGradient>
    </defs>
    {mood < 2 && <g transform={mood ? 'translate(36 20) scale(.72)' : 'translate(30 28)'}><g className="rays">{Array.from({ length: 10 }, (_, i) => <line key={i} y1="-17" y2="-22" stroke="#f6bd4a" strokeWidth="3" strokeLinecap="round" transform={`rotate(${i * 36})`} />)}</g><circle r="13" fill={g('s')} /></g>}
    {mood === 1 && cloud(26, 34, 1, g('c'))}
    {mood === 2 && <>{cloud(38, 22, .72, '#dbe2f3')}{cloud(27, 34, 1.08, g('c'))}</>}
    {mood === 3 && <>{cloud(30, 24, 1.1, g('c'))}<g className="drops" stroke="#74a8e6" strokeWidth="3" strokeLinecap="round"><path d="M19 40l-2 6" /><path d="M30 40l-2 6" /><path d="M41 40l-2 6" /></g></>}
    {mood === 4 && <>{cloud(30, 22, 1.18, g('d'))}<path className="bolt" d="M32 30l-9 13h7l-3 11l12 -15h-7l4 -9z" fill="#f8c94f" stroke="#fff" strokeWidth="1" /></>}
  </svg>
}
export function WaterGlass({ pct }: { pct: number }) {
  const id = useId(), y = 126 - 88 * Math.min(1, pct)
  return <svg viewBox="0 0 120 150" width="124" aria-hidden="true">
    <defs><clipPath id={id}><path d="M17 24L28 124q1 7 9 7h38q8 0 9 -7L95 24z" /></clipPath><linearGradient id={`${id}w`} x2="0" y2="1"><stop stopColor="#a6daf7" /><stop offset="1" stopColor="#5fa9e8" /></linearGradient></defs>
    <ellipse cx="56" cy="136" rx="36" ry="5" fill="#262a57" opacity=".14" />
    <g transform="rotate(9 70 60)"><rect x="63" y="0" width="8" height="112" rx="4" fill="#fff" />{Array.from({ length: 9 }, (_, i) => <path key={i} d={`M63 ${6 + i * 12}l8 -5v6l-8 5z`} fill="#f08fa5" />)}</g>
    <g clipPath={`url(#${id})`}><g className="level" style={{ transform: `translateY(${y}px)` }}><path className="wave" d="M-60 4Q-45 -3 -30 4T0 4T30 4T60 4T90 4T120 4T150 4V140H-60Z" fill={`url(#${id}w)`} opacity=".88" />{pct > .12 && <g className="ice" fill="#fff" opacity=".6"><rect x="36" y="-2" width="14" height="14" rx="3" transform="rotate(-14 43 5)" /><rect x="60" y="0" width="13" height="13" rx="3" transform="rotate(18 66 6)" /></g>}<g className="bubbles" fill="#fff" opacity=".7"><circle cx="42" cy="52" r="1.8" /><circle cx="60" cy="66" r="1.4" /><circle cx="74" cy="46" r="2" /></g></g></g>
    <path d="M17 24L28 124q1 7 9 7h38q8 0 9 -7L95 24z" fill="#ffffff2e" stroke="#fff" strokeWidth="3" strokeLinejoin="round" /><path d="M27 36l7 74" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".7" />
    <g transform="translate(95 24)"><circle r="14" fill="#f7b733" /><circle r="11" fill="#ffe28a" />{Array.from({ length: 6 }, (_, i) => <path key={i} d="M0 -2L4 -9.5Q0 -11 -4 -9.5z" fill="#fbc94a" transform={`rotate(${i * 60})`} />)}</g>
  </svg>
}
const Coin = ({ x, y, r = 8 }: { x: number; y: number; r?: number }) => <g transform={`translate(${x} ${y})`}><circle r={r} cy="1.5" fill="#c98a1e" /><circle r={r} fill="#fbd768" /><circle r={r * .68} fill="none" stroke="#e0a632" strokeWidth="1.5" /><path d={`M${-r * .4} ${-r * .5}q${r * .4} ${-r * .3} ${r * .8} 0`} stroke="#fff" strokeWidth="1.4" fill="none" strokeLinecap="round" /></g>
export function Jar({ pct, drop }: { pct: number; drop: number }) {
  const id = useId(), n = Math.round(Math.min(1, pct) * 84)
  return <svg viewBox="0 0 150 180" width="150" aria-hidden="true">
    <defs><clipPath id={id}><rect x="17" y="27" width="116" height="136" rx="26" /></clipPath></defs>
    <ellipse cx="75" cy="169" rx="56" ry="7" fill="#262a57" opacity=".15" />
    <rect x="15" y="25" width="120" height="140" rx="28" fill="#ffffff55" />
    <g clipPath={`url(#${id})`}>{Array.from({ length: n }, (_, i) => { const row = Math.floor(i / 7), c = i % 7; return <Coin key={i} x={24 + c * 17 + (row % 2 ? 8 : 0) + ((i * 7) % 5) - 2} y={156 - row * 10.6 - ((i * 13) % 4)} r={9.5} /> })}</g>
    <rect x="15" y="25" width="120" height="140" rx="28" fill="none" stroke="#fff" strokeWidth="3.5" /><path d="M29 56v72" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".65" /><path d="M121 118v18" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".5" />
    <rect x="32" y="12" width="86" height="15" rx="6" fill="#fff" /><rect x="32" y="21" width="86" height="6" rx="3" fill="#cfd5ee" />
    {drop > 0 && <g key={drop} className="coin-drop"><Coin x={75} y={6} r={11} /></g>}
  </svg>
}
export function Piggy({ pct }: { pct: number }) {
  const id = useId(), body = 'M28 58q-6 -30 34 -33q12 -1 22 3l13 -12l3 18q9 7 11 16l9 2v15l-10 3q-5 11 -15 16v11h-13v-7q-12 3 -25 0v7H44V84Q30 76 28 58z'
  return <svg viewBox="0 0 140 105" width="118" className="piggy" aria-hidden="true"><defs><clipPath id={id}><path d={body} /></clipPath></defs>
    <ellipse cx="70" cy="99" rx="44" ry="4" fill="#262a57" opacity=".14" /><path d="M29 50q-14 0 -10 -11q5 -8 10 0" fill="none" stroke="#f39fb2" strokeWidth="4" strokeLinecap="round" />
    <path d={body} fill="#ffe8ee" /><g clipPath={`url(#${id})`}><rect className="level" x="0" width="140" height="100" style={{ transform: `translateY(${92 - 62 * Math.max(0, Math.min(1, pct))}px)` }} fill="#fbd37a" />{pct > .1 && [40, 58, 76, 92].map(x => <circle key={x} cx={x} cy={82 - (x % 9)} r="2.4" fill="#fff" opacity=".7" />)}</g>
    <path d={body} fill="none" stroke="#f5a9ba" strokeWidth="3" strokeLinejoin="round" /><rect x="56" y="29" width="22" height="5" rx="2.5" fill="#a65a6c" /><circle cx="98" cy="47" r="3" fill="#262a57" /><rect x="114" y="51" width="10" height="17" rx="5" fill="#f5a9ba" /><circle cx="119" cy="56" r="1.5" fill="#a65a6c" /><circle cx="119" cy="63" r="1.5" fill="#a65a6c" /><circle cx="93" cy="58" r="5" fill="#f9bccb" opacity=".8" />
  </svg>
}
const Shoe = () => <g><path d="M-24 0V-19q7 4 13 -1q5 11 21 12q14 1 14 8z" fill="#2d3364" /><path d="M-24 -2h48v3q0 3 -4 3h-41q-3 0 -3 -3z" fill="#fff" /><path d="M-6 -14l7 -3M0 -10l7 -3" stroke="#fff" strokeWidth="2" strokeLinecap="round" /><path d="M-24 -12l9 3" stroke="#f2806f" strokeWidth="3" /></g>
export function Walk({ pct, beat }: { pct: number; beat: number }) {
  const x = 34 + Math.min(1, pct) * 252
  return <svg viewBox="0 0 340 74" width="100%" aria-hidden="true">
    {Array.from({ length: 10 }, (_, i) => { const px = 24 + i * 28, on = px < x; return <g key={i} transform={`translate(${px} ${i % 2 ? 66 : 57}) rotate(${i % 2 ? 6 : -6})`} fill="var(--ink)" opacity={on ? .9 : .22}><ellipse rx="6.5" ry="3.6" /><ellipse cx="9" rx="2.8" ry="2.6" /></g> })}
    <g transform="translate(318 66)"><path d="M0 0V-42" stroke="var(--ink3)" strokeWidth="2.5" /><rect y="-42" width="16" height="12" fill="#fff" /><path d="M0 -42h5v6h6v-6h5v6h-5v6h-6v-6h-5z" fill="#262a57" /></g>
    <g className="walk" style={{ transform: `translateX(${x}px)` }}><g key={beat} className={beat ? 'stride' : ''}><g className="s1" transform="translate(-17 43)"><Shoe /></g><g className="s2" transform="translate(15 52)"><Shoe /></g></g></g>
  </svg>
}
/** Drawn icons for the built-in everyday tasks. */
export function TaskIcon({ kind }: { kind: 'bible' | 'gym' | 'project' }) {
  return <svg viewBox="0 0 48 48" width="38" className={`ti ${kind}`} aria-hidden="true">
    {kind === 'bible' && <><path d="M8 10q0 -4 4 -4h26v32H13q-5 0 -5 4z" fill="#7d67cc" /><path d="M8 42q0 -5 5 -5h25v5z" fill="#fff" stroke="#cfc3f6" /><path d="M8 42q0 -5 5 -5" fill="none" stroke="#5b46a6" strokeWidth="2" /><path d="M24 12v17M18.5 18h11" stroke="#fbd768" strokeWidth="3" strokeLinecap="round" /><path className="ribbon" d="M32 37v9l-3 -2.5l-3 2.5v-9z" fill="#f2806f" /></>}
    {kind === 'gym' && <g className="lift"><rect x="13" y="21.5" width="22" height="5" rx="2" fill="#8d93b8" /><rect x="8" y="11" width="7" height="26" rx="3" fill="#2d3364" /><rect x="33" y="11" width="7" height="26" rx="3" fill="#2d3364" /><rect x="3" y="15" width="6" height="18" rx="2.5" fill="#f2806f" /><rect x="39" y="15" width="6" height="18" rx="2.5" fill="#f2806f" /><path d="M10 15v8M35 15v8" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity=".6" /></g>}
    {kind === 'project' && <><rect x="8" y="9" width="32" height="23" rx="3.5" fill="#2d3364" /><rect x="11" y="12" width="26" height="17" rx="1.5" fill="#bfe0ff" /><path d="M19 16.5l-4 4l4 4M29 16.5l4 4l-4 4" fill="none" stroke="#3a68b4" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /><path className="cursor" d="M25.5 16l-3 9" stroke="#f2806f" strokeWidth="2.4" strokeLinecap="round" /><path d="M3 34h42q0 5 -5 5H8q-5 0 -5 -5z" fill="#aab4d8" /><rect x="19" y="34" width="10" height="2" rx="1" fill="#7d88b5" /></>}
  </svg>
}
export function DiaryBook({ open }: { open?: boolean }) {
  return <svg viewBox="0 0 170 150" width="168" className={`book ${open ? 'open' : ''}`} aria-hidden="true">
    <ellipse cx="86" cy="139" rx="60" ry="7" fill="#262a57" opacity=".17" />
    <path d="M36 20h88q12 0 12 12v88q0 12 -12 12H36z" fill="#f6efe4" /><path d="M130 28v98M126 25v104" stroke="#dccfbd" />
    <g className="cover"><path d="M32 14h86q12 0 12 12v90q0 12 -12 12H32q-6 0 -6 -6V20q0 -6 6 -6z" fill="#6a5cc4" /><path d="M26 20q0 -6 6 -6h9v114h-9q-6 0 -6 -6z" fill="#4e42a0" /><rect x="50" y="24" width="70" height="94" rx="7" fill="none" stroke="#cfc3f6" strokeWidth="1.6" strokeDasharray="4 4" />
      <path d="M85 38c5 -9 19 -5 15 6c-2 6 -10 10 -15 14c-5 -4 -13 -8 -15 -14c-4 -11 10 -15 15 -6z" fill="#f6a3b4" /><path d="M66 100h38M72 108h26" stroke="#cfc3f6" strokeWidth="2.6" strokeLinecap="round" /></g>
    <g className="lock"><path d="M104 74h34q6 0 6 6v12q0 6 -6 6h-34z" fill="#fbd768" /><path className="shackle" d="M117 78v-9q0 -8 8 -8t8 8v9" fill="none" stroke="#e0a632" strokeWidth="4.5" /><rect x="111" y="76" width="28" height="22" rx="6" fill="#f4c64e" /><circle cx="125" cy="85" r="3.4" fill="#7a4f0b" /><path d="M125 86v6" stroke="#7a4f0b" strokeWidth="3" strokeLinecap="round" /></g>
  </svg>
}
