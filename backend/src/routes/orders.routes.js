import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { emitSync } from '../realtime/socket.js';
import { parseJson, serializeOrder, toJson } from '../utils/json.js';

const router = Router();

router.get('/orders', requireAuth, async (req, res) => {
  const where = {};
  if (req.user.role === 'customer') {
    where.OR = [{ customerId: req.user.id }, { customerPhone: req.user.phone }];
  } else if (req.user.role === 'staff' && !req.user.isSuperAdmin && Array.isArray(req.user.assignedShopIds) && req.user.assignedShopIds.length > 0) {
    where.shopId = { in: req.user.assignedShopIds };
  }
  const orders = await prisma.order.findMany({ where, orderBy: { createdAt: 'desc' } });
  res.json({ ok: true, data: orders.map(serializeOrder) });
});

router.get('/orders/:id', requireAuth, async (req, res) => {
  const order = await prisma.order.findUnique({ where: { id: req.params.id } });
  if (!order) return res.status(404).json({ ok: false, error: 'Order not found' });
  res.json({ ok: true, data: serializeOrder(order) });
});

router.post('/orders', requireAuth, async (req, res) => {
  try {
    const o = req.body;
    const id = o.id || `ORD-${Date.now().toString().slice(-5)}`;
    const created = await prisma.order.create({
      data: {
        id,
        vertical: o.vertical || 'food',
        customerId: req.user.role === 'customer' ? req.user.id : o.customerId || null,
        customerName: o.customerName || 'Guest',
        customerPhone: o.customerPhone || req.user.phone || '',
        customerEmail: o.customerEmail || '',
        customer: o.customer || o.customerPhone || '',
        location: o.location || '',
        shopId: o.shopId,
        shopName: o.shopName || '',
        items: toJson(o.items || [], '[]'),
        subtotal: Number(o.subtotal || 0),
        discount: Number(o.discount || 0),
        gst: Number(o.gst || 0),
        deliveryFee: Number(o.deliveryFee || 0),
        platformFee: Number(o.platformFee ?? 0.5),
        total: Number(o.total || 0),
        savedAmount: Number(o.savedAmount || 0),
        paymentMethod: o.paymentMethod || 'Cash On Delivery (COD)',
        paymentStatus: o.paymentStatus || 'Unpaid',
        status: o.status || 'Pending',
        deliveryBoyId: o.deliveryBoyId || null,
        chatThreads: toJson(o.chatThreads || { customer: [], shop: [], boy: [] }, '{}'),
        adminMessages: toJson(o.adminMessages || [], '[]'),
      },
    });
    const serialized = serializeOrder(created);
    emitSync('order:created', serialized, ['admin', `shop:${created.shopId}`]);
    res.status(201).json({ ok: true, data: serialized });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

router.patch('/orders/:id/status', requirePermission('orders', 'edit_status'), async (req, res) => {
  const { status, paymentStatus } = req.body;
  const data = {};
  if (status) data.status = status;
  if (paymentStatus) data.paymentStatus = paymentStatus;
  const updated = await prisma.order.update({ where: { id: req.params.id }, data });
  const serialized = serializeOrder(updated);
  emitSync('order:updated', serialized, ['admin', `order:${updated.id}`, `shop:${updated.shopId}`]);
  res.json({ ok: true, data: serialized });
});

router.patch('/orders/:id/assign-rider', requirePermission('orders', 'assign_rider'), async (req, res) => {
  const { deliveryBoyId } = req.body;
  const updated = await prisma.order.update({
    where: { id: req.params.id },
    data: {
      deliveryBoyId: deliveryBoyId || null,
      status: deliveryBoyId ? 'Boy Accept' : undefined,
    },
  });
  const serialized = serializeOrder(updated);
  emitSync('order:updated', serialized, ['admin', `order:${updated.id}`, ...(deliveryBoyId ? [`rider:${deliveryBoyId}`] : [])]);
  res.json({ ok: true, data: serialized });
});

router.patch('/orders/:id/cod-settle', requirePermission('cod', 'receive_cod'), async (req, res) => {
  const updated = await prisma.order.update({
    where: { id: req.params.id },
    data: {
      paymentStatus: 'Received',
      codReceivedDate: new Date().toISOString().slice(0, 10),
      codReceivedBy: req.user?.name || 'Admin',
    },
  });
  const serialized = serializeOrder(updated);
  emitSync('order:updated', serialized, ['admin']);
  res.json({ ok: true, data: serialized });
});

router.post('/orders/:id/chat', requireAuth, async (req, res) => {
  const { thread = 'customer', sender, text } = req.body;
  if (!text) return res.status(400).json({ ok: false, error: 'Message text required' });

  const order = await prisma.order.findUnique({ where: { id: req.params.id } });
  if (!order) return res.status(404).json({ ok: false, error: 'Order not found' });

  const threads = parseJson(order.chatThreads, { customer: [], shop: [], boy: [] });
  if (!Array.isArray(threads[thread])) threads[thread] = [];
  const msg = {
    id: `msg-${Date.now()}`,
    sender: sender || req.user?.name || req.user?.role || 'User',
    text,
    timestamp: new Date().toISOString(),
  };
  threads[thread].push(msg);

  const updated = await prisma.order.update({
    where: { id: order.id },
    data: { chatThreads: toJson(threads) },
  });

  const serialized = serializeOrder(updated);
  emitSync('order:chat', { orderId: order.id, thread, message: msg }, ['admin', `order:${order.id}`]);
  res.json({ ok: true, data: serialized });
});

export default router;
