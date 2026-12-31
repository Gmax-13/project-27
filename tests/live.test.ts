import { expect, test } from 'vitest'
import { chapter, contributions } from '../electron/online'
import { CHAPTERS } from '../src/lib/bible'
// Talks to the real services. Run with: npx vitest run --config vitest.live.ts
test('our book list matches the Catholic edition online', async () => {
  const { books } = await (await fetch('https://bible.helloao.org/api/eng_webc/books.json')).json() as { books: { id: string; numberOfChapters: number }[] }, ours: Record<string, number> = {}
  for (const [b] of CHAPTERS) ours[b] = (ours[b] ?? 0) + 1
  expect(ours).toEqual(Object.fromEntries(books.map(b => [b.id, b.numberOfChapters])))
}, 20000)
test('chapters load', async () => {
  const all = await Promise.all((['PSA', 'TOB', 'WIS', 'DAG', 'ESG', '2MA', 'JUD'] as const).map((b, i) => chapter([b, [23, 1, 3, 13, 4, 7, 1][i]])))
  expect(all[0].verses).toHaveLength(6); for (const c of all) for (const v of c.verses) expect(v.text.length).toBeGreaterThan(0)
}, 20000)
test('GitHub calendar', async () => { const d = await contributions('torvalds'); expect(d.length).toBeGreaterThan(360); expect(d.some(x => x.count > 0)).toBe(true); await expect(contributions('no--such')).rejects.toThrow() }, 20000)
