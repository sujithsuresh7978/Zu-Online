import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { darkTheme, lightTheme } from '../theme';
import {
  DEFAULT_APP_FEATURES,
  DEFAULT_BANNERS,
  DEFAULT_CATEGORIES,
  DEFAULT_COUPONS,
  DEFAULT_FOOD_CATEGORIES,
  DEFAULT_SHOPS,
  DEFAULT_TERMS,
  DEFAULT_ZONES,
  SAMPLE_FOOD_ITEMS,
  SAMPLE_INITIAL_ORDERS,
} from '../data/initialData';
import {
  DEFAULT_API_BASE_URL,
  fetchSharedDbFallback,
  getMobileSocket,
  getStoredUser,
  getToken,
  initApiBaseUrl,
  mobileApi,
  setApiBaseUrl as persistApiBaseUrl,
  setStoredUser,
} from '../services/api';
import { isShopCurrentlyOpen } from '../utils/timeSort';
import { round2, sanitizeMoney } from '../utils/billing';
import {
  DEFAULT_WALLET_REWARD_CONFIG,
  applyOnlineTopupForUser,
  claimScratchCardForUser,
  syncDeliveredScratchCards,
} from '../utils/walletRewards';
import { haptic } from '../utils/haptics';

const AppContext = createContext(null);

const CART_KEY = 'zu_mobile_cart';
const ORDERS_KEY = 'zu_mobile_orders';
const PENDING_ORDERS_KEY = 'zu_mobile_pending_orders';
const PENDING_CANCELS_KEY = 'zu_mobile_pending_cancels';
const LOCATION_KEY = 'zu_mobile_location';
const FAV_SHOPS_KEY = 'zu_mobile_fav_shops';
const TICKETS_KEY = 'zu_mobile_tickets';
const REVIEWS_KEY = 'zu_mobile_reviews';
const LANG_KEY = 'zu_mobile_language';
const THEME_KEY = 'zu_mobile_theme_mode';
const CATALOG_CACHE_KEY = 'zu_mobile_catalog_cache_v217';

