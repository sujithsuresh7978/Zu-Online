import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requirePermission } from '../middleware/auth.js';
import { emitSync } from '../realtime/socket.js';
import { parseJson, serializeFoodCategory, serializeFoodItem, toJson } from '../utils/json.js';

const router = Router();

// --- Categories ---
router.get('/categories', async (_req, res) => {
  const categories = await prisma.category.findMany({ orderBy: { sortOrder: 'asc' } });
  res.json({ ok: true, data: categories });
});

router.put('/categories', requirePermission('categories'), async (req, res) => {
  const list = Array.isArray(req.body?.categories) ? req.body.categories : [];
  await prisma.$transaction([
    prisma.category.deleteMany(),
    ...list.map((c, idx) =>
      prisma.category.create({
        data: {
          id: c.id,
          name: c.name,
          description: c.description || '',
          icon: c.icon || '',
          image: c.image || '',
          route: c.route || '',
          isActive: Boolean(c.isActive),
          isVisible: c.isVisible !== false,
          badge: c.badge || '',
          sortOrder: idx,
        },
      })
    ),
  ]);
  const updated = await prisma.category.findMany({ orderBy: { sortOrder: 'asc' } });
  emitSync('sync:categories', updated);
  res.json({ ok: true, data: updated });
});

// --- Food Categories ---
router.get('/food-categories', async (_req, res) => {
  const rows = await prisma.foodCategory.findMany({ orderBy: { sortOrder: 'asc' } });
  res.json({ ok: true, data: rows.map(serializeFoodCategory) });
});

router.put('/food-categories', requirePermission('food'), async (req, res) => {
  const list = Array.isArray(req.body?.foodCategories) ? req.body.foodCategories : [];
  await prisma.$transaction([
    prisma.foodCategory.deleteMany(),
    ...list.map((fc, idx) =>
      prisma.foodCategory.create({
        data: {
          id: fc.id,
          name: fc.name,
          image: fc.image || '',
          subCategories: toJson(fc.subCategories || [], '[]'),
          sortOrder: idx,
        },
      })
    ),
  ]);
  const updated = (await prisma.foodCategory.findMany({ orderBy: { sortOrder: 'asc' } })).map(serializeFoodCategory);
  emitSync('sync:foodCategories', updated);
  res.json({ ok: true, data: updated });
});

// --- Banners ---
router.get('/banners', async (_req, res) => {
  const banners = await prisma.banner.findMany();
  res.json({ ok: true, data: banners });
});

router.post('/banners', requirePermission('banners'), async (req, res) => {
  const b = req.body;
  const created = await prisma.banner.create({
    data: {
      id: b.id || `banner-${Date.now()}`,
      tag: b.tag || '',
      offerSource: b.offerSource || 'Company Offer',
      title: b.title || '',
      subtitle: b.subtitle || '',
      placement: b.placement || 'all',
      imageUrl: b.imageUrl || '',
      isActive: b.isActive !== false,
    },
  });
  emitSync('sync:banners', created);
  res.status(201).json({ ok: true, data: created });
});

router.delete('/banners/:id', requirePermission('banners'), async (req, res) => {
  await prisma.banner.delete({ where: { id: req.params.id } });
  emitSync('sync:banners', { deletedId: req.params.id });
  res.json({ ok: true });
});

// --- Zones ---
router.get('/zones', async (_req, res) => {
  const zones = await prisma.zone.findMany();
  res.json({ ok: true, data: zones });
});

router.post('/zones', requirePermission('zones'), async (req, res) => {
  const z = req.body;
  const created = await prisma.zone.upsert({
    where: { id: z.id || `z-${Date.now()}` },
    update: {
      name: z.name,
      deliveryCharge: Number(z.deliveryCharge ?? 2),
      radiusKm: Number(z.radiusKm ?? 5),
      lat: Number(z.lat ?? 35.9122),
      lng: Number(z.lng ?? 14.5041),
      minOrder: Number(z.minOrder ?? 5),
      isActive: z.isActive !== false,
    },
    create: {
      id: z.id || `z-${Date.now()}`,
      name: z.name,
      deliveryCharge: Number(z.deliveryCharge ?? 2),
      radiusKm: Number(z.radiusKm ?? 5),
      lat: Number(z.lat ?? 35.9122),
      lng: Number(z.lng ?? 14.5041),
      minOrder: Number(z.minOrder ?? 5),
      isActive: z.isActive !== false,
    },
  });
  emitSync('sync:zones', created);
  res.json({ ok: true, data: created });
});

// --- Shops ---
router.get('/shops', async (req, res) => {
  const { vertical, zone } = req.query;
  const where = {};
  if (vertical) where.vertical = String(vertical);
  if (zone) where.zone = String(zone);
  const shops = await prisma.shop.findMany({ where });
  res.json({ ok: true, data: shops });
});

