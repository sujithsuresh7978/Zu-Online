import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { darkTheme, lightTheme } from '../theme';
import {
  DEFAULT_BANNERS,
  DEFAULT_CATEGORIES,
  DEFAULT_COUPONS,
  DEFAULT_FOOD_CATEGORIES,
  DEFAULT_SHOPS,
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

const AppContext = createContext(null);

const CART_KEY = 'zu_mobile_cart';
const ORDERS_KEY = 'zu_mobile_orders';
const PENDING_ORDERS_KEY = 'zu_mobile_pending_orders';
const LOCATION_KEY = 'zu_mobile_location';
const FAV_SHOPS_KEY = 'zu_mobile_fav_shops';
const TICKETS_KEY = 'zu_mobile_tickets';
const REVIEWS_KEY = 'zu_mobile_reviews';
const LANG_KEY = 'zu_mobile_language';
const THEME_KEY = 'zu_mobile_theme_mode';
const CATALOG_CACHE_KEY = 'zu_mobile_catalog_cache';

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
  const [terms, setTerms] = useState([]);
  const [orders, setOrders] = useState(SAMPLE_INITIAL_ORDERS);
  const [supportTickets, setSupportTickets] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [favShopIds, setFavShopIds] = useState([]);
  const [appFeatures, setAppFeatures] = useState({
    superZuEnabled: true,
    heroBannerEnabled: true,
    portionsEnabled: true,
    superZuName: 'Super Zu AI',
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

  const updateUser = async (nextUser) => {
    setUserState(nextUser);
    await setStoredUser(nextUser).catch(() => {});
  };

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
    const contactVal = user?.phone || user?.contact || user?.email || 'test@zuonline.com';
    try {
      const res = await mobileApi.auth.verifyOtp(contactVal, '1234', user?.name || 'Zu Customer');
      if (res?.token) return res.token;
    } catch {
      try {
        const res2 = await mobileApi.auth.loginPassword('test@zuonline.com', 'test1234');
        if (res2?.token) return res2.token;
      } catch {
        // backend still unreachable
      }
    }
    return '';
  }, [user]);

  const flushPendingOrders = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(PENDING_ORDERS_KEY);
      const pending = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(pending) || pending.length === 0) return [];
      const token = await ensureCustomerToken();
      if (!token) return pending;

      const remaining = [];
      for (const ord of pending) {
        try {
          await mobileApi.orders.create(ord);
        } catch {
          remaining.push(ord);
        }
      }
      await AsyncStorage.setItem(PENDING_ORDERS_KEY, JSON.stringify(remaining)).catch(() => {});
      return remaining;
    } catch {
      return [];
    }
  }, [ensureCustomerToken]);

  const loadAll = useCallback(async () => {
    if (loadInFlightRef.current) return;
    loadInFlightRef.current = true;
    setLoading(true);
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
          if (ordRes.data) {
            const merged = [...remainingPending];
            const seen = new Set(merged.map((o) => o.id));
            ordRes.data.forEach((o) => {
              if (!seen.has(o.id)) merged.push(o);
            });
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
          setOrders(db.zu_online_orders);
        }
        setBackendOnline(true);
        setSyncSource('vite-db');
        setLastSyncError('');
        setLastSyncedAt(new Date().toISOString());
      } else {
        setBackendOnline(false);
        setLastSyncError(err?.message || 'Cannot reach backend server');
      }
    } finally {
      setLoading(false);
      loadInFlightRef.current = false;
    }
  }, [applyCatalogSnapshot, persistCatalogCache, flushPendingOrders]);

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
        ]);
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
      if (token) {
        const ordRes = await mobileApi.orders.list();
        if (ordRes.data) {
          const merged = [...remainingPending];
          const seen = new Set(merged.map((o) => o.id));
          ordRes.data.forEach((o) => {
            if (!seen.has(o.id)) merged.push(o);
          });
          setOrders(merged);
          AsyncStorage.setItem(ORDERS_KEY, JSON.stringify(merged)).catch(() => {});
        }
      }
    } catch {
      // ignore offline poll failure
    }
  }, [flushPendingOrders]);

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
    const target = orders.find((o) => o.id === orderId);
    if (!target) return;
    if (
      target.status === 'Delivered' ||
      target.status === 'Cancelled' ||
      target.status === 'Rejected'
    ) {
      return;
    }

    const nowIso = new Date().toISOString();
    const cancelMsg = {
      id: `STAT-${Date.now()}`,
      text: `❌ Order ${orderId} was cancelled by customer.`,
      sentAt: nowIso,
    };
    const refundAmt = round2(Math.max(0, Number(target.walletUsed || 0)));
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

    if (shouldRefundLocal && user) {
      const nextBal = round2(Math.max(0, Number(user.walletBalance || 0)) + refundAmt);
      await updateUser({
        ...user,
        walletBalance: nextBal,
        walletHistory: [
          {
            id: `w-ref-${Date.now()}`,
            title: `Refund for cancelled order ${orderId}`,
            amount: refundAmt,
            type: 'credit',
            date: nowIso,
          },
          ...(user.walletHistory || []),
        ],
      });
    }

    try {
      await mobileApi.orders.cancel(orderId);
    } catch {
      // keep local cancelled status
    }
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
