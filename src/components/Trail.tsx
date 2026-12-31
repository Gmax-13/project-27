import type { Goal } from '../state/model'
/** Zigzag trail with one stop per step and a flag at the end. */
export function Trail({ goal }: { goal: Goal }) {
  const n = goal.steps.length, W = 260, at = (i: number) => [10 + (i * (W - 40)) / Math.max(1, n), i < n && i % 2 ? 9 : 27], done = goal.steps.filter(s => s.done).length
  const pts = Array.from({ length: n + 1 }, (_, i) => at(i)), line = (p: number[][]) => p.map(q => q.join()).join(' ')
  return <svg className="trail" viewBox="0 0 260 40" data-c={goal.color} role="img" aria-label={`${done} of ${n} steps done`}>
    <polyline points={line(pts)} fill="none" stroke="var(--ink3)" strokeWidth="2.6" strokeLinecap="round" strokeDasharray=".1 7" opacity=".6" />
    {done > 0 && <polyline points={line(pts.slice(0, done + 1))} fill="none" stroke="var(--c)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />}
    {pts.slice(1, -1).map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5" fill={i < done ? 'var(--c)' : '#fff'} stroke={i < done ? '#fff' : 'var(--c)'} strokeWidth="2" />)}
    <g transform={`translate(${pts[n][0] + 6} ${pts[n][1] + 5})`}><path d="M0 0V-24" stroke="var(--ink)" strokeWidth="2" /><path className="wag" d="M0 -24q8 -4 15 1l-4 5q-6 -2 -11 1z" fill="var(--c)" /></g>
  </svg>
}
