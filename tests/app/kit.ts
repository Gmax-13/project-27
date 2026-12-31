import { _electron, expect, type ElectronApplication, type Page } from '@playwright/test'
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'
// @ts-expect-error plain JS helper
import { seed } from '../seed.mjs'
import { iso } from '../../src/lib/dates'
export const today = iso(new Date())
export class Kit {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'planner-e-')); app!: ElectronApplication; page!: Page; errors: string[] = []
  constructor(seeded = true) { if (seeded) this.write(seed(today)) }
  get file() { return path.join(this.dir, 'planner.json') }
  write(d: unknown) { fs.writeFileSync(this.file, JSON.stringify(d)) }
  read() { return JSON.parse(fs.readFileSync(this.file, 'utf8')) }
  async open() { this.app = await _electron.launch({ args: ['.'], env: { ...process.env as Record<string, string>, PLANNER_DATA: this.dir, PLANNER_OFFSCREEN: '1' } }); this.page = await this.app.firstWindow(); this.page.on('pageerror', e => this.errors.push(e.message)); this.page.on('console', m => m.type() === 'error' && this.errors.push(m.text())); await this.page.waitForSelector('.side, .setup'); return this.page }
  async reopen() { await this.app.close(); return this.open() }
  go(name: string) { return this.page.click(`.side button[aria-label="${name}"]`) }
  block(id: string) { return this.page.locator(`[data-block=${id}]`) }
  /** Replaces a file picker or online lookup with a fixed answer. */
  stub(channel: string, value: unknown) { return this.app.evaluate(({ ipcMain }, [c, v]) => { ipcMain.removeHandler(c as string); ipcMain.handle(c as string, () => v) }, [channel, value]) }
  async done() { await this.app.close(); fs.rmSync(this.dir, { recursive: true, force: true }); expect(this.errors).toEqual([]) }
}
