import fs from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'

const PHOTO = /^[\w-]+\.(png|jpe?g|webp|gif|avif|bmp)$/i
/** Encrypted files that go into a backup as they are. */
const LOCKED = /^[\w.-]+\.locked$/
const KEEP = 14

/** Keeps the planner in one JSON file, with a daily backup and photos beside it. */
export class Storage {
  file: string; diary: string; extra: string; backups: string; photos: string
  constructor(dir: string) {
    this.file = path.join(dir, 'planner.json')
    this.diary = path.join(dir, 'diary.locked')
    this.extra = path.join(dir, 'extra')
    this.backups = path.join(dir, 'backups')
    this.photos = path.join(dir, 'photos')
    for (const d of [this.backups, this.photos]) fs.mkdirSync(d, { recursive: true })
  }
  private saved() { return fs.readdirSync(this.backups).filter(f => /^planner-.*\.json$/.test(f)).sort().reverse() }

  /** The current save first, then backups from newest to oldest. */
  load(): { candidates: string[]; note?: string } {
    const candidates: string[] = []
    let note: string | undefined
    if (fs.existsSync(this.file)) {
      const text = fs.readFileSync(this.file, 'utf8')
      try { JSON.parse(text); candidates.push(text) }
      catch {
        fs.copyFileSync(this.file, this.file.replace('.json', `.damaged-${Date.now()}.json`))
        note = 'Your last save was damaged, so an earlier backup was opened.'
      }
    } else if (this.saved().length) note = 'Your save file was missing, so the latest backup was opened.'
    for (const f of this.saved()) candidates.push(fs.readFileSync(path.join(this.backups, f), 'utf8'))
    return { candidates, note }
  }
  private write(file: string, text: string) {
    const tmp = `${file}.tmp`, fd = fs.openSync(tmp, 'w')
    try { fs.writeSync(fd, text); fs.fsyncSync(fd) } finally { fs.closeSync(fd) }
    fs.renameSync(tmp, file)
  }
  save(text: string) {
    if (typeof JSON.parse(text)?.version !== 'number') throw new Error('Refused to save something that is not planner data.')
    this.backup()
    this.write(this.file, text)
  }
  /** Copies the current good save aside, once a day unless a label is given. */
  backup(label?: string) {
    if (!fs.existsSync(this.file)) return
    const d = new Date(), day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    const to = path.join(this.backups, `planner-${day}${label ? `-${label}-${Date.now()}` : ''}.json`)
    if (fs.existsSync(to)) return
    const text = fs.readFileSync(this.file, 'utf8')
    try { JSON.parse(text) } catch { return }
    this.write(to, text)
    for (const f of this.saved().slice(KEEP)) fs.unlinkSync(path.join(this.backups, f))
  }
  addPhoto(from: string) {
    const name = `${randomUUID()}${path.extname(from).toLowerCase()}`
    if (!PHOTO.test(name)) throw new Error('That file type is not a photo.')
    fs.copyFileSync(from, path.join(this.photos, name))
    return name
  }
  photoPath(name: string) { return PHOTO.test(name) ? path.join(this.photos, name) : null }

  pack(json: string) {
    const photos: Record<string, string> = {}
    for (const f of fs.readdirSync(this.photos)) if (json.includes(f)) photos[f] = fs.readFileSync(path.join(this.photos, f)).toString('base64')
    const diary = fs.existsSync(this.diary) ? fs.readFileSync(this.diary, 'utf8') : undefined
    const extra = fs.existsSync(this.extra) ? Object.fromEntries(fs.readdirSync(this.extra).filter(f => LOCKED.test(f)).map(f => [f, fs.readFileSync(path.join(this.extra, f)).toString('base64')])) : undefined
    return JSON.stringify({ kind: 'life-planner-backup', data: JSON.parse(json), photos, diary, extra })
  }
  unpack(text: string) {
    const b = JSON.parse(text)
    if (b?.kind !== 'life-planner-backup' || typeof b.data?.version !== 'number') throw new Error('That file is not a planner backup.')
    this.backup('before-import')
    for (const [name, body] of Object.entries(b.photos ?? {})) {
      const to = this.photoPath(name)
      if (to && typeof body === 'string') fs.writeFileSync(to, Buffer.from(body, 'base64'))
    }
    const locked = Object.entries(b.extra ?? {}).filter(([f, body]) => LOCKED.test(f) && typeof body === 'string')
    if (locked.length) {
      if (fs.existsSync(this.extra)) fs.renameSync(this.extra, `${this.extra}-before-import-${Date.now()}`)
      fs.mkdirSync(this.extra, { recursive: true })
      for (const [f, body] of locked) fs.writeFileSync(path.join(this.extra, f), Buffer.from(body as string, 'base64'))
    }
    if (typeof b.diary === 'string') {
      JSON.parse(b.diary)
      if (fs.existsSync(this.diary)) fs.copyFileSync(this.diary, this.diary.replace('.locked', `.before-import-${Date.now()}.locked`))
      this.write(this.diary, b.diary)
    }
    return JSON.stringify(b.data)
  }
}
