import type { ReactNode } from 'react'
import type { Scene } from '../state/model'
import { mix, type Palette } from './palette'

export const W = 1500, H = 795
/** 16:9 framing for the recap video, with more sky for the titles. */
export const FILM_BOX = [0, -170, 1500, 843.75]
export type Pt = [number, number]
const poly = (p: Pt[]) => p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }

/** A faceted peak: lit and shaded faces, vertical rock shards and a jagged snowcap. */
function Peak({ x, y, base, l, r, seed, p, far, snow = .3 }: { x: number; y: number; base: number; l: number; r: number; seed: number; p: Palette; far?: boolean; snow?: number }) {
  const R = rng(seed), h = base - y
  const edge = (dir: -1 | 1, half: number): Pt[] => {
    const n = 6
    return Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n, wob = i && i < n ? (R() - .5) * half * .09 : 0
      return [x + dir * half * Math.pow(t, .92) + wob, y + h * t] as Pt
    })
  }
  const L = edge(-1, l), Rr = edge(1, r)
  const ridge: Pt[] = Array.from({ length: 8 }, (_, i) => [x + (i ? (i % 2 ? 1 : -1) * (10 + R() * 14) * (h / 320) + i * r * .022 : 0), y + (h * i) / 7])
  const lit = far ? p.far : p.lit, shade = far ? p.far2 : p.shade
  const at = (e: Pt[], t: number): Pt => { const i = Math.min(5, Math.floor(t * 6)), f = t * 6 - i; return [e[i][0] + (e[i + 1][0] - e[i][0]) * f, e[i][1] + (e[i + 1][1] - e[i][1]) * f] }
  const shard = (e: Pt[], a: number, b: number, w: number, fill: string, k: number) => {
    const [tx, ty] = at(e, a), bx = x + (at(e, 1)[0] - x) * b, m = (base - ty)
    const j = (R() - .5) * w * .5
    return <polygon key={k} fill={fill} points={poly([[tx, ty], [tx + (bx - tx) * .35 + w * .32, ty + m * .3], [tx + (bx - tx) * .5 + w * .2 + j, ty + m * .52], [tx + (bx - tx) * .8 + w * .55, ty + m * .78], [bx + w * .6, base], [bx - w * .5, base], [tx + (bx - tx) * .7 - w * .35, ty + m * .7], [tx + (bx - tx) * .52 - w * .1 + j, ty + m * .48], [tx + (bx - tx) * .2 - w * .2, ty + m * .26]])} />
  }
  const capL = at(L, snow), capR = at(Rr, snow * .92)
  const teeth: Pt[] = Array.from({ length: 9 }, (_, i) => [capL[0] + ((capR[0] - capL[0]) * i) / 8, capL[1] + (i % 2 ? h * (.07 + R() * .09) : -h * (.02 + R() * .06))])
  teeth[0] = capL; teeth[8] = capR
  const mid = teeth[4]
  return <g>
    <polygon points={poly([...L, ...ridge.slice().reverse()])} fill={shade} />
    <polygon points={poly([...ridge, ...Rr.slice().reverse()])} fill={lit} />
    {!far && <>
      {shard(L, .26, .72, l * .2, p.lit2, 1)}
      {shard(L, .1, .34, l * .2, p.lit, 2)}
      {shard(L, .42, .98, l * .12, p.dark, 3)}
      {shard(Rr, .06, .22, r * .15, p.dark, 4)}
      {shard(Rr, .3, .58, r * .15, p.shade, 5)}
      {shard(Rr, .5, .88, r * .12, p.lit2, 6)}
    </>}
    {far && <>{shard(L, .3, .6, l * .2, p.far, 7)}{shard(Rr, .25, .5, r * .2, p.far2, 8)}</>}
    {snow > 0 && <>
      <polygon points={poly([[x, y], ...L.slice(1).filter(q => q[1] < capL[1]), ...teeth, ...Rr.slice(1).filter(q => q[1] < capR[1]).reverse()])} fill={p.snow} />
      <polygon points={poly([[x, y], [x - 6, y + h * snow * .35], [x + 3, y + h * snow * .6], [mid[0] - 8, mid[1] - 4], ...teeth.slice(1, 4).reverse(), capL, ...L.slice(1).filter(q => q[1] < capL[1]).reverse()])} fill={p.snow2} opacity={.75} />
    </>}
  </g>
}

