import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { parseJson, serializeCustomer, serializeEmployee } from '../utils/json.js';

const router = Router();

// In-memory OTP store for dev/demo (replace with SMS gateway like Twilio in production)
const otpStore = new Map();

router.post('/send-otp', async (req, res) => {
  try {
    const phone = String(req.body?.phone || '').trim();
    if (!phone) {
      return res.status(400).json({ ok: false, error: 'Phone number is required' });
    }
    const otp = '1234'; // Fixed demo OTP; in production generate random 4/6-digit & send via SMS
    otpStore.set(phone, { otp, expiresAt: Date.now() + 5 * 60 * 1000 });
    return res.json({ ok: true, message: 'OTP sent', demoOtp: otp });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

router.post('/verify-otp', async (req, res) => {
  try {
    const phone = String(req.body?.phone || '').trim();
    const otp = String(req.body?.otp || '').trim();
    const name = String(req.body?.name || '').trim();

    if (!phone || !otp) {
      return res.status(400).json({ ok: false, error: 'Phone and OTP are required' });
    }

    const record = otpStore.get(phone);
    const isValidDemo = otp === '1234' || (record && record.otp === otp && record.expiresAt > Date.now());
    if (!isValidDemo) {
      return res.status(401).json({ ok: false, error: 'Invalid or expired OTP' });
    }
    otpStore.delete(phone);

    let customer = await prisma.customer.findUnique({ where: { phone } });
    if (!customer) {
      customer = await prisma.customer.create({
        data: {
          phone,
          name: name || 'Zu Customer',
        },
      });
    } else if (name && customer.name === 'Guest User') {
      customer = await prisma.customer.update({
        where: { id: customer.id },
        data: { name },
      });
    }

    const token = signToken({
      id: customer.id,
      phone: customer.phone,
      role: 'customer',
    });

    return res.json({ ok: true, token, user: serializeCustomer(customer) });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

router.get('/me', requireAuth, async (req, res) => {
  try {
    if (req.user.role === 'customer') {
      const customer = await prisma.customer.findUnique({ where: { id: req.user.id } });
      if (!customer) return res.status(404).json({ ok: false, error: 'Customer not found' });
      return res.json({ ok: true, user: serializeCustomer(customer) });
    }
    if (req.user.role === 'staff') {
      const emp = await prisma.employee.findUnique({ where: { id: req.user.id } });
      if (!emp) return res.status(404).json({ ok: false, error: 'Employee not found' });
      return res.json({ ok: true, user: serializeEmployee(emp) });
    }
    return res.json({ ok: true, user: req.user });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

router.post('/staff/login', async (req, res) => {
  try {
    const identifier = String(req.body?.identifier || req.body?.email || '').trim();
    const password = String(req.body?.password || '');

    if (!identifier || !password) {
      return res.status(400).json({ ok: false, error: 'Identifier and password are required' });
    }

    const emp = await prisma.employee.findFirst({
      where: {
        OR: [{ email: identifier }, { id: identifier }, { companyId: identifier }, { slug: identifier }],
      },
    });

    if (!emp) {
      return res.status(401).json({ ok: false, error: 'Invalid staff credentials' });
    }

    const matches = await bcrypt.compare(password, emp.passwordHash);
    if (!matches) {
      return res.status(401).json({ ok: false, error: 'Invalid staff credentials' });
    }

    const permissions = parseJson(emp.permissions, []);
    const subPermissions = parseJson(emp.subPermissions, {});
    const assignedShopIds = parseJson(emp.assignedShopIds, []);

    const token = signToken({
      id: emp.id,
      companyId: emp.companyId,
      name: emp.name,
      role: 'staff',
      isSuperAdmin: emp.isSuperAdmin,
      permissions,
      subPermissions,
      assignedShopIds,
    });

    return res.json({ ok: true, token, employee: serializeEmployee(emp) });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

router.post('/partner/login', async (req, res) => {
  try {
    const partnerLoginId = String(req.body?.partnerLoginId || '').trim();
    const partnerPassword = String(req.body?.partnerPassword || '');

    const shop = await prisma.shop.findFirst({
      where: { partnerLoginId, partnerPassword },
    });

    if (!shop) {
      return res.status(401).json({ ok: false, error: 'Invalid partner credentials' });
    }

    const token = signToken({
      id: shop.id,
      shopId: shop.id,
      name: shop.name,
      role: 'partner',
    });

    return res.json({ ok: true, token, shop });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

export default router;
