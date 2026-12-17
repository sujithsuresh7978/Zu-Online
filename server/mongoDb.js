import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { MongoClient } from 'mongodb';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FALLBACK_DB_FILE = path.join(__dirname, '..', '.zu-shared-db.json');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017';
const MONGO_DB_NAME = process.env.MONGO_DB_NAME || 'zu_online';

// Map frontend storage keys -> dedicated separate MongoDB collections
export const KEY_TO_COLLECTION = {
  zu_online_customers: 'customers',
  zu_online_delivery_boys: 'delivery_boys',
  zu_online_shops: 'vendors',
  zu_online_employees: 'employees',
  zu_online_orders: 'orders',
  zu_online_food_items: 'food_items',
  zu_online_food_categories: 'food_categories',
  zu_online_categories: 'service_categories',
  zu_online_zones: 'zones',
  zu_online_banners: 'banners',
  zu_online_coupons: 'coupons',
  zu_online_push_notifications: 'push_notifications',
  zu_online_terms: 'terms',
  zu_online_support_tickets: 'support_tickets',
  zu_online_reviews: 'reviews',
  zu_online_emp_work_logs: 'emp_work_logs',
  zu_online_app_features: 'app_settings',
};

const COLLECTION_TO_KEY = Object.fromEntries(
  Object.entries(KEY_TO_COLLECTION).map(([k, v]) => [v, k])
);

const CREDENTIAL_KEYS = new Set([
  'zu_online_customers',
  'zu_online_shops',
  'zu_online_employees',
  'zu_online_delivery_boys',
]);

// Must match client security.js VAULT_PREFIX / SALT so server can extract plaintext before scrypt hashing
const VAULT_PREFIX = 'ZU_VAULT_v1:';
const VAULT_SALT = 'zu-online-sec-2026';

function unsealVaultSecret(stored) {
  if (!stored || typeof stored !== 'string') return stored || '';
  if (!stored.startsWith(VAULT_PREFIX)) return stored;
  try {
    const buf = Buffer.from(stored.slice(VAULT_PREFIX.length), 'base64');
    const keyBytes = Buffer.from(VAULT_SALT, 'utf8');
    const out = Buffer.alloc(buf.length);
    for (let i = 0; i < buf.length; i += 1) {
      out[i] = buf[i] ^ keyBytes[i % keyBytes.length];
    }
    return out.toString('utf8');
  } catch {
    return '';
  }
}

