import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { DEFAULT_CATEGORIES } from '../../src/shared/data/categories.js';
import {
  DEFAULT_BANNERS,
  DEFAULT_COUPONS,
  DEFAULT_DELIVERY_BOYS,
  DEFAULT_FOOD_CATEGORIES,
  DEFAULT_SHOPS,
  DEFAULT_TERMS,
  DEFAULT_ZONES,
  SAMPLE_FOOD_ITEMS,
  SAMPLE_INITIAL_ORDERS,
} from '../../src/shared/data/initialData.js';

const prisma = new PrismaClient();

const DEFAULT_APP_FEATURES = {
  superZuEnabled: true,
  superZuName: 'Super Zu AI',
  superZuGreeting:
    'Hi! I am Super Zu, your smart delivery & savings chatbot. Ask me for Biryani, €2 Deals, open shops, coupons, or order tracking!',
  heroBannerEnabled: true,
  portionsEnabled: true,
  twoEuroDealsEnabled: true,
  walletCashbackEnabled: true,
  walletCashbackMinOrder: 299,
  walletCashbackPercent: 8,
  walletCashbackMaxReward: 0,
  walletScratchExpiryDays: 7,
  walletTopupBonusEnabled: true,
  walletTopupBonusPercent: 5,
};

const ALL_PERMISSIONS = [
  'dashboard',
  'cod',
  'unassigned',
  'orders',
  'push',
  'delivery',
  'restaurants',
  'zones',
  'food',
  'banners',
  'categories',
  'employees',
  'customers',
  'terms',
];

