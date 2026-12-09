import {
  getMongoStatusSummary as getMongoDbStatus,
  readAllSharedData,
  readCollectionByName as getCollectionList,
  verifyCredentialInMongo,
  writeSharedPatch,
} from '../../../server/mongoDb.js';

export function verifyAccountPassword(identifier, password, role) {
  return verifyCredentialInMongo({ role, identifier, password });
}

const JS_DAY_TO_KEY = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

function toMinutes(hhmm) {
  if (!hhmm || !hhmm.includes(':')) return null;
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

function isTimeWindowActive(startTime, endTime, now = new Date()) {
  const start = toMinutes(startTime);
  const end = toMinutes(endTime);
  if (start === null || end === null) return false;
  const current = now.getHours() * 60 + now.getMinutes();
  if (start <= end) return current >= start && current <= end;
  return current >= start || current <= end;
}

export function evaluateShopOpen(shop, now = new Date()) {
  if (!shop || shop.tempClosed) return false;
  if (shop.scheduleMode === 'auto' && shop.weeklySchedule) {
    const dayKey = JS_DAY_TO_KEY[now.getDay()];
    const dayCfg = shop.weeklySchedule[dayKey];
    if (!dayCfg || !dayCfg.enabled) return false;
    const slot1Valid = Boolean(dayCfg.slot1Start && dayCfg.slot1End);
    const slot2Valid = Boolean(dayCfg.slot2Start && dayCfg.slot2End);
    if (!slot1Valid && !slot2Valid) return false;
    const inSlot1 = slot1Valid && isTimeWindowActive(dayCfg.slot1Start, dayCfg.slot1End, now);
    const inSlot2 = slot2Valid && isTimeWindowActive(dayCfg.slot2Start, dayCfg.slot2End, now);
    return inSlot1 || inSlot2;
  }
  return Boolean(shop.isOpen);
}

const VAULT_PREFIX = 'ZU_VAULT_v1:';
const VAULT_SALT = 'zu-online-sec-2026';

export function unsealField(stored) {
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

export function sanitizePublicShop(shop) {
  if (!shop) return shop;
  const { partnerPassword, bankDetails, ...safe } = shop;
  return {
    ...safe,
    fssaiNumber: unsealField(shop.fssaiNumber),
    gstNumber: unsealField(shop.gstNumber),
    isOpen: evaluateShopOpen(shop),
  };
}

export async function readStoreKey(key, fallback = []) {
  const all = await readAllSharedData();
  return all[key] !== undefined ? all[key] : fallback;
}

export async function writeStoreKey(key, value) {
  return writeSharedPatch({ [key]: value });
}

export {
  getCollectionList,
  getMongoDbStatus,
  readAllSharedData,
  writeSharedPatch,
};
