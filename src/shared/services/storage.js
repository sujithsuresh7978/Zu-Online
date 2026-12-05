import { DEFAULT_CATEGORIES } from '../data/categories';
import {
  DEFAULT_BANNERS,
  DEFAULT_DELIVERY_BOYS,
  DEFAULT_FOOD_CATEGORIES,
  DEFAULT_SHOPS,
  DEFAULT_TERMS,
  DEFAULT_ZONES,
  SAMPLE_FOOD_ITEMS,
  SAMPLE_INITIAL_ORDERS,
} from '../data/initialData';

const KEYS = {
  USER: 'zu_online_user',
  LOCATION: 'zu_online_location',
  BANNERS: 'zu_online_banners',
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
  PUSH_NOTIFICATIONS: 'zu_online_push_notifications',
};

export const AVAILABLE_PERMISSIONS = [
  { id: 'dashboard', label: 'Dashboard Overview' },
  { id: 'cod', label: 'Cash On Delivery View' },
  { id: 'unassigned', label: 'Unassigned Orders' },
  { id: 'orders', label: 'Orders Management' },
  { id: 'push', label: 'Push Notification' },
  { id: 'delivery', label: 'Delivery Boys' },
  { id: 'restaurant', label: 'Vendors / Restaurants & Categories' },
  { id: 'food', label: 'Food & Offer Banners' },
  { id: 'zone', label: 'Zones & Radius' },
  { id: 'accounts', label: 'Settlements & Accounts' },
  { id: 'employees', label: 'Employees & Working Time' },
  { id: 'customers', label: 'Customers, Support & Reviews' },
  { id: 'terms', label: 'Terms & Conditions' },
];

export const DEFAULT_EMPLOYEES = [
  {
    id: 'SUJITH',
    email: 'sujith@zuonline.com',
    name: 'Sujith (Super Admin)',
    roleTitle: 'Founder & Super Admin',
    password: 'admin123',
    permissions: [
      'dashboard',
      'cod',
      'unassigned',
      'orders',
      'push',
      'delivery',
      'restaurant',
      'food',
      'zone',
      'accounts',
      'employees',
      'customers',
      'terms',
    ],
    isSuperAdmin: true,
  },
  {
    id: 'EMP101',
    email: 'staff@zuonline.com',
    name: 'Marketing & Food Staff',
    roleTitle: 'Orders & Banners Ops',
    password: 'staff123',
    permissions: ['orders', 'food'],
    isSuperAdmin: false,
  },
];

function safeRead(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function safeWrite(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error('Failed to save to localStorage:', err);
  }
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

export function getSavedCategories() {
  const custom = safeRead(KEYS.CATEGORIES, null);
  if (!Array.isArray(custom) || custom.length === 0) return DEFAULT_CATEGORIES;
  const merged = custom.map((cat) => {
    const def = DEFAULT_CATEGORIES.find((d) => d.id === cat.id);
    return def ? { ...def, ...cat, image: cat.image || def.image } : cat;
  });
  DEFAULT_CATEGORIES.forEach((def) => {
    if (!merged.some((c) => c.id === def.id)) {
      merged.push(def);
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
    return def ? { ...def, ...shop } : shop;
  });
}

export function saveShops(shops) {
  safeWrite(KEYS.SHOPS, shops);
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
  return saved;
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

export function getSavedDeliveryBoys() {
  const saved = safeRead(KEYS.DELIVERY_BOYS, null);
  if (!Array.isArray(saved) || saved.length === 0) return DEFAULT_DELIVERY_BOYS;
  return saved.map((boy) => {
    const def = DEFAULT_DELIVERY_BOYS.find((d) => d.id === boy.id);
    return def ? { ...def, ...boy } : boy;
  });
}

export function saveDeliveryBoys(boys) {
  safeWrite(KEYS.DELIVERY_BOYS, boys);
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
    return {
      ...(def || {}),
      ...emp,
      permissions: Array.from(
        new Set((emp.permissions || []).map((p) => legacyMap[p] || p))
      ),
    };
  });
}

export function saveEmployees(employees) {
  safeWrite(KEYS.EMPLOYEES, employees);
}

export function getStaffSession() {
  return safeRead(KEYS.STAFF_SESSION, null);
}

export function saveStaffSession(emp) {
  safeWrite(KEYS.STAFF_SESSION, emp);
}

export function clearStaffSession() {
  localStorage.removeItem(KEYS.STAFF_SESSION);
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
  return safeRead(KEYS.CUSTOMERS, []);
}

export function saveCustomers(customers) {
  safeWrite(KEYS.CUSTOMERS, customers);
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

export function getSavedPushNotifications() {
  return safeRead(KEYS.PUSH_NOTIFICATIONS, []);
}

export function savePushNotifications(list) {
  safeWrite(KEYS.PUSH_NOTIFICATIONS, list);
}