async function main() {
  console.log('🌱 Seeding Zu Online database...');

  for (let i = 0; i < DEFAULT_CATEGORIES.length; i++) {
    const c = DEFAULT_CATEGORIES[i];
    await prisma.category.upsert({
      where: { id: c.id },
      update: { ...c, sortOrder: i },
      create: { ...c, sortOrder: i },
    });
  }

  for (let i = 0; i < DEFAULT_FOOD_CATEGORIES.length; i++) {
    const fc = DEFAULT_FOOD_CATEGORIES[i];
    await prisma.foodCategory.upsert({
      where: { id: fc.id },
      update: {
        name: fc.name,
        image: fc.image || '',
        subCategories: JSON.stringify(fc.subCategories || []),
        sortOrder: i,
      },
      create: {
        id: fc.id,
        name: fc.name,
        image: fc.image || '',
        subCategories: JSON.stringify(fc.subCategories || []),
        sortOrder: i,
      },
    });
  }

  for (const b of DEFAULT_BANNERS) {
    await prisma.banner.upsert({
      where: { id: b.id },
      update: b,
      create: b,
    });
  }

  for (const z of DEFAULT_ZONES) {
    await prisma.zone.upsert({
      where: { id: z.id },
      update: z,
      create: z,
    });
  }

  for (const s of DEFAULT_SHOPS) {
    await prisma.shop.upsert({
      where: { id: s.id },
      update: s,
      create: s,
    });
  }

  for (const f of SAMPLE_FOOD_ITEMS) {
    await prisma.foodItem.upsert({
      where: { id: f.id },
      update: {
        ...f,
        variants: JSON.stringify(f.variants || []),
        addonGroups: JSON.stringify(f.addonGroups || []),
      },
      create: {
        ...f,
        variants: JSON.stringify(f.variants || []),
        addonGroups: JSON.stringify(f.addonGroups || []),
      },
    });
  }

  for (const db of DEFAULT_DELIVERY_BOYS) {
    await prisma.deliveryBoy.upsert({
      where: { id: db.id },
      update: db,
      create: db,
    });
  }

  for (const t of DEFAULT_TERMS) {
    await prisma.term.upsert({
      where: { id: t.id },
      update: {
        categoryId: t.categoryId,
        categoryName: t.categoryName,
        title: t.title,
        content: t.content,
      },
      create: {
        id: t.id,
        categoryId: t.categoryId,
        categoryName: t.categoryName,
        title: t.title,
        content: t.content,
      },
    });
  }

  for (const o of SAMPLE_INITIAL_ORDERS) {
    await prisma.order.upsert({
      where: { id: o.id },
      update: {
        vertical: o.vertical || 'food',
        customerName: o.customerName,
        customerPhone: o.customerPhone,
        customerEmail: o.customerEmail || '',
        customer: o.customer || o.customerPhone,
        location: o.location,
        shopId: o.shopId,
        shopName: o.shopName,
        items: JSON.stringify(o.items || []),
        subtotal: o.subtotal,
        discount: o.discount || 0,
        gst: o.gst || 0,
        deliveryFee: o.deliveryFee || 0,
        platformFee: o.platformFee ?? 0.5,
        total: o.total,
        savedAmount: o.savedAmount || 0,
        paymentMethod: o.paymentMethod,
        paymentStatus: o.paymentStatus,
        codReceivedDate: o.codReceivedDate || null,
        codReceivedBy: o.codReceivedBy || null,
        status: o.status,
        deliveryBoyId: o.deliveryBoyId || null,
        chatThreads: JSON.stringify(o.chatThreads || { customer: [], shop: [], boy: [] }),
        adminMessages: JSON.stringify(o.adminMessages || []),
      },
      create: {
        id: o.id,
        vertical: o.vertical || 'food',
        customerName: o.customerName,
        customerPhone: o.customerPhone,
        customerEmail: o.customerEmail || '',
        customer: o.customer || o.customerPhone,
        location: o.location,
        shopId: o.shopId,
        shopName: o.shopName,
        items: JSON.stringify(o.items || []),
        subtotal: o.subtotal,
        discount: o.discount || 0,
        gst: o.gst || 0,
        deliveryFee: o.deliveryFee || 0,
        platformFee: o.platformFee ?? 0.5,
        total: o.total,
        savedAmount: o.savedAmount || 0,
        paymentMethod: o.paymentMethod,
        paymentStatus: o.paymentStatus,
        codReceivedDate: o.codReceivedDate || null,
        codReceivedBy: o.codReceivedBy || null,
        status: o.status,
        deliveryBoyId: o.deliveryBoyId || null,
        chatThreads: JSON.stringify(o.chatThreads || { customer: [], shop: [], boy: [] }),
        adminMessages: JSON.stringify(o.adminMessages || []),
      },
    });
  }

  const superAdminId = String(process.env.SUPERADMIN_ID || 'ADMIN01').trim();
  const superAdminEmail = String(process.env.SUPERADMIN_EMAIL || 'admin@zuonline.example').trim();
  const superAdminPass = String(process.env.SUPERADMIN_PASSWORD || '').trim();
  const demoStaffPass = String(process.env.DEMO_STAFF_PASSWORD || '').trim();

  if (process.env.NODE_ENV === 'production' && (!superAdminPass || !demoStaffPass)) {
    throw new Error(
      'SECURITY ERROR: SUPERADMIN_PASSWORD and DEMO_STAFF_PASSWORD must be set in .env before running seed in production.'
    );
  }

  const effectiveAdminPass = superAdminPass || 'dev-change-me-admin';
  const effectiveStaffPass = demoStaffPass || 'dev-change-me-staff';
  if (!superAdminPass || !demoStaffPass) {
    console.warn(
      '[seed] SUPERADMIN_PASSWORD or DEMO_STAFF_PASSWORD not set in .env — using non-production fallback passwords for local seed only.'
    );
  }

  const adminHash = await bcrypt.hash(effectiveAdminPass, 10);
  const staffHash = await bcrypt.hash(effectiveStaffPass, 10);

  await prisma.employee.upsert({
    where: { id: superAdminId },
    update: {},
    create: {
      id: superAdminId,
      companyId: 'ZU-ADMIN-01',
      slug: 'founder-super-admin',
      email: superAdminEmail,
      name: 'Founder (Super Admin)',
      roleTitle: 'Founder & Super Admin',
      phone: '+356 0000 0001',
      currentAddress: 'Mellieha, Malta / Demo HQ',
      passwordHash: adminHash,
      permissions: JSON.stringify(ALL_PERMISSIONS),
      subPermissions: JSON.stringify({}),
      assignedShopIds: JSON.stringify([]),
      isSuperAdmin: true,
    },
  });

  await prisma.employee.upsert({
    where: { id: 'EMP101' },
    update: {},
    create: {
      id: 'EMP101',
      companyId: 'ZU-EMP-101',
      slug: 'marketing-food-staff-orders-banners-ops',
      email: 'staff@zuonline.example',
      name: 'Marketing & Food Staff',
      roleTitle: 'Orders & Banners Ops',
      phone: '+356 9900 1101',
      currentAddress: 'Sliema Office, Malta',
      aadhaarNumber: 'DEMO-KYC-0101',
      passwordHash: staffHash,
      shiftTiming: '09:00 AM - 06:00 PM',
      baseSalary: 950,
      currentSalary: 950,
      bankDetails: JSON.stringify({
        accountHolder: 'Demo Staff Account',
        bankName: 'Demo Bank Malta',
        accountNumber: 'MT00DEMO0000000000000101',
        ibanOrIfsc: 'DEMOMTMT',
      }),
      permissions: JSON.stringify(['orders', 'food', 'banners', 'delivery']),
      subPermissions: JSON.stringify({
        orders: ['view_orders', 'edit_status', 'chat_call'],
        food: ['view_menu', 'manage_banners'],
        delivery: ['details_only'],
      }),
      assignedShopIds: JSON.stringify(['shop-1']),
      isSuperAdmin: false,
    },
  });

  await prisma.appSetting.upsert({
    where: { key: 'app_features' },
    update: { value: JSON.stringify(DEFAULT_APP_FEATURES) },
    create: { key: 'app_features', value: JSON.stringify(DEFAULT_APP_FEATURES) },
  });

  await prisma.appSetting.upsert({
    where: { key: 'coupons' },
    update: { value: JSON.stringify(DEFAULT_COUPONS) },
    create: { key: 'coupons', value: JSON.stringify(DEFAULT_COUPONS) },
  });

  console.log('✅ Zu Online database seeded successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