function Pine({ x, y, s, p, far, snowy }: { x: number; y: number; s: number; p: Palette; far?: boolean; snowy?: boolean }) {
  const a = far ? p.treeFar : p.treeA, b = far ? mix(p.treeFar, p.treeB, .25) : p.treeB
  return <g transform={`translate(${x} ${y}) scale(${s})`}>
    {!far && <ellipse cx="14" cy="1" rx="30" ry="4.5" fill={p.treeB} opacity=".22" />}
    <rect x="-2.5" y="-8" width="5" height="9" fill={p.dark} />
    {[[0, 27, 34], [-22, 22, 32], [-44, 16, 32]].map(([o, w, h], i) => <g key={i}>
      <polygon points={`0,${o - h - 8} ${-w},${o - 6} 0,${o - 2}`} fill={a} />
      <polygon points={`0,${o - h - 8} ${w},${o - 6} 0,${o - 2}`} fill={b} />
      {snowy && <polygon points={`0,${o - h - 8} ${-w * .62},${o - h * .42} ${-w * .25},${o - h * .5} 0,${o - h * .3} ${w * .3},${o - h * .52} ${w * .55},${o - h * .48}`} fill={p.snow} />}
    </g>)}
  </g>
}
function Pines({ n, x0, x1, y, seed, p, s = .55, snowy, wave = 4 }: { n: number; x0: number; x1: number; y: number; seed: number; p: Palette; s?: number; snowy?: boolean; wave?: number }) {
  const R = rng(seed)
  return <g>{Array.from({ length: n }, (_, i) => {
    const x = x0 + ((x1 - x0) * (i + R() * .7)) / n
    return <Pine key={i} x={x} y={y + Math.sin(x / 90) * wave} s={s * (.6 + R() * .7)} p={p} far snowy={snowy} />
  })}</g>
}
function Cabin({ x, y, p, s = 1 }: { x: number; y: number; p: Palette; s?: number }) {
  const wood = p.lamp ? mix('#a5684c', p.dark, .3) : '#bf8160', dark = mix(wood, '#4a2a3a', .4), glass = p.lamp ? '#ffe08a' : '#e9f1fb'
  return <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx="6" cy="14" rx="64" ry="9" fill={p.treeB} opacity=".25" />
    <rect x="16" y="-56" width="11" height="28" fill={dark} /><rect x="14" y="-59" width="15" height="5" fill={p.snow} />
    <polygon points="-44,-16 0,-48 44,-16 44,13 -44,13" fill={wood} />
    {[-8, 0, 7].map(o => <line key={o} x1="-44" x2="44" y1={o} y2={o} stroke={dark} strokeWidth="1" opacity=".45" />)}
    <polygon points="-54,-13 0,-54 54,-13 47,-9 0,-43 -47,-9" fill={p.snow} />
    <rect x="-7" y="-12" width="15" height="25" rx="1.5" fill={dark} /><circle cx="4" cy="1" r="1.2" fill={glass} />
    {[-33, 16].map(o => <g key={o}><rect x={o} y="-10" width="17" height="14" fill={glass} stroke={p.snow} strokeWidth="1.6" /><path d={`M${o + 8.5} -10v14M${o} -3h17`} stroke={p.snow} strokeWidth="1.2" /></g>)}
    {p.lamp > 0 && <ellipse cx="0" cy="0" rx="90" ry="46" fill="url(#lamp)" />}
  </g>
}
const Rock = ({ x, y, s, p }: { x: number; y: number; s: number; p: Palette }) => <g transform={`translate(${x} ${y}) scale(${s})`}>
  <polygon points="-18,0 -12,-14 4,-17 16,-8 20,0" fill={p.lit2} /><polygon points="4,-17 16,-8 20,0 2,0 -3,-9" fill={p.dark} opacity=".75" /></g>
