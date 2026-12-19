import { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, useLocation } from 'react-router-dom';
import SectionErrorBoundary from './shared/components/SectionErrorBoundary';

const CustomerApp = lazy(() => import('./customer-website/CustomerApp'));
const AdminApp = lazy(() => import('./admin-panel/AdminApp'));
import {
  clearStaffSession,
  clearUser,
  getSavedAppFeatures,
  getSavedBanners,
  getSavedCoupons,
  getSavedCategories,
  getSavedCustomers,
  getSavedDeliveryBoys,
  getSavedEmployees,
  getSavedEmpWorkLogs,
  getSavedFoodCategories,
  getSavedFoodItems,
  getSavedLanguage,
  getSavedLocation,
  getSavedOrders,
  getSavedPushNotifications,
  getSavedReviews,
  getSavedShops,
  getSavedSupportTickets,
  getSavedTerms,
  getSavedTheme,
  getSavedUser,
  getSavedZones,
  getStaffSession,
  isStaffSessionExpired,
  mergeAndSaveOrder,
  prependAndSaveOrder,
  saveBanners,
  saveCoupons,
  saveCategories,
  saveCustomers,
  saveDeliveryBoys,
  saveEmployees,
  saveEmpWorkLogs,
  saveFoodCategories,
  saveFoodItems,
  saveLanguage,
  saveLocation,
  saveOrders,
  savePushNotifications,
  saveReviews,
  saveShops,
  saveStaffSession,
  saveSupportTickets,
  saveTerms,
  saveTheme,
  saveUser,
  saveZones,
  saveAppFeatures,
  subscribeSharedSync,
  syncOrdersOnlyFromServer,
  syncWithSharedServer,
} from './shared/services/storage';
import { isShopCurrentlyOpen } from './shared/services/timeSort';
import { syncDeliveredScratchCards } from './shared/services/walletRewards';

