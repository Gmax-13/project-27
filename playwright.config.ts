import { defineConfig } from '@playwright/test'
export default defineConfig({ testDir: 'tests', testMatch: ['app/**/*.spec.ts', 'extra/**/*.spec.ts'], workers: 4, fullyParallel: true, timeout: 40000, expect: { timeout: 4000 }, reporter: 'line', use: { actionTimeout: 5000 } })
