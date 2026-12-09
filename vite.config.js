import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { createZuApiMiddleware } from './server/index.js'

function zuSharedDbPlugin() {
  const apiMiddleware = createZuApiMiddleware()

  return {
    name: 'zu-shared-db-sync',
    configureServer(server) {
      server.middlewares.use(apiMiddleware)
    },
    configurePreviewServer(server) {
      server.middlewares.use(apiMiddleware)
    },
  }
}

export default defineConfig({
  plugins: [react(), zuSharedDbPlugin()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          icons: ['lucide-react'],
        },
      },
    },
  },
  server: {
    host: true,
    port: 5173,
  },
})
