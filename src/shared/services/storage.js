import { DEFAULT_CATEGORIES } from '../data/categories';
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
} from '../data/initialData';
import {
  sanitizeStaffSessionForStorage,
  sealCustomerSecrets,
  sealEmployeeSecrets,
  sealRiderSecrets,
  sealShopSecrets,
  unsealCustomerSecrets,
  unsealEmployeeSecrets,
  unsealRiderSecrets,
  unsealShopSecrets,
} from './security';
import { API_BASE_URL, api, getAuthToken, getSocket, setAuthToken } from './api';

export const STORAGE_SCHEMA_VERSION = '2.4.0';

const KEYS = {
  SCHEMA_VERSION: 'zu_online_schema_version',
  USER: 'zu_online_user',
  LOCATION: 'zu_online_location',
  BANNERS: 'zu_online_banners',
  COUPONS: 'zu_online_coupons',
  CATEGORIES: 'zu_online_categories',
  FOOD_CATEGORIES: 'zu_online_food_categories',
  SHOPS: 'zu_online_shops',
  FOOD_ITEMS: 'zu_online_food_items',
  ORDERS: 'zu_online_orders',
  DELIVERY_BOYS: 'zu_online_delivery_boys',
  ZONES: 'zu_online_zones',
  EMPLOYEES: 'zu_online_employees',
  STAFF_SESSION: 'zu_online_staff_session',
  SUPPORT_TICKETS: 'zu_online_support_tickets',
  REVIEWS: 'zu_online_reviews',
  CUSTOMERS: 'zu_online_customers',
  EMP_WORK_LOGS: 'zu_online_emp_work_logs',
  TERMS: 'zu_online_terms',
  THEME: 'zu_online_theme',
  LANGUAGE: 'zu_online_language',
  PUSH_NOTIFICATIONS: 'zu_online_push_notifications',
  APP_FEATURES: 'zu_online_app_features',
};

