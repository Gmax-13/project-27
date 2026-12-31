import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

interface Box { v: 1; salt: string; iv: string; tag: string; body: string }
const key = (pass: string, salt: Buffer) => crypto.scryptSync(pass.normalize('NFKC'), salt, 32, { N: 1 << 16, r: 8, p: 1, maxmem: 128 * 1024 * 1024 })

/** The diary is encrypted on disk with a key made from the password. The password itself is never stored, so it can't be recovered. */
export class Diary {
  file: string
  private open: { key: Buffer; salt: Buffer } | null = null
  constructor(private dir: string) { this.file = path.join(dir, 'diary.locked') }
  exists() { return fs.existsSync(this.file) }
  get locked() { return !this.open }
  lock() { this.open?.key.fill(0); this.open = null }

  private seal(text: string) {
    if (!this.open) throw new Error('The diary is locked.')
    const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', this.open.key, iv)
    const body = Buffer.concat([c.update(text, 'utf8'), c.final()])
    const box: Box = { v: 1, salt: this.open.salt.toString('base64'), iv: iv.toString('base64'), tag: c.getAuthTag().toString('base64'), body: body.toString('base64') }
    const tmp = `${this.file}.tmp`
    fs.writeFileSync(tmp, JSON.stringify(box), { flush: true })
    if (this.exists()) fs.copyFileSync(this.file, path.join(this.dir, 'diary.previous.locked'))
    fs.renameSync(tmp, this.file)
  }
  private use(pass: string) { const salt = crypto.randomBytes(16); this.open = { key: key(pass, salt), salt } }
  create(pass: string) {
    if (this.exists()) throw new Error('A diary already exists.')
    if (pass.length < 4) throw new Error('Use at least 4 characters.')
    this.use(pass); this.seal('{}')
  }
  /** Returns the entries, or null when the password is wrong. */
  unlock(pass: string): string | null {
    const box: Box = JSON.parse(fs.readFileSync(this.file, 'utf8')), b = (s: string) => Buffer.from(s, 'base64')
    const salt = b(box.salt), k = key(pass, salt), d = crypto.createDecipheriv('aes-256-gcm', k, b(box.iv))
    d.setAuthTag(b(box.tag))
    try { const text = Buffer.concat([d.update(b(box.body)), d.final()]).toString('utf8'); this.open = { key: k, salt }; return text } catch { return null }
  }
  save(text: string) { JSON.parse(text); this.seal(text) }
  change(old: string, next: string) {
    if (next.length < 4) throw new Error('Use at least 4 characters.')
    const text = this.unlock(old)
    if (text === null) return false
    this.use(next); this.seal(text); return true
  }
}
