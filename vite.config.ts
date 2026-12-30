import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Vite pre-bundles dependencies for speed, but the Ghostscript loader
  // must stay as-is so it can find its .wasm file.
  optimizeDeps: { exclude: ['@okathira/ghostpdl-wasm'] },
  worker: { format: 'es' },
})
