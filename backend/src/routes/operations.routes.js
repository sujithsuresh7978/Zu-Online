import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requirePermission, requireStaff } from '../middleware/auth.js';
import { emitSync } from '../realtime/socket.js';
import { serializeCustomer, serializeEmployee, toJson } from '../utils/json.js';

const router = Router();

// --- Delivery Boys ---
router.get('/delivery-boys', requireStaff, async (_req, res) => {
  const boys = await prisma.deliveryBoy.findMany();
  res.json({ ok: true, data: boys });
});

router.post('/delivery-boys', requirePermission('delivery', 'add_rider'), async (req, res) => {
  const b = req.body;
  const id = b.id || `DB-${Date.now().toString().slice(-3)}`;
  const saved = await prisma.deliveryBoy.upsert({
    where: { id },
    update: { ...b, id },
    create: { ...b, id },
  });
  emitSync('sync:deliveryBoys', saved, ['admin']);
  res.json({ ok: true, data: saved });
});

// --- Employees (RBAC) ---
router.get('/employees', requirePermission('employees'), async (_req, res) => {
  const rows = await prisma.employee.findMany();
  res.json({ ok: true, data: rows.map(serializeEmployee) });
});

router.post('/employees', requirePermission('employees'), async (req, res) => {
  const e = req.body;
  const id = e.id || `EMP-${Date.now().toString().slice(-4)}`;
  const passwordHash = e.password ? await bcrypt.hash(e.password, 10) : await bcrypt.hash('staff123', 10);

  const data = {
    id,
    companyId: e.companyId || `ZU-EMP-${Date.now().toString().slice(-3)}`,
    slug: e.slug || id.toLowerCase(),
    email: e.email,
    name: e.name,
    roleTitle: e.roleTitle || 'Staff',
    phone: e.phone || '',
    currentAddress: e.currentAddress || '',
    aadhaarNumber: e.aadhaarNumber || '',
    shiftTiming: e.shiftTiming || '09:00 AM - 06:00 PM',
    baseSalary: Number(e.baseSalary || 0),
    currentSalary: Number(e.currentSalary || e.baseSalary || 0),
    incentives: toJson(e.incentives || [], '[]'),
    payoutLedger: toJson(e.payoutLedger || [], '[]'),
    incrementHistory: toJson(e.incrementHistory || [], '[]'),
    bankDetails: toJson(e.bankDetails || {}, '{}'),
    autoSalaryEnabled: Boolean(e.autoSalaryEnabled),
    autoSalaryDay: String(e.autoSalaryDay || '1'),
    permissions: toJson(e.permissions || [], '[]'),
    subPermissions: toJson(e.subPermissions || {}, '{}'),
    assignedShopIds: toJson(e.assignedShopIds || [], '[]'),
    isSuperAdmin: Boolean(e.isSuperAdmin),
  };

  const saved = await prisma.employee.upsert({
    where: { id },
    update: e.password ? { ...data, passwordHash } : data,
    create: { ...data, passwordHash },
  });
  res.json({ ok: true, data: serializeEmployee(saved) });
});

// --- Customers ---
router.get('/customers', requirePermission('customers', 'customer_directory'), async (_req, res) => {
  const rows = await prisma.customer.findMany({ orderBy: { createdAt: 'desc' } });
  res.json({ ok: true, data: rows.map(serializeCustomer) });
});

router.patch('/customers/:id/profile', requireAuth, async (req, res) => {
  const { name, email, savedAddresses } = req.body;
  const data = {};
  if (name !== undefined) data.name = name;
  if (email !== undefined) data.email = email;
  if (savedAddresses !== undefined) data.savedAddresses = toJson(savedAddresses, '[]');
  const updated = await prisma.customer.update({ where: { id: req.params.id }, data });
  res.json({ ok: true, data: serializeCustomer(updated) });
});

// --- Reviews ---
router.get('/reviews', async (req, res) => {
  const where = req.query.shopId ? { shopId: String(req.query.shopId) } : {};
  const reviews = await prisma.review.findMany({ where, orderBy: { createdAt: 'desc' } });
  res.json({ ok: true, data: reviews });
});

router.post('/reviews', requireAuth, async (req, res) => {
  const created = await prisma.review.create({
    data: {
      orderId: req.body.orderId || '',
      shopId: req.body.shopId || '',
      customer: req.body.customer || req.user.phone || 'Customer',
      rating: Number(req.body.rating || 5),
      comment: req.body.comment || '',
    },
  });
  res.status(201).json({ ok: true, data: created });
});

// --- Support Tickets ---
router.get('/support-tickets', requireAuth, async (_req, res) => {
  const tickets = await prisma.supportTicket.findMany({ orderBy: { createdAt: 'desc' } });
  res.json({ ok: true, data: tickets });
});

router.post('/support-tickets', requireAuth, async (req, res) => {
  const created = await prisma.supportTicket.create({
    data: {
      customer: req.body.customer || 'Customer',
      phone: req.body.phone || req.user.phone || '',
      subject: req.body.subject || 'Support Request',
      message: req.body.message || '',
    },
  });
  emitSync('sync:supportTickets', created, ['admin']);
  res.status(201).json({ ok: true, data: created });
});

// --- Push Notifications ---
router.get('/push-notifications', async (_req, res) => {
  const list = await prisma.pushNotification.findMany({ orderBy: { createdAt: 'desc' } });
  res.json({ ok: true, data: list });
});

router.post('/push-notifications', requirePermission('push', 'send_push'), async (req, res) => {
  const created = await prisma.pushNotification.create({
    data: {
      title: req.body.title || 'Zu Online Alert',
      body: req.body.body || '',
      target: req.body.target || 'all',
      sentBy: req.user?.name || 'Admin',
    },
  });
  emitSync('push:notification', created);
  res.status(201).json({ ok: true, data: created });
});

export default router;
