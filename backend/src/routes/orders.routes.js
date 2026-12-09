import { Router } from 'express';
import { readStoreKey, writeStoreKey } from '../lib/mongoBridge.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { emitSync } from '../realtime/socket.js';

const router = Router();

router.get('/orders', requireAuth, async (req, res) => {
  let orders = await readStoreKey('zu_online_orders', []);
  if (req.user.role === 'customer') {
    orders = orders.filter(
      (o) =>
        o.customerId === req.user.id ||
        (req.user.phone && o.customerPhone === req.user.phone) ||
        (req.user.email && o.customerEmail === req.user.email) ||
        o.customer === req.user.id
    );
  } else if (
    req.user.role === 'staff' &&
    !req.user.isSuperAdmin &&
    Array.isArray(req.user.assignedShopIds) &&
    req.user.assignedShopIds.length > 0
  ) {
    const allowed = new Set(req.user.assignedShopIds);
    orders = orders.filter((o) => allowed.has(o.shopId));
  } else if (req.user.role === 'partner' && req.user.shopId) {
    orders = orders.filter((o) => o.shopId === req.user.shopId);
  }
  res.json({ ok: true, data: orders });
});

router.get('/orders/:id', requireAuth, async (req, res) => {
  const orders = await readStoreKey('zu_online_orders', []);
  const order = orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ ok: false, error: 'Order not found' });
  res.json({ ok: true, data: order });
});

router.post('/orders', requireAuth, async (req, res) => {
  try {
    const o = req.body || {};
    const existing = await readStoreKey('zu_online_orders', []);
    const created = {
      id: o.id || `ORD-${Date.now().toString().slice(-6)}`,
      vertical: o.vertical || 'food',
      customerId: req.user.role === 'customer' ? req.user.id : o.customerId || null,
      customerName: o.customerName || 'Guest',
      customerPhone: o.customerPhone || req.user.phone || '',
      customerEmail: o.customerEmail || req.user.email || '',
      customer: o.customer || o.customerPhone || req.user.id || '',
      location: o.location || '',
      shopId: o.shopId || '',
      shopName: o.shopName || '',
      items: Array.isArray(o.items) ? o.items : [],
      subtotal: Number(o.subtotal || 0),
      couponCode: o.couponCode || '',
      discount: Number(o.discount || 0),
      gst: Number(o.gst || 0),
      deliveryFee: Number(o.deliveryFee || 0),
      platformFee: Number(o.platformFee ?? 0.5),
      tip: Number(o.tip || 0),
      walletUsed: Number(o.walletUsed || 0),
      restaurantNote: o.restaurantNote || '',
      deliveryNote: o.deliveryNote || '',
      orderType: o.orderType || 'delivery',
      scheduledFor: o.scheduledFor || '',
      needCutlery: Boolean(o.needCutlery),
      total: Number(o.total || 0),
      savedAmount: Number(o.savedAmount || 0),
      paymentMethod: o.paymentMethod || 'Cash On Delivery (COD)',
      paymentStatus: o.paymentStatus || 'Unpaid',
      status: o.status || 'Pending',
      deliveryBoyId: o.deliveryBoyId || '',
      chatThreads: o.chatThreads || { customer: [], shop: [], boy: [] },
      adminMessages: o.adminMessages || [],
      createdAt: o.createdAt || new Date().toISOString(),
    };

    const updated = [created, ...existing.filter((x) => x.id !== created.id)];
    await writeStoreKey('zu_online_orders', updated);

    emitSync('order:created', created, ['admin', `shop:${created.shopId}`]);
    res.status(201).json({ ok: true, data: created });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

router.patch('/orders/:id/status', requirePermission('orders', 'edit_status'), async (req, res) => {
  const { status, paymentStatus } = req.body || {};
  const existing = await readStoreKey('zu_online_orders', []);
  let target = null;
  const updated = existing.map((o) => {
    if (o.id !== req.params.id) return o;
    target = {
      ...o,
      ...(status ? { status } : {}),
      ...(paymentStatus ? { paymentStatus } : {}),
    };
    return target;
  });
  if (!target) return res.status(404).json({ ok: false, error: 'Order not found' });
  await writeStoreKey('zu_online_orders', updated);
  emitSync('order:updated', target, ['admin', `order:${target.id}`, `shop:${target.shopId}`]);
  res.json({ ok: true, data: target });
});

router.patch('/orders/:id/assign-rider', requirePermission('orders', 'assign_rider'), async (req, res) => {
  const { deliveryBoyId } = req.body || {};
  const existing = await readStoreKey('zu_online_orders', []);
  let target = null;
  const updated = existing.map((o) => {
    if (o.id !== req.params.id) return o;
    target = {
      ...o,
      deliveryBoyId: deliveryBoyId || '',
      status: deliveryBoyId ? 'Boy Accept' : o.status,
    };
    return target;
  });
  if (!target) return res.status(404).json({ ok: false, error: 'Order not found' });
  await writeStoreKey('zu_online_orders', updated);
  emitSync('order:updated', target, ['admin', `order:${target.id}`, ...(deliveryBoyId ? [`rider:${deliveryBoyId}`] : [])]);
  res.json({ ok: true, data: target });
});

router.patch('/orders/:id/cod-settle', requirePermission('cod', 'receive_cod'), async (req, res) => {
  const existing = await readStoreKey('zu_online_orders', []);
  let target = null;
  const updated = existing.map((o) => {
    if (o.id !== req.params.id) return o;
    target = {
      ...o,
      paymentStatus: 'Received',
      codReceivedDate: new Date().toISOString().slice(0, 10),
      codReceivedBy: req.user?.name || 'Admin',
    };
    return target;
  });
  if (!target) return res.status(404).json({ ok: false, error: 'Order not found' });
  await writeStoreKey('zu_online_orders', updated);
  emitSync('order:updated', target, ['admin']);
  res.json({ ok: true, data: target });
});

router.post('/orders/:id/chat', requireAuth, async (req, res) => {
  const { thread = 'customer', sender, text } = req.body || {};
  if (!text) return res.status(400).json({ ok: false, error: 'Message text required' });

  const existing = await readStoreKey('zu_online_orders', []);
  const order = existing.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ ok: false, error: 'Order not found' });

  const threads = order.chatThreads || { customer: [], shop: [], boy: [] };
  if (!Array.isArray(threads[thread])) threads[thread] = [];
  const msg = {
    id: `msg-${Date.now()}`,
    sender: sender || req.user?.name || req.user?.role || 'User',
    text,
    timestamp: new Date().toISOString(),
  };
  threads[thread] = [...threads[thread], msg];

  const updated = existing.map((o) =>
    o.id === order.id ? { ...o, chatThreads: threads } : o
  );
  await writeStoreKey('zu_online_orders', updated);
  emitSync('order:chat', { orderId: order.id, thread, message: msg }, [`order:${order.id}`, 'admin']);
  res.status(201).json({ ok: true, data: msg });
});

export default router;
