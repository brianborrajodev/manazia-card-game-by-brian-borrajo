import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  server: {
    watch: {
      // En Docker Desktop los eventos del volumen compartido pueden no propagarse.
      usePolling: process.env.DOCKER_WATCH === 'true',
    },
  },
  plugins: [react(), tailwindcss()],
  build: {
    cssTarget: ['chrome90', 'firefox88', 'safari14'],
  },
  test: {
    environment: 'node',
    include: [
      'src/front/tests/**/*.{test,spec}.{ts,tsx}',
      'src/back/tests/**/*.{test,spec}.{ts,tsx}',
    ],
  },
})
