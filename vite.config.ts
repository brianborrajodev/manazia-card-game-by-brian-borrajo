import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vitest/config'
import type { Plugin } from 'postcss'

const visualScale = 0.9

function scaleLength(value: string, units: string) {
  return value.replace(new RegExp(`(?<![\\w.-])(-?(?:\\d*\\.)?\\d+)(${units})\\b`, 'g'), (_, amount: string, unit: string) =>
    `${Number((Number(amount) * visualScale).toFixed(4))}${unit}`)
}

const scaleInterface: Plugin = {
  postcssPlugin: 'scale-interface',
  OnceExit(root) {
    root.walkDecls((declaration) => {
      if (declaration.value.includes('url(')) return
      declaration.value = scaleLength(declaration.value, 'px')
    })
    root.walkAtRules('media', (rule) => {
      rule.params = scaleLength(rule.params, 'px|rem|em')
    })
  },
}

// https://vite.dev/config/
export default defineConfig({
  server: {
    watch: {
      // En Docker Desktop los eventos del volumen compartido pueden no propagarse.
      usePolling: process.env.DOCKER_WATCH === 'true',
    },
  },
  plugins: [react(), tailwindcss()],
  css: { postcss: { plugins: [scaleInterface] } },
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
