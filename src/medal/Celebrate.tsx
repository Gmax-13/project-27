import { useEffect, useRef, useState } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import confetti from 'canvas-confetti'
import { Download } from 'lucide-react'
import { toast } from '../state/store'
import { YEAR } from '../state/model'
import { fanfare } from './fanfare'
import { Medal } from './Medal'
import { C, shards } from './shards'

const GOLD = ['#ffe58d', '#f4c64e', '#fff6d0', '#f2806f', '#9a86dd', '#74a8e6']
/** Saves the finished medal as a picture. */
export async function saveMedal(n: number, name: string) {
  try {
    const svg = renderToStaticMarkup(<Medal n={n} won={[]} whole shine={false} />).replace('<svg', '<svg width="1200" height="1200"'), i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(svg); await i.decode()
    const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = 1200; c.height = 1500
    const b = g.createRadialGradient(600, 620, 60, 600, 700, 1000); b.addColorStop(0, '#5b5cc0'); b.addColorStop(.5, '#2a3180'); b.addColorStop(1, '#101840'); g.fillStyle = b; g.fillRect(0, 0, 1200, 1500); g.drawImage(i, 0, 0)
    g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '500 92px "Fraunces Variable"'; g.fillText(name, 600, 1290, 1080); g.fillStyle = '#ffe58d'; g.font = '700 38px "Manrope Variable"'; g.fillText(`Every big goal of ${YEAR}, complete`, 600, 1366, 1080)
    const blob = await new Promise<Blob>((ok, no) => c.toBlob(x => (x ? ok(x) : no(new Error('No picture was made.'))), 'image/png'))
    if (await window.planner.saveFile(`My ${YEAR} medal.png`, new Uint8Array(await blob.arrayBuffer()))) toast('Medal saved')
  } catch (e) { toast(`Couldn’t save the medal: ${(e as Error).message}`) }
}
/** The big moment. Stages: 0 dark, 1 shard revealed, 2 shard flying, 3 locked in, 4 cracks glowing, 5 the whole medal. */
export function Celebrate({ title, index, won, name, onClose }: { title: string; index: number; won: boolean[]; name: string; onClose: () => void }) {
  const n = won.length, count = won.filter(Boolean).length, full = count === n, box = useRef<HTMLDialogElement>(null), cv = useRef<HTMLCanvasElement>(null), [stage, set] = useState(0), before = won.map((w, i) => w && i !== index), mid = shards(n)[index].mid
  useEffect(() => {
    box.current?.showModal()
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, stop = fanfare(full), pop = confetti.create(cv.current!, { resize: true, disableForReducedMotion: true }), timers: ReturnType<typeof setTimeout>[] = [], at = (ms: number, fn: () => void) => timers.push(setTimeout(fn, calm ? ms / 4 : ms))
    const burst = (x: number, y: number, o: confetti.Options = {}) => pop({ particleCount: 110, spread: 110, startVelocity: 46, origin: { x, y }, colors: GOLD, ...o })
    at(950, () => { set(1); burst(.5, .46, { particleCount: 170, spread: 360, startVelocity: 38, shapes: ['star', 'circle'], scalar: 1.1 }) })
    at(1480, () => { burst(.06, .85, { angle: 62 }); burst(.94, .85, { angle: 118 }) })
    at(2950, () => set(2))
    at(3550, () => { set(3); burst(.5, .46, { particleCount: 90, spread: 360, startVelocity: 26, gravity: .5, ticks: 130, shapes: ['star'], scalar: .8 }) })
    if (full) {
      at(4000, () => set(4))
      at(5450, () => { set(5); burst(.5, .45, { particleCount: 320, spread: 360, startVelocity: 58, shapes: ['star', 'circle', 'square'], scalar: 1.2 }) })
      for (let i = 0; i < 16; i++) at(5900 + i * 420, () => { burst(.12 + ((i * 37) % 77) / 100, .14 + ((i * 23) % 34) / 100, { particleCount: 75, spread: 360, startVelocity: 27, gravity: .7, ticks: 150 }); if (i % 3 === 0) { burst(0, .9, { angle: 58 }); burst(1, .9, { angle: 122 }) } })
    }
    return () => { timers.forEach(clearTimeout); stop(); pop.reset() }
  }, [])
  const from = { '--dx': `${((C[0] - mid[0]) / 400) * 100}%`, '--dy': `${((C[1] - mid[1]) / 400) * 100}%`, transformOrigin: `${mid[0] / 4}% ${mid[1] / 4}%` } as React.CSSProperties
  return <dialog ref={box} className={`cele st${stage} ${full ? 'full' : ''}`} aria-label={full && stage > 4 ? 'You completed every yearly goal' : 'Yearly goal complete'} onCancel={e => { e.preventDefault(); onClose() }}>
    <div className="beams" /><div className="halo" />
    <div className="trophy"><div className="tilt3">{stage < 5 ? <Medal n={n} won={stage >= 3 ? won : before} shine={false} /> : <Medal n={n} won={won} whole className="spin3" />}{stage > 0 && stage < 3 && <div className={`shard ${stage === 2 ? 'fly' : ''}`} style={from}><Medal n={n} won={[]} only={index} /></div>}{(stage === 3 || stage === 5) && <i className="shock" key={stage} />}{stage === 4 && <i className="fuse" />}</div></div>
    <div className="words" role="status">{stage > 0 && stage < 5 && <div key="a" className="say"><span>{n === 1 ? 'Yearly goal complete' : `Shard ${count} of ${n}`}</span><h2>{title}</h2>{stage >= 3 && <p>{full ? 'That was the last piece…' : `${n - count} more to complete your medal.`}</p>}</div>}{stage === 5 && <div key="b" className="say"><span>{YEAR} complete</span><h2>You did it, {name}.</h2><p>{n === 1 ? 'Your big goal' : `All ${n} big goals`}. The medal is yours.</p></div>}</div>
    <div className="row act">{full && stage === 5 && <button className="btn" onClick={() => saveMedal(n, name)}><Download />Save my medal</button>}<button className="btn" autoFocus onClick={onClose}>{(full ? stage === 5 : stage >= 3) ? 'Continue' : 'Skip'}</button></div>
    <canvas ref={cv} />
  </dialog>
}
