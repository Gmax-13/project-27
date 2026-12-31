import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'
import { beforeEach, expect, test } from 'vitest'
import { Storage } from '../../electron/storage'
import { Diary } from '../../electron/diary'
let dir = ''
beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'planner-u-')); return () => fs.rmSync(dir, { recursive: true, force: true }) })
test('a damaged save is kept aside and a backup is offered', () => {
  const s = new Storage(dir); s.save('{"version":1,"n":1}'); s.save('{"version":1,"n":2}'); fs.writeFileSync(s.file, '{"version":1,"n"')
  const r = s.load(); expect(JSON.parse(r.candidates[0]).n).toBe(1); expect(r.note).toBeTruthy(); expect(fs.readdirSync(dir).some(f => f.includes('damaged'))).toBe(true); expect(() => s.save('{}')).toThrow()
})
test('backups carry photos and the locked diary to another PC', () => {
  const a = new Storage(dir), pic = path.join(dir, 'in.png'); fs.writeFileSync(pic, 'PIC'); const name = a.addPhoto(pic), d = new Diary(dir); d.create('secret'); d.save('{"2027-01-01":"hello"}')
  const pack = a.pack(JSON.stringify({ version: 1, face: name })), other = path.join(dir, 'other'), b = new Storage(other); expect(pack).not.toContain('hello'); b.unpack(pack)
  expect(fs.readFileSync(b.photoPath(name)!, 'utf8')).toBe('PIC'); expect(new Diary(other).unlock('secret')).toContain('hello'); expect(b.photoPath('../../x.png')).toBe(null); expect(() => b.unpack('{}')).toThrow()
})
test('the diary only opens with the right password', () => {
  const d = new Diary(dir); d.create('first'); d.save('{"2027-01-01":"private words"}'); d.lock(); expect(fs.readFileSync(d.file, 'utf8')).not.toContain('private')
  expect(() => d.save('{}')).toThrow(); expect(d.unlock('wrong')).toBe(null); expect(d.locked).toBe(true); expect(d.unlock('first')).toContain('private words')
  expect(d.change('nope', 'second')).toBe(false); expect(d.change('first', 'second')).toBe(true); d.lock(); expect(d.unlock('first')).toBe(null); expect(d.unlock('second')).toContain('private words'); expect(() => d.create('again')).toThrow()
})
