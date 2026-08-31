import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Dev-only: forward relative /api calls to the Go backend so the same
    // "/api" base URL works in both `npm run dev` and the production build.
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
})