router.get('/shops/:id', async (req, res) => {
  const shop = await prisma.shop.findUnique({ where: { id: req.params.id } });
  if (!shop) return res.status(404).json({ ok: false, error: 'Shop not found' });
  const items = await prisma.foodItem.findMany({ where: { shopId: shop.id } });
  res.json({ ok: true, data: { ...shop, items: items.map(serializeFoodItem) } });
});

router.post('/shops', requirePermission('restaurants'), async (req, res) => {
  const s = req.body;
  const id = s.id || `shop-${Date.now()}`;
  const shop = await prisma.shop.upsert({
    where: { id },
    update: { ...s, id },
    create: { ...s, id },
  });
  emitSync('sync:shops', shop);
  res.json({ ok: true, data: shop });
});

router.delete('/shops/:id', requirePermission('restaurants'), async (req, res) => {
  await prisma.shop.delete({ where: { id: req.params.id } });
  emitSync('sync:shops', { deletedId: req.params.id });
  res.json({ ok: true });
});

// --- Food Items ---
router.get('/food-items', async (req, res) => {
  const { shopId, category, twoEuro } = req.query;
  const where = {};
  if (shopId) where.shopId = String(shopId);
  if (category) where.category = String(category);
  if (twoEuro === 'true') where.isTwoEuro = true;
  const items = await prisma.foodItem.findMany({ where });
  res.json({ ok: true, data: items.map(serializeFoodItem) });
});

router.post('/food-items', requirePermission('food'), async (req, res) => {
  const f = req.body;
  const id = f.id || `f-${Date.now()}`;
  const payload = {
    id,
    shopId: f.shopId,
    foodCategoryId: f.foodCategoryId || '',
    subCategory: f.subCategory || '',
    name: f.name,
    restaurant: f.restaurant || '',
    category: f.category || '',
    price: Number(f.price),
    originalPrice: f.originalPrice !== undefined && f.originalPrice !== null ? Number(f.originalPrice) : null,
    variants: toJson(f.variants || [], '[]'),
    addonGroups: toJson(f.addonGroups || [], '[]'),
    isTopOffer: Boolean(f.isTopOffer),
    isTwoEuro: Boolean(f.isTwoEuro),
    isAvailable: f.isAvailable !== false,
    rating: Number(f.rating ?? 4.5),
    time: f.time || '20-25 min',
    emoji: f.emoji || '🍽️',
    image: f.image || '',
    description: f.description || '',
    dietaryNote: f.dietaryNote || '',
  };
  const saved = await prisma.foodItem.upsert({ where: { id }, update: payload, create: payload });
  const serialized = serializeFoodItem(saved);
  emitSync('sync:foodItems', serialized);
  res.json({ ok: true, data: serialized });
});

router.delete('/food-items/:id', requirePermission('food'), async (req, res) => {
  await prisma.foodItem.delete({ where: { id: req.params.id } });
  emitSync('sync:foodItems', { deletedId: req.params.id });
  res.json({ ok: true });
});

// --- Terms & App Settings (Features, Coupons) ---
router.get('/terms', async (_req, res) => {
  const terms = await prisma.term.findMany();
  res.json({ ok: true, data: terms });
});

router.put('/terms', requirePermission('terms', 'edit_terms'), async (req, res) => {
  const t = req.body;
  const saved = await prisma.term.upsert({
    where: { id: t.id || `term-${Date.now()}` },
    update: { categoryId: t.categoryId, categoryName: t.categoryName, title: t.title, content: t.content },
    create: { id: t.id || `term-${Date.now()}`, categoryId: t.categoryId, categoryName: t.categoryName, title: t.title, content: t.content },
  });
  res.json({ ok: true, data: saved });
});

router.get('/app-features', async (_req, res) => {
  const row = await prisma.appSetting.findUnique({ where: { key: 'app_features' } });
  res.json({ ok: true, data: row ? parseJson(row.value, {}) : {} });
});

router.put('/app-features', requirePermission('food'), async (req, res) => {
  const saved = await prisma.appSetting.upsert({
    where: { key: 'app_features' },
    update: { value: toJson(req.body, '{}') },
    create: { key: 'app_features', value: toJson(req.body, '{}') },
  });
  const data = parseJson(saved.value, {});
  emitSync('sync:appFeatures', data);
  res.json({ ok: true, data });
});

router.get('/coupons', async (_req, res) => {
  const row = await prisma.appSetting.findUnique({ where: { key: 'coupons' } });
  res.json({ ok: true, data: row ? parseJson(row.value, []) : [] });
});

export default router;
