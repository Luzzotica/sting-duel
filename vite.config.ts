import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 3073,
    strictPort: true,
    // Served publicly through the K2 Connect tunnel.
    allowedHosts: ['p4game.luzz.k2.dev', '.luzz.k2.dev'],
  },
  preview: {
    host: '127.0.0.1',
    port: 3073,
    strictPort: true,
    allowedHosts: ['p4game.luzz.k2.dev', '.luzz.k2.dev'],
  },
})
