// Real online data in the diary, Bible and GitHub cards, plus the icon. node tests/peek.mjs <outDir>
import { _electron } from '@playwright/test'
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'
import { seed } from './seed.mjs'
const out = process.argv[2], dir = fs.mkdtempSync(path.join(os.tmpdir(), 'planner-')), d = new Date(), data = seed(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`)
fs.mkdirSync(out, { recursive: true }); data.profile.github = 'torvalds'; fs.writeFileSync(path.join(dir, 'planner.json'), JSON.stringify(data))
const app = await _electron.launch({ args: ['.'], env: { ...process.env, PLANNER_DATA: dir, PLANNER_OFFSCREEN: '1' } }), page = await app.firstWindow(); page.setDefaultTimeout(15000)
try {
  const png = await page.evaluate(async svg => { const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(svg); await i.decode(); const c = document.createElement('canvas'); c.width = c.height = 512; c.getContext('2d').drawImage(i, 0, 0, 512, 512); return c.toDataURL('image/png') }, fs.readFileSync('build/icon.svg', 'utf8'))
  fs.writeFileSync('build/icon.png', Buffer.from(png.split(',')[1], 'base64'))
  await page.click('button[aria-label="Show day"]'); await page.click('text=Open chapter'); await page.waitForSelector('.scripture'); await page.waitForTimeout(700); await page.screenshot({ path: `${out}/bible.png` }); await page.keyboard.press('Escape')
  await page.waitForSelector('.gh'); await page.locator('[data-block=github]').scrollIntoViewIfNeeded(); await page.waitForTimeout(900); await page.screenshot({ path: `${out}/lower.png` })
  await page.getByLabel('Diary password').fill('test1234'); await page.getByLabel('Repeat password').fill('test1234'); await page.click('text=Create diary'); await page.getByLabel('Diary entry').fill('First page of the year.\nStarted the planner today.'); await page.waitForTimeout(900); await page.screenshot({ path: `${out}/diary.png` })
} catch (e) { console.log('FAILED', e.message) } finally { await app.close(); fs.rmSync(dir, { recursive: true, force: true }) }
