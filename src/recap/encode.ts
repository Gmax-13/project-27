import { AudioBufferSource, BufferTarget, canEncodeAudio, canEncodeVideo, CanvasSource, Mp4OutputFormat, Output, QUALITY_HIGH } from 'mediabunny'
import type { Script } from './facts'
import { music } from './music'

const FPS = 30
/** Draws a film frame by frame onto a canvas and writes it, with its music, as an MP4. */
export async function encodeFilm(o: { canvas: HTMLCanvasElement; seconds: number; tune: Script['tune']; cuts: number[]; draw: (now: number) => void; progress: (p: number) => void; stop: AbortSignal }) {
  if (!(await canEncodeVideo('avc', { width: o.canvas.width, height: o.canvas.height, bitrate: QUALITY_HIGH }))) throw new Error('This PC can’t write MP4 video.')
  const out = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() }), video = new CanvasSource(o.canvas, { codec: 'avc', bitrate: QUALITY_HIGH }), audio = new AudioBufferSource({ codec: (await canEncodeAudio('aac')) ? 'aac' : 'opus', bitrate: 160_000 })
  out.addVideoTrack(video, { frameRate: FPS }); out.addAudioTrack(audio); await out.start()
  await audio.add(await music(o.tune, o.seconds, o.cuts)); audio.close()
  const frames = Math.round(o.seconds * FPS)
  for (let k = 0; k < frames; k++) {
    if (o.stop.aborted) { await out.cancel(); throw new Error('Cancelled') }
    o.draw(k / FPS); await video.add(k / FPS, 1 / FPS)
    if (k % 15 === 0) { o.progress(k / frames); await new Promise(r => setTimeout(r)) }
  }
  video.close(); await out.finalize(); o.progress(1)
  return { blob: new Blob([out.target.buffer!], { type: 'video/mp4' }), seconds: o.seconds }
}
