import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.routes.js';
import catalogRoutes from './routes/catalog.routes.js';
import ordersRoutes from './routes/orders.routes.js';
import operationsRoutes from './routes/operations.routes.js';
import {
  getCollectionList,
  getMongoDbStatus,
  readAllSharedData,
  writeSharedPatch,
} from './lib/mongoBridge.js';
import { emitSync } from './realtime/socket.js';

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: process.env.CORS_ORIGIN || '*',
      credentials: true,
    })
  );
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', async (_req, res) => {
    const db = await getMongoDbStatus().catch(() => ({ connected: false, engine: 'fallback' }));
    res.json({
      ok: true,
      service: 'zu-online-backend-express',
      database: db.dbName || 'zu_online',
      mongoConnected: Boolean(db.connected),
      collections: db.collections || {},
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/db/status', async (_req, res) => {
    const db = await getMongoDbStatus();
    res.json(db);
  });

  app.get('/api/collections/:name', async (req, res) => {
    const list = await getCollectionList(req.params.name);
    res.json({ ok: true, collection: req.params.name, count: list.length, data: list });
  });

  app.get('/api/zu-db', async (_req, res) => {
    const all = await readAllSharedData();
    res.json(all);
  });

  app.post('/api/zu-db', async (req, res) => {
    const payload = req.body || {};
    const patch =
      payload.patch && typeof payload.patch === 'object'
        ? payload.patch
        : typeof payload.key === 'string' && payload.value !== undefined
        ? { [payload.key]: payload.value }
        : {};
    const changedKeys = await writeSharedPatch(patch);
    changedKeys.forEach((k) => {
      if (k === 'zu_online_shops') emitSync('sync:shops', patch[k]);
      else if (k === 'zu_online_food_items') emitSync('sync:foodItems', patch[k]);
      else if (k === 'zu_online_banners') emitSync('sync:banners', patch[k]);
      else if (k === 'zu_online_categories') emitSync('sync:categories', patch[k]);
      else if (k === 'zu_online_food_categories') emitSync('sync:foodCategories', patch[k]);
      else if (k === 'zu_online_coupons') emitSync('sync:coupons', patch[k]);
      else if (k === 'zu_online_zones') emitSync('sync:zones', patch[k]);
      else if (k === 'zu_online_app_features') emitSync('sync:appFeatures', patch[k]);
    });
    res.json({ ok: true, keys: changedKeys });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api', catalogRoutes);
  app.use('/api', ordersRoutes);
  app.use('/api', operationsRoutes);

  app.use((err, _req, res, _next) => {
    console.error('[API Error]', err);
    res.status(err.status || 500).json({
      ok: false,
      error: err.message || 'Internal Server Error',
    });
  });

  return app;
}
