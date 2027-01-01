// Imports a calendar file into an empty planner and photographs the week. node tests/routine.mjs <file.ics> <outDir>
import { _electron } from '@playwright/test'
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'
import { seed } from './seed.mjs'
const [file, out] = process.argv.slice(2), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'planner-')), data = seed('2027-01-01'); data.plans = []; data.bills = []; data.projects = []; fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(dir, 'planner.json'), JSON.stringify(data))
const app = await _electron.launch({ args: ['.'], env: { ...process.env, PLANNER_DATA: dir, PLANNER_OFFSCREEN: '1' } }), page = await app.firstWindow(); page.setDefaultTimeout(8000); page.on('pageerror', e => console.log('PAGE ERROR', e.message))
try {
  await app.evaluate(({ BrowserWindow, dialog }, f) => { BrowserWindow.getAllWindows()[0].setContentSize(1500, 1100); dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [f] }) }, path.resolve(file))
  await page.click('button[aria-label="Show day"]'); await page.click('.side button[aria-label=Calendar]'); await page.click('text=Import my calendar'); await page.waitForSelector('.toast'); console.log(await page.locator('.toast').innerText()); await page.click('text=Import my calendar'); await page.waitForTimeout(600); console.log('again:', await page.locator('.toast').innerText())
  await page.click('[aria-label="Next week"]'); await page.evaluate(() => { const c = document.querySelector('.cal'); c.style.height = '1330px' }); await page.waitForTimeout(900); await page.locator('.cal').screenshot({ path: `${out}/week.png` })
  await page.locator('.plan', { hasText: 'Gym' }).nth(1).focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(700); await page.locator('.sheet').screenshot({ path: `${out}/form.png` }); await page.waitForTimeout(300); console.log('saved plans:', JSON.parse(fs.readFileSync(path.join(dir, 'planner.json'))).plans.length)
} catch (e) { console.log('FAILED', e.message) } finally { await app.close(); fs.rmSync(dir, { recursive: true, force: true }) }
