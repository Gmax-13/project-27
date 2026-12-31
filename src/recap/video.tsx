import { renderToStaticMarkup } from 'react-dom/server'
import { AudioBufferSource, BufferTarget, canEncodeAudio, canEncodeVideo, CanvasSource, Mp4OutputFormat, Output, QUALITY_HIGH } from 'mediabunny'
import type { Color, Scene, Tod } from '../state/model'
import { FILM_BOX, Landscape, PATHS } from '../scenes/art'
import { along } from '../scenes/Backdrop'
import { Climber } from '../scenes/Climber'
import { palette } from '../scenes/palette'
import { Weather } from '../components/art'
import { MOODS } from '../state/model'
import type { Facts, Kind, Script } from './facts'
import { music } from './music'

export const W = 1920, H = 1080, FPS = 30
const INTRO = 6, PART = 6.2, OUTRO = 6.5, FADE = .8, SCALE = W / FILM_BOX[2]
const HUES: Record<Color, [string, string]> = { coral: ['#ee8f7e', '#fbc0b3'], yellow: ['#efc24d', '#fbe6a6'], green: ['#72b984', '#b3e0b8'], blue: ['#74a8e6', '#b9d8fa'], lilac: ['#9a86dd', '#cfc3f6'], pink: ['#ec9cbf', '#fbd0e0'], teal: ['#65bdb6', '#b3e4de'], orange: ['#f0a263', '#fbd3ae'] }
const MOOD = ['#f8c64c', '#f3a174', '#bcc7de', '#7fa9e3', '#8b78cf']
const clamp = (x: number) => Math.max(0, Math.min(1, x)), ease = (x: number) => 1 - (1 - clamp(x)) ** 3, pop = (x: number) => { const t = clamp(x) - 1; return t * t * (2.6 * t + 1.6) + 1 }
export const length = (s: Script) => INTRO + s.scenes.length * PART + OUTRO

const load = async (el: React.ReactElement, w: number, h: number) => {
  let svg = renderToStaticMarkup(el)
  if (!svg.includes('xmlns=')) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"')
  const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(svg.replace('<svg', `<svg width="${w}" height="${h}"`)); await i.decode(); return i
}
const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const }
async function facePhoto(name?: string) {
  if (!name) return undefined
  try { const i = new Image(); i.crossOrigin = 'anonymous'; i.src = `app://photos/${name}`; await i.decode(); const [c, g] = canvas(240, 240), s = Math.min(i.naturalWidth, i.naturalHeight); g.drawImage(i, (i.naturalWidth - s) / 2, (i.naturalHeight - s) / 2, s, s, 0, 0, 240, 240); return c.toDataURL('image/jpeg', .9) } catch { return undefined }
}

