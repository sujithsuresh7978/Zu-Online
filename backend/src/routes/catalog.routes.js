import { Router } from 'express';
import {
  readStoreKey,
  sanitizePublicShop,
  writeStoreKey,
} from '../lib/mongoBridge.js';
import { requirePermission } from '../middleware/auth.js';
import { emitSync } from '../realtime/socket.js';

const router = Router();

// --- Categories ---
router.get('/categories', async (_req, res) => {
  const categories = await readStoreKey('zu_online_categories', []);
  res.json({ ok: true, data: categories });
});

router.put('/categories', requirePermission('categories'), async (req, res) => {
  const list = Array.isArray(req.body?.categories) ? req.body.categories : [];
  await writeStoreKey('zu_online_categories', list);
  emitSync('sync:categories', list);
  res.json({ ok: true, data: list });
});

// --- Food Categories ---
router.get('/food-categories', async (_req, res) => {
  const rows = await readStoreKey('zu_online_food_categories', []);
  res.json({ ok: true, data: rows });
});

router.put('/food-categories', requirePermission('food'), async (req, res) => {
  const list = Array.isArray(req.body?.foodCategories) ? req.body.foodCategories : [];
  await writeStoreKey('zu_online_food_categories', list);
  emitSync('sync:foodCategories', list);
  res.json({ ok: true, data: list });
});

// --- Banners ---
router.get('/banners', async (_req, res) => {
  const banners = await readStoreKey('zu_online_banners', []);
  res.json({ ok: true, data: banners });
});

router.post('/banners', requirePermission('banners'), async (req, res) => {
  const b = req.body || {};
  const existing = await readStoreKey('zu_online_banners', []);
  const created = {
    id: b.id || `banner-${Date.now()}`,
    tag: b.tag || '',
    offerSource: b.offerSource || 'Company Offer',
    title: b.title || '',
    subtitle: b.subtitle || '',
    placement: b.placement || 'all',
    imageUrl: b.imageUrl || '',
    isActive: b.isActive !== false,
  };
  const updated = [created, ...existing.filter((x) => x.id !== created.id)];
  await writeStoreKey('zu_online_banners', updated);
  emitSync('sync:banners', updated);
  res.status(201).json({ ok: true, data: created });
});

router.delete('/banners/:id', requirePermission('banners'), async (req, res) => {
  const existing = await readStoreKey('zu_online_banners', []);
  const updated = existing.filter((b) => b.id !== req.params.id);
  await writeStoreKey('zu_online_banners', updated);
  emitSync('sync:banners', updated);
  res.json({ ok: true });
});

// --- Coupons (live from MongoDB coupons collection) ---
router.get('/coupons', async (_req, res) => {
  const coupons = await readStoreKey('zu_online_coupons', []);
  res.json({ ok: true, data: coupons });
});

router.put('/coupons', requirePermission('coupons'), async (req, res) => {
  const list = Array.isArray(req.body?.coupons) ? req.body.coupons : [];
  await writeStoreKey('zu_online_coupons', list);
  emitSync('sync:coupons', list);
  res.json({ ok: true, data: list });
});

// --- Zones ---
router.get('/zones', async (_req, res) => {
  const zones = await readStoreKey('zu_online_zones', []);
  res.json({ ok: true, data: zones });
});

router.post('/zones', requirePermission('zones'), async (req, res) => {
  const z = req.body || {};
  const existing = await readStoreKey('zu_online_zones', []);
  const id = z.id || `z-${Date.now()}`;
  const saved = {
    id,
    name: z.name,
    deliveryCharge: Number(z.deliveryCharge ?? 2),
    radiusKm: Number(z.radiusKm ?? 5),
    lat: Number(z.lat ?? 35.9122),
    lng: Number(z.lng ?? 14.5041),
    minOrder: Number(z.minOrder ?? 5),
    isActive: z.isActive !== false,
  };
  const exists = existing.some((x) => x.id === id);
  const updated = exists ? existing.map((x) => (x.id === id ? saved : x)) : [...existing, saved];
  await writeStoreKey('zu_online_zones', updated);
  emitSync('sync:zones', updated);
  res.json({ ok: true, data: saved });
});

// --- Shops (live Store Config + Schedule evaluation from MongoDB vendors collection) ---
router.get('/shops', async (req, res) => {
  const { vertical, zone, includePending } = req.query;
  let shops = await readStoreKey('zu_online_shops', []);
  if (includePending !== 'true') {
    shops = shops.filter((s) => s.approvalStatus !== 'pending');
  }
  if (vertical) {
    shops = shops.filter((s) => (s.vertical || 'food') === String(vertical));
  }
  if (zone) {
    shops = shops.filter((s) => (s.zone || '').toLowerCase() === String(zone).toLowerCase());
  }
  res.json({ ok: true, data: shops.map(sanitizePublicShop) });
});

