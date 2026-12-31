export type P = [number, number]
export const C: P = [200, 220], R = 150
const rad = (d: number) => (d * Math.PI) / 180
/** Cuts the medal into n jagged pieces that fit together exactly. The same n always gives the same cut. */
export function shards(n: number): { points: P[]; mid: P }[] {
  const far = R + 40, full = (a: number, r: number, o: P = C): P => [o[0] + Math.cos(rad(a)) * r, o[1] + Math.sin(rad(a)) * r]
  if (n < 2) return n < 1 ? [] : [{ points: Array.from({ length: 36 }, (_, i) => full(i * 10, far)), mid: C }]
  let seed = 11 + n * 97
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, hub: P = [C[0] + 9, C[1] - 7], gap = 360 / n
  const angle = Array.from({ length: n }, (_, i) => -96 + gap * i + (rnd() - .5) * gap * .26)
  // Each crack runs from the hub to the rim and is shared by the two pieces beside it.
  const crack = angle.map(a => [.3, .55, .8].map((f, i) => { const p = full(a, R * f, hub), w = (i % 2 ? 1 : -1) * (5 + rnd() * 9) * Math.min(1, gap / 40); return [p[0] - Math.sin(rad(a)) * w, p[1] + Math.cos(rad(a)) * w] as P }).concat([full(a, far)]))
  return angle.map((a, i) => {
    const j = (i + 1) % n, to = i === n - 1 ? angle[0] + 360 : angle[j], arc: P[] = []
    for (let x = a + 8; x < to; x += 8) arc.push(full(x, far))
    return { points: [hub, ...crack[i], ...arc, ...crack[j].slice().reverse()], mid: full((a + to) / 2, 84) }
  })
}
