import { Router } from 'express';
import { readStoreKey, withStoreLock, writeStoreKey } from '../lib/mongoBridge.js';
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

function round2(n) {
  return Math.round((Number(n || 0) + Number.EPSILON) * 100) / 100;
}

function sanitizeMoney(n) {
  const num = Number(n);
  if (!Number.isFinite(num) || num < 0) return 0;
  return round2(num);
}

router.post('/orders', requireAuth, async (req, res) => {
  try {
    const result = await withStoreLock('orders', async () => {
      const o = req.body || {};
      const existing = await readStoreKey('zu_online_orders', []);
      if (o.id) {
        const duplicate = existing.find((x) => x.id === o.id);
        if (duplicate) {
          return { status: 200, data: duplicate, created: false };
        }
      }

      const orderId = o.id || `ORD-${Date.now().toString().slice(-6)}`;
      const subtotal = sanitizeMoney(o.subtotal);
      const gst = sanitizeMoney(o.gst);
      const deliveryFee = sanitizeMoney(o.deliveryFee);
      const platformFee = sanitizeMoney(o.platformFee ?? 0.5);
      const tip = sanitizeMoney(o.tip);
      const discount = round2(Math.min(sanitizeMoney(o.discount), subtotal + deliveryFee));
      const requestedWallet = sanitizeMoney(o.walletUsed);
      const requestedTotal = sanitizeMoney(o.total);
      const savedAmount = sanitizeMoney(o.savedAmount);

      let safeWalletUsed = requestedWallet;
      let safeTotal = requestedTotal;

      if (requestedWallet > 0) {
        const customers = await readStoreKey('zu_online_customers', []);
        const idx = customers.findIndex(
          (c) =>
            c.id === req.user.id ||
            c.id === o.customerId ||
            (req.user.phone && c.phone === req.user.phone) ||
            (o.customerPhone && c.phone === o.customerPhone) ||
            (req.user.email && c.email && c.email.toLowerCase() === req.user.email.toLowerCase()) ||
            (o.customer && c.contact === o.customer)
        );
        if (idx !== -1) {
          const cust = customers[idx];
          const currentBal = sanitizeMoney(cust.walletBalance);
          safeWalletUsed = round2(Math.min(requestedWallet, currentBal));
          const shortfall = round2(Math.max(0, requestedWallet - safeWalletUsed));
          safeTotal = round2(requestedTotal + shortfall);
          if (safeWalletUsed > 0) {
            const newBal = round2(Math.max(0, currentBal - safeWalletUsed));
            const history = Array.isArray(cust.walletHistory) ? cust.walletHistory : [];
            customers[idx] = {
              ...cust,
              walletBalance: newBal,
              walletHistory: [
                {
                  id: `w-ord-${Date.now()}`,
                  title: `Order ${orderId} payment`,
                  amount: safeWalletUsed,
                  type: 'debit',
                  date: new Date().toISOString(),
                },
                ...history,
              ],
            };
            await writeStoreKey('zu_online_customers', customers);
          }
        }
      }

      const created = {
        id: orderId,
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
        subtotal,
        couponCode: o.couponCode || '',
        discount,
        gst,
        deliveryFee,
        platformFee,
        tip,
        walletUsed: safeWalletUsed,
        restaurantNote: o.restaurantNote || '',
        deliveryNote: o.deliveryNote || '',
        orderType: o.orderType || 'delivery',
        scheduledFor: o.scheduledFor || '',
        needCutlery: Boolean(o.needCutlery),
        total: safeTotal,
        savedAmount,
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
      return { status: 201, data: created, created: true };
    });

    if (result.created) {
      emitSync('order:created', result.data, ['admin', `shop:${result.data.shopId}`]);
    }
    res.status(result.status).json({ ok: true, data: result.data });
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

// Customer-safe cancel-only endpoint (cannot delete orders or set any status other than Cancelled)
router.post('/orders/:id/cancel', requireAuth, async (req, res) => {
  try {
    const result = await withStoreLock('orders', async () => {
      const existing = await readStoreKey('zu_online_orders', []);
      const order = existing.find((o) => o.id === req.params.id);
      if (!order) return { status: 404, body: { ok: false, error: 'Order not found' } };

      if (req.user.role === 'customer') {
        const ownsOrder =
          order.customerId === req.user.id ||
          (req.user.phone && order.customerPhone === req.user.phone) ||
          (req.user.email && order.customerEmail === req.user.email) ||
          order.customer === req.user.id;
        if (!ownsOrder) {
          return {
            status: 403,
            body: { ok: false, error: 'You can only cancel your own orders.' },
          };
        }
      }

      if (order.status === 'Delivered') {
        return {
          status: 400,
          body: { ok: false, error: 'Delivered orders cannot be cancelled.' },
        };
      }
      if (order.status === 'Cancelled' || order.status === 'Rejected') {
        return { status: 200, body: { ok: true, data: order }, changed: false };
      }

      const nowIso = new Date().toISOString();
      let walletRefunded = Boolean(order.walletRefunded);
      const refundAmt = sanitizeMoney(order.walletUsed);

      if (refundAmt > 0 && !walletRefunded) {
        const customers = await readStoreKey('zu_online_customers', []);
        const idx = customers.findIndex(
          (c) =>
            c.id === order.customerId ||
            c.id === req.user.id ||
            (order.customerPhone && c.phone === order.customerPhone) ||
            (req.user.phone && c.phone === req.user.phone) ||
            (order.customer && c.contact === order.customer)
        );
        if (idx !== -1) {
          const cust = customers[idx];
          const nextBal = round2(sanitizeMoney(cust.walletBalance) + refundAmt);
          const history = Array.isArray(cust.walletHistory) ? cust.walletHistory : [];
          customers[idx] = {
            ...cust,
            walletBalance: nextBal,
            walletHistory: [
              {
                id: `w-ref-${Date.now()}`,
                title: `Refund for cancelled order ${order.id}`,
                amount: refundAmt,
                type: 'credit',
                date: nowIso,
              },
              ...history,
            ],
          };
          await writeStoreKey('zu_online_customers', customers);
          walletRefunded = true;
        }
      }

      const cancelMsg = {
        id: `STAT-${Date.now()}`,
        text: `❌ Order ${order.id} was cancelled by customer.`,
        sentAt: nowIso,
      };

      let target = null;
      const updated = existing.map((o) => {
        if (o.id !== order.id) return o;
        target = {
          ...o,
          status: 'Cancelled',
          cancelledBy: req.user.role || 'customer',
          cancelledAt: nowIso,
          statusUpdatedAt: nowIso,
          walletRefunded,
          adminMessages: [cancelMsg, ...(Array.isArray(o.adminMessages) ? o.adminMessages : [])],
        };
        return target;
      });

      await writeStoreKey('zu_online_orders', updated);
      return { status: 200, body: { ok: true, data: target }, changed: true, target };
    });

    if (result.changed && result.target) {
      emitSync('order:updated', result.target, [
        'admin',
        `order:${result.target.id}`,
        `shop:${result.target.shopId}`,
      ]);
    }
    return res.status(result.status).json(result.body);
  } catch (err) {
    return res.status(400).json({ ok: false, error: err.message });
  }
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
