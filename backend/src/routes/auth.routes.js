import { Router } from 'express';
import {
  readStoreKey,
  unsealField,
  verifyAccountPassword,
  writeStoreKey,
} from '../lib/mongoBridge.js';
import { requireAuth, signToken } from '../middleware/auth.js';

const router = Router();
const otpStore = new Map();

function getSecondsUntilMidnight(now = new Date()) {
  const next = new Date(now);
  next.setHours(24, 0, 0, 0);
  const diffSec = Math.floor((next.getTime() - now.getTime()) / 1000);
  return Math.min(Math.max(diffSec, 60), 86400);
}

function sanitizeCustomer(c) {
  if (!c) return null;
  const { password, ...rest } = c;
  return rest;
}

router.post('/send-otp', async (req, res) => {
  try {
    const phone = String(req.body?.phone || req.body?.contact || '').trim();
    if (!phone) {
      return res.status(400).json({ ok: false, error: 'Phone number or email is required' });
    }
    const otp = '1234';
    otpStore.set(phone.toLowerCase(), { otp, expiresAt: Date.now() + 5 * 60 * 1000 });
    return res.json({ ok: true, message: 'OTP sent', demoOtp: otp });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

router.post('/verify-otp', async (req, res) => {
  try {
    const contact = String(req.body?.phone || req.body?.contact || '').trim();
    const otp = String(req.body?.otp || '').trim();
    const name = String(req.body?.name || '').trim();

    if (!contact || !otp) {
      return res.status(400).json({ ok: false, error: 'Contact and OTP are required' });
    }

    const record = otpStore.get(contact.toLowerCase());
    const isValidDemo =
      otp === '1234' || (record && record.otp === otp && record.expiresAt > Date.now());
    if (!isValidDemo) {
      return res.status(401).json({ ok: false, error: 'Invalid or expired OTP' });
    }
    otpStore.delete(contact.toLowerCase());

    const customers = await readStoreKey('zu_online_customers', []);
    const isEmail = contact.includes('@');
    let customer = customers.find(
      (c) =>
        (c.contact && c.contact.toLowerCase() === contact.toLowerCase()) ||
        (c.phone && c.phone === contact) ||
        (c.email && c.email.toLowerCase() === contact.toLowerCase())
    );

    if (!customer) {
      customer = {
        id: `cust-${Date.now()}`,
        contact,
        name: name || (isEmail ? contact.split('@')[0] : 'Zu Customer'),
        method: isEmail ? 'email' : 'phone',
        phone: !isEmail ? contact : '',
        email: isEmail ? contact.toLowerCase() : '',
        walletBalance: 25.0,
        walletHistory: [
          {
            id: 'w-init',
            title: 'Welcome Bonus Credit',
            amount: 25.0,
            type: 'credit',
            date: new Date().toISOString(),
          },
        ],
        createdAt: new Date().toISOString(),
      };
      await writeStoreKey('zu_online_customers', [customer, ...customers]);
    } else if (name && (!customer.name || customer.name === 'Guest User')) {
      customer = { ...customer, name };
      const updated = customers.map((c) => (c.contact === customer.contact ? customer : c));
      await writeStoreKey('zu_online_customers', updated);
    }

    const token = signToken({
      id: customer.id || customer.contact,
      phone: customer.phone || customer.contact,
      email: customer.email || '',
      role: 'customer',
    });

    return res.json({ ok: true, token, user: sanitizeCustomer(customer) });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// Password Signin / Signup matching Website OtpAuth.jsx & MongoDB auth_credentials
router.post('/login', async (req, res) => {
  try {
    const identifier = String(req.body?.identifier || req.body?.contact || req.body?.email || '').trim();
    const password = String(req.body?.password || '');
    if (!identifier || !password) {
      return res.status(400).json({ ok: false, error: 'Email/Phone and password are required' });
    }

    const authCheck = await verifyAccountPassword(identifier, password, 'customer');
    let customers = await readStoreKey('zu_online_customers', []);
    let customer = customers.find(
      (c) =>
        (c.contact && c.contact.toLowerCase() === identifier.toLowerCase()) ||
        (c.phone && c.phone === identifier) ||
        (c.email && c.email.toLowerCase() === identifier.toLowerCase())
    );

    const isTempTestCred =
      (identifier.toLowerCase() === 'test@zuonline.com' || identifier === '9999999999') &&
      password === 'test1234';

    if (!customer && isTempTestCred) {
      customer = {
        id: 'cust-test-demo',
        contact: 'test@zuonline.com',
        name: 'Test Customer',
        method: 'email',
        phone: '9999999999',
        email: 'test@zuonline.com',
        password,
        walletBalance: 25.0,
        walletHistory: [
          {
            id: 'w-init',
            title: 'Welcome Bonus Credit',
            amount: 25.0,
            type: 'credit',
            date: new Date().toISOString(),
          },
        ],
        createdAt: new Date().toISOString(),
      };
      customers = [customer, ...customers];
      await writeStoreKey('zu_online_customers', customers);
    }

    const passwordMatches =
      isTempTestCred ||
      authCheck?.verified ||
      (customer && customer.password && unsealField(customer.password) === password);

    if (!customer || !passwordMatches) {
      return res.status(401).json({ ok: false, error: 'Invalid credentials or password.' });
    }

    const token = signToken({
      id: customer.id || customer.contact,
      phone: customer.phone || customer.contact,
      email: customer.email || '',
      role: 'customer',
    });

    return res.json({ ok: true, token, user: sanitizeCustomer(customer) });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

router.post('/signup', async (req, res) => {
  try {
    const contact = String(req.body?.contact || req.body?.email || req.body?.phone || '').trim();
    const name = String(req.body?.name || '').trim();
    const password = String(req.body?.password || '');

    if (!contact || !name) {
      return res.status(400).json({ ok: false, error: 'Name and phone/email are required' });
    }

    const customers = await readStoreKey('zu_online_customers', []);
    const exists = customers.find(
      (c) =>
        (c.contact && c.contact.toLowerCase() === contact.toLowerCase()) ||
        (c.email && c.email.toLowerCase() === contact.toLowerCase())
    );
    if (exists) {
      return res.status(409).json({ ok: false, error: 'Account already exists. Please log in.' });
    }

    const isEmail = contact.includes('@');
    const customer = {
      id: `cust-${Date.now()}`,
      contact,
      name,
      method: isEmail ? 'email' : 'phone',
      phone: !isEmail ? contact : req.body?.phone || '',
      email: isEmail ? contact.toLowerCase() : req.body?.email || '',
      password,
      walletBalance: 25.0,
      walletHistory: [
        {
          id: 'w-init',
          title: 'Welcome Bonus Credit',
          amount: 25.0,
          type: 'credit',
          date: new Date().toISOString(),
        },
      ],
      createdAt: new Date().toISOString(),
    };

    await writeStoreKey('zu_online_customers', [customer, ...customers]);

    const token = signToken({
      id: customer.id,
      phone: customer.phone || customer.contact,
      email: customer.email || '',
      role: 'customer',
    });

    return res.status(201).json({ ok: true, token, user: sanitizeCustomer(customer) });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

router.get('/me', requireAuth, async (req, res) => {
  try {
    if (req.user.role === 'customer') {
      const customers = await readStoreKey('zu_online_customers', []);
      const customer = customers.find(
        (c) => c.id === req.user.id || c.contact === req.user.id || c.phone === req.user.phone
      );
      if (!customer) return res.status(404).json({ ok: false, error: 'Customer not found' });
      return res.json({ ok: true, user: sanitizeCustomer(customer) });
    }
    if (req.user.role === 'staff') {
      const employees = await readStoreKey('zu_online_employees', []);
      const emp = employees.find((e) => e.id === req.user.id);
      if (!emp) return res.status(404).json({ ok: false, error: 'Employee not found' });
      const { password, ...safe } = emp;
      return res.json({ ok: true, user: safe });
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

    const employees = await readStoreKey('zu_online_employees', []);
    const emp = employees.find(
      (e) =>
        e.id.toUpperCase() === identifier.toUpperCase() ||
        (e.companyId || '').toUpperCase() === identifier.toUpperCase() ||
        (e.email && e.email.toLowerCase() === identifier.toLowerCase()) ||
        e.slug === identifier
    );

    const authCheck = await verifyAccountPassword(identifier, password, 'staff');
    const plainPass = emp ? unsealField(emp.password) : '';

    if (!emp || (!authCheck?.verified && plainPass !== password)) {
      return res.status(401).json({ ok: false, error: 'Invalid staff credentials' });
    }

    const expiresInSeconds = getSecondsUntilMidnight();
    const token = signToken(
      {
        id: emp.id,
        companyId: emp.companyId || emp.id,
        name: emp.name,
        role: 'staff',
        isSuperAdmin: Boolean(emp.isSuperAdmin),
        permissions: emp.permissions || [],
        subPermissions: emp.subPermissions || {},
        assignedShopIds: emp.assignedShopIds || [],
      },
      expiresInSeconds
    );

    const { password: _pw, ...safeEmp } = emp;
    return res.json({ ok: true, token, employee: safeEmp });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

router.post('/partner/login', async (req, res) => {
  try {
    const partnerLoginId = String(req.body?.partnerLoginId || req.body?.identifier || '').trim();
    const partnerPassword = String(req.body?.partnerPassword || req.body?.password || '');

    const shops = await readStoreKey('zu_online_shops', []);
    const shop = shops.find(
      (s) =>
        (s.partnerLoginId && s.partnerLoginId.toUpperCase() === partnerLoginId.toUpperCase()) ||
        (s.email && s.email.toLowerCase() === partnerLoginId.toLowerCase())
    );

    const authCheck = await verifyAccountPassword(partnerLoginId, partnerPassword, 'vendor');
    const plainPass = shop ? unsealField(shop.partnerPassword) : '';

    if (!shop || (!authCheck?.verified && plainPass !== partnerPassword)) {
      return res.status(401).json({ ok: false, error: 'Invalid partner credentials' });
    }

    const expiresInSeconds = getSecondsUntilMidnight();
    const token = signToken(
      {
        id: shop.id,
        shopId: shop.id,
        name: shop.name,
        role: 'partner',
      },
      expiresInSeconds
    );

    const { partnerPassword: _pp, ...safeShop } = shop;
    return res.json({ ok: true, token, shop: safeShop });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

export default router;
