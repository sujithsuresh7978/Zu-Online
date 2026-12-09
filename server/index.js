import http from 'node:http';
import {
  getMongoStatusSummary,
  readAllSharedData,
  readCollectionByName,
  verifyCredentialInMongo,
  writeSharedPatch,
} from './mongoDb.js';

const PORT = Number(process.env.API_PORT || 4000);
const sseClients = new Set();

function broadcastUpdate(keys) {
  if (!keys || keys.length === 0) return;
  const eventMsg = `data: ${JSON.stringify({ type: 'update', keys })}\n\n`;
  sseClients.forEach((client) => {
    try {
      client.write(eventMsg);
    } catch {
      sseClients.delete(client);
    }
  });
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch (err) {
        reject(err);
      }
    });
  });
}

export function createZuApiMiddleware() {
  return async (req, res, next) => {
    const reqUrl = (req.url || '').split('?')[0];

    // Standalone Express-style mount vs Vite middleware prefix check
    if (reqUrl === '/api/db/status' && req.method === 'GET') {
      try {
        const status = await getMongoStatusSummary();
        res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify(status));
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ connected: false, error: err?.message || 'Status failed' }));
      }
      return;
    }

    if (reqUrl.startsWith('/api/collections/') && req.method === 'GET') {
      const colName = decodeURIComponent(reqUrl.replace('/api/collections/', '').trim());
      if (!colName) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: 'Collection name required' }));
        return;
      }
      try {
        const docs = await readCollectionByName(colName);
        res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({ ok: true, collection: colName, count: docs.length, data: docs }));
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: err?.message || 'Read collection failed' }));
      }
      return;
    }

    if (reqUrl === '/api/auth/verify' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const result = await verifyCredentialInMongo(body);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ verified: false, error: err?.message || 'Bad JSON' }));
      }
      return;
    }

    if (reqUrl === '/api/zu-db/stream' && req.method === 'GET') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      });
      res.write('event: connected\ndata: {"ok":true}\n\n');
      sseClients.add(res);
      const keepAlive = setInterval(() => {
        try {
          res.write(': ping\n\n');
        } catch {
          clearInterval(keepAlive);
        }
      }, 25000);
      req.on('close', () => {
        clearInterval(keepAlive);
        sseClients.delete(res);
      });
      return;
    }

    if (reqUrl === '/api/zu-db') {
      if (req.method === 'GET') {
        try {
          const allData = await readAllSharedData();
          res.writeHead(200, {
            'Content-Type': 'application/json',
            'Cache-Control': 'no-store',
          });
          res.end(JSON.stringify(allData));
        } catch (err) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: err?.message || 'Failed reading DB' }));
        }
        return;
      }

      if (req.method === 'POST') {
        try {
          const payload = await readJsonBody(req);
          const patch =
            payload.patch && typeof payload.patch === 'object'
              ? payload.patch
              : typeof payload.key === 'string' && payload.value !== undefined
              ? { [payload.key]: payload.value }
              : {};

          const changedKeys = await writeSharedPatch(patch);
          broadcastUpdate(changedKeys);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: true, keys: changedKeys }));
        } catch (err) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: err?.message || 'Bad JSON' }));
        }
        return;
      }
    }

    if (typeof next === 'function') next();
  };
}

// Start standalone HTTP backend when launched via `node server/index.js`
if (process.argv[1] && process.argv[1].endsWith('index.js')) {
  const middleware = createZuApiMiddleware();
  const server = http.createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }
    middleware(req, res, () => {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'Route not found' }));
    });
  });

  server.listen(PORT, async () => {
    const status = await getMongoStatusSummary();
    console.log(
      `[zu-online] API server listening on http://localhost:${PORT} (MongoDB: ${status.connected ? `connected -> ${status.dbName}` : 'fallback'})`
    );
  });
}
