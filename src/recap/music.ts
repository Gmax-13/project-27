import type { Script } from './facts'
const CHORDS: Record<Script['tune'], number[][]> = { calm: [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 60, 64], [55, 59, 62, 67]], hopeful: [[48, 55, 60, 64], [55, 59, 62, 67], [57, 60, 64, 69], [53, 57, 60, 65]], upbeat: [[50, 57, 62, 66], [55, 59, 62, 67], [47, 54, 59, 62], [57, 61, 64, 69]] }
const BEAT = { calm: .82, hopeful: .62, upbeat: .46 }
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12)
/** Original background music, made note by note: soft pads, plucked notes and a chime at each scene. */
export async function music(tune: Script['tune'], seconds: number, cuts: number[]) {
  const rate = 48000, c = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate), out = c.createGain(), wet = c.createConvolver(), room = c.createBuffer(2, rate * 2.4, rate)
  let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let ch = 0; ch < 2; ch++) { const d = room.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (rnd() * 2 - 1) * (1 - i / d.length) ** 3 }
  wet.buffer = room; const send = c.createGain(); send.gain.value = .22; out.connect(c.destination); send.connect(wet).connect(out)
  out.gain.setValueAtTime(0, 0); out.gain.linearRampToValueAtTime(.8, 1.2); out.gain.setValueAtTime(.8, Math.max(1.3, seconds - 3)); out.gain.linearRampToValueAtTime(0, seconds - .05)
  const note = (t: number, n: number, len: number, vol: number, type: OscillatorType, attack: number, pan = 0) => {
    if (t >= seconds) return
    const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(), p = c.createStereoPanner()
    o.type = type; o.frequency.value = hz(n); f.type = 'lowpass'; f.frequency.value = attack > .2 ? 900 : 2600; p.pan.value = pan
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + len)
    o.connect(f).connect(g).connect(p); p.connect(out); p.connect(send); o.start(t); o.stop(t + len + .05)
  }
  const beat = BEAT[tune], bar = beat * 4, order = [0, 2, 1, 3, 2, 1, 3, 2]
  for (let b = 0; b * bar < seconds; b++) {
    const ch = CHORDS[tune][b % 4], t = b * bar
    ch.forEach((n, i) => note(t, n, bar * 1.25, .045, 'sawtooth', bar * .3, (i - 1.5) * .3))
    note(t, ch[0] - 12, bar, .15, 'sine', .04)
    if (tune === 'upbeat') note(t + bar / 2, ch[0] - 12, bar / 2, .11, 'sine', .02)
    if (b) order.forEach((k, i) => { if (tune !== 'calm' || i % 2 === 0) note(t + i * beat / 2, ch[k] + 12, 1.1, .062 + rnd() * .02, 'triangle', .006, rnd() * .8 - .4) })
  }
  for (const t of cuts) [84, 88, 91].forEach((n, i) => note(t + i * .07, n, 1.6, .035, 'sine', .005, .3))
  const song = await c.startRendering()
  let peak = 0
  for (let ch = 0; ch < 2; ch++) for (const v of song.getChannelData(ch)) peak = Math.max(peak, Math.abs(v))
  // Brings every tune to the same comfortable level.
  for (let ch = 0; ch < 2; ch++) { const d = song.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] *= .72 / (peak || 1) }
  return song
}
