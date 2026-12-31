import { memo, useMemo } from 'react'
import { useApp, useTod } from '../state/store'
import { H, Landscape, PATHS, W, type Pt } from './art'
import { palette } from './palette'
import { Climber } from './Climber'

/** Point at t (0–1) along a path. */
export function along(path: Pt[], t: number): Pt {
  const seg = path.slice(1).map((b, i) => Math.hypot(b[0] - path[i][0], b[1] - path[i][1]))
  let left = seg.reduce((a, b) => a + b, 0) * Math.max(0, Math.min(1, t))
  for (let i = 0; i < seg.length; i++) {
    if (left <= seg[i]) { const f = left / (seg[i] || 1); return [path[i][0] + (path[i + 1][0] - path[i][0]) * f, path[i][1] + (path[i + 1][1] - path[i][1]) * f] }
    left -= seg[i]
  }
  return path[path.length - 1]
}
const Cloud = ({ x, y, s, c }: { x: number; y: number; s: number; c: string }) => <g transform={`translate(${x} ${y}) scale(${s})`} fill={c}>
  <path d="M-60 14Q-66 -4 -44 -6Q-40 -28 -16 -24Q0 -44 22 -26Q44 -30 46 -8Q66 -6 60 14Z" opacity=".9" /><path d="M-60 14Q-20 2 10 8T60 14Z" fill="#fff" opacity=".35" /></g>

const Still = memo(Landscape)
export function Backdrop({ t, show }: { t: number; show: boolean }) {
  const tod = useTod(), scene = useApp(s => s.data.settings.scene), face = useApp(s => s.data.profile.face), cheer = useApp(s => s.cheer)
  const p = useMemo(() => palette(scene, tod), [scene, tod])
  const [x, y] = along(PATHS[scene], t)
  const chimney = ({ mountain: [1056, 392], lake: [1152, 486], coast: [1255, 204], desert: null, forest: [1187, 464] } as Record<string, Pt | null>)[scene]
  const box = { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'xMidYMin slice' }
  return <div className="backdrop" style={{ background: p.fade }}>
    <div className="scene-art" key={scene + tod}><Still scene={scene} p={p} stars={tod === 'night'} /></div>
    <svg {...box} aria-hidden="true"><g className="drift">{[[635, 45, 1], [565, 180, .8], [1255, 120, 1.6], [1385, 45, .9], [930, 192, .75]].map(([a, b, s]) => <Cloud key={a} x={a} y={b} s={s} c={p.cloud} />)}</g></svg>
    {tod !== 'night' && <svg {...box} className="birds" aria-hidden="true"><g fill="none" stroke="#5a5a86" strokeWidth="1.8" strokeLinecap="round" opacity=".7">{[[905, 182], [935, 169], [945, 198], [958, 175]].map(([a, b]) => <path key={a} d={`M${a - 12} ${b + 2}q6 -7 12 0q6 -7 12 0`} />)}</g></svg>}
    <svg {...box} aria-hidden="true">
      {chimney && <g className="smoke" fill={p.cloud}>{[0, 1, 2].map(i => <circle key={i} cx={chimney[0]} cy={chimney[1]} r="8" style={{ transformOrigin: `${chimney[0]}px ${chimney[1]}px` }} />)}</g>}
      {tod === 'night' && <><g className="twinkle" fill="#fff">{Array.from({ length: 16 }, (_, i) => <circle key={i} cx={300 + (i * 233) % 1150} cy={20 + (i * 71) % 230} r={1.6 + (i % 3) * .5} />)}</g><path className="shoot" d="M1180 60l70 -32" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" /></>}
      <g className="motes" fill={p.lamp ? '#ffe7a0' : '#fff'}>{Array.from({ length: 12 }, (_, i) => <circle key={i} cx={290 + (i * 317) % 1150} cy={400 + (i * 53) % 170} r={1.8 + (i % 3) * .7} />)}</g>
      {scene === 'forest' && <g className="snowfall" fill="#fff" opacity=".85">{Array.from({ length: 34 }, (_, i) => <circle key={i} cx={(i * 211) % W} cy="0" r={1.6 + (i % 4) * .7} style={{ animationDelay: `${-(i * 1.7) % 12}s`, animationDuration: `${9 + (i % 5) * 2}s` }} />)}</g>}
    </svg>
    <svg {...box} className={`who ${show ? '' : 'gone'}`} aria-hidden="true"><g className="walk" style={{ transform: `translate(${x}px, ${y}px)` }}><g key={cheer} className={cheer ? 'hop' : ''}><g className="idle"><Climber face={face} s={.82} happy={!!cheer} /></g></g></g></svg>
  </div>
}