export function hashPasswordScrypt(plainPassword) {
  const clean = String(plainPassword || '').trim();
  if (!clean) return '';
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(clean, salt, 32).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPasswordScrypt(plainPassword, storedHash) {
  if (!plainPassword || !storedHash || !String(storedHash).startsWith('scrypt:')) {
    return false;
  }
  const parts = String(storedHash).split(':');
  if (parts.length !== 3) return false;
  const [, salt, hexHash] = parts;
  const derived = crypto.scryptSync(String(plainPassword), salt, 32);
  const expected = Buffer.from(hexHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

let mongoClient = null;
let mongoDb = null;
let connectionAttempted = false;
let lastMongoError = '';
let writeQueue = Promise.resolve();

function readFallbackJson() {
  try {
    if (!fs.existsSync(FALLBACK_DB_FILE)) return {};
    const raw = fs.readFileSync(FALLBACK_DB_FILE, 'utf8');
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeFallbackJson(data) {
  try {
    fs.writeFileSync(FALLBACK_DB_FILE, JSON.stringify(data), 'utf8');
  } catch {
    // ignore fallback write error
  }
}

function getRecordId(key, doc, idx) {
  if (key === 'zu_online_customers') {
    return String(doc.contact || doc.phone || doc.email || doc.id || `cust-${idx}`);
  }
  return String(doc.id || doc._id || `${key}-${idx}`);
}

function buildCredentialDocs(key, list) {
  if (!Array.isArray(list)) return [];
  const nowIso = new Date().toISOString();

  if (key === 'zu_online_employees') {
    return list.map((emp) => {
      const plainPass = unsealVaultSecret(emp.password);
      return {
        _id: `emp:${emp.id}`,
        accountId: emp.id,
        companyId: emp.companyId || emp.id,
        role: emp.isSuperAdmin ? 'superadmin' : 'staff',
        name: emp.name || 'Staff',
        loginId: emp.id,
        email: (emp.email || '').toLowerCase(),
        phone: emp.phone || '',
        passwordHash: plainPass ? hashPasswordScrypt(plainPass) : '',
        hasPassword: Boolean(plainPass),
        updatedAt: nowIso,
      };
    });
  }

  if (key === 'zu_online_shops') {
    return list.map((shop) => {
      const plainPass = unsealVaultSecret(shop.partnerPassword);
      return {
        _id: `vendor:${shop.id}`,
        accountId: shop.id,
        role: 'vendor',
        name: shop.name || 'Vendor',
        loginId: shop.partnerLoginId || shop.id,
        email: (shop.email || '').toLowerCase(),
        phone: shop.phone || '',
        passwordHash: plainPass ? hashPasswordScrypt(plainPass) : '',
        hasPassword: Boolean(plainPass),
        updatedAt: nowIso,
      };
    });
  }

  if (key === 'zu_online_customers') {
    return list.map((c, idx) => {
      const cid = getRecordId(key, c, idx);
      const plainPass = unsealVaultSecret(c.password);
      return {
        _id: `customer:${cid}`,
        accountId: cid,
        role: 'customer',
        name: c.name || 'Customer',
        loginId: c.contact || c.email || c.phone || cid,
        email: (c.email || (String(c.contact || '').includes('@') ? c.contact : '')).toLowerCase(),
        phone: c.phone || (!String(c.contact || '').includes('@') ? c.contact : '') || '',
        passwordHash: plainPass ? hashPasswordScrypt(plainPass) : '',
        hasPassword: Boolean(plainPass),
        updatedAt: nowIso,
      };
    });
  }

  if (key === 'zu_online_delivery_boys') {
    return list.map((boy) => ({
      _id: `rider:${boy.id}`,
      accountId: boy.id,
      role: 'rider',
      name: boy.name || 'Rider',
      loginId: boy.id,
      email: (boy.email || '').toLowerCase(),
      phone: boy.phone || '',
      passwordHash: '',
      hasPassword: false,
      updatedAt: nowIso,
    }));
  }

  return [];
}

async function syncCredentialRecords(db, key, list) {
  if (!CREDENTIAL_KEYS.has(key) || !Array.isArray(list)) return;
  const credCol = db.collection('auth_credentials');
  const roleMap = {
    zu_online_employees: ['superadmin', 'staff'],
    zu_online_shops: ['vendor'],
    zu_online_customers: ['customer'],
    zu_online_delivery_boys: ['rider'],
  };
  const targetRoles = roleMap[key] || [];
  const nextCreds = buildCredentialDocs(key, list);

  await credCol.deleteMany({ role: { $in: targetRoles } });
  if (nextCreds.length > 0) {
    await credCol.insertMany(nextCreds);
  }
}

async function writeKeyToMongo(db, key, value) {
  const colName = KEY_TO_COLLECTION[key];
  if (!colName) return;
  const col = db.collection(colName);

  if (key === 'zu_online_app_features' && value && !Array.isArray(value)) {
    await col.replaceOne(
      { _id: 'app_features' },
      { ...value, _id: 'app_features', _updatedAt: new Date().toISOString() },
      { upsert: true }
    );
    return;
  }

  if (Array.isArray(value)) {
    await col.deleteMany({});
    if (value.length > 0) {
      const seenIds = new Set();
      const docs = value.map((item, idx) => {
        let docId = getRecordId(key, item, idx);
        while (seenIds.has(docId)) {
          docId = `${docId}-${idx}`;
        }
        seenIds.add(docId);
        return {
          ...item,
          _id: docId,
          _orderIndex: idx,
        };
      });
      await col.insertMany(docs);
    }
    if (CREDENTIAL_KEYS.has(key)) {
      await syncCredentialRecords(db, key, value);
    }
  }
}

async function migrateFallbackJsonToMongo(db) {
  const fallback = readFallbackJson();
  const keys = Object.keys(fallback);
  if (keys.length === 0) return;

  for (const key of keys) {
    const colName = KEY_TO_COLLECTION[key];
    if (!colName) continue;
    const count = await db.collection(colName).countDocuments();
    if (count === 0 && fallback[key] !== undefined) {
      await writeKeyToMongo(db, key, fallback[key]);
    }
  }
}

export async function getMongoDb() {
  if (mongoDb) return mongoDb;
  if (connectionAttempted && lastMongoError) return null;

  connectionAttempted = true;
  try {
    const client = new MongoClient(MONGO_URI, {
      serverSelectionTimeoutMS: 2500,
      connectTimeoutMS: 2500,
    });
    await client.connect();
    await client.db('admin').command({ ping: 1 });
    mongoClient = client;
    mongoDb = client.db(MONGO_DB_NAME);
    lastMongoError = '';

    // Create helpful indexes for auth & order queries
    await Promise.allSettled([
      mongoDb.collection('auth_credentials').createIndex({ role: 1, loginId: 1 }),
      mongoDb.collection('auth_credentials').createIndex({ email: 1 }),
      mongoDb.collection('orders').createIndex({ shopId: 1, status: 1 }),
      mongoDb.collection('customers').createIndex({ phone: 1 }),
      mongoDb.collection('vendors').createIndex({ zone: 1 }),
      mongoDb.collection('delivery_boys').createIndex({ zone: 1 }),
    ]);

    await migrateFallbackJsonToMongo(mongoDb);
    console.log(`[zu-online] Connected to MongoDB (${MONGO_URI} / db: ${MONGO_DB_NAME})`);
    return mongoDb;
  } catch (err) {
    lastMongoError = err?.message || 'MongoDB unavailable';
    console.warn(`[zu-online] MongoDB connection fallback to JSON (${lastMongoError})`);
    return null;
  }
}

export async function retryMongoConnection() {
  connectionAttempted = false;
  lastMongoError = '';
  return getMongoDb();
}

export async function readAllSharedData() {
  const db = await getMongoDb();
  if (!db) {
    return readFallbackJson();
  }

  const out = {};
  const entries = Object.entries(KEY_TO_COLLECTION);
  await Promise.all(
    entries.map(async ([key, colName]) => {
      const col = db.collection(colName);
      if (key === 'zu_online_app_features') {
        const doc = await col.findOne({ _id: 'app_features' });
        if (doc) {
          const { _id, _updatedAt, ...clean } = doc;
          out[key] = clean;
        }
        return;
      }
      const docs = await col.find({}).sort({ _orderIndex: 1 }).toArray();
      if (docs.length > 0) {
        out[key] = docs.map(({ _id, _orderIndex, ...rest }) => rest);
      }
    })
  );
  return out;
}

export async function writeSharedPatch(patchObj = {}) {
  const changedKeys = [];
  const cleanPatch = {};
  Object.entries(patchObj).forEach(([k, v]) => {
    if (KEY_TO_COLLECTION[k] && v !== undefined) {
      cleanPatch[k] = v;
      changedKeys.push(k);
    }
  });
  if (changedKeys.length === 0) return changedKeys;

  // Serialize writes safely so concurrent sync posts don't interleave or stall on errors
  const nextWrite = writeQueue.catch(() => {}).then(async () => {
    const fallback = readFallbackJson();
    Object.entries(cleanPatch).forEach(([k, v]) => {
      fallback[k] = v;
    });
    writeFallbackJson(fallback);

    const db = await getMongoDb();
    if (db) {
      for (const [key, value] of Object.entries(cleanPatch)) {
        await writeKeyToMongo(db, key, value);
      }
    }
  });
  writeQueue = nextWrite.catch(() => {});

  await nextWrite;
  return changedKeys;
}

export async function readCollectionByName(collectionName) {
  const db = await getMongoDb();
  if (!db) {
    const fallback = readFallbackJson();
    const mappedKey = COLLECTION_TO_KEY[collectionName];
    return mappedKey ? fallback[mappedKey] || [] : [];
  }
  const docs = await db.collection(collectionName).find({}).sort({ _orderIndex: 1 }).toArray();
  return docs.map(({ _orderIndex, ...rest }) => rest);
}

export async function verifyCredentialInMongo({ role, identifier, password }) {
  const db = await getMongoDb();
  if (!db) return { verified: false, source: 'offline' };
  const cleanId = String(identifier || '').trim();
  const query = {
    ...(role ? { role: Array.isArray(role) ? { $in: role } : role } : {}),
    $or: [
      { loginId: cleanId },
      { accountId: cleanId },
      { companyId: cleanId },
      { email: cleanId.toLowerCase() },
      { phone: cleanId },
    ],
  };
  const cred = await db.collection('auth_credentials').findOne(query);
  if (!cred) return { verified: false, found: false, source: 'mongodb' };
  const ok = verifyPasswordScrypt(password, cred.passwordHash);
  return {
    verified: ok,
    found: true,
    role: cred.role,
    accountId: cred.accountId,
    source: 'mongodb',
  };
}

export async function getMongoStatusSummary() {
  const db = (await getMongoDb()) || (await retryMongoConnection());
  if (!db) {
    return {
      connected: false,
      engine: 'json-fallback',
      uri: MONGO_URI,
      dbName: MONGO_DB_NAME,
      error: lastMongoError || 'MongoDB offline',
      collections: {},
    };
  }

  const collectionNames = [
    'customers',
    'delivery_boys',
    'vendors',
    'employees',
    'auth_credentials',
    'orders',
    'food_items',
    'food_categories',
    'service_categories',
    'zones',
    'banners',
    'coupons',
    'push_notifications',
    'terms',
    'support_tickets',
    'reviews',
    'emp_work_logs',
    'app_settings',
  ];

  const counts = {};
  await Promise.all(
    collectionNames.map(async (name) => {
      counts[name] = await db.collection(name).countDocuments();
    })
  );

  return {
    connected: true,
    engine: 'mongodb',
    uri: MONGO_URI,
    dbName: MONGO_DB_NAME,
    collections: counts,
  };
}
