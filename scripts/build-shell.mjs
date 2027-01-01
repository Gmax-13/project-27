// Builds the window side of the app. An optional extra is included when its source is there.
import { build } from 'esbuild'
import fs from 'node:fs'
fs.rmSync('dist-electron', { recursive: true, force: true })
const base = { bundle: true, platform: 'node', format: 'cjs', external: ['electron'], outdir: 'dist-electron', outExtension: { '.js': '.cjs' }, logLevel: 'warning' }
await build({ ...base, entryPoints: ['electron/main.ts', 'electron/preload.ts'] })
if (fs.existsSync('electron/extra/index.ts')) await build({ ...base, entryPoints: { extra: 'electron/extra/index.ts' } })
