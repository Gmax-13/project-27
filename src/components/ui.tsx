import { useEffect, useRef, useState, type CSSProperties, type DragEvent, type KeyboardEvent, type ReactNode } from 'react'
import { Check, ChevronLeft, ChevronRight, Maximize2, Minimize2, X } from 'lucide-react'
import { update, useData } from '../state/store'
import { COLORS, type Color, type Layout } from '../state/model'
import { readAmount } from '../state/rules'

/** Text you click to edit. Enter saves, Escape cancels, clearing it puts the old text back. */
export function Editable({ value, onSave, label, className = '' }: { value: string; onSave: (v: string) => void; label: string; className?: string }) {
  const [on, set] = useState(false)
  if (!on) return <button type="button" className={`ed ${className}`} title="Click to edit" aria-label={`Edit ${label}: ${value}`} onClick={() => set(true)}>{value}</button>
  const done = (v: string) => { set(false); if (v.trim() && v.trim() !== value) onSave(v.trim()) }
  return <input className={`ed in ${className}`} autoFocus defaultValue={value} aria-label={label} onFocus={e => e.target.select()} onBlur={e => done(e.target.value)}
    onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); e.currentTarget.value = value; e.currentTarget.blur() } }} />
}
export function EditAmount({ value, show, onSave, label }: { value: number; show: string; onSave: (n: number) => void; label: string }) {
  const [on, set] = useState(false)
  if (!on) return <button type="button" className="ed num" title="Click to edit" aria-label={`Edit ${label}: ${show}`} onClick={() => set(true)}>{show}</button>
  return <input className="ed in num" style={{ width: 96 }} autoFocus inputMode="decimal" defaultValue={value || ''} aria-label={label} onFocus={e => e.target.select()}
    onBlur={e => { set(false); const n = e.target.value.trim() === '0' ? 0 : readAmount(e.target.value); if (n !== null) onSave(n) }}
    onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') { e.preventDefault(); e.currentTarget.value = String(value); e.currentTarget.blur() } }} />
}
/** A text box with an Add button, and an amount box when `money` is set. */
export function Adder({ placeholder, onAdd, money, dark, button = 'Add', max = 200 }: { placeholder: string; onAdd: (text: string, amount: number) => void; money?: string; dark?: boolean; button?: string; max?: number }) {
  const [t, setT] = useState(''), [a, setA] = useState(''), [bad, setBad] = useState(false)
  const first = useRef<HTMLInputElement>(null)
  return <form className="adder" noValidate onSubmit={e => {
    e.preventDefault()
    const n = money ? readAmount(a) : 0
    if (!t.trim() || n === null) { setBad(true); return }
    onAdd(t.trim(), n); setT(''); setA(''); setBad(false); first.current?.focus()
  }}>
    <input ref={first} className="field" value={t} maxLength={max} placeholder={placeholder} aria-label={placeholder} aria-invalid={bad && !t.trim()} onChange={e => setT(e.target.value)} />
    {money && <input className="field amt num" value={a} inputMode="decimal" placeholder={bad && readAmount(a) === null ? 'amount?' : money} aria-label="Amount" aria-invalid={bad && readAmount(a) === null} onChange={e => setA(e.target.value)} />}
    <button className={`btn ${dark ? 'dark' : ''}`}>{button}</button>
  </form>
}
export const Tick = ({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) => <button type="button" role="checkbox" aria-checked={on} aria-label={label} className="tick" onClick={onClick}><Check /></button>
export const Del = ({ onClick, label }: { onClick: () => void; label: string }) => <button type="button" className="icon" aria-label={label} title={label} onClick={onClick}><X /></button>
export function Seg<T extends string>({ options, value, onChange, label }: { options: readonly T[]; value: T; onChange: (v: T) => void; label: string }) {
  return <div className="seg" role="group" aria-label={label}>{options.map(o => <button type="button" key={o} aria-pressed={o === value} onClick={() => onChange(o)}>{o}</button>)}</div>
}
export const Swatches = ({ value, onChange }: { value: Color; onChange: (c: Color) => void }) => <div className="swatches" role="group" aria-label="Colour">{COLORS.map(c => <button type="button" key={c} data-c={c} aria-label={c} title={c} aria-pressed={c === value} onClick={() => onChange(c)} />)}</div>
export const Stepper = ({ onPrev, onNext, what }: { onPrev: () => void; onNext: () => void; what: string }) => <><button type="button" className="btn sq" aria-label={`Previous ${what}`} onClick={onPrev}><ChevronLeft /></button><button type="button" className="btn sq" aria-label={`Next ${what}`} onClick={onNext}><ChevronRight /></button></>
export function Head({ eyebrow, title, figure, children }: { eyebrow: string; title: ReactNode; figure?: string; children?: ReactNode }) {
  return <div className="head"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1></div>{figure && <div className="figure num">{figure}</div>}{children && <div className="nav" style={figure ? { marginLeft: 0 } : undefined}>{children}</div>}</div>
}
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return <dialog ref={ref} aria-label={title} onCancel={e => { e.preventDefault(); onClose() }} onMouseDown={e => { if (e.target === ref.current) onClose() }}>
    <div className="sheet"><div className="row"><h2 className="grow">{title}</h2><Del label="Close" onClick={onClose} /></div>{children}</div>
  </dialog>
}
export function Ring({ pct, size, stroke = 11, color = 'var(--dark)', children }: { pct: number; size: number; stroke?: number; color?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2 - 3, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, pct)), a = p * 2 * Math.PI - Math.PI / 2
  return <div style={{ position: 'relative', width: size, height: size, flex: 'none' }}>
    <svg width={size} height={size} aria-hidden="true"><circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--track)" strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${c * p} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} style={{ transition: 'stroke-dasharray .6s' }} opacity={p ? 1 : 0} />
      {size > 80 && <circle cx={size / 2 + Math.cos(a) * r} cy={size / 2 + Math.sin(a) * r} r={stroke * .85} fill="#fff" style={{ filter: 'drop-shadow(0 2px 3px #0003)' }} />}</svg>
    <div style={{ position: 'absolute', inset: 0, display: 'grid', placeContent: 'center', textAlign: 'center' }}>{children}</div>
  </div>
}

