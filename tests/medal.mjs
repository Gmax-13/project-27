// Photographs the medal and its celebration. node tests/medal.mjs <outDir> [full]
import { _electron } from '@playwright/test'
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'
import { seed } from './seed.mjs'
const [out, mode] = process.argv.slice(2), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'planner-')), d = new Date(), data = seed(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`)
data.settings.sound = true
if (mode) data.big.forEach((g, i) => { g.done = i !== 2 })
fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(dir, 'planner.json'), JSON.stringify(data))
const app = await _electron.launch({ args: ['.'], env: { ...process.env, PLANNER_DATA: dir, PLANNER_OFFSCREEN: '1' } }), page = await app.firstWindow(); page.setDefaultTimeout(8000); page.on('pageerror', e => console.log('PAGE ERROR', e.message))
try {
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setContentSize(1500, 830)); await page.click('button[aria-label="Show day"]'); await page.waitForTimeout(900); if (!mode) await page.screenshot({ path: `${out}/today.png` })
  await page.click('.side button[aria-label=Goals]'); await page.waitForTimeout(1200); await page.screenshot({ path: `${out}/${mode ?? 'part'}_card.png` })
  // Plays the music into memory to measure it.
  await page.evaluate(() => { window.AudioContext = class extends OfflineAudioContext { constructor() { super(2, 48000 * 14, 48000); window.tape = this } close() { return Promise.resolve() } } })
  await page.getByLabel('Hold to complete: Save 10,000').hover(); await page.mouse.down(); await page.waitForTimeout(700); if (!mode) await page.screenshot({ path: `${out}/hold.png` }); await page.waitForSelector('.cele'); await page.mouse.up()
  for (const s of mode ? [4, 5] : [1, 2, 3]) { await page.waitForSelector(`.cele.st${s}`, { timeout: 9000 }); await page.waitForTimeout(s === 1 ? 900 : s === 5 ? 2600 : s === 2 ? 60 : 500); await page.screenshot({ path: `${out}/st${s}.png` }) }
  console.log(mode ?? 'shard', 'music:', await page.evaluate(async () => { const b = await window.tape.startRendering(), d = b.getChannelData(0), db = x => (20 * Math.log10(x || 1e-9)).toFixed(1); let peak = 0, over = 0; for (const v of d) { peak = Math.max(peak, Math.abs(v)); if (Math.abs(v) > 1) over++ } const part = (a, z) => { let s = 0; for (let i = a * 48000; i < z * 48000; i++) s += d[i] ** 2; return db(Math.sqrt(s / ((z - a) * 48000))) }; return `peak ${db(peak)} dB, clipped samples ${over}, 1-3s ${part(1, 3)}, 6-10s ${part(6, 10)}, 11-13s ${part(11, 13)}` }))
  await page.click('.cele .act .btn:last-child'); await page.waitForTimeout(500); if (mode) await page.screenshot({ path: `${out}/after.png` })
} catch (e) { console.log('FAILED', e.message) } finally { await app.close(); fs.rmSync(dir, { recursive: true, force: true }) }