export const DEFAULT_APP_FEATURES = {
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

export const AVAILABLE_PERMISSIONS = [
  {
    id: 'dashboard',
    label: 'Dashboard Overview',
    subPermissions: [{ id: 'view_kpis', label: 'View KPI Cards' }],
  },
  {
    id: 'cod',
    label: 'Cash On Delivery View',
    subPermissions: [
      { id: 'view_cod', label: 'View COD Table' },
      { id: 'receive_cod', label: 'Mark Cash Received' },
    ],
  },
  {
    id: 'unassigned',
    label: 'Unassigned Orders',
    subPermissions: [{ id: 'assign_unassigned', label: 'Assign Riders' }],
  },
  {
    id: 'orders',
    label: 'Orders Management',
    subPermissions: [
      { id: 'view_orders', label: 'View Order Details' },
      { id: 'edit_status', label: 'Change Order Status' },
      { id: 'assign_rider', label: 'Assign / Unassign Rider' },
      { id: 'chat_call', label: 'Direct Call & 3-Party Chat' },
      { id: 'replace_items', label: 'Edit / Replace Order Items' },
    ],
  },
  {
    id: 'push',
    label: 'Push Notification',
    subPermissions: [{ id: 'send_push', label: 'Send Push Alerts' }],
  },
  {
    id: 'delivery',
    label: 'Delivery Boys',
    subPermissions: [
      { id: 'details_only', label: 'Basic Details Only' },
      { id: 'working_time', label: 'View Working Time & Duty' },
      { id: 'sensitive_docs', label: 'View DL / ID Docs' },
      { id: 'add_rider', label: 'Add New Delivery Boy' },
    ],
  },
  {
    id: 'category',
    label: 'Category & Subcategories',
    subPermissions: [
      { id: 'create_category', label: 'Create Food Category & Time' },
      { id: 'add_subcategory', label: 'Add Subcategories' },
      { id: 'service_categories', label: 'Manage App Services' },
    ],
  },
  {
    id: 'restaurant',
    label: 'Vendor / Restaurant',
    subPermissions: [
      { id: 'view_vendors', label: 'View Assigned Vendors' },
      { id: 'add_vendor', label: 'Add New Vendor' },
      { id: 'toggle_open', label: 'Open / Close Shop' },
    ],
  },
  {
    id: 'store_config',
    label: 'Store Configuration',
    subPermissions: [
      { id: 'manage_store_config', label: 'Store Setup, Meta & Schedule' },
    ],
  },
  {
    id: 'food',
    label: 'Food Menu & Imports',
    subPermissions: [
      { id: 'view_menu', label: 'View Food List' },
      { id: 'add_food', label: 'Add / Edit / Approve / Import Food' },
    ],
  },
  {
    id: 'coupons',
    label: 'Coupons & Promo Codes',
    subPermissions: [
      { id: 'manage_coupons', label: 'Add / Edit / Toggle / Delete Coupons' },
    ],
  },
  {
    id: 'banners',
    label: 'Banners & Offers',
    subPermissions: [
      { id: 'manage_banners', label: 'Home & Category Page Banners' },
    ],
  },
  {
    id: 'reports',
    label: 'Reports (Expense, Disbursement, Transaction)',
    subPermissions: [
      { id: 'view_reports', label: 'View Expense, Disbursement & Transaction Reports' },
    ],
  },
  {
    id: 'features',
    label: 'App Features & Super Zu AI',
    subPermissions: [
      { id: 'manage_features', label: 'Toggle App Features & Banners' },
      { id: 'manage_chatbot', label: 'Configure Super Zu Chatbot' },
    ],
  },
  {
    id: 'zone',
    label: 'Zones & Radius',
    subPermissions: [
      { id: 'view_zones', label: 'View Zones' },
      { id: 'edit_zones', label: 'Add / Edit Zone Radius' },
    ],
  },
  {
    id: 'accounts',
    label: 'Settlements & Accounts',
    subPermissions: [{ id: 'view_accounts', label: 'View Financial Summary' }],
  },
  {
    id: 'employees',
    label: 'Employees & Working Time',
    subPermissions: [
      { id: 'view_employees', label: 'View Staff & Attendance' },
      { id: 'manage_employees', label: 'Create & Edit Staff Access' },
    ],
  },
  {
    id: 'customers',
    label: 'Customers, Support & Reviews',
    subPermissions: [
      { id: 'customer_directory', label: 'Customer Directory' },
      { id: 'wallet_refund', label: 'Add Wallet & Issue Refunds' },
      { id: 'support_tickets', label: 'Support Tickets' },
      { id: 'reviews', label: 'Customer Reviews' },
    ],
  },
  {
    id: 'terms',
    label: 'Terms & Conditions',
    subPermissions: [{ id: 'edit_terms', label: 'Add & Edit Terms' }],
  },
];

export function buildStaffSlug(name, position, fallbackId = 'staff') {
  const cleanPart = (val) =>
    String(val || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  const n = cleanPart(name);
  const p = cleanPart(position);
  const combined = [n, p].filter(Boolean).join('-');
  return combined || cleanPart(fallbackId) || 'staff';
}

export function getNextCompanyStaffId(employees = []) {
  let maxNum = 100;
  employees.forEach((emp) => {
    const m = String(emp.companyId || emp.id || '').match(/(\d+)/);
    if (m) {
      const val = Number(m[1]);
      if (Number.isFinite(val) && val > maxNum) maxNum = val;
    }
  });
  return `ZU-EMP-${maxNum + 1}`;
}

const IS_DEV = Boolean(import.meta.env?.DEV);
const DEMO_ADMIN_ID = import.meta.env?.VITE_DEMO_ADMIN_ID || 'ADMIN01';
const DEMO_ADMIN_EMAIL = import.meta.env?.VITE_DEMO_ADMIN_EMAIL || 'admin@zuonline.example';
const DEMO_ADMIN_PASS = IS_DEV ? import.meta.env?.VITE_DEMO_ADMIN_PASS || '' : '';
const DEMO_STAFF_PASS = IS_DEV ? import.meta.env?.VITE_DEMO_STAFF_PASS || '' : '';

export const DEFAULT_EMPLOYEES = [
  {
    id: DEMO_ADMIN_ID,
    companyId: 'ZU-ADMIN-01',
    slug: 'founder-super-admin',
    email: DEMO_ADMIN_EMAIL,
    name: 'Sujith (Super Admin)',
    roleTitle: 'Founder & Super Admin',
    phone: '+356 0000 0001',
    currentAddress: 'Mellieha, Malta / Demo HQ',
    aadhaarNumber: '',
    password: DEMO_ADMIN_PASS,
    baseSalary: 0,
    currentSalary: 0,
    permissions: AVAILABLE_PERMISSIONS.map((p) => p.id),
    subPermissions: {},
    assignedShopIds: [], // empty = all shops
    isSuperAdmin: true,
  },
  {
    id: 'EMP101',
    companyId: 'ZU-EMP-101',
    slug: 'marketing-food-staff-orders-banners-ops',
    email: 'staff@zuonline.example',
    name: 'Marketing & Food Staff',
    roleTitle: 'Orders & Banners Ops',
    phone: '+356 9900 1101',
    currentAddress: 'Sliema Office, Malta',
    aadhaarNumber: 'DEMO-KYC-0101',
    password: DEMO_STAFF_PASS,
    shiftTiming: '09:00 AM - 06:00 PM',
    baseSalary: 950,
    currentSalary: 950,
    incentives: [],
    payoutLedger: [],
    incrementHistory: [],
    bankDetails: {
      accountHolder: 'Demo Staff Account',
      bankName: 'Demo Bank Malta',
      accountNumber: 'MT00DEMO0000000000000101',
      ibanOrIfsc: 'DEMOMTMT',
    },
    autoSalaryEnabled: false,
    autoSalaryDay: '1',
    permissions: ['orders', 'food', 'banners', 'delivery'],
    subPermissions: {
      orders: ['view_orders', 'edit_status', 'chat_call'],
      food: ['view_menu', 'manage_banners'],
      delivery: ['details_only'],
    },
    assignedShopIds: ['shop-1'], // Only sees Spice Hub Kitchen!
    isSuperAdmin: false,
  },
];

const SHARED_SYNC_KEYS = [
  KEYS.BANNERS,
  KEYS.COUPONS,
  KEYS.CATEGORIES,
  KEYS.FOOD_CATEGORIES,
  KEYS.SHOPS,
  KEYS.FOOD_ITEMS,
  KEYS.ORDERS,
  KEYS.DELIVERY_BOYS,
  KEYS.ZONES,
  KEYS.EMPLOYEES,
  KEYS.SUPPORT_TICKETS,
  KEYS.REVIEWS,
  KEYS.CUSTOMERS,
  KEYS.EMP_WORK_LOGS,
  KEYS.TERMS,
  KEYS.PUSH_NOTIFICATIONS,
  KEYS.APP_FEATURES,
];

let isApplyingRemoteSync = false;

const ARRAY_SCHEMA_KEYS = [
  KEYS.BANNERS,
  KEYS.COUPONS,
  KEYS.CATEGORIES,
  KEYS.FOOD_CATEGORIES,
  KEYS.SHOPS,
  KEYS.FOOD_ITEMS,
  KEYS.ORDERS,
  KEYS.DELIVERY_BOYS,
  KEYS.ZONES,
  KEYS.EMPLOYEES,
  KEYS.SUPPORT_TICKETS,
  KEYS.REVIEWS,
  KEYS.CUSTOMERS,
  KEYS.EMP_WORK_LOGS,
  KEYS.TERMS,
  KEYS.PUSH_NOTIFICATIONS,
];

const OBJECT_SCHEMA_KEYS = [KEYS.USER, KEYS.LOCATION, KEYS.STAFF_SESSION, KEYS.APP_FEATURES];

export function ensureStorageSchemaCompatibility() {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
  try {
    const storedVersion = localStorage.getItem(KEYS.SCHEMA_VERSION);
    ARRAY_SCHEMA_KEYS.forEach((key) => {
      const raw = localStorage.getItem(key);
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) {
          localStorage.removeItem(key);
        } else if (storedVersion !== STORAGE_SCHEMA_VERSION) {
          localStorage.setItem(key, JSON.stringify(redactForLocalStorage(key, parsed)));
        }
      } catch {
        localStorage.removeItem(key);
      }
    });

    OBJECT_SCHEMA_KEYS.forEach((key) => {
      const raw = localStorage.getItem(key);
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          localStorage.removeItem(key);
        } else if (storedVersion !== STORAGE_SCHEMA_VERSION) {
          localStorage.setItem(key, JSON.stringify(redactForLocalStorage(key, parsed)));
        }
      } catch {
        localStorage.removeItem(key);
      }
    });

    if (storedVersion !== STORAGE_SCHEMA_VERSION) {
      localStorage.setItem(KEYS.SCHEMA_VERSION, STORAGE_SCHEMA_VERSION);
    }
  } catch {
    // Ignore restricted storage environments
  }
}

