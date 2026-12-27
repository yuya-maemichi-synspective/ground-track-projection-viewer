/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // In-source tests live in `if (import.meta.vitest)` blocks; the production build replaces the condition with
  // undefined so the blocks are removed as dead code.
  define: { 'import.meta.vitest': 'undefined' },
  test: { includeSource: ['src/**/*.{ts,tsx}'] },
  // satellite.js 7 re-exports its WASM build from the package entry, and that build spawns module workers with
  // top-level await, which the default iife worker format cannot express. The viewer itself uses only the JS SGP4.
  worker: { format: 'es' },
  // The licenses of the bundled libraries require their notices to accompany every copy of the build.
  build: { license: { fileName: 'licenses.md' } },
})