const Lantern = ({ x, y }: { x: number; y: number }) => <g><circle cx={x} cy={y} r="24" fill="url(#lamp)" /><rect x={x - 4} y={y - 6} width="8" height="11" rx="1.5" fill="#ffe08a" /><rect x={x - 5} y={y - 8} width="10" height="2.5" fill="#4a3a5c" /></g>
const Flag = ({ x, y }: { x: number; y: number }) => <g><line x1={x} x2={x} y1={y} y2={y - 30} stroke="#fff" strokeWidth="2.2" /><path d={`M${x} ${y - 30}q11 -4 20 2l-6 6q-7 -2 -14 3z`} fill="#f2806f" /></g>
const Trail = ({ path, c }: { path: Pt[]; c: string }) => <polyline points={poly(path)} fill="none" stroke={c} strokeWidth="3.6" strokeLinecap="round" strokeDasharray=".1 9.5" opacity=".95" />
function Meadow({ p, y = 455, seed = 5 }: { p: Palette; y?: number; seed?: number }) {
  const R = rng(seed)
  return <g>
    <path d={`M0 ${y + 4}Q300 ${y - 12} 640 ${y}T1500 ${y}V795H0Z`} fill="url(#ground)" />
    <path d={`M0 ${y + 90}Q500 ${y + 45} 900 ${y + 66}T1500 ${y + 52}V795H0Z`} fill={p.ground2} opacity=".55" />
    <path d={Array.from({ length: 520 }, () => { const x = R() * W, yy = y + 12 + Math.pow(R(), .8) * 130; return `M${x.toFixed(0)} ${yy.toFixed(0)}l${(R() * 3 - 1.5).toFixed(1)} ${(-3 - R() * 5).toFixed(1)}` }).join('')} stroke={p.treeB} strokeWidth=".9" opacity=".28" />
  </g>
}
const Frame = ({ p }: { p: Palette }) => <g filter="url(#soft)" opacity=".82">
  {[[250, 640, 3.1], [150, 660, 4.3], [20, 640, 3.6], [1500, 690, 5.6], [1372, 650, 2.7], [1440, 665, 3.2]].map(([x, y, s], i) => <Pine key={i} x={x} y={y} s={s} p={{ ...p, treeA: mix(p.treeA, p.treeB, .55) }} />)}
</g>
const Range = ({ p }: { p: Palette }) => <g>
  {[[250, 235, 210, 230, 3], [430, 285, 170, 190, 9], [1090, 270, 190, 200, 21], [1285, 235, 220, 220, 17], [1455, 285, 180, 200, 33], [90, 270, 200, 190, 41]].map(([x, y, l, r, s]) => <Peak key={x} x={x} y={y} base={462} l={l} r={r} seed={s} p={p} far snow={.24} />)}
</g>
const Fog = ({ y, o = .75 }: { y: number; o?: number }) => <rect x="0" y={y - 70} width={W} height="120" fill="url(#fog)" opacity={o} />