ensureStorageSchemaCompatibility();

function safeRead(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function postSharedDbSync(payload) {
  if (typeof fetch !== 'function') return;
  const body = JSON.stringify(payload);
  const headers = { 'Content-Type': 'application/json' };
  const sameOriginUrl = '/api/zu-db';
  fetch(sameOriginUrl, { method: 'POST', headers, body }).catch(() => {});

  if (
    typeof window !== 'undefined' &&
    API_BASE_URL &&
    !API_BASE_URL.startsWith(window.location.origin)
  ) {
    fetch(`${API_BASE_URL}/api/zu-db`, { method: 'POST', headers, body }).catch(() => {});
  }
}

function redactForLocalStorage(key, value) {
  if (!value) return value;
  if (key === KEYS.EMPLOYEES && Array.isArray(value)) {
    return value.map(sealEmployeeSecrets);
  }
  if (key === KEYS.DELIVERY_BOYS && Array.isArray(value)) {
    return value.map(sealRiderSecrets);
  }
  if (key === KEYS.SHOPS && Array.isArray(value)) {
    return value.map(sealShopSecrets);
  }
  if (key === KEYS.CUSTOMERS && Array.isArray(value)) {
    return value.map(sealCustomerSecrets);
  }
  if (key === KEYS.STAFF_SESSION) {
    return sanitizeStaffSessionForStorage(value);
  }
  if (key === KEYS.USER) {
    return sealCustomerSecrets(value);
  }
  return value;
}

function safeWrite(key, value) {
  try {
    const safeValue = redactForLocalStorage(key, value);
    const serialized = JSON.stringify(safeValue);
    localStorage.setItem(key, serialized);
    if (!isApplyingRemoteSync && SHARED_SYNC_KEYS.includes(key)) {
      postSharedDbSync({ key, value: safeValue });
    }
  } catch (err) {
    console.error('Failed to save to localStorage:', err);
  }
}

async function syncFromNodeBackend() {
  try {
    const [cats, fCats, banners, zones, shops, items, terms, features] = await Promise.all([
      api.catalog.getCategories(),
      api.catalog.getFoodCategories(),
      api.catalog.getBanners(),
      api.catalog.getZones(),
      api.catalog.getShops(),
      api.catalog.getFoodItems(),
      api.catalog.getTerms(),
      api.catalog.getAppFeatures(),
    ]);

    const patch = {
      [KEYS.CATEGORIES]: cats.data,
      [KEYS.FOOD_CATEGORIES]: fCats.data,
      [KEYS.BANNERS]: banners.data,
      [KEYS.ZONES]: zones.data,
      [KEYS.SHOPS]: shops.data,
      [KEYS.FOOD_ITEMS]: items.data,
      [KEYS.TERMS]: terms.data,
      [KEYS.APP_FEATURES]: features.data,
    };

    if (getAuthToken()) {
      try {
        const ordersRes = await api.orders.list();
        patch[KEYS.ORDERS] = ordersRes.data;
      } catch {
        // ignore if token expired or unauthenticated
      }
    }

    let changed = false;
    isApplyingRemoteSync = true;
    try {
      Object.entries(patch).forEach(([k, v]) => {
        if (v !== undefined) {
          const remoteStr = JSON.stringify(redactForLocalStorage(k, v));
          if (remoteStr !== localStorage.getItem(k)) {
            localStorage.setItem(k, remoteStr);
            changed = true;
          }
        }
      });
    } finally {
      isApplyingRemoteSync = false;
    }
    return { ok: true, changed };
  } catch {
    return { ok: false, changed: false };
  }
}

export async function syncWithSharedServer(onSynced) {
  if (typeof fetch !== 'function') return;
  const backendRes = await syncFromNodeBackend();
  if (backendRes.ok) {
    if (backendRes.changed && typeof onSynced === 'function') {
      onSynced();
    }
    return;
  }

  try {
    const res = await fetch('/api/zu-db', { cache: 'no-store' });
    if (!res.ok) return;
    const serverDb = await res.json();
    if (!serverDb || typeof serverDb !== 'object') return;

    let changedLocal = false;
    const bootstrapPatch = {};

    isApplyingRemoteSync = true;
    try {
      SHARED_SYNC_KEYS.forEach((key) => {
        if (serverDb[key] !== undefined) {
          const remoteStr = JSON.stringify(redactForLocalStorage(key, serverDb[key]));
          const localStr = localStorage.getItem(key);
          if (remoteStr !== localStr) {
            localStorage.setItem(key, remoteStr);
            changedLocal = true;
          }
        } else {
          const localStr = localStorage.getItem(key);
          if (localStr) {
            try {
              bootstrapPatch[key] = JSON.parse(localStr);
            } catch {
              // ignore corrupt local entry
            }
          } else if (key === KEYS.SHOPS) {
            bootstrapPatch[key] = DEFAULT_SHOPS.map(sealShopSecrets);
          } else if (key === KEYS.EMPLOYEES) {
            bootstrapPatch[key] = DEFAULT_EMPLOYEES.map(sealEmployeeSecrets);
          } else if (key === KEYS.DELIVERY_BOYS) {
            bootstrapPatch[key] = DEFAULT_DELIVERY_BOYS.map(sealRiderSecrets);
          } else if (key === KEYS.ZONES) {
            bootstrapPatch[key] = DEFAULT_ZONES;
          } else if (key === KEYS.FOOD_ITEMS) {
            bootstrapPatch[key] = SAMPLE_FOOD_ITEMS;
          } else if (key === KEYS.FOOD_CATEGORIES) {
            bootstrapPatch[key] = DEFAULT_FOOD_CATEGORIES;
          } else if (key === KEYS.CATEGORIES) {
            bootstrapPatch[key] = DEFAULT_CATEGORIES;
          } else if (key === KEYS.BANNERS) {
            bootstrapPatch[key] = DEFAULT_BANNERS;
          } else if (key === KEYS.COUPONS) {
            bootstrapPatch[key] = DEFAULT_COUPONS;
          } else if (key === KEYS.TERMS) {
            bootstrapPatch[key] = DEFAULT_TERMS;
          } else if (key === KEYS.ORDERS) {
            bootstrapPatch[key] = SAMPLE_INITIAL_ORDERS;
          } else if (key === KEYS.APP_FEATURES) {
            bootstrapPatch[key] = DEFAULT_APP_FEATURES;
          }
        }
      });
    } finally {
      isApplyingRemoteSync = false;
    }

    if (Object.keys(bootstrapPatch).length > 0) {
      postSharedDbSync({ patch: bootstrapPatch });
    }

    if (changedLocal && typeof onSynced === 'function') {
      onSynced();
    }
  } catch {
    // Offline or static hosting without Vite sync middleware — fallback cleanly to localStorage
  }
}

export async function syncOrdersOnlyFromServer(onOrdersSynced) {
  if (typeof fetch !== 'function') return;
  try {
    const res = await fetch('/api/zu-db', { cache: 'no-store' });
    if (!res.ok) return;
    const serverDb = await res.json();
    if (!serverDb || typeof serverDb !== 'object') return;

    if (serverDb[KEYS.ORDERS] !== undefined) {
      isApplyingRemoteSync = true;
      try {
        const remoteStr = JSON.stringify(serverDb[KEYS.ORDERS]);
        const localStr = localStorage.getItem(KEYS.ORDERS);
        if (remoteStr !== localStr) {
          localStorage.setItem(KEYS.ORDERS, remoteStr);
        }
      } finally {
        isApplyingRemoteSync = false;
      }
    }
    if (typeof onOrdersSynced === 'function') {
      onOrdersSynced();
    }
  } catch {
    if (typeof onOrdersSynced === 'function') {
      onOrdersSynced();
    }
  }
}

export function subscribeSharedSync(onSynced) {
  if (typeof window === 'undefined') {
    return () => {};
  }
  let es = null;
  let socket = null;
  const triggerSync = () => syncWithSharedServer(onSynced);

  try {
    socket = getSocket();
    ['order:created', 'order:updated', 'order:chat', 'sync:categories', 'sync:foodCategories', 'sync:banners', 'sync:zones', 'sync:shops', 'sync:foodItems', 'sync:appFeatures'].forEach((ev) => {
      socket.on(ev, triggerSync);
    });
  } catch {
    // ignore socket errors in static mode
  }

  if (typeof EventSource !== 'undefined') {
    try {
      es = new EventSource('/api/zu-db/stream');
      es.onmessage = triggerSync;
    } catch {
      // Ignore when running static build without SSE endpoint
    }
  }
  return () => {
    try {
      es?.close();
      if (socket) {
        ['order:created', 'order:updated', 'order:chat', 'sync:categories', 'sync:foodCategories', 'sync:banners', 'sync:zones', 'sync:shops', 'sync:foodItems', 'sync:appFeatures'].forEach((ev) => {
          socket.off(ev, triggerSync);
        });
      }
    } catch {
      // ignore close error
    }
  };
}

export function getSavedUser() {
  return safeRead(KEYS.USER, null);
}

export function saveUser(user) {
  safeWrite(KEYS.USER, user);
}

export function clearUser() {
  localStorage.removeItem(KEYS.USER);
}

export function getSavedLocation() {
  return safeRead(KEYS.LOCATION, null);
}

export function saveLocation(location) {
  safeWrite(KEYS.LOCATION, location);
}

export function getSavedBanners() {
  return safeRead(KEYS.BANNERS, DEFAULT_BANNERS);
}

export function saveBanners(banners) {
  safeWrite(KEYS.BANNERS, banners);
}

export function getSavedCoupons() {
  return safeRead(KEYS.COUPONS, DEFAULT_COUPONS);
}

export function saveCoupons(coupons) {
  safeWrite(KEYS.COUPONS, coupons);
}

export function getSavedCategories() {
  const custom = safeRead(KEYS.CATEGORIES, null);
  if (!Array.isArray(custom) || custom.length === 0) return DEFAULT_CATEGORIES;
  // Ordered cleanly starting with defaults so top 4 (Food, zu fresh, Super Zu, Pharmacy) render in proper sequence
  const merged = DEFAULT_CATEGORIES.map((def) => {
    const existing = custom.find((c) => c.id === def.id);
    if (!existing) return def;
    const upgradedImg =
      existing.image && existing.image.includes('unsplash.com') && def.image?.startsWith('/images/')
        ? def.image
        : existing.image || def.image;
    return {
      ...def,
      ...existing,
      image: upgradedImg,
      isVisible: existing.isVisible !== undefined ? existing.isVisible : def.isVisible,
    };
  });
  custom.forEach((c) => {
    if (!merged.some((m) => m.id === c.id)) {
      merged.push({ isVisible: true, ...c });
    }
  });
  return merged;
}

export function saveCategories(categories) {
  safeWrite(KEYS.CATEGORIES, categories);
}

export function getSavedShops() {
  const saved = safeRead(KEYS.SHOPS, null);
  if (!Array.isArray(saved) || saved.length === 0) return DEFAULT_SHOPS;
  return saved.map((shop) => {
    const def = DEFAULT_SHOPS.find((d) => d.id === shop.id);
    return unsealShopSecrets(def ? { ...def, ...shop } : shop);
  });
}

export function saveShops(shops) {
  safeWrite(KEYS.SHOPS, (shops || []).map(sealShopSecrets));
}

export function getSavedFoodItems() {
  const items = safeRead(KEYS.FOOD_ITEMS, null);
  if (!Array.isArray(items) || items.length === 0) return SAMPLE_FOOD_ITEMS;
  const merged = items.map((item) => {
    const def = SAMPLE_FOOD_ITEMS.find((d) => d.id === item.id);
    return def
      ? {
          ...def,
          ...item,
          image: item.image || def.image,
          foodCategoryId: item.foodCategoryId || def.foodCategoryId,
          subCategory: item.subCategory || def.subCategory,
          variants: item.variants || def.variants,
        }
      : item;
  });
  SAMPLE_FOOD_ITEMS.forEach((def) => {
    if (!merged.some((m) => m.id === def.id)) {
      merged.push(def);
    }
  });
  return merged;
}

export function saveFoodItems(items) {
  safeWrite(KEYS.FOOD_ITEMS, items);
}

export function getSavedFoodCategories() {
  const saved = safeRead(KEYS.FOOD_CATEGORIES, null);
  if (!Array.isArray(saved) || saved.length === 0) return DEFAULT_FOOD_CATEGORIES;
  const merged = saved.map((c) => {
    const def = DEFAULT_FOOD_CATEGORIES.find((d) => d.id === c.id);
    return def ? { ...def, ...c, image: c.image || def.image } : c;
  });
  DEFAULT_FOOD_CATEGORIES.forEach((def) => {
    if (!merged.some((c) => c.id === def.id)) {
      merged.push(def);
    }
  });
  return merged;
}

export function saveFoodCategories(foodCategories) {
  safeWrite(KEYS.FOOD_CATEGORIES, foodCategories);
}

export function getSavedOrders() {
  const saved = safeRead(KEYS.ORDERS, null);
  return Array.isArray(saved) ? saved : SAMPLE_INITIAL_ORDERS;
}

export function saveOrders(orders) {
  safeWrite(KEYS.ORDERS, orders);
}

export function prependAndSaveOrder(newOrder) {
  const latest = getSavedOrders();
  const deduped = latest.filter((o) => o.id !== newOrder.id);
  const updated = [newOrder, ...deduped];
  saveOrders(updated);
  return updated;
}

export function mergeAndSaveOrder(orderId, buildNextOrder) {
  const latest = getSavedOrders();
  const existing = latest.find((o) => o.id === orderId);
  if (!existing) return { updated: latest, existing: null, merged: null };
  const merged = buildNextOrder(existing);
  const updated = latest.map((o) => (o.id === orderId ? merged : o));
  saveOrders(updated);
  return { updated, existing, merged };
}

export function getSavedDeliveryBoys() {
  const saved = safeRead(KEYS.DELIVERY_BOYS, null);
  if (!Array.isArray(saved) || saved.length === 0) return DEFAULT_DELIVERY_BOYS;
  return saved.map((boy) => {
    const def = DEFAULT_DELIVERY_BOYS.find((d) => d.id === boy.id);
    return unsealRiderSecrets(def ? { ...def, ...boy } : boy);
  });
}

export function saveDeliveryBoys(boys) {
  safeWrite(KEYS.DELIVERY_BOYS, (boys || []).map(sealRiderSecrets));
}

export function getSavedZones() {
  const saved = safeRead(KEYS.ZONES, null);
  if (!Array.isArray(saved) || saved.length === 0) return DEFAULT_ZONES;
  return saved.map((z) => {
    const def = DEFAULT_ZONES.find((d) => d.id === z.id);
    return def ? { ...def, ...z } : z;
  });
}

export function saveZones(zones) {
  safeWrite(KEYS.ZONES, zones);
}

export function getSavedEmployees() {
  const emps = safeRead(KEYS.EMPLOYEES, null);
  if (!Array.isArray(emps) || emps.length === 0) return DEFAULT_EMPLOYEES;
  const legacyMap = {
    banners: 'food',
    food_ops: 'orders',
    categories: 'restaurant',
  };
  return emps.map((emp) => {
    const def = DEFAULT_EMPLOYEES.find((d) => d.id === emp.id);
    const merged = unsealEmployeeSecrets({
      ...(def || {}),
      ...emp,
      companyId: emp.companyId || def?.companyId || emp.id,
      slug: emp.slug || buildStaffSlug(emp.name, emp.roleTitle, emp.id),
      permissions: Array.from(
        new Set((emp.permissions || []).map((p) => legacyMap[p] || p))
      ),
    });
    return merged;
  });
}

export function saveEmployees(employees) {
  safeWrite(KEYS.EMPLOYEES, (employees || []).map(sealEmployeeSecrets));
}

export function getTodayLocalDateKey(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getNextMidnightTimestamp(now = new Date()) {
  const next = new Date(now);
  next.setHours(24, 0, 0, 0);
  return next.getTime();
}

export function isStaffSessionExpired(session, now = new Date()) {
  if (!session || typeof session !== 'object') return true;
  if (!session.expiresAtMidnight || !session.sessionDate) return true;
  const todayKey = getTodayLocalDateKey(now);
  return (
    now.getTime() >= Number(session.expiresAtMidnight) ||
    session.sessionDate !== todayKey
  );
}

export function getStaffSession() {
  const session = safeRead(KEYS.STAFF_SESSION, null);
  if (!session) return null;
  if (isStaffSessionExpired(session, new Date())) {
    try {
      localStorage.removeItem(KEYS.STAFF_SESSION);
      setAuthToken('');
    } catch {
      // ignore
    }
    return null;
  }
  return session;
}

export function saveStaffSession(emp) {
  if (!emp) return null;
  const now = new Date();
  const stamped = sanitizeStaffSessionForStorage({
    ...emp,
    sessionDate: emp.sessionDate || getTodayLocalDateKey(now),
    expiresAtMidnight: emp.expiresAtMidnight || getNextMidnightTimestamp(now),
  });
  safeWrite(KEYS.STAFF_SESSION, stamped);
  return stamped;
}

export function clearStaffSession() {
  localStorage.removeItem(KEYS.STAFF_SESSION);
  setAuthToken('');
}

export function getSavedSupportTickets() {
  return safeRead(KEYS.SUPPORT_TICKETS, []);
}

export function saveSupportTickets(tickets) {
  safeWrite(KEYS.SUPPORT_TICKETS, tickets);
}

export function getSavedReviews() {
  return safeRead(KEYS.REVIEWS, []);
}

export function saveReviews(reviews) {
  safeWrite(KEYS.REVIEWS, reviews);
}

export function getSavedCustomers() {
  return (safeRead(KEYS.CUSTOMERS, []) || []).map(unsealCustomerSecrets);
}

export function saveCustomers(customers) {
  safeWrite(KEYS.CUSTOMERS, (customers || []).map(sealCustomerSecrets));
}

export async function getMongoDbStatus() {
  if (typeof fetch !== 'function') return { connected: false, engine: 'offline', collections: {} };
  try {
    const res = await fetch('/api/db/status', { cache: 'no-store' });
    if (!res.ok) return { connected: false, engine: 'offline', collections: {} };
    return await res.json();
  } catch {
    return { connected: false, engine: 'offline', collections: {} };
  }
}

export function getSavedEmpWorkLogs() {
  return safeRead(KEYS.EMP_WORK_LOGS, []);
}

export function saveEmpWorkLogs(logs) {
  safeWrite(KEYS.EMP_WORK_LOGS, logs);
}

export function getSavedTerms() {
  const saved = safeRead(KEYS.TERMS, null);
  return Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_TERMS;
}

export function saveTerms(terms) {
  safeWrite(KEYS.TERMS, terms);
}

export function getSavedTheme() {
  return safeRead(KEYS.THEME, 'system');
}

export function saveTheme(themeMode) {
  safeWrite(KEYS.THEME, themeMode);
}

export function getSavedLanguage() {
  return safeRead(KEYS.LANGUAGE, 'en');
}

export function saveLanguage(langCode) {
  safeWrite(KEYS.LANGUAGE, langCode);
}

export function getSavedPushNotifications() {
  return safeRead(KEYS.PUSH_NOTIFICATIONS, []);
}

export function savePushNotifications(list) {
  safeWrite(KEYS.PUSH_NOTIFICATIONS, list);
}

export function getSavedAppFeatures() {
  const saved = safeRead(KEYS.APP_FEATURES, null);
  return saved ? { ...DEFAULT_APP_FEATURES, ...saved } : DEFAULT_APP_FEATURES;
}

export function saveAppFeatures(features) {
  safeWrite(KEYS.APP_FEATURES, features);
}

export function getAllowedSubPerms(emp, mainId) {
  const permDef = AVAILABLE_PERMISSIONS.find((p) => p.id === mainId);
  const allSubs = (permDef?.subPermissions || []).map((s) => s.id);
  if (!emp) return [];
  if (emp.isSuperAdmin) return allSubs;
  if (!(emp.permissions || []).includes(mainId)) return [];
  const subMap = emp.subPermissions;
  if (!subMap || !Array.isArray(subMap[mainId])) return allSubs;
  return subMap[mainId];
}

export function hasSubPermission(emp, mainId, subId) {
  return getAllowedSubPerms(emp, mainId).includes(subId);
}