function safeJsonParse(raw, fallback) {
  if (!raw || typeof raw !== 'string') return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function AppProvider({ children }) {
  const [showSplash, setShowSplash] = useState(true);
  const [user, setUserState] = useState(null);
  const [savedLocation, setSavedLocation] = useState(null);
  const [editingLocation, setEditingLocation] = useState(false);

  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [foodCategories, setFoodCategories] = useState(DEFAULT_FOOD_CATEGORIES);
  const [banners, setBanners] = useState(DEFAULT_BANNERS);
  const [rawShops, setRawShops] = useState(DEFAULT_SHOPS);
  const [rawFoodItems, setRawFoodItems] = useState(SAMPLE_FOOD_ITEMS);
  const [coupons, setCoupons] = useState(DEFAULT_COUPONS);
  const [zones, setZones] = useState(DEFAULT_ZONES);
  const [terms, setTerms] = useState(DEFAULT_TERMS || []);
  const [orders, setOrders] = useState(SAMPLE_INITIAL_ORDERS);
  const [supportTickets, setSupportTickets] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [favShopIds, setFavShopIds] = useState([]);
  const [appFeatures, setAppFeatures] = useState({
    superZuEnabled: true,
    heroBannerEnabled: true,
    portionsEnabled: true,
    superZuName: 'Super Zu AI',
    ...(DEFAULT_APP_FEATURES || {}),
    ...DEFAULT_WALLET_REWARD_CONFIG,
  });

  const [cart, setCart] = useState([]);
  const [pendingShopSwitch, setPendingShopSwitch] = useState(null);
  const [dialogState, setDialogState] = useState({ visible: false });
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [tipAmount, setTipAmountState] = useState(0);
  const [autoTipEnabled, setAutoTipEnabled] = useState(false);
  const [walletApplied, setWalletAppliedState] = useState(0);
  const [restaurantNote, setRestaurantNote] = useState('');
  const [deliveryNote, setDeliveryNote] = useState('');
  const [orderType, setOrderType] = useState('delivery'); // 'delivery' | 'takeaway'
  const [scheduledFor, setScheduledFor] = useState('');
  const [needCutlery, setNeedCutlery] = useState(false);

  const systemScheme = useColorScheme();
  const [language, setLanguageState] = useState('en');
  const [themeMode, setThemeModeState] = useState('system'); // 'system' | 'light' | 'dark'
  const [scheduleTick, setScheduleTick] = useState(() => Date.now());
  const [loading, setLoading] = useState(false);
  const [backendOnline, setBackendOnline] = useState(false);
  const [apiBaseUrl, setApiBaseUrlState] = useState(DEFAULT_API_BASE_URL);
  const [syncSource, setSyncSource] = useState('default'); // 'express' | 'vite-db' | 'cache' | 'default'
  const [lastSyncError, setLastSyncError] = useState('');
  const [lastSyncedAt, setLastSyncedAt] = useState('');
  const [hydrated, setHydrated] = useState(false);
  const loadInFlightRef = useRef(false);
  const userRef = useRef(user);
  userRef.current = user;
  const ordersRef = useRef(orders);
  ordersRef.current = orders;
  const cancelledIdsRef = useRef(new Set());

  const isDark = themeMode === 'dark' || (themeMode === 'system' && systemScheme === 'dark');
  const colors = isDark ? darkTheme : lightTheme;

  const setLanguage = (lang) => {
    setLanguageState(lang);
    AsyncStorage.setItem(LANG_KEY, lang).catch(() => {});
  };

  const setThemeMode = useCallback((mode) => {
    const next = mode === 'dark' || mode === 'light' || mode === 'system' ? mode : 'system';
    setThemeModeState(next);
    AsyncStorage.setItem(THEME_KEY, next).catch(() => {});
  }, []);

  const showDialog = useCallback((config) => {
    setDialogState({
      visible: true,
      title: config?.title || 'Notice',
      message: config?.message || '',
      highlightNote: config?.highlightNote || '',
      tone: config?.tone || 'info',
      confirmText: config?.confirmText || 'OK',
      cancelText: config?.cancelText || '',
      onConfirm: config?.onConfirm,
      onCancel: config?.onCancel,
    });
  }, []);

  const hideDialog = useCallback(() => {
    setDialogState((prev) => ({ ...prev, visible: false }));
  }, []);

  const setLocation = async (loc) => {
    setSavedLocation(loc);
    setEditingLocation(false);
    await AsyncStorage.setItem(LOCATION_KEY, JSON.stringify(loc)).catch(() => {});
  };

  const setTipAmount = useCallback((val) => {
    setTipAmountState(sanitizeMoney(val));
  }, []);

  const setWalletApplied = useCallback(
    (val) => {
      const clean = sanitizeMoney(val);
      const maxAvail = Math.max(0, round2(Number(user?.walletBalance || 0)));
      setWalletAppliedState(round2(Math.min(clean, maxAvail)));
    },
    [user?.walletBalance]
  );

  const updateUser = useCallback(async (nextUser) => {
    setUserState(nextUser);
    await setStoredUser(nextUser).catch(() => {});
  }, []);

  // Sync Delivery Scratch Cards + Auto-Expiry on Wallet Vouchers
  useEffect(() => {
    if (!user) return undefined;
    const runSync = () => {
      const res = syncDeliveredScratchCards(user, orders, appFeatures, Date.now());
      if (res.changed) {
        updateUser(res.nextUser);
      }
    };
    runSync();
    const timer = setInterval(runSync, 60000);
    return () => clearInterval(timer);
  }, [user, orders, appFeatures, updateUser]);

  const claimScratchCard = useCallback(
    async (cardId) => {
      if (!user) return { ok: false, reason: 'Please log in first.' };
      const res = claimScratchCardForUser(user, cardId, Date.now());
      if (res.nextUser && res.nextUser !== user) {
        await updateUser(res.nextUser);
      }
      return res;
    },
    [user, updateUser]
  );

  const topupWalletOnline = useCallback(
    async (amount, paymentMethodLabel = 'Online UPI / Card') => {
      if (!user) return { ok: false, reason: 'Please log in first.' };
      const res = applyOnlineTopupForUser(user, amount, paymentMethodLabel, appFeatures);
      if (res.ok && res.nextUser) {
        await updateUser(res.nextUser);
      }
      return res;
    },
    [user, appFeatures, updateUser]
  );

  const logout = async () => {
    await mobileApi.auth.logout();
    setUserState(null);
  };

  const persistCatalogCache = useCallback((snapshot) => {
    AsyncStorage.setItem(CATALOG_CACHE_KEY, JSON.stringify(snapshot)).catch(() => {});
  }, []);

  const applyCatalogSnapshot = useCallback((snap) => {
    if (!snap || typeof snap !== 'object') return;
    if (snap.categories?.length) setCategories(snap.categories);
    if (snap.foodCategories?.length) setFoodCategories(snap.foodCategories);
    if (snap.banners?.length) setBanners(snap.banners);
    if (snap.shops?.length) setRawShops(snap.shops);
    if (snap.foodItems?.length) setRawFoodItems(snap.foodItems);
    if (snap.coupons?.length) setCoupons(snap.coupons);
    if (snap.zones?.length) setZones(snap.zones);
    if (snap.terms?.length) setTerms(snap.terms);
    if (snap.appFeatures && typeof snap.appFeatures === 'object') {
      setAppFeatures((prev) => ({ ...prev, ...snap.appFeatures }));
    }
  }, []);

  const ensureCustomerToken = useCallback(async () => {
    const existing = await getToken();
    if (existing) return existing;
    const currentUser = userRef.current;
    const contactVal = currentUser?.phone || currentUser?.contact || currentUser?.email;
    if (!contactVal) return '';
    try {
      const res = await mobileApi.auth.verifyOtp(
        contactVal,
        '1234',
        currentUser?.name || 'Zu Customer'
      );
      if (res?.token) return res.token;
    } catch {
      // backend still unreachable
    }
    return '';
  }, []);

  const reconcileOrders = useCallback((remoteList, remainingPending = []) => {
    const localCancelledMap = new Map();
    (ordersRef.current || []).forEach((o) => {
      if (o && (o.status === 'Cancelled' || cancelledIdsRef.current.has(o.id))) {
        localCancelledMap.set(o.id, o);
      }
    });
    const merged = [];
    const seen = new Set();
    (remainingPending || []).forEach((o) => {
      if (!o?.id || cancelledIdsRef.current.has(o.id) || o.status === 'Cancelled') return;
      seen.add(o.id);
      merged.push(o);
    });
    (remoteList || []).forEach((o) => {
      if (!o?.id || seen.has(o.id)) return;
      seen.add(o.id);
      const localCancelled = localCancelledMap.get(o.id);
      if (
        (cancelledIdsRef.current.has(o.id) || localCancelled?.cancelledBy === 'customer') &&
        o.status !== 'Delivered' &&
        o.status !== 'Cancelled'
      ) {
        merged.push({
          ...o,
          status: 'Cancelled',
          cancelledBy: localCancelled?.cancelledBy || 'customer',
          cancelledAt: localCancelled?.cancelledAt || o.cancelledAt || new Date().toISOString(),
          statusUpdatedAt:
            localCancelled?.statusUpdatedAt || o.statusUpdatedAt || new Date().toISOString(),
          walletRefunded: Boolean(localCancelled?.walletRefunded || o.walletRefunded),
        });
        return;
      }
      merged.push(
        o.status === 'Delivered' && !o.deliveredAt
          ? { ...o, deliveredAt: o.settledAt || o.statusUpdatedAt || o.createdAt }
          : o
      );
    });
    // Preserve any local-only cancelled orders created offline that backend doesn't have yet
    localCancelledMap.forEach((locOrd, id) => {
      if (!seen.has(id)) {
        seen.add(id);
        merged.push(locOrd);
      }
    });
    return merged;
  }, []);

  const flushPendingOrders = useCallback(async () => {
    try {
      const [rawOrders, rawCancels] = await Promise.all([
        AsyncStorage.getItem(PENDING_ORDERS_KEY),
        AsyncStorage.getItem(PENDING_CANCELS_KEY),
      ]);
      const pendingOrders = rawOrders ? JSON.parse(rawOrders) : [];
      const pendingCancels = rawCancels ? JSON.parse(rawCancels) : [];
      const cancelSet = new Set(Array.isArray(pendingCancels) ? pendingCancels : []);
      cancelSet.forEach((id) => cancelledIdsRef.current.add(id));

      // Drop offline-created orders that the customer already cancelled before sync
      const filteredOrders = Array.isArray(pendingOrders)
        ? pendingOrders.filter((o) => o?.id && !cancelSet.has(o.id))
        : [];
      if (filteredOrders.length !== (Array.isArray(pendingOrders) ? pendingOrders.length : 0)) {
        await AsyncStorage.setItem(PENDING_ORDERS_KEY, JSON.stringify(filteredOrders)).catch(() => {});
      }

      if (filteredOrders.length === 0 && cancelSet.size === 0) return [];
      const token = await ensureCustomerToken();
      if (!token) return filteredOrders;

      const remainingOrders = [];
      for (const ord of filteredOrders) {
        try {
          await mobileApi.orders.create(ord);
        } catch {
          remainingOrders.push(ord);
        }
      }
      await AsyncStorage.setItem(PENDING_ORDERS_KEY, JSON.stringify(remainingOrders)).catch(() => {});

      if (cancelSet.size > 0) {
        const remainingCancels = [];
        for (const cancelId of cancelSet) {
          try {
            await mobileApi.orders.cancel(cancelId);
          } catch (err) {
            // Keep retrying unless order doesn't exist remotely (404)
            if (err?.status !== 404) {
              remainingCancels.push(cancelId);
            }
          }
        }
        await AsyncStorage.setItem(PENDING_CANCELS_KEY, JSON.stringify(remainingCancels)).catch(() => {});
      }

      return remainingOrders;
    } catch {
      return [];
    }
  }, [ensureCustomerToken]);

  const loadAll = useCallback(async () => {
    if (loadInFlightRef.current) return;
    loadInFlightRef.current = true;
    setLoading(true);
    let safetyTimer = null;
    const runSync = async () => {
      try {
        const [cats, fCats, bans, shps, items, coups, zns, trms, feats] = await Promise.all([
          mobileApi.catalog.getCategories(),
          mobileApi.catalog.getFoodCategories(),
          mobileApi.catalog.getBanners(),
          mobileApi.catalog.getShops(),
          mobileApi.catalog.getFoodItems(),
          mobileApi.catalog.getCoupons(),
          mobileApi.catalog.getZones(),
          mobileApi.catalog.getTerms().catch(() => ({ data: [] })),
          mobileApi.catalog.getAppFeatures().catch(() => ({ data: null })),
        ]);
        const snap = {
          categories: cats.data || [],
          foodCategories: fCats.data || [],
          banners: bans.data || [],
          shops: shps.data || [],
          foodItems: items.data || [],
          coupons: coups.data || [],
          zones: zns.data || [],
          terms: trms?.data || [],
          appFeatures: feats?.data || null,
        };
        applyCatalogSnapshot(snap);
        persistCatalogCache(snap);
        setBackendOnline(true);
        setSyncSource('express');
        setLastSyncError('');
        setLastSyncedAt(new Date().toISOString());

        const remainingPending = await flushPendingOrders();
        const token = await getToken();
        if (token) {
          try {
            const ordRes = await mobileApi.orders.list();
            if (Array.isArray(ordRes?.data)) {
              const merged = reconcileOrders(ordRes.data, remainingPending);
              setOrders(merged);
              AsyncStorage.setItem(ORDERS_KEY, JSON.stringify(merged)).catch(() => {});
            }
          } catch {
            // keep local orders
          }
        }
      } catch (err) {
        const sharedDb = await fetchSharedDbFallback();
        if (sharedDb?.data) {
          const db = sharedDb.data;
          const snap = {
            categories: db.zu_online_categories || [],
            foodCategories: db.zu_online_food_categories || [],
            banners: db.zu_online_banners || [],
            shops: db.zu_online_shops || [],
            foodItems: db.zu_online_food_items || [],
            coupons: db.zu_online_coupons || [],
            zones: db.zu_online_zones || [],
            terms: db.zu_online_terms || [],
            appFeatures: db.zu_online_app_features || null,
          };
          applyCatalogSnapshot(snap);
          persistCatalogCache(snap);
          if (Array.isArray(db.zu_online_orders)) {
            const merged = reconcileOrders(db.zu_online_orders, []);
            setOrders(merged);
            AsyncStorage.setItem(ORDERS_KEY, JSON.stringify(merged)).catch(() => {});
          }
          setBackendOnline(true);
          setSyncSource('vite-db');
          setLastSyncError('');
          setLastSyncedAt(new Date().toISOString());
        } else {
          setBackendOnline(false);
          setLastSyncError(err?.message || 'Cannot reach backend server');
        }
      }
    };

    try {
      await Promise.race([
        runSync(),
        new Promise((resolve) => {
          safetyTimer = setTimeout(resolve, 10000);
        }),
      ]);
    } finally {
      if (safetyTimer) clearTimeout(safetyTimer);
      setLoading(false);
      loadInFlightRef.current = false;
    }
  }, [applyCatalogSnapshot, persistCatalogCache, flushPendingOrders, reconcileOrders]);

  const updateApiBaseUrl = useCallback(
    async (nextUrl) => {
      const resolved = await persistApiBaseUrl(nextUrl);
      setApiBaseUrlState(resolved);
      await loadAll();
      return resolved;
    },
    [loadAll]
  );

  useEffect(() => {
    (async () => {
      try {
        const activeUrl = await initApiBaseUrl();
        setApiBaseUrlState(activeUrl);
        const [
          savedUser,
          savedCart,
          savedOrders,
          savedLoc,
          savedFavs,
          savedTickets,
          savedRevs,
          savedLang,
          savedTheme,
          cachedCatalog,
          savedPendingCancels,
        ] = await Promise.all([
          getStoredUser(),
          AsyncStorage.getItem(CART_KEY),
          AsyncStorage.getItem(ORDERS_KEY),
          AsyncStorage.getItem(LOCATION_KEY),
          AsyncStorage.getItem(FAV_SHOPS_KEY),
          AsyncStorage.getItem(TICKETS_KEY),
          AsyncStorage.getItem(REVIEWS_KEY),
          AsyncStorage.getItem(LANG_KEY),
          AsyncStorage.getItem(THEME_KEY),
          AsyncStorage.getItem(CATALOG_CACHE_KEY),
          AsyncStorage.getItem(PENDING_CANCELS_KEY),
        ]);
        const parsedCancels = safeJsonParse(savedPendingCancels, []);
        if (Array.isArray(parsedCancels)) {
          parsedCancels.forEach((id) => cancelledIdsRef.current.add(id));
        }
        if (savedUser) setUserState(savedUser);
        const parsedCart = safeJsonParse(savedCart, null);
        if (Array.isArray(parsedCart)) setCart(parsedCart);
        const parsedOrders = safeJsonParse(savedOrders, null);
        if (Array.isArray(parsedOrders)) setOrders(parsedOrders);
        const parsedLoc = safeJsonParse(savedLoc, null);
        if (parsedLoc && typeof parsedLoc === 'object' && parsedLoc.label) {
          setSavedLocation(parsedLoc);
        }
        const parsedFavs = safeJsonParse(savedFavs, null);
        if (Array.isArray(parsedFavs)) setFavShopIds(parsedFavs);
        const parsedTickets = safeJsonParse(savedTickets, null);
        if (Array.isArray(parsedTickets)) setSupportTickets(parsedTickets);
        const parsedRevs = safeJsonParse(savedRevs, null);
        if (Array.isArray(parsedRevs)) setReviews(parsedRevs);
        if (savedLang) setLanguageState(savedLang);
        if (savedTheme === 'dark' || savedTheme === 'light' || savedTheme === 'system') {
          setThemeModeState(savedTheme);
        }
        const parsedCatSnap = safeJsonParse(cachedCatalog, null);
        if (parsedCatSnap && typeof parsedCatSnap === 'object') {
          applyCatalogSnapshot(parsedCatSnap);
          setSyncSource('cache');
        }
      } catch {
        // ignore storage parse errors
      } finally {
        setHydrated(true);
      }
      await loadAll();
    })();
  }, [applyCatalogSnapshot, loadAll]);

  const refreshOrdersOnly = useCallback(async () => {
    if (loadInFlightRef.current) return;
    try {
      const remainingPending = await flushPendingOrders();
      const token = await getToken();
      let remoteList = null;
      if (token) {
        try {
          const ordRes = await mobileApi.orders.list();
          if (Array.isArray(ordRes?.data)) {
            remoteList = ordRes.data;
          }
        } catch {
          // fallback to shared DB below
        }
      }
      if (!remoteList) {
        const sharedDb = await fetchSharedDbFallback();
        if (Array.isArray(sharedDb?.data?.zu_online_orders)) {
          remoteList = sharedDb.data.zu_online_orders;
        }
      }
      if (Array.isArray(remoteList)) {
        const merged = reconcileOrders(remoteList, remainingPending);
        setOrders(merged);
        AsyncStorage.setItem(ORDERS_KEY, JSON.stringify(merged)).catch(() => {});
      }
    } catch {
      // ignore offline poll failure
    }
  }, [flushPendingOrders, reconcileOrders]);

  useEffect(() => {
    const socket = getMobileSocket();
    const refresh = () => loadAll();
    const refreshOrders = () => refreshOrdersOnly();
    const orderEvents = ['order:created', 'order:updated', 'order:chat'];
    const catalogEvents = [
      'sync:shops',
      'sync:foodItems',
      'sync:banners',
      'sync:categories',
      'sync:foodCategories',
      'sync:coupons',
      'sync:zones',
      'sync:appFeatures',
    ];
    orderEvents.forEach((ev) => socket.on(ev, refreshOrders));
    catalogEvents.forEach((ev) => socket.on(ev, refresh));
    const timer = setInterval(() => setScheduleTick(Date.now()), 30000);
    const pollTimer = setInterval(() => refreshOrdersOnly(), 20000);
    const appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') loadAll();
    });
    return () => {
      orderEvents.forEach((ev) => socket.off(ev, refreshOrders));
      catalogEvents.forEach((ev) => socket.off(ev, refresh));
      clearInterval(timer);
      clearInterval(pollTimer);
      appStateSub?.remove?.();
    };
  }, [loadAll, refreshOrdersOnly, apiBaseUrl]);

  // Match Website: filter out pending shops/items & evaluate live Store Config + Mon-Sun weeklySchedule
  const shops = useMemo(
    () =>
      rawShops
        .filter((s) => s.approvalStatus !== 'pending')
        .map((s) => ({
          ...s,
          isOpen: isShopCurrentlyOpen(s, new Date(scheduleTick)),
        })),
    [rawShops, scheduleTick]
  );

  const foodItems = useMemo(
    () => rawFoodItems.filter((f) => f.approvalStatus !== 'pending'),
    [rawFoodItems]
  );

  const persistCart = (next) => {
    AsyncStorage.setItem(CART_KEY, JSON.stringify(next)).catch(() => {});
    return next;
  };

  const buildCartEntry = (item, shop, customization = null) => {
    const variantLabel = customization?.variant?.label || '';
    const addons = customization?.addons || [];
    const addonLabels = addons.map((a) => a.label).filter(Boolean).join(', ');
    const addonTotal = addons.reduce((s, a) => s + Number(a.price || 0), 0);
    const unitPrice = Number(customization?.variant?.price ?? item.price) + addonTotal;
    const cartKey = `${item.id}::${variantLabel}::${addonLabels}`;
    const resolvedShop = shop || shops.find((s) => s.id === item.shopId);
    const qtyToAdd = Math.max(1, Number(customization?.qty || 1));

    return {
      cartKey,
      id: item.id,
      name: variantLabel ? `${item.name} (${variantLabel})` : item.name,
      addonsText: addonLabels,
      price: Number(unitPrice.toFixed(2)),
      originalPrice: item.originalPrice ? Number(item.originalPrice) : undefined,
      maxPurchaseLimit: Number(item.maxPurchaseLimit || 0),
      qty: qtyToAdd,
      shopId: item.shopId || resolvedShop?.id || 'shop-1',
      shopName: resolvedShop?.name || item.restaurant || 'Zu Partner',
      emoji: item.emoji || '🍽️',
      image: item.image || '',
    };
  };

  const addToCart = (itemOrKey, shop = null, customization = null) => {
    if (typeof itemOrKey === 'string') {
      haptic.medium();
      setCart((prev) => {
        const next = prev.map((c) => {
          if ((c.cartKey || c.id) !== itemOrKey) return c;
          const cap = Number(c.maxPurchaseLimit || 0);
          if (cap > 0 && c.qty >= cap) return c;
          return { ...c, qty: c.qty + 1 };
        });
        return persistCart(next);
      });
      return;
    }

    haptic.medium();
    const entry = buildCartEntry(itemOrKey, shop, customization);

    setCart((prev) => {
      if (prev.length > 0 && prev[0].shopId && entry.shopId && prev[0].shopId !== entry.shopId) {
        setPendingShopSwitch({
          existingShopName: prev[0].shopName || 'previous shop',
          newShopName: entry.shopName || 'this shop',
          entry,
        });
        return prev;
      }

      const existing = prev.find((c) => (c.cartKey || c.id) === entry.cartKey);
      const cap = Number(entry.maxPurchaseLimit || 0);
      const next = existing
        ? prev.map((c) => {
            if ((c.cartKey || c.id) !== entry.cartKey) return c;
            const nextQty = c.qty + entry.qty;
            return { ...c, qty: cap > 0 ? Math.min(cap, nextQty) : nextQty };
          })
        : [...prev, entry];
      return persistCart(next);
    });
  };

  const confirmShopSwitch = () => {
    if (!pendingShopSwitch?.entry) {
      setPendingShopSwitch(null);
      return;
    }
    const next = [pendingShopSwitch.entry];
    setCart(persistCart(next));
    setPendingShopSwitch(null);
  };

  const cancelShopSwitch = () => setPendingShopSwitch(null);

  const updateCartQty = (cartKeyOrId, delta) => {
    haptic.selection();
    setCart((prev) => {
      const next = prev
        .map((c) => {
          if ((c.cartKey || c.id) !== cartKeyOrId) return c;
          const cap = Number(c.maxPurchaseLimit || 0);
          const nextQty = c.qty + delta;
          if (cap > 0 && delta > 0 && nextQty > cap) return c;
          return { ...c, qty: nextQty };
        })
        .filter((c) => c.qty > 0);
      if (next.length === 0) {
        setAppliedCoupon('');
        setWalletAppliedState(0);
        if (!autoTipEnabled) setTipAmountState(0);
      }
      return persistCart(next);
    });
  };

  const deleteCartItem = (cartKeyOrId) => {
    haptic.light();
    setCart((prev) => {
      const next = prev.filter((c) => (c.cartKey || c.id) !== cartKeyOrId);
      if (next.length === 0) {
        setAppliedCoupon('');
        setWalletAppliedState(0);
        if (!autoTipEnabled) setTipAmountState(0);
      }
      return persistCart(next);
    });
  };

  const clearCart = () => {
    haptic.light();
    setCart([]);
    setAppliedCoupon('');
    if (!autoTipEnabled) setTipAmountState(0);
    setWalletAppliedState(0);
    setRestaurantNote('');
    setDeliveryNote('');
    setOrderType('delivery');
    setScheduledFor('');
    setNeedCutlery(false);
    AsyncStorage.removeItem(CART_KEY).catch(() => {});
  };

  const getItemQty = (baseId) => {
    return cart.reduce((sum, c) => (c.id === baseId ? sum + c.qty : sum), 0);
  };

  const toggleFavShop = (shopId) => {
    haptic.medium();
    setFavShopIds((prev) => {
      const next = prev.includes(shopId) ? prev.filter((id) => id !== shopId) : [...prev, shopId];
      AsyncStorage.setItem(FAV_SHOPS_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  const completeOrder = async ({ items, shopName, bill, paymentMethod, paymentStatus }) => {
    const first = items[0] || {};
    const orderPayload = {
      id: `ORD-${Date.now().toString().slice(-6)}`,
      customerName: user?.name || 'Zu Customer',
      customerPhone: user?.phone || '',
      customerEmail: user?.email || '',
      customer: user?.contact || user?.phone || user?.email || '',
      location: savedLocation?.label || 'Malta',
      shopId: first.shopId || 'shop-1',
      shopName: shopName || first.shopName || 'zu Kitchen',
      items,
      subtotal: bill.itemSubtotal,
      couponCode: bill.coupon?.code || '',
      discount: bill.couponDiscount,
      gst: bill.gst,
      deliveryFee: bill.deliveryFee,
      platformFee: bill.platformFee,
      tip: bill.tip,
      walletUsed: bill.walletUsed,
      orderType: orderType || 'delivery',
      scheduledFor: scheduledFor || '',
      needCutlery: Boolean(needCutlery),
      total: bill.grandTotal,
      savedAmount: bill.totalSaved,
      paymentMethod,
      paymentStatus,
      restaurantNote,
      deliveryNote,
      status: 'Pending',
      chatThreads: { customer: [], shop: [], boy: [] },
      createdAt: new Date().toISOString(),
    };

    const actualWalletDeducted =
      bill.walletUsed > 0 && user
        ? round2(Math.min(bill.walletUsed, Math.max(0, Number(user.walletBalance || 0))))
        : 0;

    if (actualWalletDeducted > 0 && user) {
      const updatedUser = {
        ...user,
        walletBalance: round2(Math.max(0, Number(user.walletBalance || 0) - actualWalletDeducted)),
        walletHistory: [
          {
            id: `w-ord-${Date.now()}`,
            title: `Order ${orderPayload.id} Wallet Payment`,
            amount: actualWalletDeducted,
            type: 'debit',
            date: new Date().toISOString(),
          },
          ...(user.walletHistory || []),
        ],
      };
      setUserState(updatedUser);
      setStoredUser(updatedUser).catch(() => {});
    }

    // Optimistic instant local commit so Order Confirmed screen appears in <30ms
    haptic.success();
    setOrders((prev) => {
      const next = [orderPayload, ...prev.filter((o) => o.id !== orderPayload.id)];
      AsyncStorage.setItem(ORDERS_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
    clearCart();

    // Non-blocking background sync with auto-JWT + pending retry queue
    (async () => {
      let synced = false;
      try {
        await ensureCustomerToken();
        const res = await mobileApi.orders.create(orderPayload);
        if (res.data) {
          synced = true;
          setOrders((prev) => {
            const next = prev.map((o) => (o.id === res.data.id ? res.data : o));
            AsyncStorage.setItem(ORDERS_KEY, JSON.stringify(next)).catch(() => {});
            return next;
          });
        }
      } catch {
        // Queue for automatic retry on next sync
      }

      if (!synced) {
        try {
          const rawPend = await AsyncStorage.getItem(PENDING_ORDERS_KEY);
          const curPend = rawPend ? JSON.parse(rawPend) : [];
          const nextPend = [orderPayload, ...curPend.filter((o) => o.id !== orderPayload.id)];
          await AsyncStorage.setItem(PENDING_ORDERS_KEY, JSON.stringify(nextPend));
        } catch {
          // ignore
        }
      }
    })();

    return orderPayload;
  };

  const cancelCustomerOrder = async (orderId) => {
    const target = (ordersRef.current || []).find((o) => o.id === orderId);
    if (!target) return { ok: false, reason: 'Order not found' };
    if (
      target.status === 'Delivered' ||
      target.status === 'Cancelled' ||
      target.status === 'Rejected'
    ) {
      return { ok: false, reason: `Order already ${target.status}` };
    }

    haptic.warning();
    cancelledIdsRef.current.add(orderId);
    try {
      const rawCancels = await AsyncStorage.getItem(PENDING_CANCELS_KEY);
      const curCancels = safeJsonParse(rawCancels, []);
      const nextCancels = Array.from(new Set([...(Array.isArray(curCancels) ? curCancels : []), orderId]));
      await AsyncStorage.setItem(PENDING_CANCELS_KEY, JSON.stringify(nextCancels));

      const rawPend = await AsyncStorage.getItem(PENDING_ORDERS_KEY);
      const curPend = safeJsonParse(rawPend, []);
      if (Array.isArray(curPend) && curPend.some((o) => o.id === orderId)) {
        await AsyncStorage.setItem(
          PENDING_ORDERS_KEY,
          JSON.stringify(curPend.filter((o) => o.id !== orderId))
        );
      }
    } catch {
      // ignore storage failure
    }

    const nowIso = new Date().toISOString();
    const cancelMsg = {
      id: `STAT-${Date.now()}`,
      text: `❌ Order ${orderId} was cancelled by customer.`,
      sentAt: nowIso,
    };
    const refundAmt = round2(Math.max(0, Number(target.walletUsed || 0)));
    const currentUser = userRef.current;
    const shouldRefundLocal = refundAmt > 0 && !target.walletRefunded;

    setOrders((prev) => {
      const next = prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: 'Cancelled',
              cancelledBy: 'customer',
              cancelledAt: nowIso,
              statusUpdatedAt: nowIso,
              walletRefunded: shouldRefundLocal ? true : Boolean(o.walletRefunded),
              adminMessages: [cancelMsg, ...(o.adminMessages || [])],
            }
          : o
      );
      AsyncStorage.setItem(ORDERS_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });

    if (shouldRefundLocal && currentUser) {
      const nextBal = round2(Math.max(0, Number(currentUser.walletBalance || 0)) + refundAmt);
      await updateUser({
        ...currentUser,
        walletBalance: nextBal,
        walletHistory: [
          {
            id: `w-ref-${Date.now()}`,
            title: `Refund for cancelled order ${orderId}`,
            amount: refundAmt,
            type: 'credit',
            date: nowIso,
          },
          ...(currentUser.walletHistory || []),
        ],
      });
    }

    try {
      await ensureCustomerToken();
      await mobileApi.orders.cancel(orderId);
      const rawCancels = await AsyncStorage.getItem(PENDING_CANCELS_KEY);
      const curCancels = safeJsonParse(rawCancels, []);
      if (Array.isArray(curCancels) && curCancels.includes(orderId)) {
        await AsyncStorage.setItem(
          PENDING_CANCELS_KEY,
          JSON.stringify(curCancels.filter((id) => id !== orderId))
        );
      }
    } catch {
      // keep queued in PENDING_CANCELS_KEY for automatic retry on next sync
    }
    return { ok: true, refunded: shouldRefundLocal ? refundAmt : 0 };
  };

  // Alias kept only so any existing caller cancels safely instead of deleting
  const deleteCustomerOrder = cancelCustomerOrder;

  const addSupportTicket = (ticket) => {
    const newTicket = {
      id: `TKT-${Date.now().toString().slice(-4)}`,
      customerName: user?.name || 'Customer',
      status: 'Open',
      createdAt: new Date().toISOString(),
      ...ticket,
    };
    setSupportTickets((prev) => {
      const next = [newTicket, ...prev];
      AsyncStorage.setItem(TICKETS_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  const addReview = (rev) => {
    const newRev = {
      id: `REV-${Date.now().toString().slice(-4)}`,
      customerName: user?.name || 'Customer',
      createdAt: new Date().toISOString(),
      ...rev,
    };
    setReviews((prev) => {
      const next = [newRev, ...prev];
      AsyncStorage.setItem(REVIEWS_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  return (
    <AppContext.Provider
      value={{
        hydrated,
        showSplash,
        finishSplash: () => setShowSplash(false),
        user,
        setUser: updateUser,
        logout,
        location: savedLocation || { label: 'Sliema, Malta', zone: 'Sliema', lat: 35.9122, lng: 14.5041 },
        savedLocation,
        setLocation,
        editingLocation,
        setEditingLocation,
        categories,
        foodCategories,
        banners,
        shops,
        foodItems,
        coupons,
        zones,
        terms,
        orders,
        setOrders,
        completeOrder,
        cancelCustomerOrder,
        deleteCustomerOrder,
        supportTickets,
        addSupportTicket,
        reviews,
        addReview,
        favShopIds,
        toggleFavShop,
        appFeatures,
        cart,
        addToCart,
        updateCartQty,
        deleteCartItem,
        clearCart,
        getItemQty,
        pendingShopSwitch,
        confirmShopSwitch,
        cancelShopSwitch,
        dialogState,
        showDialog,
        hideDialog,
        appliedCoupon,
        setAppliedCoupon,
        tipAmount,
        setTipAmount,
        autoTipEnabled,
        setAutoTipEnabled,
        walletApplied,
        setWalletApplied,
        restaurantNote,
        setRestaurantNote,
        deliveryNote,
        setDeliveryNote,
        orderType,
        setOrderType,
        scheduledFor,
        setScheduledFor,
        needCutlery,
        setNeedCutlery,
        language,
        setLanguage,
        themeMode,
        setThemeMode,
        isDark,
        colors,
        loading,
        backendOnline,
        apiBaseUrl,
        updateApiBaseUrl,
        syncSource,
        lastSyncError,
        lastSyncedAt,
        refreshAll: loadAll,
        refreshOrdersOnly,
        claimScratchCard,
        topupWalletOnline,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