export const PATHS: Record<Scene, Pt[]> = {
  mountain: [[622, 418], [612, 398], [694, 374], [660, 338], [733, 300], [706, 260], [742, 214], [757, 150]],
  lake: [[720, 448], [800, 430], [742, 396], [822, 362], [778, 322], [840, 286], [824, 244]],
  coast: [[690, 520], [780, 492], [742, 448], [852, 412], [820, 366], [905, 326], [955, 282]],
  desert: [[640, 446], [716, 424], [672, 382], [752, 350], [716, 306], [790, 268], [828, 218]],
  forest: [[640, 505], [760, 476], [690, 430], [802, 388], [742, 338], [812, 296], [806, 236]],
}
const Layers: Record<Scene, (p: Palette) => ReactNode> = {
  mountain: p => <>
    <Range p={p} /><Fog y={440} o={.6} />
    <Peak x={530} y={345} base={462} l={95} r={110} seed={13} p={p} snow={0} />
    <Peak x={985} y={338} base={462} l={110} r={95} seed={77} p={p} snow={0} />
    <Peak x={874} y={222} base={462} l={150} r={165} seed={29} p={p} snow={.24} />
    <Peak x={672} y={228} base={462} l={190} r={130} seed={57} p={p} snow={.16} />
    <Peak x={757} y={138} base={464} l={165} r={175} seed={91} p={p} snow={.36} />
    <Fog y={455} /><Pines n={44} x0={270} x1={1500} y={458} seed={7} p={p} />
    <Meadow p={p} />
    <Cabin x={1035} y={455} p={p} />
    {[[630, 488, .92], [716, 512, 1.08], [882, 482, .86], [976, 510, .98]].map(([x, y, s]) => <Pine key={x} x={x} y={y} s={s} p={p} />)}
    <Rock x={497} y={490} s={.8} p={p} /><Rock x={796} y={485} s={.5} p={p} /><Rock x={1253} y={489} s={1} p={p} />
    {p.lamp > 0 && [[652, 482], [742, 502], [900, 477], [996, 500]].map(([x, y]) => <Lantern key={x} x={x} y={y} />)}
  </>,
  lake: p => <>
    <Range p={p} /><Fog y={440} o={.6} />
    <Peak x={824} y={232} base={466} l={250} r={270} seed={51} p={p} snow={.12} />
    <Peak x={560} y={330} base={466} l={150} r={170} seed={23} p={p} snow={0} />
    <Fog y={455} /><Pines n={40} x0={270} x1={1500} y={458} seed={19} p={p} />
    <rect y="455" width={W} height="340" fill={p.water} />
    <g opacity=".3" transform="translate(0 918) scale(1 -1)"><Peak x={824} y={232} base={463} l={250} r={270} seed={51} p={p} snow={.12} /><Peak x={560} y={330} base={463} l={150} r={170} seed={23} p={p} snow={0} /></g>
    {Array.from({ length: 26 }, (_, i) => <rect key={i} x={280 + ((i * 197) % 1150)} y={468 + ((i * 37) % 110)} width={40 + ((i * 29) % 90)} height="1.8" rx="1" fill={p.snow} opacity=".45" />)}
    <path d="M0 560Q260 520 470 560T900 600T1500 545V795H0Z" fill="url(#ground)" />
    <g transform="translate(610 512)"><path d="M-46 0h92q-8 16 -26 16h-42q-18 0 -24 -16z" fill="#c98663" /><path d="M-2 -4V-66L36 -8Z" fill={p.snow} /><path d="M-7 -4V-56L-32 -8Z" fill={p.lit} /></g>
    <Cabin x={1130} y={550} p={p} s={1.05} /><Pine x={1235} y={566} s={1.1} p={p} /><Pine x={360} y={556} s={1} p={p} /><Pine x={425} y={566} s={.8} p={p} />
  </>,
  coast: p => <>
    <rect y="372" width={W} height="430" fill={p.water} /><rect y="372" width={W} height="60" fill={p.snow} opacity=".22" />
    {Array.from({ length: 46 }, (_, i) => <rect key={i} x={250 + ((i * 211) % 1250)} y={384 + ((i * 41) % 170)} width={26 + ((i * 31) % 80)} height="1.8" rx="1" fill={p.snow} opacity=".5" />)}
    <polygon points="270,372 330,346 400,352 470,372" fill={p.far2} />
    {[[430, 440, .8], [540, 412, .5]].map(([x, y, s]) => <g key={x} transform={`translate(${x} ${y}) scale(${s})`}><path d="M-34 0h68l-12 14h-44z" fill="#ee8674" /><path d="M0 -4V-66L36 -6Z" fill={p.snow} /><path d="M-5 -4V-54L-28 -6Z" fill={p.lit} /></g>)}
    <polygon points="650,560 690,500 730,470 748,420 800,398 812,352 868,326 900,290 1010,268 1180,262 1500,236 1500,795 650,795" fill={p.lit} />
    {[[730, 470, 76], [812, 352, 90], [900, 290, 88], [1010, 268, 96], [1130, 264, 90], [1260, 254, 110], [1390, 244, 100]].map(([x, y, w], i) => <polygon key={x} points={poly([[x, y], [x + w * .42, y + 42], [x + w * .22, y + 122], [x + w * .6, 595], [x - w * .15, 595], [x + w * .02, y + 130], [x - w * .1, y + 58]])} fill={i % 2 ? p.shade : p.lit2} />)}
    <path d="M806 356L868 324L900 288L1010 266L1180 260L1500 233V268L1180 284L1010 288L914 306L874 340Z" fill={p.ground} />
    <g transform="translate(1100 268) scale(.72)"><polygon points="-17,0 -11,-92 11,-92 17,0" fill={p.snow} /><polygon points="-15.2,-26 -13.4,-52 13.4,-52 15.2,-26" fill="#ee8674" /><rect x="-15" y="-97" width="30" height="5" fill={p.dark} /><rect x="-9" y="-114" width="18" height="17" fill={p.lamp ? '#ffe08a' : '#e9f1fb'} /><path d="M-12 -114Q0 -130 12 -114Z" fill="#ee8674" />{p.lamp > 0 && <><circle cy="-105" r="70" fill="url(#lamp)" /><polygon points="0,-108 -430,-170 -430,-66" fill="#ffe9ae" opacity=".17" /></>}</g>
    <path d="M0 610Q300 545 640 556T1080 585T1500 560V795H0Z" fill="url(#ground2)" /><path d="M0 604Q300 539 640 550T1080 579T1500 554" fill="none" stroke={p.snow} strokeWidth="7" opacity=".7" />
    <Cabin x={1240} y={248} p={p} s={.7} />
  </>,
  desert: p => <>
    {[[330, 330, 180, 90], [1130, 300, 210, 120], [1370, 345, 170, 80]].map(([x, y, w, t]) => <g key={x}><polygon points={poly([[x - t / 2, y], [x + t / 2, y], [x + w / 2, 460], [x - w / 2, 460]])} fill={p.far} /><polygon points={poly([[x, y], [x + t / 2, y], [x + w / 2, 460], [x + 8, 460]])} fill={p.far2} /></g>)}
    <Fog y={440} o={.5} />
    <polygon points="520,462 575,400 640,372 668,300 712,286 726,222 905,206 924,270 968,300 990,372 1050,404 1105,462" fill={p.lit} />
    <polygon points="905,206 924,270 968,300 990,372 1050,404 1105,462 868,462 880,380 846,318 862,250 840,212" fill={p.shade} />
    {[[600, 392, 34], [690, 296, 40], [760, 219, 44], [815, 214, 26], [935, 282, 26], [1010, 388, 26]].map(([x, y, w], i) => <polygon key={x} points={poly([[x, y], [x + w * .7, y + 50], [x + w * .3, y + 110], [x + w, 462], [x - w * .3, 462], [x, y + 96], [x - w * .2, y + 44]])} fill={i > 3 ? p.dark : p.lit2} />)}
    <path d="M714 286L934 272M668 304L968 300M600 392L1012 384" stroke={p.dark} strokeWidth="4" opacity=".25" />
    <Meadow p={p} y={456} seed={31} />
    <path d="M250 560Q620 470 960 540T1500 500V795H250Z" fill={p.ground2} opacity=".6" />
    {[[470, 500, 1], [930, 520, 1.25], [1210, 492, .85], [1330, 530, 1.1]].map(([x, y, s]) => <g key={x} transform={`translate(${x} ${y}) scale(${s})`} fill="none" stroke={p.treeA} strokeLinecap="round" strokeWidth="13"><path d="M0 0V-62" /><path d="M0 -20H-20V-38M0 -28H20V-50" strokeWidth="9" /><path d="M4 0V-60" stroke={p.treeB} strokeWidth="4" /></g>)}
    <Rock x={620} y={505} s={.9} p={p} /><Rock x={1085} y={505} s={1.2} p={p} />
    {p.lamp > 0 && <><Lantern x={560} y={500} /><Lantern x={1010} y={514} /></>}
  </>,
  forest: p => <>
    <Range p={{ ...p, far: mix(p.far, p.snow, .35) }} /><Fog y={440} o={.7} />
    <Pines n={40} x0={260} x1={1500} y={438} seed={3} p={p} s={.7} snowy wave={14} />
    <path d="M330 560Q560 420 690 300Q770 214 850 232Q960 262 1040 380Q1130 490 1300 560Z" fill={p.lit} />
    <path d="M850 232Q960 262 1040 380Q1130 490 1300 560H900Q1000 470 930 370Q890 290 850 232Z" fill={p.shade} opacity=".7" />
    {[[590, 418, .6], [640, 372, .55], [900, 330, .5], [962, 372, .62], [1022, 430, .75], [560, 470, .8], [880, 452, .7], [1085, 482, .9]].map(([x, y, s]) => <Pine key={x} x={x} y={y} s={s} p={p} snowy />)}
    <Meadow p={p} y={506} seed={8} />
    <Cabin x={1165} y={528} p={p} s={1.05} />
    {[[420, 548, 1.3], [500, 566, 1], [955, 556, 1.05], [1290, 560, 1.35]].map(([x, y, s]) => <Pine key={x} x={x} y={y} s={s} p={p} snowy />)}
    {p.lamp > 0 && <><Lantern x={545} y={552} /><Lantern x={1050} y={540} /></>}
  </>,
}

