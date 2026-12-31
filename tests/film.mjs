// Makes a real recap in the real app. node tests/film.mjs <out.mp4> [claude]   Without "claude" the script is a stub.
import { _electron } from '@playwright/test'
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'
import { seed } from './seed.mjs'
const out = path.resolve(process.argv[2]), live = process.argv[3] === 'claude', dir = fs.mkdtempSync(path.join(os.tmpdir(), 'planner-')), data = seed('2027-01-28')
data.resets['2027-01'] = { well: 'Got back to the gym and kept mornings quiet.', change: 'Too many late nights.', focus: 'In bed before eleven' }; data.workouts.push(...[3, 9, 14, 20].map(d => ({ id: `w${d}`, date: `2027-01-${String(d).padStart(2, '0')}`, type: 'Gym', mins: 45 })))
if (process.argv[4]) { fs.mkdirSync(path.join(dir, 'photos')); fs.copyFileSync(process.argv[4], path.join(dir, 'photos', 'me.png')); data.profile.face = 'me.png' }
fs.writeFileSync(path.join(dir, 'planner.json'), JSON.stringify(data))
const app = await _electron.launch({ args: ['.'], env: { ...process.env, PLANNER_DATA: dir, PLANNER_OFFSCREEN: '1' } }), page = await app.firstWindow(); page.setDefaultTimeout(8000); page.on('console', m => m.type() === 'error' && console.log('console:', m.text())); page.on('pageerror', e => console.log('PAGE ERROR', e.message))
try {
  await page.clock.setSystemTime(new Date('2027-01-28T12:00:00')); await page.reload(); await page.waitForSelector('.side')
  await app.evaluate(({ dialog, ipcMain }, [out, live]) => { dialog.showSaveDialog = async () => ({ canceled: false, filePath: out }); if (!live) { ipcMain.removeHandler('ask-claude'); ipcMain.handle('ask-claude', () => ({ title: 'Quiet mornings, steady steps', opening: 'You began the year by showing up.', scenes: [{ kind: 'habits', headline: 'You kept coming back', caption: 'Even on the slow days, something got ticked.' }, { kind: 'mood', headline: 'Every kind of weather', caption: 'Bright days and stormy ones, all part of it.' }, { kind: 'health', headline: 'Back in the gym', caption: 'You said it went well, and it shows.' }, { kind: 'goals', headline: 'Higher than before', caption: 'The climb is real now.' }, { kind: 'money', headline: 'Room to breathe', caption: 'More came in than went out.' }], closing: 'Rest well, and keep climbing.', tune: 'hopeful' })) } }, [out, live])
  await page.click('.side button[aria-label="Monthly reset"]'); await page.getByRole('checkbox', { name: 'Include money' }).click(); let t = Date.now(); await page.getByText('Make my video').click()
  if (live) { await page.waitForSelector('text=Drawing your video', { timeout: 60000 }).catch(async e => { throw new Error(await page.locator('.recap').innerText()) }); console.log('Claude answered in', Date.now() - t, 'ms'); t = Date.now() }
  await page.waitForSelector('.recap video, .recap [role=alert]', { timeout: 100000 }); if (await page.locator('.recap [role=alert]').count()) throw new Error(await page.locator('.recap').innerText())
  console.log('drawn in', Date.now() - t, 'ms'); await page.waitForTimeout(2500); await page.locator('[data-block=film]').screenshot({ path: out.replace('.mp4', '.png') }); await page.getByText('Save video').click(); await page.getByText('Video saved').waitFor(); await page.waitForTimeout(500)
  if (live) console.log(JSON.stringify(JSON.parse(fs.readFileSync(path.join(dir, 'planner.json'))).recaps, null, 1))
} catch (e) { console.log('FAILED', e.message) } finally { await app.close(); fs.rmSync(dir, { recursive: true, force: true }) }
