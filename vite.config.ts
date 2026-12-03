import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    // Prebundle CJS sql.js so Vite exposes a proper ESM default export.
    include: ['sql.js'],
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
})