export function Landscape({ scene, p, stars, thumb, film }: { scene: Scene; p: Palette; stars?: boolean; thumb?: boolean; film?: boolean }) {
  const R = rng(99), sun: Pt = scene === 'coast' ? [560, 235] : [888, 215]
  const defs = <defs>
    <linearGradient id="sky" x2="0" y2="1"><stop stopColor={p.sky[0]} /><stop offset=".2" stopColor={p.sky[1]} /><stop offset=".42" stopColor={p.sky[2]} /></linearGradient>
    <linearGradient id="ground" x2="0" y2="1"><stop stopColor={p.ground} /><stop offset=".4" stopColor={p.ground2} /></linearGradient>
    <linearGradient id="ground2" x2="0" y2="1"><stop stopColor={p.ground2} /><stop offset="1" stopColor={p.fade} /></linearGradient>
    <linearGradient id="fog" x2="0" y2="1"><stop stopColor={p.fog} stopOpacity="0" /><stop offset=".6" stopColor={p.fog} stopOpacity=".85" /><stop offset="1" stopColor={p.fog} stopOpacity="0" /></linearGradient>
    <linearGradient id="fade" x2="0" y2="1"><stop stopColor={p.fade} stopOpacity="0" /><stop offset=".55" stopColor={p.fade} stopOpacity=".9" /><stop offset="1" stopColor={p.fade} /></linearGradient>
    <radialGradient id="glow"><stop stopColor={p.glow} stopOpacity=".95" /><stop offset=".3" stopColor={p.glow} stopOpacity=".45" /><stop offset="1" stopColor={p.glow} stopOpacity="0" /></radialGradient>
    <radialGradient id="lamp"><stop stopColor="#ffdc84" stopOpacity=".65" /><stop offset="1" stopColor="#ffdc84" stopOpacity="0" /></radialGradient>
    <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9" /></filter>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="4" /><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  .9 0 0 0 -.28" /></filter>
  </defs>
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox={film ? FILM_BOX.join(' ') : thumb ? '480 90 620 480' : `0 0 ${W} ${H}`} preserveAspectRatio="xMidYMin slice" aria-hidden="true">
    {defs}
    <rect y="-200" width={W} height="202" fill={p.sky[0]} /><rect width={W} height={H} fill="url(#sky)" />
    {stars && Array.from({ length: 90 }, (_, i) => <circle key={i} cx={R() * W} cy={film ? R() * 500 - 170 : R() * 330} r={.6 + R() * 1.3} fill="#fff" opacity={.35 + R() * .6} />)}
    <circle cx={sun[0]} cy={sun[1]} r="190" fill="url(#glow)" /><circle cx={sun[0]} cy={sun[1]} r={stars ? 22 : 30} fill={p.sun} />
    {!stars && Array.from({ length: 9 }, (_, i) => { const a = (i * 21 - 12) * Math.PI / 180, b = a + .07; return <polygon key={i} points={poly([sun, [sun[0] + Math.cos(a) * 620, sun[1] + Math.sin(a) * 620], [sun[0] + Math.cos(b) * 620, sun[1] + Math.sin(b) * 620]])} fill={p.glow} opacity=".2" /> })}
    {Layers[scene](p)}
    {!thumb && <>
      {[[250, 90], [560, 60], [905, 110], [1190, 50]].map(([x, w]) => <polygon key={x} points={`${x + 413},-200 ${x + 413 + w},-200 ${x + w},${H} ${x},${H}`} fill="#fff" opacity={p.ray * .55} />)}
      <Trail path={PATHS[scene]} c={scene === 'forest' && !stars ? '#6c7fc0' : '#fff'} /><Flag x={PATHS[scene][1][0]} y={PATHS[scene][1][1]} />
      {scene !== 'desert' && <Frame p={p} />}
      <rect y={film ? 590 : 500} width={W} height="295" fill="url(#fade)" />
      <rect y="-200" width={W} height="820" filter="url(#grain)" opacity=".16" style={{ mixBlendMode: 'soft-light' }} />
    </>}
  </svg>
}
