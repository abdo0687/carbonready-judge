/// <reference types="vitest/config" />
import { readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Copy the server function into the build as `_worker.js` for Cloudflare Pages (advanced mode).
const pagesWorker = (): Plugin => ({
  name: 'carbonready-pages-worker',
  apply: 'build',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: '_worker.js', source: readFileSync(new URL('./worker/_worker.js', import.meta.url), 'utf8') })
  },
})

export default defineConfig({
  plugins: [react(), tailwindcss(), pagesWorker()],
  build: { chunkSizeWarningLimit: 1500 },
  test: { include: ['src/**/*.test.ts', 'src/**/*.test.tsx', 'worker/**/*.test.js'] },
})
