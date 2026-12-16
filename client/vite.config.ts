import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // écoute sur 0.0.0.0 : accessible depuis l'extérieur du conteneur Docker
    port: 5173,
    proxy: {
      // Les appels fetch('/api/...') sont redirigés vers le back.
      // Dans Docker, le back s'appelle "server" ; hors Docker, il est sur localhost.
      '/api': process.env.API_PROXY_TARGET ?? 'http://localhost:3000',
    },
  },
})
