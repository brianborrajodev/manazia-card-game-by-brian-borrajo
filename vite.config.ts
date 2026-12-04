import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  server: {
    watch: {
      // En Docker Desktop los eventos del volumen compartido pueden no propagarse.
      usePolling: process.env.DOCKER_WATCH === 'true',
    },
  },
  plugins: [react()],
  test: {
    environment: 'node',
    include: ['src/front/tests/**/*.{test,spec}.{ts,tsx}'],
  },
})
