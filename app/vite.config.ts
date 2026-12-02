import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'

// Die App ist die Startseite (/). Eingebettete Bereiche (klassisch.html), API, Schriften und Rechtstexte kommen vom selben Server.
const backend = process.env.BACKEND || 'http://localhost:8090'
export default defineConfig({
  base: '/',
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
  server: {
    port: 5173,
    proxy: Object.fromEntries(['/api', '/vendor', '/impressum', '/datenschutz', '/einladung', '/klassisch.html'].map(p => [p, { target: backend, changeOrigin: true }])),
  },
  build: { outDir: 'dist', emptyOutDir: true, chunkSizeWarningLimit: 900 },
})
