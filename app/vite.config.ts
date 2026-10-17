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
})
