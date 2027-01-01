import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
export default defineConfig({
  plugins: [react()],
  build: { target: 'chrome140', chunkSizeWarningLimit: 1500 },
  test: { include: ['tests/unit/**/*.test.ts', 'tests/extra/**/*.test.ts'] },
})
