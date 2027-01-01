// Reads a real planner picture with the real Claude and opens the real chapter. node tests/church.mjs <picture> <outDir> <YYYY-MM-DD>
import { _electron } from '@playwright/test'
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'
import { seed } from './seed.mjs'
const [pic, out, day] = process.argv.slice(2), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'planner-')); fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(dir, 'planner.json'), JSON.stringify(seed(day)))
const app = await _electron.launch({ args: ['.'], env: { ...process.env, PLANNER_DATA: dir, PLANNER_OFFSCREEN: '1' } }), page = await app.firstWindow(); page.setDefaultTimeout(9000); page.on('pageerror', e => console.log('PAGE ERROR', e.message))
try {
  await page.clock.setSystemTime(new Date(`${day}T12:00:00`)); await page.reload(); await page.waitForSelector('.side'); await app.evaluate(({ dialog, BrowserWindow }, f) => { BrowserWindow.getAllWindows()[0].setContentSize(1500, 950); dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [f] }) }, path.resolve(pic))
  await page.getByRole('button', { name: 'Open chapter' }).click(); await page.getByText('Use my church planner').click(); const t = Date.now(); await page.getByText('Upload planner').click(); await page.waitForSelector('.reading-list, .sheet [role=alert]', { timeout: 60000 }); console.log('read in', Date.now() - t, 'ms |', (await page.locator('.sheet .muted').first().innerText()).replace(/\n/g, ' ')); await page.waitForTimeout(500); await page.screenshot({ path: `${out}/list.png` })
  await page.getByText('Save readings').click(); await page.waitForSelector('.hit'); await page.waitForTimeout(900); await page.screenshot({ path: `${out}/reading.png` }); console.log(await page.locator('.sheet h2').innerText(), '|', await page.locator('.hit').count(), 'verses marked'); await page.keyboard.press('Escape'); await page.waitForTimeout(400); await page.screenshot({ path: `${out}/today.png` })
} catch (e) { console.log('FAILED', e.message) } finally { await app.close(); fs.rmSync(dir, { recursive: true, force: true }) }
