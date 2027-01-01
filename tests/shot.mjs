// node tests/shot.mjs <outDir> <width>x<height> "Page[@time][!scroll][~scene][+theme][=block]" ...
import { _electron } from '@playwright/test'
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'
import { seed } from './seed.mjs'
const [out, size, ...jobs] = process.argv.slice(2), [w, h] = size.split('x').map(Number)
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'planner-')), d = new Date(), today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const data = seed(today), sc = jobs.join().match(/~(\w+)/), th = jobs.join().match(/\+(\w+)/)
if (sc) data.settings.scene = sc[1]
if (th) data.settings.theme = th[1]
if (jobs.includes('Setup')) data.ready = false
fs.writeFileSync(path.join(dir, 'planner.json'), JSON.stringify(data)); fs.mkdirSync(out, { recursive: true })
const app = await _electron.launch({ args: ['.'], env: { ...process.env, PLANNER_DATA: dir, PLANNER_OFFSCREEN: '1' } }), page = await app.firstWindow()
page.on('console', m => ['error', 'warning'].includes(m.type()) && console.log('console:', m.text())); const pid = app.process().pid, bail = m => { console.log('FAILED', m); try { process.platform === 'win32' ? execFileSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' }) : process.kill(pid) } catch {} process.exit(1) }
setTimeout(() => bail('took over 45 seconds'), 45000).unref()
page.setDefaultTimeout(6000); page.on('pageerror', e => bail('PAGE ERROR ' + e.stack)); process.on('uncaughtException', e => bail(e.message)); process.on('unhandledRejection', e => bail(e.message))
await app.evaluate(({ BrowserWindow }, [w, h]) => BrowserWindow.getAllWindows()[0].setContentSize(w, h), [w, h])
await page.waitForSelector(jobs.includes('Setup') ? '.setup' : '.side')
let tod
for (const j of jobs) {
  const [, name, t, y, block] = j.match(/^([\w ]+?)(?:@(\w+))?(?:!(\d+))?(?:~\w+)?(?:\+\w+)?(?:=(\w+))?$/)
  if (name !== 'Setup') {
    if (t && t !== tod) { await page.click('.side button[aria-label="Today"]'); const b = page.locator(`button[aria-label="Show ${t}"]`); if (await b.getAttribute('aria-pressed') !== 'true') await b.click(); tod = t }
    await page.click(`.side button[aria-label="${name}"]`)
    if (y) await page.evaluate(y => document.querySelector('.scroll').scrollTo(0, +y), y)
  }
  if (process.env.RANGE && name === 'Health') await page.locator('[data-block=graph]').getByRole('button', { name: process.env.RANGE }).click()
  if (process.env.HOVER && name === 'Health') { const b = await page.locator('.graph svg').boundingBox(); await page.locator('.graph svg').hover({ position: { x: b.width * .6, y: 200 } }) }
  await page.waitForTimeout(1500)
  const f = path.join(out, j.replace(/[^\w]+/g, '_') + `_${w}.png`)
  await (block ? page.locator(`[data-block=${block}]`) : page).screenshot({ path: f }); console.log(f)
}
await app.close(); fs.rmSync(dir, { recursive: true, force: true })
