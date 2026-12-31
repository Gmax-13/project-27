import { renderToStaticMarkup } from 'react-dom/server'
import { SCENES, type Scene, type Tod } from '../state/model'
import { update, useApp, useTod } from '../state/store'
import { Landscape } from '../scenes/art'
import { palette } from '../scenes/palette'
import { Modal } from './ui'

const cache = new Map<string, string>()
/** Small picture of a landscape, drawn as an image so it stays separate from the page. */
export function thumb(scene: Scene, tod: Tod) {
  const k = scene + tod
  if (!cache.has(k)) cache.set(k, 'data:image/svg+xml,' + encodeURIComponent(renderToStaticMarkup(<Landscape scene={scene} p={palette(scene, tod)} stars={tod === 'night'} thumb />)))
  return cache.get(k)!
}
const NAMES: Record<Scene, string> = { mountain: 'Mountain', lake: 'Lake', coast: 'Coast', desert: 'Desert', forest: 'Snowy forest' }
export function Scenes() {
  const on = useApp(s => s.data.settings.scene), tod = useTod()
  return <div className="thumbs">{SCENES.map(s => <button type="button" key={s} aria-pressed={s === on} onClick={() => update(d => { d.settings.scene = s })}><img src={thumb(s, tod)} alt="" />{NAMES[s]}</button>)}</div>
}
export function ScenePicker({ onClose }: { onClose: () => void }) {
  const tod = useApp(s => s.tod)
  return <Modal title="Choose a scene" onClose={onClose}><Scenes /><div className="row"><span className="muted grow">{tod ? 'The time of day is set by you for now.' : 'The light follows your clock.'}</span>{tod && <button className="btn" onClick={() => useApp.setState({ tod: null })}>Follow the clock</button>}</div></Modal>
}
