import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { io } from 'socket.io-client';

const DEFAULT_HOST =
  Platform.OS === 'web'
    ? 'http://localhost:5000'
    : 'http://10.0.2.2:5000';

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || DEFAULT_HOST;

const TOKEN_KEY = 'zu_mobile_auth_token';
const USER_KEY = 'zu_mobile_user';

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

async function request(path, options = {}) {
  const token = await getToken();
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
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
    sendChat: (id, thread, text, sender) =>
      request(`/api/orders/${id}/chat`, { method: 'POST', body: JSON.stringify({ thread, text, sender }) }),
  },
};

let socket = null;

export function getMobileSocket() {
  if (!socket) {
    socket = io(API_BASE_URL, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });
  }
  return socket;
}
