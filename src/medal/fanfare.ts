import { useApp } from '../state/store'
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12)
/** Generated victory music, timed to the animation. Returns a function that fades it out. */
export function fanfare(full: boolean): () => void {
  if (!useApp.getState().data.settings.sound) return () => {}
  const c = new AudioContext(), out = c.createGain(), comp = c.createDynamicsCompressor(), room = c.createBuffer(2, c.sampleRate * 2.6, c.sampleRate), wet = c.createConvolver(), send = c.createGain(), t0 = c.currentTime + .05
  for (let ch = 0; ch < 2; ch++) { const d = room.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2.6 }
  wet.buffer = room; send.gain.value = .3; out.gain.value = .5; out.connect(comp).connect(c.destination); send.connect(wet).connect(comp)
  const go = (g: GainNode) => { g.connect(out); g.connect(send) }
  const brass = (at: number, n: number, len: number, vol = .1) => [-6, 5].forEach(det => { const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), t = t0 + at; o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = det; f.type = 'lowpass'; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(3400, t + .07); f.frequency.exponentialRampToValueAtTime(900, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .03); g.gain.setValueAtTime(vol * .8, t + len * .7); g.gain.exponentialRampToValueAtTime(.0001, t + len + .12); o.connect(f).connect(g); go(g); o.start(t); o.stop(t + len + .2) })
  const bell = (at: number, n: number, vol = .07, len = 1.6) => [1, 2.76].forEach((m, i) => { const o = c.createOscillator(), g = c.createGain(), t = t0 + at; o.frequency.value = hz(n) * m; g.gain.setValueAtTime(vol / (1 + i * 2), t); g.gain.exponentialRampToValueAtTime(.0001, t + len / (1 + i)); o.connect(g); go(g); o.start(t); o.stop(t + len) })
  const drum = (at: number, vol = .5) => { const o = c.createOscillator(), g = c.createGain(), t = t0 + at; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(46, t + .3); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + .7); o.connect(g); go(g); o.start(t); o.stop(t + .75) }
  const air = (at: number, len: number, from: number, to: number, vol: number, rise: boolean) => { const b = c.createBuffer(1, c.sampleRate * len, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = t0 + at; s.buffer = b; f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(rise ? .001 : vol, t); g.gain.exponentialRampToValueAtTime(rise ? vol : .001, t + len); s.connect(f).connect(g); go(g); s.start(t) }
  // Rise, reveal, flight, lock.
  air(0, .95, 300, 5200, .2, true); drum(.95, .6); air(.95, 1.5, 6500, 2500, .16, false)
  ;[[.95, .13], [1.12, .13], [1.29, .13]].forEach(([t, l]) => [60, 64, 67].forEach(n => brass(t, n, l, .06))); [60, 64, 67, 72].forEach(n => brass(1.48, n, 1.15, .075)); drum(1.48)
  ;[84, 88, 91, 96, 100].forEach((n, i) => bell(1.55 + i * .08, n, .035))
  air(2.95, .6, 700, 4200, .12, true); drum(3.55, .75); [79, 86, 91].forEach(n => bell(3.55, n, .11, 2.4)); if (!full) [55, 62, 67, 71].forEach(n => brass(3.6, n, 1.3, .05))
  if (full) {
    air(3.9, 1.5, 200, 7000, .3, true); for (let i = 0; i < 14; i++) drum(3.9 + i * .1, .08 + i * .025)
    const at = 5.4; drum(at, .95); air(at, 2.6, 8000, 1800, .26, false)
    const tune: [number, number, number][] = [[0, 67, .28], [.3, 67, .13], [.45, 67, .13], [.6, 72, .55], [1.2, 71, .28], [1.5, 72, .28], [1.8, 74, .55], [2.4, 76, .28], [2.7, 74, .28], [3, 79, 1.1], [4.2, 77, .28], [4.5, 76, .28], [4.8, 74, .55], [5.4, 72, 2.4]]
    tune.forEach(([t, n, l]) => { brass(at + t, n, l, .1); brass(at + t, n - 12, l, .05) })
    ;([[0, [48, 55, 64]], [1.2, [53, 57, 65]], [2.4, [48, 55, 64]], [3, [55, 59, 67]], [4.2, [53, 57, 69]], [4.8, [55, 59, 65]], [5.4, [48, 55, 60, 64, 67]]] as [number, number[]][]).forEach(([t, ch]) => { ch.forEach(n => brass(at + t, n, t === 5.4 ? 2.5 : 1.05, .035)); drum(at + t, .45) })
    for (let i = 0; i < 22; i++) bell(at + 5.4 + i * .07, 72 + [0, 4, 7, 12, 16, 19, 24][i % 7], .028)
  }
  const end = setTimeout(() => c.close(), full ? 16000 : 8000)
  return () => { clearTimeout(end); if (c.state === 'closed') return; out.gain.setTargetAtTime(0, c.currentTime, .12); setTimeout(() => c.state !== 'closed' && c.close(), 700) }
}
