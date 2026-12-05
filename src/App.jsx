import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import SplashScreen from './components/SplashScreen';
import OtpAuth from './components/OtpAuth';
import LocationGate from './components/LocationGate';
import Header from './components/Header';
import MobileBottomNav from './components/MobileBottomNav';
import HomePage from './pages/HomePage';
import FoodPage from './pages/FoodPage';
import ShopDetailPage from './pages/ShopDetailPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import ProfilePage from './pages/ProfilePage';
import ZuFreshPage from './pages/ZuFreshPage';
import GamesPage from './pages/GamesPage';
import StaffPortalPage from './pages/StaffPortalPage';
import {
  clearStaffSession,
  clearUser,
  getSavedBanners,
  getSavedCategories,
  getSavedCustomers,
  getSavedDeliveryBoys,
  getSavedEmployees,
  getSavedEmpWorkLogs,
  getSavedFoodItems,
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
  saveBanners,
  saveCategories,
  saveCustomers,
  saveDeliveryBoys,
  saveEmployees,
  saveEmpWorkLogs,
  saveFoodItems,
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
} from './utils/storage';

function AppRoutes() {
  const { pathname } = useLocation();

  // Customer states
  const [user, setUser] = useState(() => getSavedUser());
  const [showSplash, setShowSplash] = useState(() => !getSavedUser());
  const [savedLocation, setSavedLocation] = useState(() => getSavedLocation());
  const [editingLocation, setEditingLocation] = useState(false);

  // Shared app data
  const [banners, setBanners] = useState(() => getSavedBanners());
  const [categories, setCategories] = useState(() => getSavedCategories());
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
  const [pushNotifications, setPushNotifications] = useState(() => getSavedPushNotifications());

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

  const [cart, setCart] = useState({});
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [tipAmount, setTipAmount] = useState(0);
  const [walletApplied, setWalletApplied] = useState(0);
  const [restaurantNote, setRestaurantNote] = useState('');
  const [deliveryNote, setDeliveryNote] = useState('');

  // Staff / Admin Portal states
  const [employees, setEmployees] = useState(() => getSavedEmployees());
  const [staffSession, setStaffSession] = useState(() => getStaffSession());
  const [empWorkLogs, setEmpWorkLogs] = useState(() => getSavedEmpWorkLogs());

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

  // Customer handlers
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

  const handleAddToCart = (id) => {
    setCart((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
  };

  const handleRemoveFromCart = (id) => {
    setCart((prev) => {
      const nextQty = (prev[id] || 0) - 1;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: nextQty };
    });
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
      discount: bill.couponDiscount,
      gst: bill.gst,
      deliveryFee: bill.deliveryFee,
      platformFee: bill.platformFee,
      tip: bill.tip,
      walletUsed: bill.walletUsed,
      restaurantNote,
      deliveryNote,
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
    const updated = [newOrder, ...orders];
    setOrders(updated);
    saveOrders(updated);

    // Deduct used wallet money cleanly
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

  // Staff / Admin handlers (with automatic Working Time Clock-In / Clock-Out!)
  const handleStaffLogin = (emp) => {
    saveStaffSession(emp);
    setStaffSession(emp);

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

  const handleAddEmployee = (emp) => {
    const updated = [...employees, emp];
    setEmployees(updated);
    saveEmployees(updated);
  };

  const handleDeleteEmployee = (id) => {
    const updated = employees.filter((e) => e.id !== id);
    setEmployees(updated);
    saveEmployees(updated);
  };

  const handleUpdateOrder = (orderId, patch) => {
    const updated = orders.map((o) => (o.id === orderId ? { ...o, ...patch } : o));
    setOrders(updated);
    saveOrders(updated);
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
    const updated = shops.map((s) => (s.id === shopId ? { ...s, isOpen: !s.isOpen } : s));
    setShops(updated);
    saveShops(updated);
  };

  const handleAddShop = (shop) => {
    const updated = [shop, ...shops];
    setShops(updated);
    saveShops(updated);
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

  const handleToggleRiderDuty = (boyId) => {
    const now = Date.now();
    const updated = deliveryBoys.map((b) => {
      if (b.id !== boyId) return b;
      if (b.isOnDuty) {
        const elapsed = b.dutyStartedAt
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
        dutyStartedAt: new Date(now).toISOString(),
        status: 'Available',
      };
    });
    setDeliveryBoys(updated);
    saveDeliveryBoys(updated);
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

  // Admin Wallet & Refund handlers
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

  // 1) Completely Separate Staff / Office Admin Portal (/staff)
  if (pathname.startsWith('/staff')) {
    return (
      <StaffPortalPage
        staffSession={staffSession}
        employees={employees}
        empWorkLogs={empWorkLogs}
        onStaffLogin={handleStaffLogin}
        onStaffLogout={handleStaffLogout}
        onAddEmployee={handleAddEmployee}
        onDeleteEmployee={handleDeleteEmployee}
        orders={orders}
        onUpdateOrder={handleUpdateOrder}
        onMarkCodReceived={handleMarkCodReceived}
        onSendCustomerMessage={handleSendCustomerMessage}
        onSendOrderChat={handleSendOrderChat}
        shops={shops}
        onToggleShopOpen={handleToggleShopOpen}
        onAddShop={handleAddShop}
        categories={categories}
        onAddCategory={handleAddCategory}
        onToggleCategory={handleToggleCategory}
        foodItems={foodItems}
        onAddFoodItem={handleAddFoodItem}
        onUpdateFoodImage={handleUpdateFoodImage}
        banners={banners}
        onAddBanner={handleAddBanner}
        onDeleteBanner={handleDeleteBanner}
        deliveryBoys={deliveryBoys}
        onAddDeliveryBoy={handleAddDeliveryBoy}
        onToggleRiderDuty={handleToggleRiderDuty}
        zones={zones}
        onAddZone={handleAddZone}
        onToggleZone={handleToggleZone}
        onUpdateZoneRadius={handleUpdateZoneRadius}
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
    );
  }

  // 2) Customer Flow: Splash Screen -> OTP Login -> Location Gate -> Website
  if (!user) {
    if (showSplash) {
      return <SplashScreen onFinish={() => setShowSplash(false)} />;
    }
    return <OtpAuth terms={terms} onLoginSuccess={handleLoginSuccess} />;
  }

  if (!savedLocation || editingLocation) {
    return (
      <LocationGate
        onLocationSaved={handleLocationSaved}
        isModal={editingLocation}
        onCancel={() => setEditingLocation(false)}
      />
    );
  }

  const totalCartCount = Object.values(cart).reduce((sum, q) => sum + q, 0);
  const hideTopHeader = pathname === '/' || pathname === '/cart' || pathname === '/checkout';
  const hideMobileNav = pathname === '/cart' || pathname === '/checkout';

  return (
    <>
      {!hideTopHeader && (
        <Header
          user={user}
          savedLocation={savedLocation}
          onChangeLocation={() => setEditingLocation(true)}
          cartCount={totalCartCount}
        />
      )}

      <Routes>
        <Route
          path="/"
          element={
            <HomePage
              user={user}
              savedLocation={savedLocation}
              onChangeLocation={() => setEditingLocation(true)}
              cartCount={totalCartCount}
              banners={banners}
              categories={categories}
            />
          }
        />
        <Route
          path="/food"
          element={
            <FoodPage
              banners={banners}
              shops={shops}
              foodItems={foodItems}
              cart={cart}
              onAddToCart={handleAddToCart}
              onRemoveFromCart={handleRemoveFromCart}
            />
          }
        />
        <Route
          path="/food/shop/:shopId"
          element={
            <ShopDetailPage
              shops={shops}
              foodItems={foodItems}
              zones={zones}
              savedLocation={savedLocation}
              cart={cart}
              appliedCoupon={appliedCoupon}
              onApplyCoupon={setAppliedCoupon}
              onAddToCart={handleAddToCart}
              onRemoveFromCart={handleRemoveFromCart}
            />
          }
        />
        <Route
          path="/cart"
          element={
            <CartPage
              savedLocation={savedLocation}
              shops={shops}
              foodItems={foodItems}
              zones={zones}
              cart={cart}
              appliedCoupon={appliedCoupon}
              onApplyCoupon={setAppliedCoupon}
              onAddToCart={handleAddToCart}
              onRemoveFromCart={handleRemoveFromCart}
              tipAmount={tipAmount}
              onChangeTip={setTipAmount}
              restaurantNote={restaurantNote}
              onChangeRestaurantNote={setRestaurantNote}
              deliveryNote={deliveryNote}
              onChangeDeliveryNote={setDeliveryNote}
            />
          }
        />
        <Route
          path="/checkout"
          element={
            <CheckoutPage
              user={user}
              savedLocation={savedLocation}
              shops={shops}
              foodItems={foodItems}
              zones={zones}
              cart={cart}
              appliedCoupon={appliedCoupon}
              tipAmount={tipAmount}
              walletApplied={walletApplied}
              onChangeWalletApplied={setWalletApplied}
              onCompleteOrder={handleCompleteOrder}
            />
          }
        />
        <Route
          path="/profile"
          element={
            <ProfilePage
              user={user}
              savedLocation={savedLocation}
              onChangeLocation={() => setEditingLocation(true)}
              onUpdateUser={handleUpdateUser}
              onLogout={handleLogout}
              orders={orders}
              shops={shops}
              supportTickets={supportTickets}
              onAddSupportTicket={handleAddSupportTicket}
              reviews={reviews}
              onAddReview={handleAddReview}
              themeMode={themeMode}
              onChangeTheme={handleChangeTheme}
            />
          }
        />
        <Route
          path="/zu-fresh"
          element={
            <ZuFreshPage
              cart={cart}
              onAddToCart={handleAddToCart}
              onRemoveFromCart={handleRemoveFromCart}
            />
          }
        />
        <Route
          path="/games"
          element={<GamesPage user={user} onUpdateUser={handleUpdateUser} />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {!hideMobileNav && <MobileBottomNav />}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
