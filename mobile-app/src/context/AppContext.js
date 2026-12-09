import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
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
import { getMobileSocket, getStoredUser, getToken, mobileApi, setStoredUser } from '../services/api';
import { isShopCurrentlyOpen } from '../utils/timeSort';

const AppContext = createContext(null);

const CART_KEY = 'zu_mobile_cart';
const ORDERS_KEY = 'zu_mobile_orders';
const LOCATION_KEY = 'zu_mobile_location';
const FAV_SHOPS_KEY = 'zu_mobile_fav_shops';
const TICKETS_KEY = 'zu_mobile_tickets';
const REVIEWS_KEY = 'zu_mobile_reviews';
const LANG_KEY = 'zu_mobile_language';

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
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [tipAmount, setTipAmount] = useState(0);
  const [walletApplied, setWalletApplied] = useState(0);
  const [restaurantNote, setRestaurantNote] = useState('');
  const [deliveryNote, setDeliveryNote] = useState('');
  const [orderType, setOrderType] = useState('delivery'); // 'delivery' | 'takeaway'
  const [scheduledFor, setScheduledFor] = useState('');
  const [needCutlery, setNeedCutlery] = useState(false);

  const [language, setLanguageState] = useState('en');
  const [scheduleTick, setScheduleTick] = useState(() => Date.now());
  const [loading, setLoading] = useState(false);
  const [backendOnline, setBackendOnline] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const setLanguage = (lang) => {
    setLanguageState(lang);
    AsyncStorage.setItem(LANG_KEY, lang).catch(() => {});
  };

  const setLocation = async (loc) => {
    setSavedLocation(loc);
    setEditingLocation(false);
    await AsyncStorage.setItem(LOCATION_KEY, JSON.stringify(loc)).catch(() => {});
  };

  const updateUser = async (nextUser) => {
    setUserState(nextUser);
    await setStoredUser(nextUser).catch(() => {});
  };

  const logout = async () => {
    await mobileApi.auth.logout();
    setUserState(null);
  };

  const loadAll = useCallback(async () => {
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
      if (cats.data?.length) setCategories(cats.data);
      if (fCats.data?.length) setFoodCategories(fCats.data);
      if (bans.data?.length) setBanners(bans.data);
      if (shps.data?.length) setRawShops(shps.data);
      if (items.data?.length) setRawFoodItems(items.data);
      if (coups.data?.length) setCoupons(coups.data);
      if (zns.data?.length) setZones(zns.data);
      if (trms?.data?.length) setTerms(trms.data);
      if (feats?.data && typeof feats.data === 'object') {
        setAppFeatures((prev) => ({ ...prev, ...feats.data }));
      }
      setBackendOnline(true);

      const token = await getToken();
      if (token) {
        try {
          const ordRes = await mobileApi.orders.list();
          if (ordRes.data) setOrders(ordRes.data);
        } catch {
          // keep local orders
        }
      }
    } catch {
      setBackendOnline(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const [
          savedUser,
          savedCart,
          savedOrders,
          savedLoc,
          savedFavs,
          savedTickets,
          savedRevs,
          savedLang,
        ] = await Promise.all([
          getStoredUser(),
          AsyncStorage.getItem(CART_KEY),
          AsyncStorage.getItem(ORDERS_KEY),
          AsyncStorage.getItem(LOCATION_KEY),
          AsyncStorage.getItem(FAV_SHOPS_KEY),
          AsyncStorage.getItem(TICKETS_KEY),
          AsyncStorage.getItem(REVIEWS_KEY),
          AsyncStorage.getItem(LANG_KEY),
        ]);
        if (savedUser) setUserState(savedUser);
        if (savedCart) setCart(JSON.parse(savedCart));
        if (savedOrders) setOrders(JSON.parse(savedOrders));
        if (savedLoc) setSavedLocation(JSON.parse(savedLoc));
        if (savedFavs) setFavShopIds(JSON.parse(savedFavs));
        if (savedTickets) setSupportTickets(JSON.parse(savedTickets));
        if (savedRevs) setReviews(JSON.parse(savedRevs));
        if (savedLang) setLanguageState(savedLang);
      } catch {
        // ignore storage parse errors
      } finally {
        setHydrated(true);
      }
      await loadAll();
    })();
  }, [loadAll]);

  useEffect(() => {
    const socket = getMobileSocket();
    const refresh = () => loadAll();
    const events = [
      'order:created',
      'order:updated',
      'order:chat',
      'sync:shops',
      'sync:foodItems',
      'sync:banners',
      'sync:categories',
      'sync:foodCategories',
      'sync:coupons',
      'sync:zones',
      'sync:appFeatures',
    ];
    events.forEach((ev) => socket.on(ev, refresh));
    const timer = setInterval(() => setScheduleTick(Date.now()), 30000);
    return () => {
      events.forEach((ev) => socket.off(ev, refresh));
      clearInterval(timer);
    };
  }, [loadAll]);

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
      return persistCart(next);
    });
  };

  const deleteCartItem = (cartKeyOrId) => {
    setCart((prev) => {
      const next = prev.filter((c) => (c.cartKey || c.id) !== cartKeyOrId);
      return persistCart(next);
    });
  };

  const clearCart = () => {
    setCart([]);
    setAppliedCoupon('');
    setTipAmount(0);
    setWalletApplied(0);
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

    if (bill.walletUsed > 0 && user) {
      const updatedUser = {
        ...user,
        walletBalance: Math.max(0, Number(user.walletBalance || 0) - bill.walletUsed),
        walletHistory: [
          {
            id: `w-ord-${Date.now()}`,
            title: `Order ${orderPayload.id} Wallet Payment`,
            amount: bill.walletUsed,
            type: 'debit',
            date: new Date().toISOString(),
          },
          ...(user.walletHistory || []),
        ],
      };
      await updateUser(updatedUser);
    }

    let createdOrder = orderPayload;
    try {
      const res = await mobileApi.orders.create(orderPayload);
      if (res.data) createdOrder = res.data;
    } catch {
      // Offline fallback
    }

    setOrders((prev) => {
      const next = [createdOrder, ...prev.filter((o) => o.id !== createdOrder.id)];
      AsyncStorage.setItem(ORDERS_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });

    clearCart();
    return createdOrder;
  };

  const deleteCustomerOrder = (orderId) => {
    setOrders((prev) => {
      const next = prev.map((o) => (o.id === orderId ? { ...o, customerHidden: true } : o));
      AsyncStorage.setItem(ORDERS_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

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
        appliedCoupon,
        setAppliedCoupon,
        tipAmount,
        setTipAmount,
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
        loading,
        backendOnline,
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
