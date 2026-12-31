import confetti from 'canvas-confetti'
import { useApp } from '../state/store'
let ctx: AudioContext | undefined
/** Short generated sounds, so nothing needs to be downloaded. */
export function sound(kind: 'tick' | 'untick' | 'coin' | 'water' | 'tada') {
  if (!useApp.getState().data.settings.sound) return
  ctx ??= new AudioContext()
  const notes = { tick: [660, 990], untick: [520, 390], coin: [1320, 1760], water: [420, 640, 520], tada: [523, 659, 784, 1047] }[kind]
  notes.forEach((f, i) => {
    const t = ctx!.currentTime + i * (kind === 'tada' ? .09 : .055), o = ctx!.createOscillator(), g = ctx!.createGain()
    o.type = kind === 'water' ? 'sine' : 'triangle'; o.frequency.value = f
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.07, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + (kind === 'tada' ? .4 : .2))
    o.connect(g).connect(ctx!.destination); o.start(t); o.stop(t + .45)
  })
}
export const cheer = () => useApp.setState(s => ({ cheer: s.cheer + 1 }))
export function party() {
  sound('tada')
  confetti({ particleCount: 150, spread: 100, origin: { y: .35 }, colors: ['#ee8f7e', '#efc24d', '#72b984', '#74a8e6', '#9a86dd', '#ec9cbf'], disableForReducedMotion: true, zIndex: 300 })
}
