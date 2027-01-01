import { expect, test } from '@playwright/test'
import fs from 'node:fs'; import path from 'node:path'
import { addDays } from '../../src/lib/dates'
import { Kit, today } from './kit'

test('setup, then Today keeps everything after closing', async () => {
  const k = new Kit(false); let p = await k.open()
  await p.getByLabel('Your name').fill('Ari'); await p.getByLabel('Your word for 2027').fill('Bold'); await p.getByText('Next').click()
  await p.getByLabel('Goal 1').fill('Learn piano'); await p.getByText('Next').click()
  await expect(p.getByRole('checkbox')).toHaveCount(3); await p.getByRole('button', { name: '😴 In bed by 11' }).click(); await p.getByText('Next').click(); await p.getByText('Start my year').click()
  await expect(p.locator('h1')).toContainText('Ari'); await expect(p.locator('.habit')).toHaveCount(4)
  await p.getByRole('checkbox', { name: 'Go to the gym' }).click(); await expect(p.locator('.stats')).toContainText('1 day streak'); await expect(p.locator('.stats')).toContainText('10 points')
  await p.getByRole('radio', { name: 'Good' }).click()
  const t = k.block('todos'); for (const x of ['Buy milk', 'Call mum']) { await t.getByPlaceholder('Add a to-do').fill(x); await t.getByText('Add', { exact: true }).click() }
  await t.getByRole('button', { name: 'Edit to-do: Buy milk' }).click(); await t.locator('input.ed').fill('Buy oat milk'); await p.keyboard.press('Enter')
  await t.getByRole('button', { name: 'Delete Call mum' }).click(); await p.getByText('Undo').click(); await expect(t).toContainText('Call mum'); await t.getByRole('button', { name: 'Delete Call mum' }).click()
  await t.getByRole('checkbox').click(); await k.block('top').getByLabel('Priority 1 text').fill('Big thing'); await p.keyboard.press('Enter')
  await p.getByLabel('Add my own quote').click(); await p.getByLabel('Quote', { exact: true }).fill('Keep going'); await p.getByRole('button', { name: 'Add quote' }).click(); await expect(p.getByText('Keep going')).toBeVisible()
  p = await k.reopen()
  await expect(p.locator('.habit[aria-checked=true]')).toHaveCount(1); await expect(k.block('todos')).toContainText('Buy oat milk'); await expect(k.block('todos')).not.toContainText('Call mum'); await expect(k.block('top')).toContainText('Big thing'); await expect(p.getByRole('radio', { name: 'Good' })).toHaveAttribute('aria-checked', 'true')
  await p.getByRole('button', { name: 'Edit', exact: true }).click(); await p.getByRole('button', { name: 'Delete In bed by 11' }).click(); await p.keyboard.press('Escape'); await expect(p.locator('.habit')).toHaveCount(3); await k.done()
})
test('diary stays shut without the password', async () => {
  const k = new Kit(); let p = await k.open(), d = k.block('diary')
  await d.getByLabel('Diary password').fill('hunter22'); await d.getByLabel('Repeat password').fill('nope'); await d.getByText('Create diary').click(); await expect(d).toContainText('don’t match')
  await d.getByLabel('Repeat password').fill('hunter22'); await d.getByText('Create diary').click(); await p.getByLabel('Diary entry').fill('A very private thought'); await p.getByRole('button', { name: 'Lock diary' }).click(); await expect(p.getByLabel('Diary entry')).toHaveCount(0)
  for (const f of fs.readdirSync(k.dir)) if (fs.statSync(path.join(k.dir, f)).isFile()) expect(fs.readFileSync(path.join(k.dir, f), 'latin1')).not.toContain('private thought')
  p = await k.reopen(); d = k.block('diary'); await d.getByLabel('Diary password').fill('wrong'); await d.getByText('Open diary').click(); await expect(d).toContainText('That password is wrong')
  await d.getByLabel('Diary password').fill('hunter22'); await d.getByText('Open diary').click(); await expect(p.getByLabel('Diary entry')).toHaveValue('A very private thought'); await k.done()
})
test('Bible chapter and GitHub tick their tasks', async () => {
  const k = new Kit(), data = k.read(); data.days[today].habits = []; delete data.days[today].bible; data.profile.github = 'octocat'; k.write(data)
  const p = await k.open(); await k.stub('chapter', { verses: [{ n: 1, text: 'The shepherd verse', poem: false }] }); await k.stub('contributions', [{ date: addDays(today, -1), level: 0, count: 0 }, { date: today, level: 3, count: 7 }])
  await p.getByLabel('Refresh GitHub').click(); await expect(k.block('github')).toContainText('7'); await expect(p.getByRole('checkbox', { name: 'Project work' })).toHaveAttribute('aria-checked', 'true')
  await p.getByRole('checkbox', { name: 'Project work' }).click(); await p.getByLabel('Refresh GitHub').click(); await expect(p.getByRole('checkbox', { name: 'Project work' })).toHaveAttribute('aria-checked', 'false')
  await p.getByRole('button', { name: 'Open chapter' }).click(); await expect(p.getByText('The shepherd verse')).toBeVisible(); const first = await p.locator('.sheet h2').innerText(); await p.getByText('Another chapter').click(); await expect(p.locator('.sheet h2')).not.toHaveText(first); await expect(p.getByText('The shepherd verse')).toBeVisible(); await p.getByText('I’ve read it').click(); await expect(p.getByRole('checkbox', { name: 'Read a Bible chapter' })).toHaveAttribute('aria-checked', 'true'); await k.done()
})
test('money: add, edit, delete, bills and jar', async () => {
  const k = new Kit(); let p = await k.open(); await k.go('Finances'); const f = (id: string) => k.block(id)
  await f('jar').getByText('+50', { exact: true }).click(); await expect(f('jar')).toContainText('€4,950'); await f('jar').getByText('Take money out').click(); await expect(f('jar')).toContainText('Type how much'); await f('jar').getByLabel('Amount to save').fill('9999'); await f('jar').getByText('Take money out').click(); await expect(f('jar')).toContainText('There’s only €4,950'); await f('jar').getByLabel('Amount to save').fill('25,50'); await f('jar').getByText('Take money out').click(); await expect(f('jar')).toContainText('€4,924.50')
  await f('month').getByPlaceholder('Income, e.g. salary').fill('Gift'); await f('month').getByLabel('Amount', { exact: true }).fill('100'); await f('month').getByText('Add', { exact: true }).click(); await expect(f('month')).toContainText('€3,350')
  await f('budget').getByRole('button', { name: 'Fun', exact: true }).click(); await f('budget').getByPlaceholder('What for? (Fun)').fill('Bowling'); await f('budget').getByLabel('Amount', { exact: true }).fill('20'); await f('budget').getByText('Add spend').click(); await expect(f('budget')).toContainText('€55'); await expect(f('month')).toContainText('€1,698')
  await f('bills').getByRole('checkbox', { name: 'Electricity paid' }).click(); await expect(f('month')).toContainText('€1,762.50'); await f('bills').getByText('Add a bill').click(); await p.getByLabel('Bill', { exact: true }).fill('Water'); await p.getByLabel('Amount', { exact: true }).last().fill('30'); await p.getByText('Save bill').click(); await expect(f('bills')).toContainText('Water')
  await f('bills').getByLabel('Edit bill Water').click(); await p.getByLabel('Bill', { exact: true }).fill('Water board'); await p.getByText('Save bill').click(); await f('subs').getByLabel('Cancel Music').click(); await expect(f('subs')).not.toContainText('Music')
  await p.getByLabel('Next month').click(); await expect(f('bills')).toContainText('Water board'); p = await k.reopen(); await k.go('Finances'); await expect(f('bills')).toContainText('Water board'); await expect(f('budget')).toContainText('€55'); await k.done()
})
test('goals, work, health and year', async () => {
  const k = new Kit(), p = await k.open(); await k.go('Goals'); const g = k.block('goals')
  await g.getByPlaceholder('Add a goal').fill('Paint'); await g.locator('.btn.dark').click(); await expect(g).toContainText('Paint'); await g.getByRole('checkbox', { name: 'Step 3', exact: true }).first().click(); await expect(p.locator('.tada')).toBeVisible(); await expect(g).toContainText('60%'); await g.getByLabel('Delete Paint').click(); await expect(g).not.toContainText('Paint')
  await p.getByRole('slider', { name: 'Health' }).focus(); await p.keyboard.press('ArrowUp'); await expect(p.getByRole('slider', { name: 'Health' })).toHaveAttribute('aria-valuenow', '8')
  await k.go('Work'); await k.block('projects').getByText('Add a project').click(); await p.getByLabel('Project', { exact: true }).fill('Garden'); await p.getByText('Save project').click(); await expect(k.block('projects')).toContainText('Garden')
  await k.block('tasks').getByLabel('Send Fix login bug to Today').click(); await p.getByRole('button', { name: 'To-dos' }).click(); await k.go('Today'); await k.block('todos').getByRole('checkbox', { name: 'Fix login bug' }).click(); await k.go('Work'); await expect(k.block('tasks')).not.toContainText('Fix login bug'); await k.block('tasks').getByRole('button', { name: 'Done' }).click(); await expect(k.block('tasks')).toContainText('Fix login bug')
  await k.go('Health'); await p.getByLabel('Drink a glass of water').click(); await expect(k.block('water')).toContainText('4'); const dial = p.getByLabel('Hours of sleep'), b = (await dial.boundingBox())!; await p.mouse.click(b.x + b.width / 2, b.y + b.height * .24); await expect(dial).toHaveAttribute('aria-valuenow', '8'); await k.block('workouts').getByText('Log workout').click(); await expect(p.locator('.figure')).toContainText('3/3')
  await k.go('Year in dots'); if (today.startsWith('2027')) { await p.locator('.dotrow .now').click(); await p.getByRole('radio', { name: 'Stormy' }).click(); await p.keyboard.press('Escape'); await expect(p.locator('.dotrow .now')).toHaveAttribute('data-m', '4') } await k.done()
})
test('calendar: add, drag, delete, import; cards move and stay', async () => {
  const k = new Kit(), p = await k.open(); await k.go('Calendar'); await p.getByText('Add plan').click(); await p.getByLabel('Plan', { exact: true }).fill('Lunch'); await p.getByText('Save plan').click()
  const plan = p.locator('.plan', { hasText: 'Lunch' }), b = (await plan.boundingBox())!; await p.mouse.move(b.x + 20, b.y + 10); await p.mouse.down(); await p.mouse.move(b.x + 20, b.y + 40, { steps: 4 }); await p.mouse.move(b.x + 20, b.y + 114, { steps: 4 }); await p.mouse.up(); await expect(plan).toHaveAttribute('aria-label', 'Lunch, 11:00 to 12:00')
  await k.stub('ics', `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nUID:z\r\nSUMMARY:Imported\r\nDTSTART;VALUE=DATE:${today.replaceAll('-', '')}\r\nEND:VEVENT\r\nEND:VCALENDAR`); await p.getByText('Import my calendar').click(); await expect(p.locator('.tag', { hasText: 'Imported' })).toBeVisible(); await p.getByText('Import my calendar').click(); await expect(p.locator('.tag', { hasText: 'Imported' })).toHaveCount(1)
  await plan.focus(); await p.keyboard.press('Enter'); await p.getByRole('button', { name: 'Delete', exact: true }).click(); await expect(plan).toHaveCount(0); await p.getByRole('button', { name: 'Month', exact: true }).click(); await expect(p.locator('.month .cell').first()).toBeVisible()
  await k.go('Today'); await p.getByLabel('Move Top 3').dragTo(k.block('goals')); await expect(p.locator('.card').nth(3)).toHaveAttribute('data-block', 'top'); await k.reopen(); await expect(k.page.locator('.card').nth(3)).toHaveAttribute('data-block', 'top'); await k.done()
})
test('vision board, settings and backup', async () => {
  const k = new Kit(), p = await k.open(), pic = path.join(k.dir, 'my pic.png'), out = path.join(k.dir, 'out.json'); fs.writeFileSync(pic, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'))
  await k.app.evaluate(({ dialog }, [pic, out]) => { dialog.showOpenDialog = (async (_w: unknown, o: { title: string }) => ({ canceled: false, filePaths: [o.title.includes('backup') ? out : pic] })) as never; dialog.showSaveDialog = (async () => ({ canceled: false, filePath: out })) as never }, [pic, out])
  await k.go('Vision board'); await p.getByText('Add photos', { exact: true }).click(); await expect(p.locator('.figure')).toHaveText('1 photo'); await expect.poll(() => p.locator('.polaroid img').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(1); await p.getByLabel('Caption').fill('Bali'); await expect(p.locator('.polaroid')).toContainText('Bali')
  const it = p.locator('.it', { hasText: 'Bali' }), a = (await it.boundingBox())!; await p.mouse.move(a.x + 60, a.y + 60); await p.mouse.down(); await p.mouse.move(a.x + 200, a.y + 100, { steps: 5 }); await p.mouse.up(); expect((await it.boundingBox())!.x - a.x).toBeGreaterThan(120)
  await k.go('Settings'); await p.getByText('Use my photo').click(); await expect(p.getByText('Use the drawn one')).toBeVisible(); await p.getByRole('button', { name: 'ocean' }).click(); await expect(p.locator('html')).toHaveAttribute('data-theme', 'ocean'); await p.getByText('Save a backup').click(); await expect(p.getByText('Backup saved')).toBeVisible()
  await p.getByLabel('Name', { exact: true }).fill('Other'); await p.keyboard.press('Tab'); await p.getByText('Open a backup', { exact: true }).click(); await p.getByText('Choose file').click(); await k.go('Today'); await expect(p.locator('h1')).toContainText('Sam'); await k.done()
})
test('damaged save opens the backup; a new day starts at midnight', async () => {
  const k = new Kit(); fs.mkdirSync(path.join(k.dir, 'backups')); fs.copyFileSync(k.file, path.join(k.dir, 'backups', 'planner-2026-12-31.json')); fs.writeFileSync(k.file, '{"version":1,"ready"'); const p = await k.open(); await expect(p.locator('h1')).toContainText('Sam'); await expect(p.getByText('earlier backup')).toBeVisible()
  const near = new Date(`${today}T23:59:50`); await p.clock.install({ time: near }); await p.reload(); await p.waitForSelector('.side'); await expect(p.locator('.habit[aria-checked=true]')).toHaveCount(5); await p.clock.runFor(15000); await expect(p.locator('.habit[aria-checked=true]')).toHaveCount(0); await expect(k.block('todos')).toContainText('Call the dentist'); await expect(p.locator('.eyebrow').first()).toContainText('00:00'); await k.done()
})

test('recap video: Claude down, cancel, then a real MP4', async () => {
  test.setTimeout(90000); const k = new Kit(), p = await k.open(); await k.go('Monthly reset'); const f = k.block('film')
  await k.app.evaluate(({ ipcMain }) => { ipcMain.removeHandler('ask-claude'); ipcMain.handle('ask-claude', () => { throw new Error('Claude Code is signed out.') }) })
  await f.getByText('Make my video').click(); await expect(f.getByRole('alert')).toContainText('signed out'); await f.getByText('Make it without Claude').click(); await expect(f).toContainText('Drawing your video'); await f.getByText('Cancel').click(); await expect(f.getByText('Make my video')).toBeVisible()
  await k.stub('ask-claude', { title: 'My month', opening: 'It began.', scenes: [{ kind: 'habits', headline: 'Steady', caption: 'You kept going.' }], closing: 'Onward.', tune: 'calm' }); await f.getByText('Make my video').click(); await f.locator('video').waitFor({ timeout: 70000 })
  await expect.poll(() => f.locator('video').evaluate((v: HTMLVideoElement) => [v.videoWidth, Math.round(v.duration)])).toEqual([1920, 19]); const out = path.join(k.dir, 'x.mp4'); await k.app.evaluate(({ dialog }, out) => { dialog.showSaveDialog = (async () => ({ canceled: false, filePath: out })) as never }, out); await f.getByText('Save video').click(); await expect(p.getByText('Video saved')).toBeVisible(); expect(fs.statSync(out).size).toBeGreaterThan(300000)
  await k.reopen(); await k.go('Monthly reset'); await expect(k.block('film')).toContainText('My month'); await expect(k.block('film').getByText('Make this one again')).toBeVisible(); k.errors = k.errors.filter(e => !/signed out/.test(e)); await k.done()
})

test('yearly goals: hold to win a shard, then the full medal', async () => {
  const k = new Kit(false); let p = await k.open(); await p.getByLabel('Your name').fill('Ari'); for (let i = 0; i < 3; i++) await p.getByText('Next').click(); await p.getByText('Start my year').click(); await k.go('Goals'); const b = () => k.block('big'), hold = async (name: string, ms: number) => { const h = b().getByLabel(`Hold to complete: ${name}`); await h.hover(); await p.mouse.down(); await p.waitForTimeout(ms); await p.mouse.up() }
  for (const t of ['Run far', 'Build it']) { await b().getByPlaceholder('Add a big goal for the year').fill(t); await b().getByText('Add', { exact: true }).click() }
  await hold('Run far', 400); await expect(p.locator('.cele')).toHaveCount(0); await hold('Run far', 1500); await expect(p.locator('.cele')).toContainText('Shard 1 of 2'); await expect(p.locator('.cele')).toContainText('1 more to complete your medal', { timeout: 6000 }); await p.getByText('Continue').click(); await expect(b()).toContainText('1/2')
  p = await k.reopen(); await expect(p.locator('.medalchip')).toContainText('1/2'); await expect(p.locator('.stats')).toContainText('250 points'); await k.go('Goals'); await b().getByLabel('Hold to complete: Build it').focus(); await p.keyboard.down('Enter'); await p.waitForTimeout(1500); await p.keyboard.up('Enter')
  await expect(p.locator('.cele')).toContainText('You did it, Ari', { timeout: 9000 }); const out = path.join(k.dir, 'medal.png'); await k.app.evaluate(({ dialog }, out) => { dialog.showSaveDialog = (async () => ({ canceled: false, filePath: out })) as never }, out); await p.locator('.cele').getByText('Save my medal').click(); await expect.poll(() => fs.existsSync(out) && fs.statSync(out).size).toBeGreaterThan(50000)
  await p.getByText('Continue').click(); await expect(b()).toContainText('COMPLETE'); await b().getByLabel('Run far is not done yet').click(); await expect(b()).toContainText('1/2'); await p.getByText('Undo').click(); await expect(b()).toContainText('COMPLETE'); await k.done()
})