function AppCoordinator() {
  const { pathname } = useLocation();

  // Customer states: always show Superhero Splash first on app open,
  // then skip OTP login automatically if customer is already logged in!
  const [user, setUser] = useState(() => getSavedUser());
  const [showSplash, setShowSplash] = useState(true);
  const [savedLocation, setSavedLocation] = useState(() => getSavedLocation());
  const [editingLocation, setEditingLocation] = useState(false);

  // Shared Data & Business Layer
  const [banners, setBanners] = useState(() => getSavedBanners());
  const [coupons, setCoupons] = useState(() => getSavedCoupons());
  const [categories, setCategories] = useState(() => getSavedCategories());
  const [foodCategories, setFoodCategories] = useState(() => getSavedFoodCategories());
  const [shops, setShops] = useState(() => getSavedShops());
  const [foodItems, setFoodItems] = useState(() => getSavedFoodItems());
  const [orders, setOrders] = useState(() => getSavedOrders());
  const [deliveryBoys, setDeliveryBoys] = useState(() => getSavedDeliveryBoys());
  const [zones, setZones] = useState(() => getSavedZones());
  const [supportTickets, setSupportTickets] = useState(() => getSavedSupportTickets());
  const [reviews, setReviews] = useState(() => getSavedReviews());
  const [customersDirectory, setCustomersDirectory] = useState(() => getSavedCustomers());
  const [terms, setTerms] = useState(() => getSavedTerms());
  const [themeMode, setThemeMode] = useState(() => getSavedTheme());
  const [language, setLanguage] = useState(() => getSavedLanguage());
  const [pushNotifications, setPushNotifications] = useState(() => getSavedPushNotifications());
  const [appFeatures, setAppFeatures] = useState(() => getSavedAppFeatures());
  const [scheduleTick, setScheduleTick] = useState(() => Date.now());

  // Live cross-tab & cross-browser sync (so Admin Panel changes reflect immediately in Chrome & all browsers!)
  useEffect(() => {
    const refreshFromLocal = () => {
      setShops(getSavedShops());
      setFoodItems(getSavedFoodItems());
      setFoodCategories(getSavedFoodCategories());
      setCategories(getSavedCategories());
      setBanners(getSavedBanners());
      setCoupons(getSavedCoupons());
      setOrders(getSavedOrders());
      setDeliveryBoys(getSavedDeliveryBoys());
      setZones(getSavedZones());
      setAppFeatures(getSavedAppFeatures());
      setTerms(getSavedTerms());
      setCustomersDirectory(getSavedCustomers());
      setEmployees(getSavedEmployees());
      setEmpWorkLogs(getSavedEmpWorkLogs());
      setSupportTickets(getSavedSupportTickets());
      setReviews(getSavedReviews());
      setPushNotifications(getSavedPushNotifications());
    };

    const pullRemote = () => {
      syncWithSharedServer(refreshFromLocal);
    };

    pullRemote();
    const unsubscribeStream = subscribeSharedSync(refreshFromLocal);
    window.addEventListener('storage', refreshFromLocal);
    window.addEventListener('focus', pullRemote);
    const interval = setInterval(() => setScheduleTick(Date.now()), 30000);
    return () => {
      unsubscribeStream();
      window.removeEventListener('storage', refreshFromLocal);
      window.removeEventListener('focus', pullRemote);
      clearInterval(interval);
    };
  }, []);

  const [cart, setCart] = useState({});
  const [pendingShopSwitch, setPendingShopSwitch] = useState(null);
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [tipAmount, setTipAmount] = useState(0);
  const [walletApplied, setWalletApplied] = useState(0);
  const [restaurantNote, setRestaurantNote] = useState('');
  const [deliveryNote, setDeliveryNote] = useState('');
  const [orderType, setOrderType] = useState('delivery'); // 'delivery' | 'takeaway'
  const [scheduledFor, setScheduledFor] = useState('');
  const [needCutlery, setNeedCutlery] = useState(false);

  // Admin & Staff states
  const [employees, setEmployees] = useState(() => getSavedEmployees());
  const [staffSession, setStaffSession] = useState(() => getStaffSession());
  const [empWorkLogs, setEmpWorkLogs] = useState(() => getSavedEmpWorkLogs());

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const applyResolvedTheme = () => {
      const resolved =
        themeMode === 'system' ? (media.matches ? 'dark' : 'light') : themeMode;
      document.documentElement.setAttribute('data-theme', resolved);
    };
    applyResolvedTheme();
    media.addEventListener('change', applyResolvedTheme);
    return () => media.removeEventListener('change', applyResolvedTheme);
  }, [themeMode]);

  const handleChangeTheme = (mode) => {
    setThemeMode(mode);
    saveTheme(mode);
  };

  const handleChangeLanguage = (langCode) => {
    setLanguage(langCode);
    saveLanguage(langCode);
  };

  // Customers can ONLY cancel active (non-Delivered) orders — never delete or revert status
  const handleCustomerDeleteOrder = (orderId) => {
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
    const refundAmt = Number(target.walletUsed || 0);
    const shouldRefundLocal = refundAmt > 0 && !target.walletRefunded;

    const updated = orders.map((o) =>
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
    setOrders(updated);
    saveOrders(updated);

    if (shouldRefundLocal && user) {
      const nextBal = Math.round((Number(user.walletBalance || 0) + refundAmt + Number.EPSILON) * 100) / 100;
      handleUpdateUser({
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

    api.orders.cancel(orderId).catch(() => {});
  };

  const handleRefreshOrdersOnly = async () => {
    setOrders(getSavedOrders());
    await syncOrdersOnlyFromServer(() => setOrders(getSavedOrders()));
  };

  const syncCustomerToDirectory = (custObj) => {
    setCustomersDirectory((prev) => {
      const key = custObj.contact || custObj.phone || custObj.name;
      const exists = prev.some((c) => (c.contact || c.phone || c.name) === key);
      const next = exists
        ? prev.map((c) => ((c.contact || c.phone || c.name) === key ? { ...c, ...custObj } : c))
        : [custObj, ...prev];
      saveCustomers(next);
      return next;
    });
  };

  const handleLoginSuccess = (loggedInUser) => {
    saveUser(loggedInUser);
    setUser(loggedInUser);
    syncCustomerToDirectory(loggedInUser);
  };

  const handleUpdateUser = (updatedUser) => {
    saveUser(updatedUser);
    setUser(updatedUser);
    syncCustomerToDirectory(updatedUser);
  };

  // Auto-issue scratch cards for Delivered orders meeting Admin threshold & auto-expire lapsed cards
  useEffect(() => {
    if (!user) return undefined;
    const runScratchSync = () => {
      const res = syncDeliveredScratchCards(user, orders, appFeatures, Date.now());
      if (res.changed) {
        saveUser(res.nextUser);
        setUser(res.nextUser);
        syncCustomerToDirectory(res.nextUser);
      }
    };
    runScratchSync();
    const timer = setInterval(runScratchSync, 60000);
    return () => clearInterval(timer);
  }, [user, orders, appFeatures]);

  const handleLogout = () => {
    clearUser();
    setUser(null);
    setShowSplash(true);
  };

  const handleLocationSaved = (loc) => {
    saveLocation(loc);
    setSavedLocation(loc);
    setEditingLocation(false);
  };

  const handleAddToCart = (cartKey, qtyDelta = 1) => {
    const addQty = Math.max(1, Number(qtyDelta || 1));
    const baseId = cartKey.includes('::') ? cartKey.split('::')[0] : cartKey;
    const targetProduct = foodItems.find((f) => f.id === baseId);

    const existingKey = Object.keys(cart).find((k) => Number(cart[k] || 0) > 0);
    if (existingKey && targetProduct) {
      const existingBaseId = existingKey.includes('::') ? existingKey.split('::')[0] : existingKey;
      const existingProduct = foodItems.find((f) => f.id === existingBaseId);
      if (existingProduct && existingProduct.shopId !== targetProduct.shopId) {
        const oldShop = shops.find((s) => s.id === existingProduct.shopId);
        const newShop = shops.find((s) => s.id === targetProduct.shopId);
        setPendingShopSwitch({
          cartKey,
          qtyDelta: addQty,
          itemName: targetProduct.name,
          oldShopName: oldShop?.name || existingProduct.restaurant || 'Previous Shop',
          newShopName: newShop?.name || targetProduct.restaurant || 'New Shop',
        });
        return;
      }
    }

    setCart((prev) => ({ ...prev, [cartKey]: (prev[cartKey] || 0) + addQty }));
  };

  const handleConfirmShopSwitch = () => {
    if (!pendingShopSwitch) return;
    setCart({ [pendingShopSwitch.cartKey]: Math.max(1, Number(pendingShopSwitch.qtyDelta || 1)) });
    setAppliedCoupon('');
    setTipAmount(0);
    setWalletApplied(0);
    setPendingShopSwitch(null);
  };

  const handleCancelShopSwitch = () => {
    setPendingShopSwitch(null);
  };

  const handleRemoveFromCart = (cartKey) => {
    setCart((prev) => {
      const nextQty = (prev[cartKey] || 0) - 1;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[cartKey];
        return copy;
      }
      return { ...prev, [cartKey]: nextQty };
    });
  };

  const handleDeleteCartItem = (cartKey) => {
    setCart((prev) => {
      const copy = { ...prev };
      delete copy[cartKey];
      return copy;
    });
  };

  const handleClearCart = () => {
    setCart({});
    setAppliedCoupon('');
    setTipAmount(0);
    setWalletApplied(0);
    setOrderType('delivery');
    setScheduledFor('');
    setNeedCutlery(false);
  };

  const handleCompleteOrder = ({ items, shopName, bill, paymentMethod, paymentStatus }) => {
    const newOrder = {
      id: `ORD-${Date.now().toString().slice(-6)}`,
      vertical: 'food',
      customerName: user?.name || 'Customer',
      customerPhone: user?.phone || (user?.method === 'phone' ? user?.contact : ''),
      customerEmail: user?.email || (user?.method === 'email' ? user?.contact : ''),
      customer: user?.contact || 'Guest',
      location: savedLocation?.label || 'Unknown',
      shopId: bill.primaryShop?.id || '',
      shopName,
      items: items.map((i) => ({ id: i.id, name: i.name, qty: i.qty, price: i.price })),
      subtotal: bill.itemSubtotal,
      couponCode: bill.coupon?.code || '',
      discount: bill.couponDiscount,
      gst: bill.gst,
      deliveryFee: bill.deliveryFee,
      platformFee: bill.platformFee,
      tip: bill.tip,
      walletUsed: bill.walletUsed,
      restaurantNote,
      deliveryNote,
      orderType: orderType || 'delivery',
      scheduledFor: scheduledFor || '',
      needCutlery: Boolean(needCutlery),
      total: bill.grandTotal,
      savedAmount: bill.totalSaved,
      paymentMethod,
      paymentStatus,
      status: 'Pending',
      deliveryBoyId: '',
      chatThreads: { customer: [], shop: [], boy: [] },
      adminMessages: [],
      createdAt: new Date().toISOString(),
    };
    const updated = prependAndSaveOrder(newOrder);
    setOrders(updated);

    if (bill.walletUsed > 0 && user) {
      const updatedUser = {
        ...user,
        walletBalance: Math.max(0, Number(user.walletBalance || 0) - bill.walletUsed),
        walletHistory: [
          {
            id: `w-deb-${Date.now()}`,
            title: `Paid for ${newOrder.id}`,
            amount: bill.walletUsed,
            type: 'debit',
            date: new Date().toISOString(),
          },
          ...(user.walletHistory || []),
        ],
      };
      saveUser(updatedUser);
      setUser(updatedUser);
      syncCustomerToDirectory(updatedUser);
    }

    setCart({});
    setAppliedCoupon('');
    setTipAmount(0);
    setWalletApplied(0);
    setRestaurantNote('');
    setDeliveryNote('');
    setOrderType('delivery');
    setScheduledFor('');
    setNeedCutlery(false);
    return newOrder;
  };

  const handleAddSupportTicket = (ticket) => {
    const updated = [ticket, ...supportTickets];
    setSupportTickets(updated);
    saveSupportTickets(updated);
  };

  const handleAddReview = (review) => {
    const updated = [review, ...reviews];
    setReviews(updated);
    saveReviews(updated);
  };

  const handleStaffLogin = (emp) => {
    const stampedSession = saveStaffSession(emp);
    setStaffSession(stampedSession);
    const newLog = {
      id: `WLOG-${Date.now()}`,
      employeeId: emp.id,
      employeeName: emp.name,
      clockInAt: new Date().toISOString(),
      clockOutAt: null,
      durationMinutes: 0,
    };
    const updatedLogs = [newLog, ...empWorkLogs];
    setEmpWorkLogs(updatedLogs);
    saveEmpWorkLogs(updatedLogs);
  };

  const handleStaffLogout = () => {
    if (staffSession) {
      const now = Date.now();
      const updatedLogs = empWorkLogs.map((log) => {
        if (log.employeeId === staffSession.id && !log.clockOutAt) {
          const mins = Math.max(1, Math.floor((now - new Date(log.clockInAt).getTime()) / 60000));
          return {
            ...log,
            clockOutAt: new Date(now).toISOString(),
            durationMinutes: mins,
          };
        }
        return log;
      });
      setEmpWorkLogs(updatedLogs);
      saveEmpWorkLogs(updatedLogs);
    }
    clearStaffSession();
    setStaffSession(null);
  };

  // Security: Enforce automatic Admin / Staff / Shop Panel logout at 12:00 AM midnight (local laptop time)
  useEffect(() => {
    if (!staffSession) return;

    const enforceMidnightLogout = () => {
      if (isStaffSessionExpired(staffSession, new Date())) {
        clearStaffSession();
        setStaffSession(null);
      }
    };

    enforceMidnightLogout();

    const targetMidnight = Number(staffSession.expiresAtMidnight) || Date.now();
    const msUntilMidnight = Math.max(500, targetMidnight - Date.now() + 200);
    const midnightTimer = setTimeout(enforceMidnightLogout, Math.min(msUntilMidnight, 2147483647));
    const driftInterval = setInterval(enforceMidnightLogout, 15000);
    const onVisChange = () => {
      if (document.visibilityState === 'visible') enforceMidnightLogout();
    };
    window.addEventListener('focus', enforceMidnightLogout);
    document.addEventListener('visibilitychange', onVisChange);

    return () => {
      clearTimeout(midnightTimer);
      clearInterval(driftInterval);
      window.removeEventListener('focus', enforceMidnightLogout);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, [staffSession]);

  const handleAddEmployee = (emp) => {
    const updated = [...employees, emp];
    setEmployees(updated);
    saveEmployees(updated);
  };

  const handleUpdateEmployee = (empId, patch) => {
    const updated = employees.map((e) => (e.id === empId ? { ...e, ...patch } : e));
    setEmployees(updated);
    saveEmployees(updated);
    if (staffSession && staffSession.id === empId) {
      const updatedSession = { ...staffSession, ...patch };
      const stamped = saveStaffSession(updatedSession);
      setStaffSession(stamped);
    }
  };

  const handleDeleteEmployee = (id) => {
    const updated = employees.filter((e) => e.id !== id);
    setEmployees(updated);
    saveEmployees(updated);
  };

  const handleAddEmpWorkLog = (logEntry) => {
    const updatedLogs = [logEntry, ...empWorkLogs];
    setEmpWorkLogs(updatedLogs);
    saveEmpWorkLogs(updatedLogs);
  };

  const handleDeleteEmpWorkLog = (logId) => {
    const updatedLogs = empWorkLogs.filter((l) => l.id !== logId);
    setEmpWorkLogs(updatedLogs);
    saveEmpWorkLogs(updatedLogs);
  };

  const handleUpdateOrder = (orderId, patch) => {
    const existing = orders.find((o) => o.id === orderId);
    if (!existing) return;

    // Delivered orders are finalized into Accounts and CANNOT be cancelled or rejected even by Admin
    if (
      existing.status === 'Delivered' &&
      (patch.status === 'Cancelled' || patch.status === 'Rejected')
    ) {
      return;
    }

    const nowIso = new Date().toISOString();
    let notifToAdd = null;

    const { updated } = mergeAndSaveOrder(orderId, (latestExisting) => {
      if (
        latestExisting.status === 'Delivered' &&
        (patch.status === 'Cancelled' || patch.status === 'Rejected')
      ) {
        return latestExisting;
      }

      const statusChanged = Boolean(patch.status && patch.status !== latestExisting.status);
      const nextPatch = { ...patch };
      if (patch.status === 'Delivered') {
        nextPatch.deliveredAt = latestExisting.deliveredAt || nowIso;
        nextPatch.accountsSettled = true;
        nextPatch.settledAt = latestExisting.settledAt || nowIso;
      }

      if (statusChanged) {
        const msgText =
          statusMsgMap[patch.status] ||
          `Order ${orderId} status updated to ${patch.status}.`;
        const msgEntry = {
          id: `STAT-${Date.now()}`,
          text: msgText,
          sentAt: nowIso,
        };
        nextPatch.adminMessages = [msgEntry, ...(latestExisting.adminMessages || [])];
        nextPatch.statusUpdatedAt = nowIso;

        notifToAdd = {
          id: `NOTIF-${Date.now()}`,
          orderId,
          target:
            latestExisting.customerPhone ||
            latestExisting.customer ||
            latestExisting.customerName ||
            'Customer',
          status: patch.status,
          title: `Order ${orderId} • ${patch.status}`,
          message: msgText,
          createdAt: nowIso,
        };
      }

      return { ...latestExisting, ...nextPatch };
    });

    if (notifToAdd) {
      const updatedNotifs = [notifToAdd, ...pushNotifications];
      setPushNotifications(updatedNotifs);
      savePushNotifications(updatedNotifs);
    }

    setOrders(updated);
  };

  const handleAdminCreateOrder = (orderData) => {
    const nowIso = new Date().toISOString();
    const newOrder = {
      id: orderData.id || `ORD-${Date.now().toString().slice(-6)}`,
      vertical: orderData.vertical || 'food',
      customerName: orderData.customerName || 'Walk-in Customer',
      customerPhone: orderData.customerPhone || '',
      customerEmail: orderData.customerEmail || '',
      customer: orderData.customerPhone || orderData.customerEmail || orderData.customerName || 'Admin Order',
      location: orderData.location || 'Phone / Manual Order',
      shopId: orderData.shopId || '',
      shopName: orderData.shopName || '',
      items: Array.isArray(orderData.items) ? orderData.items : [],
      subtotal: Number(orderData.subtotal || 0),
      couponCode: orderData.couponCode || '',
      discount: Number(orderData.discount || 0),
      gst: Number(orderData.gst || 0),
      deliveryFee: Number(orderData.deliveryFee || 0),
      platformFee: Number(orderData.platformFee ?? 0.5),
      tip: Number(orderData.tip || 0),
      walletUsed: 0,
      restaurantNote: orderData.restaurantNote || 'Placed by Admin',
      deliveryNote: orderData.deliveryNote || '',
      orderType: orderData.orderType || 'delivery',
      scheduledFor: '',
      needCutlery: false,
      total: Number(orderData.total || 0),
      savedAmount: 0,
      paymentMethod: orderData.paymentMethod || 'Cash on Delivery (COD)',
      paymentStatus: orderData.paymentStatus || 'Unpaid',
      status: orderData.status || 'Preparing',
      deliveryBoyId: orderData.deliveryBoyId || '',
      chatThreads: { customer: [], shop: [], boy: [] },
      adminMessages: [
        {
          id: `STAT-${Date.now()}`,
          text: `Order placed by Admin (${orderData.status || 'Preparing'}).`,
          sentAt: nowIso,
        },
      ],
      placedByAdmin: true,
      createdAt: nowIso,
    };
    const updated = [newOrder, ...orders];
    setOrders(updated);
    saveOrders(updated);
    return newOrder;
  };

  const handleMarkCodReceived = (orderId, receivedBy) => {
    const today = new Date().toISOString().slice(0, 10);
    handleUpdateOrder(orderId, {
      codReceivedDate: today,
      codReceivedBy: receivedBy,
      paymentStatus: 'Received',
    });
  };

  const handleSendPushNotification = (notif) => {
    const updated = [notif, ...pushNotifications];
    setPushNotifications(updated);
    savePushNotifications(updated);
  };

  const handleSendCustomerMessage = (ord, text) => {
    const msgObj = {
      id: `MSG-${Date.now()}`,
      text,
      sentAt: new Date().toISOString(),
    };
    const updated = orders.map((o) =>
      o.id === ord.id
        ? { ...o, adminMessages: [msgObj, ...(o.adminMessages || [])] }
        : o
    );
    setOrders(updated);
    saveOrders(updated);
  };

  const handleSendOrderChat = (orderId, target, text) => {
    const msgObj = {
      id: `MSG-${Date.now()}`,
      text,
      sentAt: new Date().toISOString(),
    };
    const updated = orders.map((o) => {
      if (o.id !== orderId) return o;
      const threads = o.chatThreads || { customer: [], shop: [], boy: [] };
      const nextThreads = {
        ...threads,
        [target]: [...(threads[target] || []), msgObj],
      };
      return {
        ...o,
        chatThreads: nextThreads,
        adminMessages:
          target === 'customer'
            ? [msgObj, ...(o.adminMessages || [])]
            : o.adminMessages || [],
      };
    });
    setOrders(updated);
    saveOrders(updated);
  };

  const handleToggleShopOpen = (shopId) => {
    const updated = shops.map((s) => {
      if (s.id !== shopId) return s;
      const nextOpen = !isShopCurrentlyOpen(s);
      return { ...s, isOpen: nextOpen, scheduleMode: 'manual' };
    });
    setShops(updated);
    saveShops(updated);
  };

  const handleAddShop = (shop) => {
    const updated = [shop, ...shops];
    setShops(updated);
    saveShops(updated);
  };

  const handleUpdateShop = (shopId, patch) => {
    const updated = shops.map((s) => (s.id === shopId ? { ...s, ...patch } : s));
    setShops(updated);
    saveShops(updated);
  };

  const handleDeleteShop = (shopId) => {
    const updatedShops = shops.filter((s) => s.id !== shopId);
    setShops(updatedShops);
    saveShops(updatedShops);
    const updatedItems = foodItems.filter((f) => f.shopId !== shopId);
    setFoodItems(updatedItems);
    saveFoodItems(updatedItems);
  };

  const handleAddBanner = (newBanner) => {
    const updated = [newBanner, ...banners];
    setBanners(updated);
    saveBanners(updated);
  };

  const handleDeleteBanner = (id) => {
    const updated = banners.filter((b) => b.id !== id);
    setBanners(updated);
    saveBanners(updated);
  };

  const handleAddCoupon = (newCoupon) => {
    const updated = [newCoupon, ...coupons];
    setCoupons(updated);
    saveCoupons(updated);
  };

  const handleUpdateCoupon = (idOrCode, patch) => {
    const updated = coupons.map((c) =>
      (c.id || c.code) === idOrCode ? { ...c, ...patch } : c
    );
    setCoupons(updated);
    saveCoupons(updated);
  };

  const handleToggleCoupon = (idOrCode) => {
    const updated = coupons.map((c) =>
      (c.id || c.code) === idOrCode
        ? { ...c, isActive: c.isActive === false }
        : c
    );
    setCoupons(updated);
    saveCoupons(updated);
  };

  const handleDeleteCoupon = (idOrCode) => {
    const updated = coupons.filter((c) => (c.id || c.code) !== idOrCode);
    setCoupons(updated);
    saveCoupons(updated);
  };

  const handleAddCategory = (newCat) => {
    const updated = [...categories, newCat];
    setCategories(updated);
    saveCategories(updated);
  };

  const handleToggleCategory = (id) => {
    const updated = categories.map((cat) =>
      cat.id === id
        ? {
            ...cat,
            isActive: !cat.isActive,
            badge: !cat.isActive ? 'Open Now' : 'Coming Soon',
          }
        : cat
    );
    setCategories(updated);
    saveCategories(updated);
  };

  const handleUpdateCategory = (id, patch) => {
    const updated = categories.map((cat) => (cat.id === id ? { ...cat, ...patch } : cat));
    setCategories(updated);
    saveCategories(updated);
  };

  const handleUpdateAppFeatures = (patch) => {
    const updated = { ...appFeatures, ...patch };
    setAppFeatures(updated);
    saveAppFeatures(updated);
  };

  const handleAddFoodItem = (item) => {
    const updated = [item, ...foodItems];
    setFoodItems(updated);
    saveFoodItems(updated);
  };

  const handleUpdateFoodImage = (foodId, croppedDataUrl) => {
    const updated = foodItems.map((f) =>
      f.id === foodId ? { ...f, image: croppedDataUrl } : f
    );
    setFoodItems(updated);
    saveFoodItems(updated);
  };

  const handleToggleFoodAvailable = (foodId) => {
    const updated = foodItems.map((f) =>
      f.id === foodId ? { ...f, isAvailable: f.isAvailable === false ? true : false } : f
    );
    setFoodItems(updated);
    saveFoodItems(updated);
  };

  const handleUpdateFoodItem = (foodId, patch) => {
    const updated = foodItems.map((f) => (f.id === foodId ? { ...f, ...patch } : f));
    setFoodItems(updated);
    saveFoodItems(updated);
  };

  const handleDeleteFoodItem = (foodId) => {
    const updated = foodItems.filter((f) => f.id !== foodId);
    setFoodItems(updated);
    saveFoodItems(updated);
  };

  const handleAddFoodCategory = (newCat) => {
    const updated = [...foodCategories, newCat];
    setFoodCategories(updated);
    saveFoodCategories(updated);
  };

  const handleUpdateFoodCategory = (catId, patch) => {
    const updated = foodCategories.map((c) => (c.id === catId ? { ...c, ...patch } : c));
    setFoodCategories(updated);
    saveFoodCategories(updated);
  };

  const handleDeleteFoodCategory = (catId) => {
    const updated = foodCategories.filter((c) => c.id !== catId);
    setFoodCategories(updated);
    saveFoodCategories(updated);
  };

  const handleAddTerm = (newTerm) => {
    const updated = [newTerm, ...terms];
    setTerms(updated);
    saveTerms(updated);
  };

  const handleUpdateTerm = (termId, patch) => {
    const updated = terms.map((t) => (t.id === termId ? { ...t, ...patch } : t));
    setTerms(updated);
    saveTerms(updated);
  };

  const handleDeleteTerm = (termId) => {
    const updated = terms.filter((t) => t.id !== termId);
    setTerms(updated);
    saveTerms(updated);
  };

  const handleAddDeliveryBoy = (boy) => {
    const updated = [boy, ...deliveryBoys];
    setDeliveryBoys(updated);
    saveDeliveryBoys(updated);
  };

  const handleUpdateDeliveryBoy = (boyId, patch) => {
    const updated = deliveryBoys.map((b) => (b.id === boyId ? { ...b, ...patch } : b));
    setDeliveryBoys(updated);
    saveDeliveryBoys(updated);
  };

  const handleDeleteDeliveryBoy = (boyId) => {
    const updated = deliveryBoys.filter((b) => b.id !== boyId);
    setDeliveryBoys(updated);
    saveDeliveryBoys(updated);
  };

  const handleCollectAllRiderCod = (riderIds = [], receivedBy = 'admin') => {
    const idSet = new Set(riderIds);
    const today = new Date().toISOString().slice(0, 10);
    const updated = orders.map((o) => {
      const isCod = (o.paymentMethod || '').toUpperCase().includes('COD');
      const isCancelled = ['Cancelled', 'Rejected'].includes(o.status);
      if (isCod && !isCancelled && !o.codReceivedDate && idSet.has(o.deliveryBoyId)) {
        return {
          ...o,
          codReceivedDate: today,
          codReceivedBy: receivedBy,
          paymentStatus: 'Received',
        };
      }
      return o;
    });
    setOrders(updated);
    saveOrders(updated);
  };

  const handleBulkSetRiderDuty = (riderIds = [], turnOn = true) => {
    const idSet = new Set(riderIds);
    const now = Date.now();
    const updated = deliveryBoys.map((b) => {
      if (!idSet.has(b.id)) return b;
      if (!turnOn) {
        const elapsed =
          b.isOnDuty && b.dutyStartedAt
            ? Math.max(1, Math.floor((now - new Date(b.dutyStartedAt).getTime()) / 60000))
            : 0;
        return {
          ...b,
          isOnDuty: false,
          dutyStartedAt: null,
          totalWorkedMinutes: Number(b.totalWorkedMinutes || 0) + elapsed,
          status: 'Off Duty',
        };
      }
      return {
        ...b,
        isOnDuty: true,
        dutyStartedAt: b.dutyStartedAt || new Date(now).toISOString(),
        status: 'Available',
      };
    });
    setDeliveryBoys(updated);
    saveDeliveryBoys(updated);
  };
  const handleToggleRiderDuty = (boyId) => {
    const target = deliveryBoys.find((b) => b.id === boyId);
    if (!target) return;
    handleBulkSetRiderDuty([boyId], !target.isOnDuty);
  };

  const handleAddZone = (zone) => {
    const updated = [...zones, zone];
    setZones(updated);
    saveZones(updated);
  };

  const handleToggleZone = (zoneId) => {
    const updated = zones.map((z) => (z.id === zoneId ? { ...z, isActive: !z.isActive } : z));
    setZones(updated);
    saveZones(updated);
  };

  const handleUpdateZoneRadius = (zoneId, radiusKm) => {
    const updated = zones.map((z) => (z.id === zoneId ? { ...z, radiusKm } : z));
    setZones(updated);
    saveZones(updated);
  };

  const handleUpdateZone = (zoneId, patch) => {
    const updated = zones.map((z) => (z.id === zoneId ? { ...z, ...patch } : z));
    setZones(updated);
    saveZones(updated);
  };

  const handleDeleteZone = (zoneId) => {
    const updated = zones.filter((z) => z.id !== zoneId);
    setZones(updated);
    saveZones(updated);
  };

  const creditCustomerWallet = (targetCustomer, amount, txTitle) => {
    const tx = {
      id: `w-${Date.now()}`,
      title: txTitle,
      amount,
      type: 'credit',
      date: new Date().toISOString(),
    };

    if (
      user &&
      (user.contact === targetCustomer.contact ||
        (user.phone && user.phone === targetCustomer.phone) ||
        user.name === targetCustomer.name)
    ) {
      const updatedUser = {
        ...user,
        walletBalance: Number(user.walletBalance || 0) + amount,
        walletHistory: [tx, ...(user.walletHistory || [])],
      };
      saveUser(updatedUser);
      setUser(updatedUser);
    }

    const key = targetCustomer.contact || targetCustomer.phone || targetCustomer.name;
    const exists = customersDirectory.some((c) => (c.contact || c.phone || c.name) === key);
    const updatedDir = exists
      ? customersDirectory.map((c) =>
          (c.contact || c.phone || c.name) === key
            ? { ...c, walletBalance: Number(c.walletBalance || 0) + amount }
            : c
        )
      : [
          { ...targetCustomer, walletBalance: Number(targetCustomer.walletBalance || 0) + amount },
          ...customersDirectory,
        ];
    setCustomersDirectory(updatedDir);
    saveCustomers(updatedDir);
  };

  const handleAdminAddWallet = (targetCustomer, amount, note) => {
    creditCustomerWallet(targetCustomer, amount, note || 'Admin Wallet Credit');
  };

  const handleAdminRefund = (targetCustomer, amount, orderId, reason) => {
    const label = orderId ? `Refund for ${orderId}: ${reason}` : `Refund: ${reason}`;
    creditCustomerWallet(targetCustomer, amount, label);
    if (orderId) {
      const updatedOrders = orders.map((o) =>
        o.id === orderId
          ? { ...o, refundedAmount: Number(o.refundedAmount || 0) + amount }
          : o
      );
      setOrders(updatedOrders);
      saveOrders(updatedOrders);
    }
  };

  // Layer 2: Super Admin Portal (/superadmin) & Auto-Generated Staff Links (/staff/<slug>)
  const hasEmpQuery = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('emp');
  if ((pathname === '/staff' || pathname === '/staff/') && !hasEmpQuery) {
    return <Navigate to="/superadmin" replace />;
  }

  if (pathname.startsWith('/superadmin') || pathname.startsWith('/staff') || pathname.startsWith('/vendor')) {
    return (
      <SectionErrorBoundary sectionName="Admin & Vendor Portal">
        <Suspense fallback={<div className="route-loader">Loading zu online Portal...</div>}>
          <AdminApp
        staffSession={staffSession}
        employees={employees}
        empWorkLogs={empWorkLogs}
        onStaffLogin={handleStaffLogin}
        onStaffLogout={handleStaffLogout}
        onAddEmployee={handleAddEmployee}
        onUpdateEmployee={handleUpdateEmployee}
        onDeleteEmployee={handleDeleteEmployee}
        onAddEmpWorkLog={handleAddEmpWorkLog}
        onDeleteEmpWorkLog={handleDeleteEmpWorkLog}
        orders={orders}
        onRefreshOrders={handleRefreshOrdersOnly}
        onUpdateOrder={handleUpdateOrder}
        onCreateOrder={handleAdminCreateOrder}
        onMarkCodReceived={handleMarkCodReceived}
        onSendCustomerMessage={handleSendCustomerMessage}
        onSendOrderChat={handleSendOrderChat}
        shops={shops}
        onToggleShopOpen={handleToggleShopOpen}
        onAddShop={handleAddShop}
        onUpdateShop={handleUpdateShop}
        onDeleteShop={handleDeleteShop}
        categories={categories}
        onAddCategory={handleAddCategory}
        onToggleCategory={handleToggleCategory}
        onUpdateCategory={handleUpdateCategory}
        appFeatures={appFeatures}
        onUpdateAppFeatures={handleUpdateAppFeatures}
        foodCategories={foodCategories}
        onAddFoodCategory={handleAddFoodCategory}
        onUpdateFoodCategory={handleUpdateFoodCategory}
        onDeleteFoodCategory={handleDeleteFoodCategory}
        foodItems={foodItems}
        onAddFoodItem={handleAddFoodItem}
        onUpdateFoodItem={handleUpdateFoodItem}
        onDeleteFoodItem={handleDeleteFoodItem}
        onUpdateFoodImage={handleUpdateFoodImage}
        onToggleFoodAvailable={handleToggleFoodAvailable}
        banners={banners}
        onAddBanner={handleAddBanner}
        onDeleteBanner={handleDeleteBanner}
        coupons={coupons}
        onAddCoupon={handleAddCoupon}
        onUpdateCoupon={handleUpdateCoupon}
        onToggleCoupon={handleToggleCoupon}
        onDeleteCoupon={handleDeleteCoupon}
        deliveryBoys={deliveryBoys}
        onAddDeliveryBoy={handleAddDeliveryBoy}
        onUpdateDeliveryBoy={handleUpdateDeliveryBoy}
        onDeleteDeliveryBoy={handleDeleteDeliveryBoy}
        onToggleRiderDuty={handleToggleRiderDuty}
        onBulkSetRiderDuty={handleBulkSetRiderDuty}
        onCollectAllRiderCod={handleCollectAllRiderCod}
        zones={zones}
        onAddZone={handleAddZone}
        onUpdateZone={handleUpdateZone}
        onToggleZone={handleToggleZone}
        onUpdateZoneRadius={handleUpdateZoneRadius}
        onDeleteZone={handleDeleteZone}
        supportTickets={supportTickets}
        reviews={reviews}
        currentCustomer={user}
        customersDirectory={customersDirectory}
        onAdminAddWallet={handleAdminAddWallet}
        onAdminRefund={handleAdminRefund}
        terms={terms}
        onAddTerm={handleAddTerm}
        onUpdateTerm={handleUpdateTerm}
        onDeleteTerm={handleDeleteTerm}
        pushNotifications={pushNotifications}
        onSendPushNotification={handleSendPushNotification}
      />
        </Suspense>
      </SectionErrorBoundary>
    );
  }

  // Layer 1: Customer Website (/) — show only approved shops & evaluate Mon-Sun 2-slot schedule live
  const customerShops = shops
    .filter((s) => s.approvalStatus !== 'pending')
    .map((s) => ({
      ...s,
      isOpen: isShopCurrentlyOpen(s, new Date(scheduleTick)),
    }));
  const customerFoodItems = foodItems.filter((f) => f.approvalStatus !== 'pending');
  const customerVisibleOrders = orders.filter((o) => !o.customerHidden);

  return (
    <SectionErrorBoundary sectionName="Customer Storefront">
      <Suspense fallback={<div className="route-loader">Loading zu online...</div>}>
        <CustomerApp
      user={user}
      showSplash={showSplash}
      onFinishSplash={() => setShowSplash(false)}
      savedLocation={savedLocation}
      editingLocation={editingLocation}
      onStartEditLocation={() => setEditingLocation(true)}
      onCancelEditLocation={() => setEditingLocation(false)}
      onLocationSaved={handleLocationSaved}
      onLoginSuccess={handleLoginSuccess}
      onUpdateUser={handleUpdateUser}
      onLogout={handleLogout}
      terms={terms}
      banners={banners}
      coupons={coupons}
      categories={categories}
      appFeatures={appFeatures}
      shops={customerShops}
      foodCategories={foodCategories}
      foodItems={customerFoodItems}
      zones={zones}
      orders={customerVisibleOrders}
      pushNotifications={pushNotifications}
      supportTickets={supportTickets}
      reviews={reviews}
      cart={cart}
      appliedCoupon={appliedCoupon}
      tipAmount={tipAmount}
      walletApplied={walletApplied}
      restaurantNote={restaurantNote}
      deliveryNote={deliveryNote}
      orderType={orderType}
      scheduledFor={scheduledFor}
      needCutlery={needCutlery}
      onChangeOrderType={setOrderType}
      onChangeScheduledFor={setScheduledFor}
      onChangeNeedCutlery={setNeedCutlery}
      themeMode={themeMode}
      onChangeTheme={handleChangeTheme}
      language={language}
      onChangeLanguage={handleChangeLanguage}
      onCustomerDeleteOrder={handleCustomerDeleteOrder}
      onApplyCoupon={setAppliedCoupon}
      onChangeTip={setTipAmount}
      onChangeWalletApplied={setWalletApplied}
      onChangeRestaurantNote={setRestaurantNote}
      onChangeDeliveryNote={setDeliveryNote}
      onAddToCart={handleAddToCart}
      onRemoveFromCart={handleRemoveFromCart}
      onDeleteCartItem={handleDeleteCartItem}
      onClearCart={handleClearCart}
      pendingShopSwitch={pendingShopSwitch}
      onConfirmShopSwitch={handleConfirmShopSwitch}
      onCancelShopSwitch={handleCancelShopSwitch}
      onCompleteOrder={handleCompleteOrder}
      onAddSupportTicket={handleAddSupportTicket}
      onAddReview={handleAddReview}
    />
      </Suspense>
    </SectionErrorBoundary>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppCoordinator />
    </BrowserRouter>
  );
}