export interface BlockDef { id: string; title: string; hint?: ReactNode; span: number; mid?: number; body: ReactNode; bare?: boolean; className?: string }
/** The page's cards. Drag a card's handle (or use arrow keys on it) to move it; the corner icon makes it full width. */
export function Blocks({ page, blocks }: { page: string; blocks: BlockDef[] }) {
  const saved = useData().settings.layouts[page]
  const [drag, setDrag] = useState<string | null>(null), [over, setOver] = useState<string | null>(null), [armed, arm] = useState<string | null>(null)
  const ids = blocks.map(b => b.id)
  const order = [...(saved?.order ?? []).filter(i => ids.includes(i)), ...ids.filter(i => !saved?.order.includes(i))]
  const wide = saved?.wide ?? []
  const put = (l: Partial<Layout>) => update(d => { d.settings.layouts[page] = { order, wide, ...l } })
  const move = (id: string, to: number) => { const o = order.filter(x => x !== id); o.splice(Math.max(0, Math.min(o.length, to)), 0, id); put({ order: o }) }
  const key = (e: KeyboardEvent, id: string) => {
    const by = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]
    if (by) { e.preventDefault(); const el = e.currentTarget as HTMLElement; move(id, order.indexOf(id) + by); requestAnimationFrame(() => el.focus()) }
  }
  return <div className="grid">{order.map((id, i) => {
    const b = blocks.find(x => x.id === id)!, big = wide.includes(id)
    const dnd = {
      draggable: armed === id,
      onDragStart: (e: DragEvent) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', id); setDrag(id) },
      onDragEnd: () => { setDrag(null); setOver(null); arm(null) },
      onDragOver: (e: DragEvent) => { if (drag && drag !== id) { e.preventDefault(); setOver(id) } },
      onDrop: (e: DragEvent) => { if (drag && drag !== id) { e.preventDefault(); move(drag, order.indexOf(id)) } setDrag(null); setOver(null); arm(null) },
    }
    return <section key={id} aria-label={b.title} data-block={id} className={`card glass ${b.className ?? ''} ${over === id ? 'over' : ''} ${drag === id ? 'lift' : ''}`} style={{ '--span': big ? 12 : b.span, '--mid': big ? 12 : b.mid ?? 12, '--i': i } as CSSProperties} {...dnd}>
      <div className="grip"><button type="button" className="bar1" aria-label={`Move ${b.title}`} title="Drag to move" onPointerDown={() => arm(id)} onPointerUp={() => arm(null)} onKeyDown={e => key(e, id)} />
        {b.span < 12 && <button type="button" className="wide" aria-label={big ? `Shrink ${b.title}` : `Widen ${b.title}`} onClick={() => put({ wide: big ? wide.filter(x => x !== id) : [...wide, id] })}>{big ? <Minimize2 /> : <Maximize2 />}</button>}</div>
      {!b.bare && <header><h2>{b.title}</h2>{b.hint && <span className="muted">{b.hint}</span>}</header>}
      {b.body}
    </section>
  })}</div>
}
/** Drag anywhere along a control to set a value from 0 to 1. */
export function useSlide(onChange: (x: number, y: number, r: DOMRect) => void) {
  return {
    onPointerDown: (e: React.PointerEvent<HTMLElement | SVGSVGElement>) => { e.currentTarget.setPointerCapture(e.pointerId); onChange(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect()) },
    onPointerMove: (e: React.PointerEvent<HTMLElement | SVGSVGElement>) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) onChange(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect()) },
  }
}
export const arrows = (value: number, step: number, min: number, max: number, set: (n: number) => void) => (e: KeyboardEvent) => {
  const by = { ArrowLeft: -step, ArrowDown: -step, ArrowRight: step, ArrowUp: step }[e.key]
  if (by) { e.preventDefault(); set(Math.max(min, Math.min(max, value + by))) }
}
