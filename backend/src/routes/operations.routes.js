import { Router } from 'express';
import { readStoreKey, writeStoreKey } from '../lib/mongoBridge.js';
import { requireAuth, requirePermission, requireStaff } from '../middleware/auth.js';
import { emitSync } from '../realtime/socket.js';

const router = Router();

// --- Delivery Boys ---
router.get('/delivery-boys', requireStaff, async (_req, res) => {
  const boys = await readStoreKey('zu_online_delivery_boys', []);
  res.json({ ok: true, data: boys });
});

router.post('/delivery-boys', requirePermission('delivery', 'add_rider'), async (req, res) => {
  const b = req.body || {};
  const existing = await readStoreKey('zu_online_delivery_boys', []);
  const id = b.id || `DB-${Date.now().toString().slice(-3)}`;
  const saved = { ...b, id };
  const exists = existing.some((x) => x.id === id);
  const updated = exists ? existing.map((x) => (x.id === id ? { ...x, ...saved } : x)) : [saved, ...existing];
  await writeStoreKey('zu_online_delivery_boys', updated);
  emitSync('sync:deliveryBoys', saved, ['admin']);
  res.json({ ok: true, data: saved });
});

// --- Employees ---
router.get('/employees', requirePermission('employees'), async (_req, res) => {
  const rows = await readStoreKey('zu_online_employees', []);
  res.json({ ok: true, data: rows });
});

router.post('/employees', requirePermission('employees'), async (req, res) => {
  const e = req.body || {};
  const existing = await readStoreKey('zu_online_employees', []);
  const id = e.id || `EMP-${Date.now().toString().slice(-4)}`;
  const saved = { ...e, id };
  const exists = existing.some((x) => x.id === id);
  const updated = exists ? existing.map((x) => (x.id === id ? { ...x, ...saved } : x)) : [saved, ...existing];
  await writeStoreKey('zu_online_employees', updated);
  res.json({ ok: true, data: saved });
});

// --- Customers ---
router.get('/customers', requirePermission('customers', 'customer_directory'), async (_req, res) => {
  const rows = await readStoreKey('zu_online_customers', []);
  res.json({ ok: true, data: rows });
});

router.patch('/customers/:id/profile', requireAuth, async (req, res) => {
  const { name, email, phone, idPassportNumber, savedAddresses } = req.body || {};
  const existing = await readStoreKey('zu_online_customers', []);
  let target = null;
  const updated = existing.map((c) => {
    if (c.id !== req.params.id && c.contact !== req.params.id && c.phone !== req.user.phone) {
      return c;
    }
    target = {
      ...c,
      ...(name !== undefined ? { name } : {}),
      ...(email !== undefined ? { email } : {}),
      ...(phone !== undefined ? { phone } : {}),
      ...(idPassportNumber !== undefined ? { idPassportNumber } : {}),
      ...(savedAddresses !== undefined ? { savedAddresses } : {}),
    };
    return target;
  });
  if (!target) return res.status(404).json({ ok: false, error: 'Customer not found' });
  await writeStoreKey('zu_online_customers', updated);
  res.json({ ok: true, data: target });
});

// --- Reviews ---
router.get('/reviews', async (req, res) => {
  let reviews = await readStoreKey('zu_online_reviews', []);
  if (req.query.shopId) {
    reviews = reviews.filter((r) => r.shopId === String(req.query.shopId));
  }
  res.json({ ok: true, data: reviews });
});

router.post('/reviews', requireAuth, async (req, res) => {
  const existing = await readStoreKey('zu_online_reviews', []);
  const created = {
    id: `rev-${Date.now()}`,
    orderId: req.body?.orderId || '',
    shopId: req.body?.shopId || '',
    customer: req.body?.customer || req.user.phone || 'Customer',
    rating: Number(req.body?.rating || 5),
    comment: req.body?.comment || '',
    createdAt: new Date().toISOString(),
  };
  await writeStoreKey('zu_online_reviews', [created, ...existing]);
  res.status(201).json({ ok: true, data: created });
});

// --- Support Tickets ---
router.get('/support-tickets', requireAuth, async (_req, res) => {
  const tickets = await readStoreKey('zu_online_support_tickets', []);
  res.json({ ok: true, data: tickets });
});

router.post('/support-tickets', requireAuth, async (req, res) => {
  const existing = await readStoreKey('zu_online_support_tickets', []);
  const created = {
    id: `TCK-${Date.now().toString().slice(-5)}`,
    customer: req.body?.customer || 'Customer',
    phone: req.body?.phone || req.user.phone || '',
    subject: req.body?.subject || 'Support Request',
    message: req.body?.message || '',
    status: 'Open',
    createdAt: new Date().toISOString(),
  };
  await writeStoreKey('zu_online_support_tickets', [created, ...existing]);
  res.status(201).json({ ok: true, data: created });
});

export default router;
