import { defineConfig } from 'vite'
export default defineConfig({
  esbuild: { jsx: 'automatic' },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/react-dom/') || id.includes('/node_modules/react-router/'))
            return 'react'
          if (id.includes('/node_modules/zod/')) return 'validation'
          if (id.includes('/node_modules/luxon/')) return 'calendar'
        },
      },
    },
  },
  server: { host: '0.0.0.0', strictPort: true, proxy: { '/api': 'http://127.0.0.1:3000' } },
})
