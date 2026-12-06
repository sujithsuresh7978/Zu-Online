import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DB_FILE_PATH = path.join(__dirname, '.zu-shared-db.json')

function readSharedDb() {
  try {
    if (!fs.existsSync(DB_FILE_PATH)) return {}
    const raw = fs.readFileSync(DB_FILE_PATH, 'utf8')
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function writeSharedDb(data) {
  fs.writeFileSync(DB_FILE_PATH, JSON.stringify(data), 'utf8')
}

function zuSharedDbPlugin() {
  const sseClients = new Set()

  const attachMiddleware = (middlewares) => {
    middlewares.use('/api/zu-db/stream', (req, res, next) => {
      if (req.method !== 'GET') return next()
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      })
      res.write('event: connected\ndata: {"ok":true}\n\n')
      sseClients.add(res)
      const keepAlive = setInterval(() => {
        try {
          res.write(': ping\n\n')
        } catch {
          clearInterval(keepAlive)
        }
      }, 25000)
      req.on('close', () => {
        clearInterval(keepAlive)
        sseClients.delete(res)
      })
    })

    middlewares.use('/api/zu-db', (req, res, next) => {
      if (req.url && req.url.startsWith('/stream')) return next()

      if (req.method === 'GET') {
        const db = readSharedDb()
        res.writeHead(200, {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
        })
        res.end(JSON.stringify(db))
        return
      }

      if (req.method === 'POST') {
        const chunks = []
        req.on('data', (chunk) => chunks.push(chunk))
        req.on('end', () => {
          try {
            const payload = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
            const db = readSharedDb()
            const changedKeys = []

            if (payload.patch && typeof payload.patch === 'object') {
              Object.entries(payload.patch).forEach(([k, v]) => {
                if (typeof k === 'string' && v !== undefined) {
                  db[k] = v
                  changedKeys.push(k)
                }
              })
            } else if (typeof payload.key === 'string' && payload.value !== undefined) {
              db[payload.key] = payload.value
              changedKeys.push(payload.key)
            }

            if (changedKeys.length > 0) {
              writeSharedDb(db)
              const eventMsg = `data: ${JSON.stringify({ type: 'update', keys: changedKeys })}\n\n`
              sseClients.forEach((client) => {
                try {
                  client.write(eventMsg)
                } catch {
                  sseClients.delete(client)
                }
              })
            }

            res.writeHead(200, { 'Content-Type': 'application/json' })
            res.end(JSON.stringify({ ok: true, keys: changedKeys }))
          } catch (err) {
            res.writeHead(400, { 'Content-Type': 'application/json' })
            res.end(JSON.stringify({ ok: false, error: err?.message || 'Bad JSON' }))
          }
        })
        return
      }

      next()
    })
  }

  return {
    name: 'zu-shared-db-sync',
    configureServer(server) {
      attachMiddleware(server.middlewares)
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares)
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
