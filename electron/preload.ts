import { contextBridge, ipcRenderer as ipc } from 'electron'
import type { PlannerBridge } from '../src/planner'

const bridge: PlannerBridge = {
  load: () => ipc.invoke('load'),
  save: json => ipc.invoke('save', json),
  saveNow: json => { ipc.sendSync('save-now', json) },
  addPhotos: many => ipc.invoke('photos', many),
  openIcs: () => ipc.invoke('ics'),
  exportBackup: json => ipc.invoke('export', json),
  importBackup: () => ipc.invoke('import'),
  night: on => ipc.send('night', on),
  chapter: (book, n) => ipc.invoke('chapter', book, n),
  contributions: user => ipc.invoke('contributions', user),
  askClaude: (system, prompt, schema, picture) => ipc.invoke('ask-claude', system, prompt, schema, picture),
  extra: (name, ...args) => ipc.invoke('extra', name, ...args),
  openPicture: () => ipc.invoke('open-picture'),
  saveFile: (name, bytes) => ipc.invoke('save-file', name, bytes),
  diary: {
    exists: () => ipc.invoke('diary-exists'), create: p => ipc.invoke('diary-create', p), unlock: p => ipc.invoke('diary-unlock', p),
    save: j => ipc.invoke('diary-save', j), change: (a, b) => ipc.invoke('diary-change', a, b), lock: () => ipc.invoke('diary-lock'),
  },
}
contextBridge.exposeInMainWorld('planner', bridge)