router.get('/shops/:id', async (req, res) => {
  const shops = await readStoreKey('zu_online_shops', []);
  const shop = shops.find((s) => s.id === req.params.id);
  if (!shop) return res.status(404).json({ ok: false, error: 'Shop not found' });
  const items = (await readStoreKey('zu_online_food_items', [])).filter(
    (f) => f.shopId === shop.id && f.approvalStatus !== 'pending'
  );
  res.json({ ok: true, data: { ...sanitizePublicShop(shop), items } });
});

router.post('/shops', requirePermission('restaurants'), async (req, res) => {
  const s = req.body || {};
  const existing = await readStoreKey('zu_online_shops', []);
  const id = s.id || `shop-${Date.now()}`;
  const saved = { ...s, id };
  const exists = existing.some((x) => x.id === id);
  const updated = exists
    ? existing.map((x) => (x.id === id ? { ...x, ...saved } : x))
    : [saved, ...existing];
  await writeStoreKey('zu_online_shops', updated);
  emitSync('sync:shops', updated);
  res.json({ ok: true, data: sanitizePublicShop(saved) });
});

router.delete('/shops/:id', requirePermission('restaurants'), async (req, res) => {
  const existing = await readStoreKey('zu_online_shops', []);
  const updated = existing.filter((s) => s.id !== req.params.id);
  await writeStoreKey('zu_online_shops', updated);
  emitSync('sync:shops', updated);
  res.json({ ok: true });
});

// --- Food Items (all Store-Panel fields: itemType, maxPurchaseLimit, tags, translations, variants, addonGroups) ---
router.get('/food-items', async (req, res) => {
  const { shopId, category, twoEuro, includePending } = req.query;
  let items = await readStoreKey('zu_online_food_items', []);
  if (includePending !== 'true') {
    items = items.filter((f) => f.approvalStatus !== 'pending');
  }
  if (shopId) items = items.filter((f) => f.shopId === String(shopId));
  if (category) items = items.filter((f) => f.category === String(category));
  if (twoEuro === 'true') items = items.filter((f) => Boolean(f.isTwoEuro));
  res.json({ ok: true, data: items });
});

router.post('/food-items', requirePermission('food'), async (req, res) => {
  const f = req.body || {};
  const existing = await readStoreKey('zu_online_food_items', []);
  const id = f.id || `f-${Date.now()}`;
  const saved = { ...f, id, price: Number(f.price || 0) };
  const exists = existing.some((x) => x.id === id);
  const updated = exists
    ? existing.map((x) => (x.id === id ? { ...x, ...saved } : x))
    : [saved, ...existing];
  await writeStoreKey('zu_online_food_items', updated);
  emitSync('sync:foodItems', updated);
  res.json({ ok: true, data: saved });
});

router.delete('/food-items/:id', requirePermission('food'), async (req, res) => {
  const existing = await readStoreKey('zu_online_food_items', []);
  const updated = existing.filter((f) => f.id !== req.params.id);
  await writeStoreKey('zu_online_food_items', updated);
  emitSync('sync:foodItems', updated);
  res.json({ ok: true });
});

// --- Terms & App Features ---
router.get('/terms', async (_req, res) => {
  const terms = await readStoreKey('zu_online_terms', []);
  res.json({ ok: true, data: terms });
});

router.put('/terms', requirePermission('terms', 'edit_terms'), async (req, res) => {
  const t = req.body || {};
  const existing = await readStoreKey('zu_online_terms', []);
  const id = t.id || `term-${Date.now()}`;
  const saved = { ...t, id };
  const exists = existing.some((x) => x.id === id);
  const updated = exists ? existing.map((x) => (x.id === id ? saved : x)) : [...existing, saved];
  await writeStoreKey('zu_online_terms', updated);
  res.json({ ok: true, data: saved });
});

router.get('/app-features', async (_req, res) => {
  const features = await readStoreKey('zu_online_app_features', {});
  res.json({ ok: true, data: features || {} });
});

router.put('/app-features', requirePermission('food'), async (req, res) => {
  await writeStoreKey('zu_online_app_features', req.body || {});
  emitSync('sync:appFeatures', req.body || {});
  res.json({ ok: true, data: req.body || {} });
});

export default router;
