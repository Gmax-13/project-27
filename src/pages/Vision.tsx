import { useRef, useState } from 'react'
import { COLORS, uid, type BoardItem, type Color } from '../state/model'
import { remove, toast, update, useData } from '../state/store'
import { Head, Swatches } from '../components/ui'
import { Sticker, STICKERS } from '../components/stickers'

export function Vision() {
  const data = useData(), [sel, setSel] = useState<string | null>(null), [live, setLive] = useState<Partial<BoardItem> | null>(null), box = useRef<HTMLDivElement>(null)
  const items = data.board, on = items.find(i => i.id === sel), top = Math.max(0, ...items.map(i => i.z)), photos = items.filter(i => i.kind === 'photo').length
  const set = (id: string, v: Partial<BoardItem>) => update(d => { Object.assign(d.board.find(x => x.id === id)!, v) })
  const put = (list: Partial<BoardItem>[]) => { const made = list.map((x, i) => ({ id: uid(), kind: 'note', x: 6 + ((items.length + i) * 21) % 66, y: 9 + ((items.length + i) * 17) % 48, rot: ((items.length + i) * 37) % 13 - 6, z: top + 1 + i, w: 190, ...x }) as BoardItem); update(d => { d.board.push(...made) }); setSel(made.at(-1)!.id) }
  const addPhotos = async () => { try { const n = await window.planner.addPhotos(true); if (n.length) put(n.map(photo => ({ kind: 'photo', photo, text: '', w: 215 }))) } catch { toast('That photo couldn’t be added.') } }
  const drop = (id: string) => { remove('Removed from your board', d => { d.board = d.board.filter(x => x.id !== id) }); setSel(null) }
  const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n))
  const down = (e: React.PointerEvent<HTMLElement>, it: BoardItem) => {
    if (e.button) return
    e.stopPropagation(); setSel(it.id)
    const size = (e.target as HTMLElement).className === 'rsz', el = e.currentTarget, r = box.current!.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY
    let cur: Partial<BoardItem> | null = null
    el.setPointerCapture(e.pointerId)
    const mv = (ev: PointerEvent) => { const dx = ev.clientX - x0, dy = ev.clientY - y0; if (!cur && Math.hypot(dx, dy) < 4) return; cur = size ? { w: Math.round(clamp(it.w + dx, 44, 620)) } : { x: clamp(it.x + (dx / r.width) * 100, -4, 95), y: clamp(it.y + (dy / r.height) * 100, -3, 94) }; setLive(cur) }
    const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); setLive(null); if (cur) set(it.id, cur) }
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up)
  }
  const key = (e: React.KeyboardEvent, it: BoardItem) => { const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1.5], ArrowDown: [0, 1.5] }[e.key]; if (by) { e.preventDefault(); set(it.id, { x: clamp(it.x + by[0], -4, 95), y: clamp(it.y + by[1], -3, 94) }) } else if (e.key === 'Delete' || e.key === 'Backspace') drop(it.id); else if (e.key === 'Enter') setSel(it.id) }
  return <><Head eyebrow="Make it real" title="Vision board" figure={`${photos} photo${photos === 1 ? '' : 's'}`} />
    <div className="grid"><section className="card glass"><div className="row wrap"><button className="btn dark" onClick={addPhotos}>Add photos</button><button className="btn" onClick={() => put([{ text: 'A new note', color: COLORS[items.length % 8] }])}>Add note</button><button className="btn" onClick={() => put([{ kind: 'word', text: data.profile.word || 'Dream', w: 260 }])}>Add word</button><button className="btn" onClick={() => put([{ kind: 'tape', color: COLORS[(items.length + 2) % 8], w: 130 }])}>Add tape</button></div>
      <div className="stickbar">{STICKERS.map(s => <button key={s} aria-label={`Add ${s} sticker`} title={s} onClick={() => put([{ kind: 'sticker', text: s, w: 76 }])}><Sticker name={s} /></button>)}</div>
      <div className="row wrap" style={{ minHeight: 44 }}>{on ? <>{['photo', 'note', 'word'].includes(on.kind) && <input key={on.id} className="field" style={{ width: 270 }} value={on.text ?? ''} maxLength={140} aria-label={on.kind === 'photo' ? 'Caption' : 'Text'} placeholder={on.kind === 'photo' ? 'Write a caption' : 'Text'} onChange={e => set(on.id, { text: e.target.value })} />}{['note', 'tape'].includes(on.kind) && <Swatches value={on.color ?? 'yellow'} onChange={(color: Color) => set(on.id, { color })} />}<span className="grow" /><button className="btn" onClick={() => set(on.id, { rot: on.rot - 4 })}>Tilt left</button><button className="btn" onClick={() => set(on.id, { rot: on.rot + 4 })}>Tilt right</button><button className="btn" onClick={() => set(on.id, { z: top + 1 })}>Bring to front</button><button className="btn danger" onClick={() => drop(on.id)}>Delete</button></> : <span className="muted grow">Tap something on the board to edit it. Drag to move it.</span>}<button className="btn" disabled={items.length < 2} onClick={() => { const before = data; update(d => { d.board.forEach(b => { b.x = 3 + Math.random() * 72; b.y = 7 + Math.random() * 58; b.rot = Math.round(Math.random() * 16 - 8) }) }); toast('Shuffled', before) }}>Shuffle</button></div></section>
      <section className="card glass" style={{ padding: 14 }}><div className="board" ref={box} onPointerDown={() => setSel(null)}><div className="bulbs"><svg width="100%" height="50" preserveAspectRatio="none" viewBox="0 0 100 50" style={{ position: 'absolute' }}><path d="M0 8Q8 32 16.600 12T33 12T50 12T66 12T83 12T100 8" fill="none" stroke="var(--ink3)" strokeWidth="1.500" vectorEffect="non-scaling-stroke" /></svg>{Array.from({ length: 15 }, (_, i) => <i key={i} data-c={COLORS[i % 8]} style={{ left: `${3 + i * 6.7}%`, top: 14 + (i % 3) * 5, animationDelay: `${(i * .4) % 3}s` }} />)}</div>
        {!items.length && <p className="empty" style={{ position: 'absolute', inset: '45% 0 auto', textAlign: 'center' }}>Add photos, notes and stickers of the year you want.</p>}
        {items.map(raw => { const it = raw.id === sel && live ? { ...raw, ...live } : raw; return <div key={it.id} className="it" role="button" tabIndex={0} aria-pressed={it.id === sel} aria-label={`${it.kind} ${it.text ?? ''}`} data-c={it.color ?? 'yellow'} style={{ left: `${it.x}%`, top: `${it.y}%`, width: it.w, zIndex: it.z, transform: `rotate(${it.rot}deg)` }} onPointerDown={e => down(e, it)} onKeyDown={e => key(e, it)}>
          {it.kind === 'photo' && <div className="polaroid"><img src={`app://photos/${it.photo}`} alt={it.text || 'Photo'} draggable={false} /><div>{it.text}</div></div>}{it.kind === 'note' && <div className="notecard">{it.text}</div>}{it.kind === 'word' && <div className="wordart" style={{ fontSize: it.w / 4.6 }}>{it.text}</div>}{it.kind === 'tape' && <div className="tapeart" />}{it.kind === 'sticker' && <Sticker name={it.text!} />}{it.id === sel && <span className="rsz" />}</div> })}</div></section></div></>
}
