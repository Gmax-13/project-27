import { isChapter, type Ref } from '../src/lib/bible'
import type { Chapter, GitHubDay } from '../src/planner'

const get = async (url: string) => {
  const r = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'LifePlanner' } })
  if (r.status === 404) throw new Error('Not found')
  if (!r.ok) throw new Error(`The site answered with an error (${r.status}).`)
  return r
}
type Part = string | { text?: string; poem?: number; lineBreak?: boolean }
interface Block { type: string; number?: number; content?: Part[] }
/** Joins a verse's pieces, keeping poetry on separate lines and leaving footnote marks out. */
export function readVerses(blocks: Block[]): Chapter['verses'] {
  return blocks.filter(b => b.type === 'verse').map(b => {
    let text = ''
    for (const p of b.content ?? []) {
      if (typeof p === 'string') text += ` ${p}`
      else if (p.lineBreak) text += '\n'
      else if (p.text) text += (p.poem ? '\n' : ' ') + p.text
    }
    return { n: b.number!, text: text.replace(/[ \t]*\n\s*/g, '\n').replace(/ {2,}/g, ' ').trim(), poem: (b.content ?? []).some(p => typeof p === 'object' && !!p.poem) }
  })
}
/** One chapter of the World English Bible, Catholic edition (public domain). */
export async function chapter(ref: Ref): Promise<Chapter> {
  if (!isChapter(ref)) throw new Error('Unknown chapter.')
  const j = await (await get(`https://bible.helloao.org/api/eng_webc/${ref[0]}/${ref[1]}.json`)).json() as { chapter: { content: Block[] } }, verses = readVerses(j.chapter.content)
  if (!verses.length) throw new Error('That chapter came back empty.')
  return { verses }
}
/** Reads the public contribution calendar on a GitHub profile. */
export function readContributions(html: string): GitHubDay[] {
  const counts = new Map<string, number>()
  for (const m of html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>\s*(No|[\d,]+) contribution/g)) counts.set(m[1], m[2] === 'No' ? 0 : Number(m[2].replace(/,/g, '')))
  const out: GitHubDay[] = []
  for (const [tag] of html.matchAll(/<td[^>]*data-date="[^>]*>/g)) {
    const a = (k: string) => tag.match(new RegExp(`\\b${k}="([^"]*)"`))?.[1]
    const level = Number(a('data-level') ?? 0)
    out.push({ date: a('data-date')!, level, count: counts.get(a('id') ?? '') ?? (level ? 1 : 0) })
  }
  return out.sort((x, y) => x.date.localeCompare(y.date))
}
export async function contributions(user: string) {
  if (!/^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(user)) throw new Error('That is not a GitHub username.')
  const days = readContributions(await (await get(`https://github.com/users/${user}/contributions`)).text())
  if (!days.length) throw new Error('GitHub did not return a contribution calendar.')
  return days
}
