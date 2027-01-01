import { app, BrowserWindow, dialog, ipcMain, nativeImage, net, protocol, type OpenDialogOptions } from 'electron'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import type { Picture } from '../src/planner'
import { askClaude } from './claude'
import { Diary } from './diary'
import { chapter, contributions } from './online'
import { Storage } from './storage'

if (process.env.PLANNER_DATA) app.setPath('userData', process.env.PLANNER_DATA)
else {
  // The app was first called "2027 Life Planner". Bring its entries along once.
  const now = app.getPath('userData'), before = path.join(app.getPath('appData'), '2027 Life Planner')
  if (!fs.existsSync(path.join(now, 'planner.json'))) for (const f of ['planner.json', 'diary.locked', 'photos', 'backups']) if (fs.existsSync(path.join(before, f))) fs.cpSync(path.join(before, f), path.join(now, f), { recursive: true })
}
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } }])

let win: BrowserWindow | null = null
if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => { if (win?.isMinimized()) win.restore(); win?.focus() })
  app.on('window-all-closed', () => app.quit())
  app.whenReady().then(start).catch(e => { dialog.showErrorBox('The planner could not start', String(e)); app.quit() })
}

function start() {
  const store = new Storage(app.getPath('userData'))
  const dist = path.join(__dirname, '..', 'dist')

  protocol.handle('app', async req => {
    const url = new URL(req.url), name = decodeURIComponent(url.pathname).replace(/^\/+/, '')
    const file = url.hostname === 'photos' ? store.photoPath(name) : path.join(dist, name || 'index.html')
    if (!file || (url.hostname !== 'photos' && !file.startsWith(dist + path.sep)) || !fs.existsSync(file)) return new Response('Not found', { status: 404 })
    const res = await net.fetch(pathToFileURL(file).toString())
    // Lets the planner's own page draw photos into the recap video.
    return url.hostname === 'photos' ? new Response(res.body, { headers: { 'Content-Type': res.headers.get('Content-Type') ?? 'image/jpeg', 'Access-Control-Allow-Origin': 'app://planner' } }) : res
  })

  const pick = async (o: OpenDialogOptions) => { const r = await dialog.showOpenDialog(win!, o); return r.canceled ? [] : r.filePaths }
  ipcMain.handle('load', () => store.load())
  ipcMain.handle('save', (_e, json: string) => store.save(json))
  ipcMain.on('save-now', (e, json: string) => { try { store.save(json); e.returnValue = true } catch { e.returnValue = false } })
  ipcMain.handle('photos', async (_e, many: boolean) =>
    (await pick({ title: 'Choose photos', properties: many ? ['openFile', 'multiSelections'] : ['openFile'], filters: [{ name: 'Photos', extensions: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif', 'bmp'] }] })).map(f => store.addPhoto(f)))
  ipcMain.handle('ics', async () => {
    const [f] = await pick({ title: 'Choose a calendar file', properties: ['openFile'], filters: [{ name: 'Calendar', extensions: ['ics'] }] })
    return f ? fs.readFileSync(f, 'utf8') : null
  })
  ipcMain.handle('export', async (_e, json: string) => {
    const r = await dialog.showSaveDialog(win!, { title: 'Save a backup', defaultPath: `project-27-backup-${new Date().toISOString().slice(0, 10)}.json`, filters: [{ name: 'Planner backup', extensions: ['json'] }] })
    if (r.canceled || !r.filePath) return false
    fs.writeFileSync(r.filePath, store.pack(json))
    return true
  })
  ipcMain.handle('import', async () => {
    const [f] = await pick({ title: 'Choose a planner backup', properties: ['openFile'], filters: [{ name: 'Planner backup', extensions: ['json'] }] })
    return f ? store.unpack(fs.readFileSync(f, 'utf8')) : null
  })
  const diary = new Diary(app.getPath('userData'))
  let extra: { passwordChanged(a: string, b: string): unknown } | undefined
  ipcMain.handle('chapter', (_e, book: string, n: number) => chapter([book, n]))
  ipcMain.handle('contributions', (_e, user: string) => contributions(user))
  ipcMain.handle('diary-exists', () => diary.exists())
  ipcMain.handle('diary-create', (_e, p: string) => diary.create(p))
  ipcMain.handle('diary-unlock', (_e, p: string) => diary.unlock(p))
  ipcMain.handle('diary-save', (_e, j: string) => diary.save(j))
  ipcMain.handle('diary-change', (_e, a: string, b: string) => { const ok = diary.change(a, b); if (ok) extra?.passwordChanged(a, b); return ok })
  ipcMain.handle('diary-lock', () => diary.lock())
  ipcMain.handle('ask-claude', (_e, system: string, prompt: string, schema: object, picture?: Picture) => askClaude(system, prompt, schema, app.getPath('userData'), picture))
  ipcMain.handle('open-picture', async (): Promise<Picture | null> => {
    const [f] = await pick({ title: 'Choose your church planner', properties: ['openFile'], filters: [{ name: 'Pictures', extensions: ['jpg', 'jpeg', 'png', 'webp'] }] })
    if (!f) return null
    const raw = fs.readFileSync(f), type = raw[0] === 0x89 ? 'image/png' : raw.toString('latin1', 8, 12) === 'WEBP' ? 'image/webp' : 'image/jpeg', img = nativeImage.createFromBuffer(raw), { width, height } = img.getSize(), long = Math.max(width, height)
    if (img.isEmpty() && type !== 'image/webp') throw new Error('That file isn’t a picture.')
    // Phone photos are far larger than needed, so they are shrunk while the print stays readable.
    if (!img.isEmpty() && (long > 2400 || raw.length > 3_500_000)) { const k = Math.min(1, 2400 / long); return { type: 'image/jpeg', data: img.resize({ width: Math.round(width * k), height: Math.round(height * k), quality: 'best' }).toJPEG(90).toString('base64') } }
    if (raw.length > 3_700_000) throw new Error('That picture is too large. Save it as a JPG and try again.')
    return { type, data: raw.toString('base64') }
  })
  ipcMain.handle('save-file', async (_e, name: string, bytes: Uint8Array) => {
    const film = name.endsWith('.mp4')
    const r = await dialog.showSaveDialog(win!, { title: 'Save', defaultPath: path.join(app.getPath(film ? 'videos' : 'pictures'), path.basename(name)), filters: [film ? { name: 'Video', extensions: ['mp4'] } : { name: 'Picture', extensions: ['png'] }] })
    if (r.canceled || !r.filePath) return false
    fs.writeFileSync(r.filePath, bytes)
    return true
  })
  ipcMain.on('night', (_e, on: boolean) => win?.setTitleBarOverlay({ color: '#00000000', symbolColor: on ? '#ffffff' : '#262a57', height: 32 }))

  win = new BrowserWindow({
    width: 1500, height: 830, minWidth: 880, minHeight: 600, show: false, backgroundColor: '#dfe3f6', title: 'Project 27', autoHideMenuBar: true,
    titleBarStyle: 'hidden', titleBarOverlay: { color: '#00000000', symbolColor: '#262a57', height: 32 },
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: !process.env.PLANNER_OFFSCREEN },
  })
  win.removeMenu()
  const more = path.join(__dirname, 'extra.cjs') // optional, and fine without
  if (fs.existsSync(more)) extra = require(more).default({ dir: app.getPath('userData'), win: () => win })
  win.once('ready-to-show', () => { if (process.env.PLANNER_OFFSCREEN) { win?.setPosition(-4000, 0); win?.showInactive() } else win?.show() })
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', e => e.preventDefault())
  win.loadURL('app://planner/index.html')
}
