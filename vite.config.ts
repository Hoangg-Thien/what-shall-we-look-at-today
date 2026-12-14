/// <reference types="vitest/config" />
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'

// GitHub Pages serves the app under /<repo-name>/. The deploy workflow sets
// VITE_BASE from the repository name, so renaming the repo needs no code change.
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'offline-shell',
      generateBundle(_, bundle) {
        const assets = Object.keys(bundle).filter((name) => name.startsWith('assets/'))
        const worker = readFileSync(new URL('./src/pwa/sw.js', import.meta.url), 'utf8')
        this.emitFile({
          type: 'asset',
          fileName: 'sw.js',
          source: `const ASSETS = ${JSON.stringify(assets)}\n${worker}`,
        })
      },
    },
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  base: process.env.VITE_BASE ?? '/',
  test: {
    globals: true,
    environment: 'node',
    setupFiles: ['./src/test/setup.ts'],
  },
})
