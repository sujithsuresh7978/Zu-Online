import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { io } from 'socket.io-client';

const DEFAULT_HOST =
  Platform.OS === 'web'
    ? 'http://localhost:5000'
    : 'http://10.0.2.2:5000';

export const DEFAULT_API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || DEFAULT_HOST;
export let API_BASE_URL = DEFAULT_API_BASE_URL;

const API_URL_KEY = 'zu_mobile_api_url_v217';
const TOKEN_KEY = 'zu_mobile_auth_token';
const USER_KEY = 'zu_mobile_user';

export async function initApiBaseUrl() {
  try {
    const saved = await AsyncStorage.getItem(API_URL_KEY);
    if (saved && saved.trim()) {
      API_BASE_URL = saved.trim().replace(/\/+$/, '');
    } else {
      API_BASE_URL = DEFAULT_API_BASE_URL.replace(/\/+$/, '');
    }
  } catch {
    API_BASE_URL = DEFAULT_API_BASE_URL.replace(/\/+$/, '');
  }
  return API_BASE_URL;
}

export function getApiBaseUrl() {
  return API_BASE_URL;
}

export async function setApiBaseUrl(nextUrl) {
  const cleaned = String(nextUrl || '').trim().replace(/\/+$/, '');
  if (!cleaned) {
    API_BASE_URL = DEFAULT_API_BASE_URL.replace(/\/+$/, '');
    await AsyncStorage.removeItem(API_URL_KEY).catch(() => {});
  } else {
    API_BASE_URL = cleaned;
    await AsyncStorage.setItem(API_URL_KEY, cleaned).catch(() => {});
  }
  reconnectMobileSocket();
  return API_BASE_URL;
}

export async function getToken() {
  return (await AsyncStorage.getItem(TOKEN_KEY)) || '';
}

export async function setToken(token) {
  if (token) await AsyncStorage.setItem(TOKEN_KEY, token);
  else await AsyncStorage.removeItem(TOKEN_KEY);
}

export async function getStoredUser() {
  const raw = await AsyncStorage.getItem(USER_KEY);
  return raw ? JSON.parse(raw) : null;
}

export async function setStoredUser(user) {
  if (user) await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
  else await AsyncStorage.removeItem(USER_KEY);
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 3500) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

async function request(path, options = {}) {
  const { timeoutMs = 3500, ...fetchOpts } = options;
  const token = await getToken();
  const res = await fetchWithTimeout(
    `${API_BASE_URL}${path}`,
    {
      ...fetchOpts,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(fetchOpts.headers || {}),
      },
    },
    timeoutMs
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function fetchSharedDbFallback() {
  const candidates = [];
  if (API_BASE_URL) {
    candidates.push(`${API_BASE_URL}/api/zu-db`);
    if (API_BASE_URL.includes(':5000')) {
      candidates.push(`${API_BASE_URL.replace(':5000', ':5173')}/api/zu-db`);
    }
  }
  for (const url of candidates) {
    try {
      const res = await fetchWithTimeout(url, { cache: 'no-store' }, 4500);
      if (res.ok) {
        const json = await res.json();
        if (json && typeof json === 'object' && (json.zu_online_shops || json.zu_online_food_items)) {
          return { data: json, sourceUrl: url };
        }
      }
    } catch {
      // try next candidate
    }
  }
  return null;
}

export const mobileApi = {
  health: () => request('/api/health'),
  auth: {
    sendOtp: (phone) =>
      request('/api/auth/send-otp', { method: 'POST', body: JSON.stringify({ phone }) }),
    verifyOtp: async (phone, otp, name) => {
      const res = await request('/api/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ phone, otp, name }),
      });
      if (res.token) await setToken(res.token);
      if (res.user) await setStoredUser(res.user);
      return res;
    },
    loginPassword: async (identifier, password) => {
      const res = await request('/api/auth/login', {
        method: 'POST',
        timeoutMs: 2000,
        body: JSON.stringify({ identifier, password }),
      });
      if (res.token) await setToken(res.token);
      if (res.user) await setStoredUser(res.user);
      return res;
    },
    signup: async (contact, password, name) => {
      const res = await request('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ contact, password, name }),
      });
      if (res.token) await setToken(res.token);
      if (res.user) await setStoredUser(res.user);
      return res;
    },
    logout: async () => {
      await setToken('');
      await setStoredUser(null);
    },
  },
  catalog: {
    getCategories: () => request('/api/categories'),
    getFoodCategories: () => request('/api/food-categories'),
    getBanners: () => request('/api/banners'),
    getZones: () => request('/api/zones'),
    getShops: () => request('/api/shops'),
    getFoodItems: () => request('/api/food-items'),
    getCoupons: () => request('/api/coupons'),
    getTerms: () => request('/api/terms'),
    getAppFeatures: () => request('/api/app-features'),
  },
  orders: {
    list: () => request('/api/orders'),
    get: (id) => request(`/api/orders/${id}`),
    create: (order) => request('/api/orders', { method: 'POST', body: JSON.stringify(order) }),
    cancel: (id) => request(`/api/orders/${id}/cancel`, { method: 'POST' }),
    sendChat: (id, thread, text, sender) =>
      request(`/api/orders/${id}/chat`, { method: 'POST', body: JSON.stringify({ thread, text, sender }) }),
  },
};

let socket = null;

export function getMobileSocket() {
  if (!socket) {
    socket = io(API_BASE_URL, {
      transports: ['polling', 'websocket'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 4,
      reconnectionDelay: 3000,
      timeout: 4000,
    });
  }
  return socket;
}

export function reconnectMobileSocket() {
  if (socket) {
    try {
      socket.disconnect();
    } catch {
      // ignore
    }
    socket = null;
  }
  return getMobileSocket();
}
