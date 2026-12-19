import { io } from 'socket.io-client';

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const TOKEN_KEY = 'zu_online_auth_token';

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore
  }
}

async function request(path, options = {}) {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  health: () => request('/api/health'),
  auth: {
    sendOtp: (phone) => request('/api/auth/send-otp', { method: 'POST', body: JSON.stringify({ phone }) }),
    verifyOtp: async (phone, otp, name) => {
      const res = await request('/api/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ phone, otp, name }),
      });
      if (res.token) setAuthToken(res.token);
      return res;
    },
    staffLogin: async (identifier, password) => {
      const res = await request('/api/auth/staff/login', {
        method: 'POST',
        body: JSON.stringify({ identifier, password }),
      });
      if (res.token) setAuthToken(res.token);
      return res;
    },
    partnerLogin: async (partnerLoginId, partnerPassword) => {
      const res = await request('/api/auth/partner/login', {
        method: 'POST',
        body: JSON.stringify({ partnerLoginId, partnerPassword }),
      });
      if (res.token) setAuthToken(res.token);
      return res;
    },
    me: () => request('/api/auth/me'),
  },
  catalog: {
    getCategories: () => request('/api/categories'),
    getFoodCategories: () => request('/api/food-categories'),
    getBanners: () => request('/api/banners'),
    getZones: () => request('/api/zones'),
    getShops: () => request('/api/shops'),
    getFoodItems: () => request('/api/food-items'),
    getTerms: () => request('/api/terms'),
    getAppFeatures: () => request('/api/app-features'),
    getCoupons: () => request('/api/coupons'),
  },
  orders: {
    list: () => request('/api/orders'),
    create: (order) => request('/api/orders', { method: 'POST', body: JSON.stringify(order) }),
    cancel: (id) => request(`/api/orders/${id}/cancel`, { method: 'POST' }),
    updateStatus: (id, status, paymentStatus) =>
      request(`/api/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status, paymentStatus }) }),
    assignRider: (id, deliveryBoyId) =>
      request(`/api/orders/${id}/assign-rider`, { method: 'PATCH', body: JSON.stringify({ deliveryBoyId }) }),
    settleCod: (id) => request(`/api/orders/${id}/cod-settle`, { method: 'PATCH' }),
    sendChat: (id, thread, text, sender) =>
      request(`/api/orders/${id}/chat`, { method: 'POST', body: JSON.stringify({ thread, text, sender }) }),
  },
};

let socketInstance = null;

export function getSocket() {
  if (!socketInstance) {
    socketInstance = io(API_BASE_URL, {
      autoConnect: true,
      reconnectionAttempts: 5,
      timeout: 5000,
    });
  }
  return socketInstance;
}
