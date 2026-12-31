import type { Scene, Tod } from '../state/model'

export interface Palette {
  sky: [string, string, string]; far: string; far2: string; lit: string; lit2: string; shade: string; dark: string
  snow: string; snow2: string; treeFar: string; treeA: string; treeB: string; ground: string; ground2: string
  fog: string; fade: string; cloud: string; sun: string; ray: number; glow: string; water: string; lamp: number
}
const mountain: Record<Tod, Palette> = {
  sunrise: { sky: ['#c9cae6', '#f5d3d3', '#fde6bf'], far: '#ddd0dc', far2: '#c3bcdc', lit: '#e6d2d4', lit2: '#cbc3e0', shade: '#a5a4d2', dark: '#8789c6', snow: '#fdf6ee', snow2: '#d9d6ea', treeFar: '#8db0b0', treeA: '#5aa58a', treeB: '#357a69', ground: '#d6dfae', ground2: '#a5cdb0', fog: '#fdeedd', fade: '#dbe3ef', cloud: '#fff3ee', sun: '#fff0b8', ray: .3, glow: '#ffe9ae', water: '#b9d3e6', lamp: 0 },
  day: { sky: ['#9cc4f3', '#c9e1fb', '#eef5f4'], far: '#c9d8f0', far2: '#aabfe6', lit: '#d6dcf0', lit2: '#b9c6e8', shade: '#8fa5da', dark: '#7089ca', snow: '#ffffff', snow2: '#d5e0f5', treeFar: '#86b3aa', treeA: '#54ab85', treeB: '#2f7d62', ground: '#c5e09c', ground2: '#93cba0', fog: '#f3f8fb', fade: '#d9e7f6', cloud: '#ffffff', sun: '#fff6c9', ray: .22, glow: '#fff8d8', water: '#8fc1ea', lamp: 0 },
  sunset: { sky: ['#80609b', '#dc829c', '#f9b48f'], far: '#d9a0a4', far2: '#a97fae', lit: '#e5ada3', lit2: '#c18fae', shade: '#8a6bab', dark: '#654f97', snow: '#ffe6cd', snow2: '#d9afc0', treeFar: '#75609a', treeA: '#6a578f', treeB: '#43366e', ground: '#c4969a', ground2: '#91709f', fog: '#f6c5a4', fade: '#e4b9c6', cloud: '#f3b3ac', sun: '#ffdf8e', ray: .2, glow: '#ffc887', water: '#c98fae', lamp: 1 },
  night: { sky: ['#1b285d', '#33427f', '#6271a8'], far: '#5b67a0', far2: '#48548f', lit: '#838cc0', lit2: '#6872ab', shade: '#4a5495', dark: '#343e7e', snow: '#e8ecfb', snow2: '#a9b2dc', treeFar: '#2c3a70', treeA: '#2f6169', treeB: '#1b3b52', ground: '#435179', ground2: '#2b3968', fog: '#5a689f', fade: '#101c5a', cloud: '#5e6ba4', sun: '#f4f3e2', ray: .12, glow: '#c9d3ff', water: '#3a4c8c', lamp: 1 },
}
const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
export const mix = (a: string, b: string, t: number) => {
  const x = rgb(a), y = rgb(b)
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')
}
const tint: Record<Tod, [string, number]> = { sunrise: ['#f6cfc6', .3], day: ['#ffffff', 0], sunset: ['#9d5688', .42], night: ['#1c2867', .68] }
const daylight: Record<Exclude<Scene, 'mountain'>, Partial<Palette>> = {
  lake: { lit: '#cfdcc9', lit2: '#a9c9b6', shade: '#7fae9f', dark: '#5f9490', ground: '#c9dfa0', ground2: '#8fc4a5', water: '#86bfe6' },
  coast: { lit: '#f1e6d2', lit2: '#dccfb9', shade: '#b8a99c', dark: '#978b8c', ground: '#b9d993', ground2: '#efdcae', water: '#62b4d9' },
  desert: { far: '#e9c3a4', far2: '#d9a78e', lit: '#eeb088', lit2: '#e09a74', shade: '#c67a60', dark: '#a86256', ground: '#f3d6a3', ground2: '#e7bd8b', treeA: '#7fae78', treeB: '#588c66', treeFar: '#d3a684' },
  forest: { lit: '#f7f9ff', lit2: '#e3eaf8', shade: '#c5d1ec', dark: '#a7b7dd', ground: '#f6f8fe', ground2: '#dbe5f6', treeA: '#5c9c90', treeB: '#386f6e', treeFar: '#8fb0bf' },
}
export function palette(scene: Scene, tod: Tod): Palette {
  const base = mountain[tod]
  if (scene === 'mountain') return base
  const [c, t] = tint[tod]
  return { ...base, ...Object.fromEntries(Object.entries(daylight[scene]).map(([k, v]) => [k, mix(v as string, c, t)])) }
}