export async function makeVideo(f: Facts, s: Script, look: { scene: Scene; face?: string; money: (n: number) => string }, progress: (p: number) => void, stop: AbortSignal) {
  await Promise.all(['500 90px "Fraunces Variable"', 'italic 500 90px "Fraunces Variable"', '600 34px "Manrope Variable"', '800 34px "Manrope Variable"', '800 120px "Doto Variable"'].map(x => document.fonts.load(x, 'Aa0')))
  const total = length(s), n = s.scenes.length, starts = [0, ...s.scenes.map((_, i) => INTRO + i * PART), INTRO + n * PART], tods: Tod[] = starts.map((_, i) => (i === 0 ? 'sunrise' : i === n + 1 ? 'night' : i <= Math.ceil(n / 2) ? 'day' : 'sunset'))
  // Each time of day is drawn once, sharp and blurred, so every frame is quick.
  const sky = new Map<Tod, { sharp: HTMLCanvasElement; soft: HTMLCanvasElement }>()
  for (const tod of new Set(tods)) {
    const img = await load(<Landscape scene={look.scene} p={palette(look.scene, tod)} stars={tod === 'night'} film />, W, H), [sharp, a] = canvas(W, H), [soft, b] = canvas(W, H)
    a.drawImage(img, 0, 0, W, H); b.filter = 'blur(34px) saturate(1.3)'; b.drawImage(sharp, -60, -60, W + 120, H + 120); sky.set(tod, { sharp, soft })
  }
  const face = await facePhoto(look.face), who = await Promise.all([false, true].map(happy => load(<svg viewBox="-60 -100 120 110"><Climber face={face} happy={happy} /></svg>, 480, 440))), sun = await Promise.all(MOODS.map((_, i) => load(<svg viewBox="0 0 60 56"><Weather mood={i} /></svg>, 600, 560)))
  const [cv, g] = canvas(W, H), serif = (px: number, it = false) => `${it ? 'italic ' : ''}500 ${px}px "Fraunces Variable"`, sans = (px: number, w = 600) => `${w} ${px}px "Manrope Variable"`, dots = (px: number) => `800 ${px}px "Doto Variable"`
  const text = (t: string, x: number, y: number, font: string, fill: string, align: CanvasTextAlign = 'left') => { g.font = font; g.fillStyle = fill; g.textAlign = align; g.fillText(t, x, y) }
  const wrap = (t: string, font: string, w: number) => { g.font = font; const out: string[] = []; let cur = ''; for (const word of t.split(' ')) { const next = cur ? `${cur} ${word}` : word; if (cur && g.measureText(next).width > w) { out.push(cur); cur = word } else cur = next } out.push(cur); return out }
  const fit = (t: string, font: string, w: number) => { g.font = font; if (g.measureText(t).width <= w) return t; while (t && g.measureText(`${t}…`).width > w) t = t.slice(0, -1); return `${t.trim()}…` }
  const round = (x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r) }
  const glass = (soft: HTMLCanvasElement, x: number, y: number, w: number, h: number, dark: boolean) => {
    g.save(); g.shadowColor = '#3a357059'; g.shadowBlur = 60; g.shadowOffsetY = 26; round(x, y, w, h, 48); g.fillStyle = dark ? '#1b2a7a' : '#e8e9f8'; g.fill(); g.restore()
    g.save(); round(x, y, w, h, 48); g.clip(); g.drawImage(soft, 0, 0); const v = g.createLinearGradient(x, y, x + w, y + h); v.addColorStop(0, dark ? '#1b2a7ab0' : '#ffffffb8'); v.addColorStop(1, dark ? '#22318680' : '#ffffff80'); g.fillStyle = v; g.fillRect(x, y, w, h); g.restore()
    round(x, y, w, h, 48); g.lineWidth = 3; g.strokeStyle = dark ? '#a9b8ff70' : '#fffffff0'; g.stroke()
  }
  const bar = (x: number, y: number, w: number, h: number, p: number, c: Color) => { round(x, y, w, h, h / 2); g.fillStyle = '#262a571f'; g.fill(); if (p > .005) { const v = g.createLinearGradient(x, 0, x + w, 0); v.addColorStop(0, HUES[c][1]); v.addColorStop(1, HUES[c][0]); round(x, y, Math.max(h, w * p), h, h / 2); g.fillStyle = v; g.fill() } }
  const num = (v: number, p: number, dec = 0) => (v * p).toLocaleString('en-GB', { minimumFractionDigits: dec, maximumFractionDigits: dec })
  const INK = '#262a57', SOFT = '#4a4e79', X = 960, RW = 740
  const rows = (list: { name: string; color: Color; percent: number; tail: string }[], t: number, top: number) => list.forEach((r, i) => { const p = ease((t - .7 - i * .16) / 1.1), y = top + i * 92; g.globalAlpha *= clamp(p * 3); text(fit(r.name, sans(30, 700), RW - 160), X, y, sans(30, 700), INK); text(r.tail, X + RW, y, dots(38), INK, 'right'); bar(X, y + 18, RW, 22, (r.percent / 100) * p, r.color); g.globalAlpha /= clamp(p * 3) || 1 })
  const stats = (list: [string, string][], t: number) => list.slice(0, 4).forEach(([v, l], i) => { const p = pop((t - .7 - i * .2) / .8), w = RW / 2 - 16, x = X + (i % 2) * (w + 32), y = 250 + Math.floor(i / 2) * 290; if (t < .7 + i * .2) return; g.save(); g.translate(x + w / 2, y + 125); g.scale(p, p); g.translate(-w / 2, -125); round(0, 0, w, 250, 36); g.fillStyle = '#ffffff8c'; g.fill(); let px = 96; g.font = dots(px); while (g.measureText(v).width > w - 50) g.font = dots((px -= 4)); text(v, w / 2, 136, dots(px), INK, 'center'); text(l, w / 2, 198, sans(27), SOFT, 'center'); g.restore() })
  const draw: Record<Kind, (t: number) => void> = {
    habits: t => { const p = ease((t - .5) / 1.6); text(`${Math.round(f.habits.percent * p)}%`, X, 300, dots(150), INK); text('of habits kept', X + 330, 262, sans(30), SOFT); text(`best run: ${f.habits.bestRun} day${f.habits.bestRun === 1 ? '' : 's'}`, X + 330, 304, sans(30, 800), INK); rows(f.habits.list.map(h => ({ ...h, percent: (h.days / f.daysSoFar) * 100, tail: `${h.days}/${f.daysSoFar}` })), t, 392) },
    mood: t => { const best = MOODS.indexOf(f.mood.most as 'Good'), b = pop((t - .5) / .8); if (t > .5) { g.save(); g.translate(X + 115, 268 + Math.sin(t * 1.6) * 7); g.scale(b, b); g.drawImage(sun[best], -110, -103, 220, 206); g.restore() } g.globalAlpha *= ease((t - .8) / .7); text(f.mood.most, X + 260, 268, serif(76), INK); text('most of the time', X + 262, 316, sans(30), SOFT); g.globalAlpha /= ease((t - .8) / .7) || 1
      f.mood.dots.forEach((m, i) => { const p = pop((t - 1 - i * .055) / .5), cx = X + 46 + (i % 7) * 108, cy = 452 + Math.floor(i / 7) * 94; if (t < 1 + i * .055) return; g.beginPath(); g.arc(cx, cy, 35 * Math.max(0, p), 0, 7); const v = g.createRadialGradient(cx - 12, cy - 13, 3, cx, cy, 38); v.addColorStop(0, '#fff'); v.addColorStop(.75, m < 0 ? '#ffffff90' : MOOD[m]); g.fillStyle = v; g.fill() }) },
    health: t => { const p = ease((t - .8) / 1.6), h = f.health; stats([[num(h.workouts, p), 'workouts'], [num(h.averageSleep, p, 1), 'hours of sleep a night'], [num(h.glasses, p), 'glasses of water'], [num(h.steps, p), 'steps']].filter((_, i) => [h.workouts, h.averageSleep, h.glasses, h.steps][i] > 0) as [string, string][], t) },
    goals: t => { text(String(Math.round(f.goals.stepsDone * ease((t - .5) / 1.2))), X, 300, dots(150), INK); g.font = dots(150); const w = g.measureText(String(f.goals.stepsDone)).width; text(`step${f.goals.stepsDone === 1 ? '' : 's'} finished`, X + w + 28, 262, sans(30), SOFT); text('this month', X + w + 28, 304, sans(30, 800), INK); rows([...f.goals.yearlyGoalsCompleted.slice(0, 3).map(name => ({ name, color: 'yellow' as const, percent: 100, tail: 'WON' })), ...f.goals.list.map(x => ({ name: x.title, color: x.color, percent: x.percent, tail: `${x.percent}%` }))].slice(0, 5), t, 420) },
    work: t => { text(String(Math.round(f.work.tasksDone * ease((t - .5) / 1.2))), X, 300, dots(150), INK); g.font = dots(150); const w = g.measureText(String(f.work.tasksDone)).width; text(`task${f.work.tasksDone === 1 ? '' : 's'}`, X + w + 28, 262, sans(30), SOFT); text('finished', X + w + 28, 304, sans(30, 800), INK); rows(f.work.projects.map(x => ({ ...x, tail: `${x.percent}%` })), t, 420) },
    money: t => { const p = ease((t - .8) / 1.6), m = f.money!; stats([[look.money(Math.round(m.income * p)), 'came in'], [look.money(Math.round(m.spent * p)), 'went out'], [look.money(Math.round(Math.abs(m.left) * p)), m.left < 0 ? 'over' : 'left over'], [num(m.noSpendDays, p), 'no-spend days']], t) },
  }
  const place = (from: number, to: number, t: number, img: HTMLImageElement, span: number) => { const [x, y] = along(PATHS[look.scene], from + (to - from) * ease(t / span)), moving = t < span * .8; g.save(); g.translate(x * SCALE, (y - FILM_BOX[1]) * SCALE - (moving ? Math.abs(Math.sin(t * 7)) * 7 : 0)); g.rotate(moving ? Math.sin(t * 7) * .04 : 0); g.drawImage(img, -98, -163, 196, 180); g.restore() }
  const part = (i: number, t: number) => {
    const tod = tods[i], { sharp, soft } = sky.get(tod)!, span = i === 0 ? INTRO : i === n + 1 ? OUTRO : PART, zoom = 1.02 + .035 * (t / span)
    if (i === 0 || i === n + 1) {
      const end = i !== 0, tint = end ? '#fff' : INK; g.save(); g.translate(W * .5, H * .5); g.scale(zoom, zoom); g.translate(-W * .5, -H * .5); g.drawImage(sharp, 0, 0); end ? place(.72, 1, t, who[t > 3 ? 1 : 0], 3.4) : place(0, .3, t - .6, who[0], 4.4); g.restore()
      if (end) for (let k = 0; k < 90; k++) { const a = t - 3.1 - (k % 9) * .06; if (a < 0) continue; const r = (k * 7919) % 1000 / 1000, x = ((k * 211) % W) + Math.sin(a * 2 + k) * 34, yy = -40 + a * (210 + r * 230); g.save(); g.translate(x, yy); g.rotate(a * (2 + r * 4)); g.fillStyle = Object.values(HUES)[k % 8][0]; g.fillRect(-9, -5, 18, 10); g.restore() }
      const title = end ? s.closing : s.title, big = end ? 74 : 104, lines = wrap(title, serif(big), 700), sub = end ? (f.notes.nextFocus ? `Next: ${f.notes.nextFocus.replace(/\s+/g, ' ')}` : `See you next month, ${f.name}.`) : s.opening
      g.save(); g.shadowColor = end ? '#0a1040b0' : '#ffffffd0'; g.shadowBlur = 26
      const put = (k: number, fn: () => void) => { const p = ease((t - .5 - k * .22) / .9); g.save(); g.globalAlpha *= p; g.translate(0, (1 - p) * 36); fn(); g.restore() }
      put(0, () => text(end ? f.month.toUpperCase() : `${f.name.toUpperCase()}’S ${f.month.toUpperCase()}`, 110, 170, sans(30, 800), tint)); lines.forEach((l, k) => put(k + 1, () => text(l, 106, 180 + big * 1.06 * (k + 1), serif(big), tint)))
      const y = 180 + big * 1.06 * lines.length + 68; wrap(sub, sans(34), 660).slice(0, 3).forEach((l, k) => put(lines.length + 1 + k, () => text(l, 110, y + k * 48, sans(34), tint))); g.restore()
      return
    }
    const sc = s.scenes[i - 1]; g.save(); g.translate(W / 2, H / 2); g.scale(zoom, zoom); g.translate(-W / 2, -H / 2); g.drawImage(sharp, 0, 0); g.restore()
    const p = ease(t / .9); g.save(); g.globalAlpha *= p; g.translate(0, (1 - p) * 50); glass(soft, 110, 110, W - 220, H - 220, false)
    const head = wrap(sc.headline, serif(84), 660), cap = wrap(sc.caption, sans(35, 600), 620), y0 = H / 2 - (head.length * 92 + cap.length * 52) / 2 + 40
    const put = (k: number, fn: () => void) => { const q = ease((t - .35 - k * .14) / .8); g.save(); g.globalAlpha *= q; g.translate((1 - q) * -30, 0); fn(); g.restore() }
    head.forEach((l, k) => put(k, () => text(l, 190, y0 + k * 92, serif(84), INK))); cap.forEach((l, k) => put(head.length + k, () => text(l, 194, y0 + head.length * 92 + 8 + k * 52, sans(35, 600), SOFT))); draw[sc.kind](t); g.restore()
  }
  const size = { width: W, height: H, bitrate: QUALITY_HIGH }
  if (!(await canEncodeVideo('avc', size))) throw new Error('This PC can’t write MP4 video.')
  const out = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() }), video = new CanvasSource(cv, { codec: 'avc', bitrate: QUALITY_HIGH }), codec = (await canEncodeAudio('aac')) ? 'aac' as const : 'opus' as const, audio = new AudioBufferSource({ codec, bitrate: 160_000 })
  out.addVideoTrack(video, { frameRate: FPS }); out.addAudioTrack(audio); await out.start()
  const song = await music(s.tune, total, starts.slice(1)); await audio.add(song); audio.close()
  const frames = Math.round(total * FPS)
  for (let k = 0; k < frames; k++) {
    if (stop.aborted) { await out.cancel(); throw new Error('Cancelled') }
    const now = k / FPS, i = starts.findLastIndex(x => now >= x), t = now - starts[i]
    g.globalAlpha = 1; g.clearRect(0, 0, W, H); part(i, t)
    const left = (starts[i + 1] ?? Infinity) - now
    if (left < FADE / 2) { g.globalAlpha = 1 - left / (FADE / 2); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H) } else if (i && t < FADE / 2) { g.globalAlpha = 1 - t / (FADE / 2); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H) }
    if (now > total - 1) { g.globalAlpha = now - (total - 1); g.fillStyle = '#101c5a'; g.fillRect(0, 0, W, H) }
    g.globalAlpha = 1
    await video.add(now, 1 / FPS)
    if (k % 15 === 0) { progress(k / frames); await new Promise(r => setTimeout(r)) }
  }
  video.close(); await out.finalize(); progress(1)
  return { blob: new Blob([out.target.buffer!], { type: 'video/mp4' }), seconds: total }
}
