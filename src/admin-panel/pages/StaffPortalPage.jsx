import { useEffect, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import {
  Shield,
  LayoutDashboard,
  Banknote,
  AlertCircle,
  ShoppingBag,
  Bell,
  Bike,
  Store,
  UtensilsCrossed,
  Map as MapIcon,
  Wallet,
  Users,
  UserCheck,
  FileText,
  PlusCircle,
  Trash2,
  KeyRound,
  PhoneCall,
  ChevronRight,
  ChevronLeft,
  Send,
  Eye,
  EyeOff,
  RefreshCw,
  Layers,
  Bot,
} from 'lucide-react';
import { AVAILABLE_PERMISSIONS, getAllowedSubPerms } from '../../shared/services/storage';
import { cropImageTo500x500 } from '../../shared/services/imageCrop';
import OrdersSection from '../components/OrdersSection';
import CodSettlementSection from '../components/CodSettlementSection';
import RestaurantsSection from '../components/RestaurantsSection';
import DeliveryBoysSection from '../components/DeliveryBoysSection';
import EmployeesSection from '../components/EmployeesSection';
import CustomerProfileModal from '../components/CustomerProfileModal';
import CategoryManagerSection from '../components/CategoryManagerSection';

const ADMIN_NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'cod', label: 'Cash On Delivery', icon: Banknote },
  { id: 'unassigned', label: 'Unassigned Orders', icon: AlertCircle },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'push', label: 'Push Notification', icon: Bell },
  { id: 'delivery', label: 'Delivery Boy', icon: Bike },
  { id: 'category', label: 'Category', icon: Layers },
  { id: 'restaurant', label: 'Vendor', icon: Store },
  { id: 'food', label: 'Food & Banners', icon: UtensilsCrossed },
  { id: 'features', label: 'Features & AI', icon: Bot },
  { id: 'zone', label: 'Zone', icon: MapIcon },
  { id: 'accounts', label: 'Settlements', icon: Wallet },
  { id: 'employees', label: 'Employees', icon: Users },
  { id: 'customers', label: 'Customers', icon: UserCheck },
  { id: 'terms', label: 'Terms', icon: FileText },
];

function generateVerifyCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let out = '';
  for (let i = 0; i < 5; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export default function StaffPortalPage({
  staffSession,
  employees,
  empWorkLogs,
  onStaffLogin,
  onStaffLogout,
  onAddEmployee,
  onUpdateEmployee,
  onDeleteEmployee,
  onAddEmpWorkLog,
  onDeleteEmpWorkLog,
  orders,
  onUpdateOrder,
  onMarkCodReceived,
  onSendCustomerMessage,
  onSendOrderChat,
  shops,
  onToggleShopOpen,
  onAddShop,
  onUpdateShop,
  onDeleteShop,
  categories,
  onAddCategory,
  onToggleCategory,
  onUpdateCategory,
  appFeatures = {},
  onUpdateAppFeatures,
  foodCategories = [],
  onAddFoodCategory,
  onUpdateFoodCategory,
  onDeleteFoodCategory,
  foodItems,
  onAddFoodItem,
  onUpdateFoodItem,
  onDeleteFoodItem,
  onUpdateFoodImage,
  onToggleFoodAvailable,
  banners,
  onAddBanner,
  onDeleteBanner,
  deliveryBoys,
  onAddDeliveryBoy,
  onUpdateDeliveryBoy,
  onDeleteDeliveryBoy,
  onToggleRiderDuty,
  zones,
  onAddZone,
  onToggleZone,
  onUpdateZoneRadius,
  supportTickets,
  reviews,
  currentCustomer,
  customersDirectory,
  onAdminAddWallet,
  onAdminRefund,
  terms,
  onAddTerm,
  onUpdateTerm,
  onDeleteTerm,
  pushNotifications,
  onSendPushNotification,
}) {
  const [searchParams] = useSearchParams();
  const { pathname } = useLocation();
  const staffSlugFromUrl = pathname.startsWith('/staff/')
    ? decodeURIComponent(pathname.replace('/staff/', '').replace(/\/+$/, ''))
    : '';
  const matchedUrlStaff = staffSlugFromUrl
    ? employees.find(
        (e) =>
          e.slug === staffSlugFromUrl ||
          e.id.toLowerCase() === staffSlugFromUrl.toLowerCase() ||
          (e.companyId || '').toLowerCase() === staffSlugFromUrl.toLowerCase()
      ) || null
    : null;

  const [empIdInput, setEmpIdInput] = useState(
    () => matchedUrlStaff?.email || matchedUrlStaff?.id || searchParams.get('emp') || ''
  );

  useEffect(() => {
    if (!empIdInput && matchedUrlStaff) {
      setEmpIdInput(matchedUrlStaff.email || matchedUrlStaff.id);
    }
  }, [matchedUrlStaff, empIdInput]);
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [verifyCode, setVerifyCode] = useState(() => generateVerifyCode());
  const [verifyInput, setVerifyInput] = useState('');
  const [showForgotHelp, setShowForgotHelp] = useState(false);
  const [loginError, setLoginError] = useState('');

  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const [activeTab, setActiveTab] = useState('');
  const [subTab, setSubTab] = useState('default');
  const [orderSubPage, setOrderSubPage] = useState('all');
  const [vendorSubPage, setVendorSubPage] = useState('default');
  const [selectedVertical, setSelectedVertical] = useState('food');
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  // Push Notification Form
  const [pushTarget, setPushTarget] = useState('All Customers');
  const [pushTitle, setPushTitle] = useState('');
  const [pushBody, setPushBody] = useState('');

  // Food & Banner Forms
  const [tag, setTag] = useState('Company Offer');
  const [offerSource, setOfferSource] = useState('Company Offer');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [placement, setPlacement] = useState('home');
  const [imageUrl, setImageUrl] = useState('');

  const [foodName, setFoodName] = useState('');
  const [foodShopId, setFoodShopId] = useState(shops[0]?.id || '');
  const [foodCatId, setFoodCatId] = useState(foodCategories[0]?.id || '');
  const [foodSubCat, setFoodSubCat] = useState('');
  const [foodPrice, setFoodPrice] = useState('');
  const [foodEmoji, setFoodEmoji] = useState('🍽️');
  const [foodTwoEuro, setFoodTwoEuro] = useState(false);
  const [foodImage500, setFoodImage500] = useState('');
  const [croppingFood, setCroppingFood] = useState(false);
  const [enablePortions, setEnablePortions] = useState(false);
  const [quarterPrice, setQuarterPrice] = useState('');
  const [halfPrice, setHalfPrice] = useState('');
  const [fullPrice, setFullPrice] = useState('');

  // Terms Form
  const [termCatId, setTermCatId] = useState('general');
  const [termTitle, setTermTitle] = useState('');
  const [termContent, setTermContent] = useState('');
  const [editingTermId, setEditingTermId] = useState('');

  // Zone Form
  const [zoneName, setZoneName] = useState('');
  const [zoneFee, setZoneFee] = useState('2.5');
  const [zoneRadius, setZoneRadius] = useState('5');

  const currentEmployee = staffSession
    ? employees.find((e) => e.id === staffSession.id) || staffSession
    : null;

  const perms = currentEmployee
    ? currentEmployee.isSuperAdmin
      ? AVAILABLE_PERMISSIONS.map((p) => p.id)
      : currentEmployee.permissions || []
    : [];

  useEffect(() => {
    if (currentEmployee && perms.length > 0) {
      if (!activeTab || !perms.includes(activeTab)) {
        setActiveTab(perms.includes('cod') ? 'cod' : perms[0]);
        setSubTab('default');
      }
    }
  }, [currentEmployee, perms, activeTab]);

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    setLoginError('');

    if (verifyInput.trim() !== verifyCode) {
      setLoginError('Verification code does not match. Please check and try again.');
      return;
    }

    const identifier = empIdInput.trim();
    const matched = employees.find(
      (emp) =>
        (emp.id.toUpperCase() === identifier.toUpperCase() ||
          (emp.companyId || '').toUpperCase() === identifier.toUpperCase() ||
          (emp.email && emp.email.toLowerCase() === identifier.toLowerCase())) &&
        emp.password === passwordInput
    );
    if (!matched) {
      setLoginError('Invalid Employee ID / Email or Password.');
      return;
    }
    onStaffLogin(matched);
    setPasswordInput('');
    setVerifyInput('');
  };

  const handleImageFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const cropped = await cropImageTo500x500(file);
      setImageUrl(cropped);
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') setImageUrl(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  if (!currentEmployee) {
    return (
      <div className="split-login-shell">
        {/* Left Half: Desk Background + Brand Slogan (Sky Blue Accent) */}
        <div className="split-login-left">
          <div className="split-login-overlay" />
          <div className="split-login-brand-block">
            <div className="split-brand-square">zu</div>
            <h2 className="split-slogan-line">Your</h2>
            <h2 className="split-slogan-line">All Service</h2>
            <h2 className="split-slogan-accent">In one field....</h2>
          </div>
        </div>

        {/* Right Half: White Sign-In Form Panel */}
        <div className="split-login-right">
          <div className="split-version-tag">Software Version : v2.3.0</div>

          <div className="split-form-box">
            <h1 className="split-form-title">
              {matchedUrlStaff ? 'Staff Portal Signin' : 'Super Admin & Staff Signin'}
            </h1>
            <p className="split-form-sub">
              {matchedUrlStaff
                ? `Welcome ${matchedUrlStaff.name} (${matchedUrlStaff.roleTitle}) • ID: ${matchedUrlStaff.companyId || matchedUrlStaff.id}`
                : 'Welcome back, login to your Super Admin panel.'}
            </p>

            <form onSubmit={handleLoginSubmit} style={{ marginTop: 26 }}>
              <div className="form-group">
                <label className="form-label">Company Staff ID or Mail ID</label>
                <input
                  type="text"
                  className="form-input split-input"
                  placeholder="e.g. SUJITH or sujith@zuonline.com"
                  value={empIdInput}
                  onChange={(e) => setEmpIdInput(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Password</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className="form-input split-input"
                    style={{ paddingRight: 42 }}
                    placeholder="Enter password"
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="split-eye-btn"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, fontSize: 13 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 7, color: '#475569', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  Remember me
                </label>

                <button
                  type="button"
                  className="link-btn"
                  style={{ fontSize: 13, fontWeight: 600, textDecoration: 'none' }}
                  onClick={() => setShowForgotHelp(!showForgotHelp)}
                >
                  Forget Password?
                </button>
              </div>

              {showForgotHelp && (
                <div className="otp-demo-box" style={{ marginBottom: 14 }}>
                  Contact Super Admin (<b>SUJITH</b>) to reset your Employee password from the <b>Employees</b> tab.
                </div>
              )}

              {/* Verification Code Row (Matching Screenshot) */}
              <div className="split-verify-row">
                <input
                  type="text"
                  className="form-input"
                  placeholder="Enter verification code"
                  value={verifyInput}
                  onChange={(e) => setVerifyInput(e.target.value)}
                  required
                />

                <div className="split-code-box" aria-label="Verification code">
                  <svg width="108" height="36" viewBox="0 0 108 36">
                    <path d="M5 24 Q 40 8, 102 22" stroke="#38bdf8" strokeWidth="1.5" fill="none" opacity="0.65" />
                    <path d="M8 12 Q 55 30, 98 14" stroke="#7dd3fc" strokeWidth="1.2" fill="none" opacity="0.55" />
                    <text
                      x="54"
                      y="25"
                      textAnchor="middle"
                      fill="#bae6fd"
                      fontSize="20"
                      fontWeight="800"
                      fontFamily="monospace"
                      letterSpacing="3"
                    >
                      {verifyCode}
                    </text>
                  </svg>
                </div>

                <button
                  type="button"
                  className="nav-btn"
                  style={{ padding: '9px' }}
                  title="Refresh code"
                  onClick={() => {
                    setVerifyCode(generateVerifyCode());
                    setVerifyInput('');
                  }}
                >
                  <RefreshCw size={15} />
                </button>
              </div>

              {loginError && <p className="error-text" style={{ marginTop: 10 }}>{loginError}</p>}

              <button type="submit" className="split-login-btn">
                Login
              </button>
            </form>

            <div className="otp-demo-box" style={{ marginTop: 18, marginBottom: 0, fontSize: 12 }}>
              <div><b>Super Admin:</b> <code>SUJITH</code> / <code>sujith@zuonline.com</code> • Pass: <code>admin123</code></div>
              <div style={{ marginTop: 3 }}><b>Sample Staff:</b> <code>EMP101</code> / <code>staff@zuonline.com</code> • Pass: <code>staff123</code></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const buildCustomerList = () => {
    const map = new Map();
    customersDirectory.forEach((c) => {
      map.set(c.contact || c.phone || c.name, { ...c });
    });
    if (currentCustomer) {
      const key = currentCustomer.contact || currentCustomer.phone || currentCustomer.name;
      map.set(key, {
        ...(map.get(key) || {}),
        contact: currentCustomer.contact,
        name: currentCustomer.name || 'Customer',
        phone: currentCustomer.phone || currentCustomer.contact,
        email: currentCustomer.email || '',
        avatar: currentCustomer.avatar || '',
        walletBalance: currentCustomer.walletBalance ?? 0,
      });
    }
    orders.forEach((o) => {
      const key = o.customer || o.customerPhone || o.customerName;
      if (!map.has(key)) {
        map.set(key, {
          contact: o.customer || o.customerPhone,
          name: o.customerName || 'Customer',
          phone: o.customerPhone || o.customer || '',
          email: o.customerEmail || '',
          location: o.location || '',
          walletBalance: 0,
        });
      } else {
        const existing = map.get(key);
        if (!existing.location && o.location) existing.location = o.location;
      }
    });
    return Array.from(map.values());
  };

  const customersList = buildCustomerList();

  const openCustomerFromOrder = (ord) => {
    const key = ord.customer || ord.customerPhone || ord.customerName;
    const matched =
      customersList.find(
        (c) => c.contact === key || c.phone === ord.customerPhone || c.name === ord.customerName
      ) || {
        contact: ord.customer || ord.customerPhone,
        name: ord.customerName || 'Customer',
        phone: ord.customerPhone || ord.customer || '',
        email: ord.customerEmail || '',
        location: ord.location || '',
        walletBalance: 0,
      };
    setSelectedCustomer(matched);
  };

  const isShopScoped =
    Boolean(currentEmployee) &&
    !currentEmployee.isSuperAdmin &&
    Array.isArray(currentEmployee.assignedShopIds) &&
    currentEmployee.assignedShopIds.length > 0;
  const allowedShopSet = isShopScoped ? new Set(currentEmployee.assignedShopIds) : null;
  const scopedShops = allowedShopSet ? shops.filter((s) => allowedShopSet.has(s.id)) : shops;
  const scopedOrders = allowedShopSet ? orders.filter((o) => allowedShopSet.has(o.shopId)) : orders;
  const scopedFoodItems = allowedShopSet ? foodItems.filter((f) => allowedShopSet.has(f.shopId)) : foodItems;

  const ordersSubPerms = getAllowedSubPerms(currentEmployee, 'orders');
  const deliverySubPerms = getAllowedSubPerms(currentEmployee, 'delivery');
  const categorySubPerms = getAllowedSubPerms(currentEmployee, 'category');
  const restaurantSubPerms = getAllowedSubPerms(currentEmployee, 'restaurant');
  const foodSubPerms = getAllowedSubPerms(currentEmployee, 'food');
  const empSubPerms = getAllowedSubPerms(currentEmployee, 'employees');

  const unassignedOrders = scopedOrders.filter(
    (o) => !o.deliveryBoyId && !['Delivered', 'Cancelled', 'Rejected'].includes(o.status)
  );
  const pendingOrdersList = scopedOrders.filter((o) =>
    ['Pending', 'Preparing', 'Shop Accept'].includes(o.status)
  );
  const cancelledOrdersList = scopedOrders.filter((o) => o.status === 'Cancelled');
  const rejectedOrdersList = scopedOrders.filter((o) => o.status === 'Rejected');
  const deliveredOrdersList = scopedOrders.filter((o) => o.status === 'Delivered');
  const codOrdersList = scopedOrders.filter((o) =>
    (o.paymentMethod || '').toUpperCase().includes('COD')
  );
  const walletOrdersList = scopedOrders.filter(
    (o) =>
      Number(o.walletUsed || 0) > 0 ||
      (o.paymentMethod || '').toLowerCase().includes('wallet')
  );
  const onlineOrdersList = scopedOrders.filter((o) => {
    const pm = (o.paymentMethod || '').toLowerCase();
    return !pm.includes('cod') && !(pm.includes('wallet') && Number(o.total || 0) === 0);
  });

  const ORDER_SUB_VIEWS = [
    { id: 'all', label: 'All Orders', list: scopedOrders },
    { id: 'pending', label: 'Pending Orders', list: pendingOrdersList },
    { id: 'unassigned', label: 'Unassigned Orders', list: unassignedOrders },
    { id: 'cancelled', label: 'Cancel Orders', list: cancelledOrdersList },
    { id: 'rejected', label: 'Reject Orders', list: rejectedOrdersList },
    { id: 'delivered', label: 'Delivered Orders', list: deliveredOrdersList },
    { id: 'cod', label: 'COD Orders', list: codOrdersList },
    { id: 'wallet', label: 'Wallet Orders', list: walletOrdersList },
    { id: 'online', label: 'Online Payment Orders', list: onlineOrdersList },
  ];

  const VENDOR_SUB_VIEWS = [
    { id: 'default', label: 'All Restaurants' },
    { id: 'add_shop', label: 'Add Restaurant' },
    { id: 'pending_shops', label: 'Pending Restaurant List' },
    { id: 'zone_wise', label: 'Zone-Wise Restaurants' },
  ];

  const codPendingAmount = scopedOrders
    .filter((o) => (o.paymentMethod || '').toUpperCase().includes('COD') && !o.codReceivedDate)
    .reduce((s, o) => s + Number(o.total || 0), 0);

  const deliveredAccountOrders = scopedOrders.filter((o) => o.status === 'Delivered');
  const totalRevenue = deliveredAccountOrders.reduce((s, o) => s + Number(o.total || 0), 0);
  const totalGst = deliveredAccountOrders.reduce((s, o) => s + Number(o.gst || 0), 0);
  const totalPlatformFees = deliveredAccountOrders.reduce((s, o) => s + Number(o.platformFee || 0), 0);
  const totalDeliveryFees = deliveredAccountOrders.reduce((s, o) => s + Number(o.deliveryFee || 0), 0);
  const codTotal = deliveredAccountOrders
    .filter((o) => (o.paymentMethod || '').toUpperCase().includes('COD'))
    .reduce((s, o) => s + Number(o.total || 0), 0);
  const onlineTotal = totalRevenue - codTotal;

  const activeModalCustomer = selectedCustomer
    ? customersList.find(
        (c) =>
          (c.contact && c.contact === selectedCustomer.contact) ||
          (c.phone && c.phone === selectedCustomer.phone) ||
          c.name === selectedCustomer.name
      ) || selectedCustomer
    : null;

  return (
    <div className="sb-admin-shell">
      {/* Left Sky/Corporate Blue Sidebar (Screenshot Model) */}
      <aside className={`sb-sidebar ${sidebarExpanded ? 'expanded' : ''}`}>
        <div className="sb-sidebar-brand">
          <div className="sb-brand-circle">zu</div>
          {sidebarExpanded && <span style={{ fontWeight: 800, fontSize: 15 }}>zu online</span>}
        </div>

        <nav className="sb-nav-list">
          {ADMIN_NAV.filter((item) => perms.includes(item.id)).map((item) => {
            const Icon = item.icon;
            const isOrdersParent = item.id === 'orders';
            const isVendorParent = item.id === 'restaurant';

            return (
              <div key={item.id}>
                <button
                  type="button"
                  className={`sb-nav-item ${activeTab === item.id ? 'active' : ''}`}
                  onClick={() => {
                    setActiveTab(item.id);
                    setSubTab('default');
                    if (isOrdersParent || isVendorParent) {
                      setSidebarExpanded(true);
                    }
                  }}
                  title={item.label}
                >
                  <Icon size={18} />
                  <span className="sb-nav-label">{item.label}</span>
                </button>

                {sidebarExpanded && isOrdersParent && activeTab === 'orders' && (
                  <div className="sb-subnav-list">
                    {ORDER_SUB_VIEWS.map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        className={`sb-subnav-item ${orderSubPage === sub.id ? 'active' : ''}`}
                        onClick={() => setOrderSubPage(sub.id)}
                      >
                        <span>{sub.label}</span>
                        <span className="sb-subnav-count">{sub.list.length}</span>
                      </button>
                    ))}
                  </div>
                )}

                {sidebarExpanded && isVendorParent && activeTab === 'restaurant' && (
                  <div className="sb-subnav-list">
                    {VENDOR_SUB_VIEWS.map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        className={`sb-subnav-item ${vendorSubPage === sub.id ? 'active' : ''}`}
                        onClick={() => setVendorSubPage(sub.id)}
                      >
                        <span>{sub.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <button
          type="button"
          className="sb-collapse-btn"
          onClick={() => setSidebarExpanded(!sidebarExpanded)}
          title={sidebarExpanded ? 'Collapse Sidebar' : 'Expand Sidebar'}
        >
          {sidebarExpanded ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
        </button>
      </aside>

      {/* Main Right Panel */}
      <div className="sb-main-wrapper">
        {/* Clean White Topbar with Category Switcher & Logout (Matching Screenshot) */}
        <header className="sb-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, color: '#64748b', fontWeight: 700 }}>
              {currentEmployee.name} ({currentEmployee.id})
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <label htmlFor="admin-category-select" style={{ fontSize: 12, fontWeight: 700, color: '#475569' }}>
                Category:
              </label>
              <select
                id="admin-category-select"
                className="form-input"
                style={{ width: 'auto', padding: '5px 10px', fontSize: 12, fontWeight: 700 }}
                value={selectedVertical}
                onChange={(e) => setSelectedVertical(e.target.value)}
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.icon} {cat.name}
                  </option>
                ))}
                <option value="all">All</option>
              </select>
            </div>

            <button type="button" className="sb-logout-link" onClick={onStaffLogout}>
              Logout
            </button>
          </div>
        </header>

        <main className="sb-content-area">
          {/* 1. DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div>
              <h1 className="sb-page-heading">Dashboard</h1>
              <div className="categories-grid">
                <div className="sb-kpi-card" onClick={() => setActiveTab('orders')}>
                  <div className="sb-kpi-label">Total Orders</div>
                  <div className="sb-kpi-value">{scopedOrders.length}</div>
                </div>
                <div className="sb-kpi-card" onClick={() => setActiveTab('unassigned')}>
                  <div className="sb-kpi-label">Unassigned Orders</div>
                  <div className="sb-kpi-value" style={{ color: '#ef4444' }}>{unassignedOrders.length}</div>
                </div>
                <div className="sb-kpi-card" onClick={() => setActiveTab('cod')}>
                  <div className="sb-kpi-label">COD Pending Receive</div>
                  <div className="sb-kpi-value" style={{ color: '#f59e0b' }}>€{codPendingAmount.toFixed(2)}</div>
                </div>
                <div className="sb-kpi-card" onClick={() => setActiveTab('accounts')}>
                  <div className="sb-kpi-label">Total Revenue</div>
                  <div className="sb-kpi-value" style={{ color: '#10b981' }}>€{totalRevenue.toFixed(2)}</div>
                </div>
              </div>
            </div>
          )}

          {/* 2. CASH ON DELIVERY VIEW (Exact Reference Table!) */}
          {activeTab === 'cod' && (
            <CodSettlementSection
              orders={scopedOrders}
              currentEmployee={currentEmployee}
              onMarkCodReceived={onMarkCodReceived}
            />
          )}

          {/* 3. UNASSIGNED ORDERS */}
          {activeTab === 'unassigned' && (
            <OrdersSection
              orders={unassignedOrders}
              shops={scopedShops}
              foodItems={scopedFoodItems}
              deliveryBoys={deliveryBoys}
              selectedVertical={selectedVertical}
              onUpdateOrder={onUpdateOrder}
              onSendOrderChat={onSendOrderChat}
              onSelectCustomerFromOrder={openCustomerFromOrder}
              headingTitle="Unassigned Orders"
              subPerms={ordersSubPerms}
            />
          )}

          {/* 4. ORDERS DEDICATED SUB-PAGES */}
          {activeTab === 'orders' && (() => {
            const activeOrderView =
              ORDER_SUB_VIEWS.find((v) => v.id === orderSubPage) || ORDER_SUB_VIEWS[0];
            return (
              <div>
                <div className="subtab-bar" style={{ marginBottom: 14 }}>
                  {ORDER_SUB_VIEWS.map((view) => (
                    <button
                      key={view.id}
                      type="button"
                      className={`nav-btn ${orderSubPage === view.id ? 'active' : ''}`}
                      onClick={() => setOrderSubPage(view.id)}
                    >
                      {view.label} ({view.list.length})
                    </button>
                  ))}
                </div>
                <OrdersSection
                  key={activeOrderView.id}
                  orders={activeOrderView.list}
                  shops={scopedShops}
                  foodItems={scopedFoodItems}
                  deliveryBoys={deliveryBoys}
                  selectedVertical={selectedVertical}
                  onUpdateOrder={onUpdateOrder}
                  onSendOrderChat={onSendOrderChat}
                  onSelectCustomerFromOrder={openCustomerFromOrder}
                  headingTitle={activeOrderView.label}
                  subPerms={ordersSubPerms}
                />
              </div>
            );
          })()}

          {/* 5. PUSH NOTIFICATION */}
          {activeTab === 'push' && (
            <div>
              <h1 className="sb-page-heading">Push Notification</h1>
              <div className="admin-grid" style={{ marginTop: 0 }}>
                <div className="panel-card">
                  <h3 style={{ marginBottom: 12 }}>Send Notification</h3>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!pushTitle.trim() || !pushBody.trim()) return;
                      onSendPushNotification({
                        id: `PUSH-${Date.now()}`,
                        target: pushTarget,
                        title: pushTitle.trim(),
                        body: pushBody.trim(),
                        sentBy: currentEmployee.name,
                        sentAt: new Date().toISOString(),
                      });
                      setPushTitle('');
                      setPushBody('');
                    }}
                  >
                    <div className="form-group">
                      <label className="form-label">Target Audience</label>
                      <select className="form-input" value={pushTarget} onChange={(e) => setPushTarget(e.target.value)}>
                        <option value="All Customers">All Customers</option>
                        <option value="All Delivery Boys">All Delivery Boys</option>
                        <option value="All Vendors">All Vendors / Restaurants</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Title *</label>
                      <input type="text" className="form-input" placeholder="e.g. Flash 50% OFF Today!" value={pushTitle} onChange={(e) => setPushTitle(e.target.value)} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Message *</label>
                      <textarea rows={3} className="form-input" placeholder="Write push alert message..." value={pushBody} onChange={(e) => setPushBody(e.target.value)} required />
                    </div>
                    <button type="submit" className="btn-primary">
                      <Send size={15} /> Send Push Notification
                    </button>
                  </form>
                </div>

                <div className="panel-card">
                  <h3 style={{ marginBottom: 12 }}>Sent Notifications ({pushNotifications.length})</h3>
                  {pushNotifications.length === 0 ? (
                    <p className="section-subtitle">No push alerts sent yet.</p>
                  ) : (
                    pushNotifications.map((n) => (
                      <div key={n.id} className="banner-list-item">
                        <div>
                          <b>{n.title}</b> <span className="perm-badge">{n.target}</span>
                          <div style={{ fontSize: 13 }}>{n.body}</div>
                          <div style={{ fontSize: 11, color: '#64748b' }}>
                            Sent by {n.sentBy} • {new Date(n.sentAt).toLocaleString()}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 6. DELIVERY BOYS */}
          {activeTab === 'delivery' && (
            <DeliveryBoysSection
              deliveryBoys={deliveryBoys}
              orders={scopedOrders}
              zones={zones}
              onAddDeliveryBoy={onAddDeliveryBoy}
              onUpdateDeliveryBoy={onUpdateDeliveryBoy}
              onDeleteDeliveryBoy={onDeleteDeliveryBoy}
              onToggleRiderDuty={onToggleRiderDuty}
              subPerms={deliverySubPerms}
            />
          )}

          {/* 7. DEDICATED CATEGORY & SUBCATEGORY MANAGER */}
          {activeTab === 'category' && (
            <CategoryManagerSection
              foodCategories={foodCategories}
              onAddFoodCategory={onAddFoodCategory}
              onUpdateFoodCategory={onUpdateFoodCategory}
              onDeleteFoodCategory={onDeleteFoodCategory}
              categories={categories}
              onAddCategory={onAddCategory}
              onToggleCategory={onToggleCategory}
              onUpdateCategory={onUpdateCategory}
              subPerms={categorySubPerms}
            />
          )}

          {/* 8. VENDOR / RESTAURANT */}
          {activeTab === 'restaurant' && (
            <RestaurantsSection
              shops={scopedShops}
              orders={scopedOrders}
              zones={zones}
              foodCategories={foodCategories}
              foodItems={scopedFoodItems}
              selectedVertical={selectedVertical}
              onToggleShopOpen={onToggleShopOpen}
              onAddShop={onAddShop}
              onUpdateShop={onUpdateShop}
              onDeleteShop={onDeleteShop}
              onAddFoodItem={onAddFoodItem}
              onUpdateFoodItem={onUpdateFoodItem}
              onDeleteFoodItem={onDeleteFoodItem}
              onToggleFoodAvailable={onToggleFoodAvailable}
              subPerms={restaurantSubPerms}
              isShopScoped={isShopScoped}
              subTab={vendorSubPage}
              onChangeSubTab={setVendorSubPage}
            />
          )}

          {/* 8. FOOD & BANNERS */}
          {activeTab === 'food' && (() => {
            const canViewMenu = foodSubPerms.includes('view_menu');
            const canAddFood = foodSubPerms.includes('add_food');
            const canBanners = foodSubPerms.includes('manage_banners');
            const foodTabs = [
              canViewMenu && { id: 'default', label: `Menu Items (${scopedFoodItems.length})` },
              canAddFood && { id: 'add_food', label: 'Add Food Item' },
              canBanners && { id: 'banners', label: `Banners & Offers (${banners.length})` },
            ].filter(Boolean);
            const effectiveSub = foodTabs.some((t) => t.id === subTab) ? subTab : foodTabs[0]?.id || 'default';

            return (
            <div>
              <h1 className="sb-page-heading">Food Menu & Offer Banners</h1>
              <div className="subtab-bar">
                {foodTabs.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    className={`nav-btn ${effectiveSub === st.id ? 'active' : ''}`}
                    onClick={() => setSubTab(st.id)}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              {effectiveSub === 'default' && canViewMenu && (
                <div className="panel-card">
                  {scopedFoodItems.map((item) => (
                    <div key={item.id} className="banner-list-item">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        {item.image ? (
                          <img src={item.image} alt={item.name} className="banner-preview-thumb" style={{ width: 52, height: 52 }} />
                        ) : (
                          <span style={{ fontSize: 28 }}>{item.emoji}</span>
                        )}
                        <div>
                          <b>{item.name}</b> — €{Number(item.price).toFixed(2)}
                          <div style={{ fontSize: 12, color: '#64748b' }}>
                            {item.restaurant} {item.isTwoEuro ? '• €2 Deal' : ''}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        {onToggleFoodAvailable && (
                          <button
                            type="button"
                            className={item.isAvailable === false ? 'danger-btn' : 'nav-btn active'}
                            style={{ padding: '5px 10px', fontSize: 12 }}
                            onClick={() => onToggleFoodAvailable(item.id)}
                          >
                            {item.isAvailable === false ? 'Out of Stock' : 'Available'}
                          </button>
                        )}
                        {canAddFood && (
                          <label className="nav-btn" style={{ padding: '5px 10px', fontSize: 12 }}>
                            Upload 500×500
                            <input
                              type="file"
                              accept="image/*"
                              style={{ display: 'none' }}
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                const cropped = await cropImageTo500x500(file);
                                onUpdateFoodImage(item.id, cropped);
                              }}
                            />
                          </label>
                        )}
                        <span className="status-badge open">{item.category}</span>
                        {onToggleFoodAvailable && (
                          <button
                            type="button"
                            className="nav-btn"
                            style={{ padding: '4px 8px', fontSize: 11 }}
                            onClick={() => onToggleFoodAvailable(item.id)}
                          >
                            {item.isAvailable === false ? 'Enable Stock' : 'In Stock'}
                          </button>
                        )}
                        {onDeleteFoodItem && canAddFood && (
                          <button
                            type="button"
                            className="danger-btn"
                            style={{ padding: '4px 8px', fontSize: 11 }}
                            onClick={() => {
                              if (window.confirm(`Delete ${item.name}?`)) onDeleteFoodItem(item.id);
                            }}
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {effectiveSub === 'add_food' && canAddFood && (
                <div className="panel-card" style={{ maxWidth: 540 }}>
                  <h3 style={{ marginBottom: 12 }}>Add Food Item (Auto 500×500 Image Crop)</h3>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!foodName.trim() || (!foodPrice && !enablePortions)) return;
                      const shop = scopedShops.find((s) => s.id === foodShopId) || scopedShops[0] || shops[0];
                      const chosenCat = foodCategories.find((c) => c.id === foodCatId);

                      const variantsList = enablePortions
                        ? [
                            quarterPrice ? { label: 'Quarter', price: Number(quarterPrice) } : null,
                            halfPrice ? { label: 'Half', price: Number(halfPrice) } : null,
                            fullPrice ? { label: 'Full', price: Number(fullPrice) } : null,
                          ].filter(Boolean)
                        : [];

                      const basePrice = Number(
                        foodPrice || variantsList[0]?.price || 5
                      );

                      onAddFoodItem({
                        id: `f-${Date.now()}`,
                        shopId: shop.id,
                        foodCategoryId: chosenCat?.id || '',
                        subCategory: foodSubCat.trim() || chosenCat?.subCategories?.[0] || '',
                        name: foodName.trim(),
                        restaurant: shop.name,
                        category: foodTwoEuro ? '€2 Foods' : chosenCat?.name || 'Specials',
                        price: basePrice,
                        originalPrice: basePrice + 1.5,
                        ...(variantsList.length > 0 ? { variants: variantsList } : {}),
                        isAvailable: true,
                        isTopOffer: true,
                        isTwoEuro: foodTwoEuro || basePrice <= 2,
                        rating: 4.8,
                        time: shop.time,
                        emoji: foodEmoji || '🍽️',
                        image: foodImage500,
                      });
                      setFoodName('');
                      setFoodSubCat('');
                      setFoodPrice('');
                      setFoodImage500('');
                      setEnablePortions(false);
                      setQuarterPrice('');
                      setHalfPrice('');
                      setFullPrice('');
                      setSubTab('default');
                    }}
                  >
                    <div className="form-group">
                      <label className="form-label">Food Photo (Automatically cropped to 500×500 px)</label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          setCroppingFood(true);
                          try {
                            const cropped = await cropImageTo500x500(file);
                            setFoodImage500(cropped);
                          } finally {
                            setCroppingFood(false);
                          }
                        }}
                        style={{ fontSize: 13 }}
                      />
                      {croppingFood && <div style={{ fontSize: 12, color: '#0284c7', marginTop: 6 }}>Cropping to 500×500...</div>}
                      {foodImage500 && (
                        <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 10 }}>
                          <img src={foodImage500} alt="500x500 preview" style={{ width: 72, height: 72, borderRadius: 10, objectFit: 'cover', border: '2px solid #0ea5e9' }} />
                          <span className="status-badge open">Cropped 500×500 px ✓</span>
                        </div>
                      )}
                    </div>
                    <div className="form-group">
                      <label className="form-label">Shop</label>
                      <select
                        className="form-input"
                        value={scopedShops.some((s) => s.id === foodShopId) ? foodShopId : scopedShops[0]?.id || ''}
                        onChange={(e) => setFoodShopId(e.target.value)}
                      >
                        {scopedShops.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <div className="form-group">
                        <label className="form-label">Food Category</label>
                        <select className="form-input" value={foodCatId} onChange={(e) => setFoodCatId(e.target.value)}>
                          {foodCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                      </div>
                      <div className="form-group">
                        <label className="form-label">Subcategory</label>
                        <input
                          type="text"
                          list="admin-subcat-list"
                          className="form-input"
                          placeholder="e.g. Chicken Dum Biryani"
                          value={foodSubCat}
                          onChange={(e) => setFoodSubCat(e.target.value)}
                        />
                        <datalist id="admin-subcat-list">
                          {(foodCategories.find((c) => c.id === foodCatId)?.subCategories || []).map((sc) => (
                            <option key={sc} value={sc} />
                          ))}
                        </datalist>
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Food Name *</label>
                      <input type="text" className="form-input" value={foodName} onChange={(e) => setFoodName(e.target.value)} required />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px', gap: 10 }}>
                      <div className="form-group">
                        <label className="form-label">Base Price (€) *</label>
                        <input type="number" step="0.5" min="1" className="form-input" value={foodPrice} onChange={(e) => setFoodPrice(e.target.value)} required={!enablePortions} />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Emoji</label>
                        <input type="text" className="form-input" value={foodEmoji} onChange={(e) => setFoodEmoji(e.target.value)} />
                      </div>
                    </div>

                    <div className="otp-demo-box" style={{ marginBottom: 12 }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={enablePortions}
                          onChange={(e) => setEnablePortions(e.target.checked)}
                        />
                        Enable Portion Sizes (Quarter / Half / Full — e.g. Alfaham / Mandhi)
                      </label>
                      {enablePortions && (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginTop: 10 }}>
                          <div>
                            <label className="form-label">Quarter (€)</label>
                            <input type="number" step="0.5" min="1" className="form-input" placeholder="7.5" value={quarterPrice} onChange={(e) => setQuarterPrice(e.target.value)} />
                          </div>
                          <div>
                            <label className="form-label">Half (€)</label>
                            <input type="number" step="0.5" min="1" className="form-input" placeholder="12.0" value={halfPrice} onChange={(e) => setHalfPrice(e.target.value)} />
                          </div>
                          <div>
                            <label className="form-label">Full (€)</label>
                            <input type="number" step="0.5" min="1" className="form-input" placeholder="22.0" value={fullPrice} onChange={(e) => setFullPrice(e.target.value)} />
                          </div>
                        </div>
                      )}
                    </div>

                    <label className="perm-check" style={{ marginBottom: 14 }}>
                      <input type="checkbox" checked={foodTwoEuro} onChange={(e) => setFoodTwoEuro(e.target.checked)} />
                      Show in €2 Foods & Top Offers
                    </label>
                    <button type="submit" className="btn-primary">Add Food Item</button>
                  </form>
                </div>
              )}

              {effectiveSub === 'banners' && canBanners && (
                <div className="admin-grid" style={{ marginTop: 0 }}>
                  <div className="panel-card">
                    <h3 style={{ marginBottom: 12 }}>Publish Shop / Company Offer Banner</h3>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!title.trim()) return;
                        onAddBanner({
                          id: `banner-${Date.now()}`,
                          tag: tag.trim() || 'Offer',
                          offerSource,
                          title: title.trim(),
                          subtitle: subtitle.trim(),
                          placement,
                          imageUrl: imageUrl.trim(),
                        });
                        setTitle('');
                        setSubtitle('');
                        setImageUrl('');
                      }}
                    >
                      <div className="form-group">
                        <label className="form-label">Offer Type</label>
                        <select className="form-input" value={offerSource} onChange={(e) => setOfferSource(e.target.value)}>
                          <option value="Company Offer">Company Offer</option>
                          <option value="Shop Offer">Shop Offer</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label className="form-label">Tag</label>
                        <input type="text" className="form-input" value={tag} onChange={(e) => setTag(e.target.value)} />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Banner Title *</label>
                        <input type="text" className="form-input" value={title} onChange={(e) => setTitle(e.target.value)} required />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Subtitle</label>
                        <input type="text" className="form-input" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Placement</label>
                        <select className="form-input" value={placement} onChange={(e) => setPlacement(e.target.value)}>
                          <option value="food-top">Food Page — Top Carousel</option>
                          <option value="food-mid">Food Page — Mid-Feed Banner</option>
                          <option value="home">Home (Categories) Only</option>
                          <option value="all">All Pages</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label className="form-label">Image URL or Upload</label>
                        <input type="url" className="form-input" placeholder="https://..." value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} style={{ marginBottom: 8 }} />
                        <input type="file" accept="image/*" onChange={handleImageFile} style={{ fontSize: 13 }} />
                      </div>
                      <button type="submit" className="btn-primary" style={{ width: '100%' }}>
                        <PlusCircle size={16} /> Publish Banner
                      </button>
                    </form>
                  </div>

                  <div className="panel-card">
                    <h3 style={{ marginBottom: 12 }}>Active Banners</h3>
                    {banners.map((b) => (
                      <div key={b.id} className="banner-list-item">
                        <div>
                          <b>{b.title}</b>
                          <div style={{ fontSize: 12, color: '#64748b' }}>
                            {b.offerSource || b.tag} • Placement: <b>{b.placement}</b>
                          </div>
                        </div>
                        <button type="button" className="danger-btn" onClick={() => onDeleteBanner(b.id)}>
                          <Trash2 size={13} /> Delete
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            );
          })()}

          {/* 8B. APP FEATURES & SUPER ZU AI CONTROLS */}
          {activeTab === 'features' && (
            <div>
              <h1 className="sb-page-heading">App Features & Super Zu Chatbot Controls</h1>
              <p className="section-subtitle" style={{ marginBottom: 16 }}>
                Control every customer-facing feature, Super Zu AI Chatbot settings, home hero banners & portion selectors from here.
              </p>

              <div className="admin-grid" style={{ marginTop: 0 }}>
                <div className="panel-card">
                  <h3 style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Bot size={18} color="#0284c7" />
                    Super Zu AI Chatbot Settings
                  </h3>

                  <div className="banner-list-item" style={{ marginBottom: 12 }}>
                    <div>
                      <b>Super Zu Chatbot Status</b>
                      <div style={{ fontSize: 12, color: '#64748b' }}>
                        Shows Super Zu category card & interactive AI assistant on customer app
                      </div>
                    </div>
                    <button
                      type="button"
                      className={appFeatures.superZuEnabled !== false ? 'nav-btn active' : 'danger-btn'}
                      onClick={() =>
                        onUpdateAppFeatures?.({
                          superZuEnabled: appFeatures.superZuEnabled === false,
                        })
                      }
                    >
                      {appFeatures.superZuEnabled !== false ? 'LIVE (Turn OFF)' : 'PAUSED (Turn ON)'}
                    </button>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Chatbot Display Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={appFeatures.superZuName || 'Super Zu AI'}
                      onChange={(e) => onUpdateAppFeatures?.({ superZuName: e.target.value })}
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Welcome Greeting Message</label>
                    <textarea
                      rows={3}
                      className="form-input"
                      value={appFeatures.superZuGreeting || ''}
                      onChange={(e) => onUpdateAppFeatures?.({ superZuGreeting: e.target.value })}
                    />
                  </div>
                </div>

                <div className="panel-card">
                  <h3 style={{ marginBottom: 12 }}>Customer Experience Feature Switches</h3>

                  <div className="banner-list-item">
                    <div>
                      <b>Home Hero Banners & Offers Carousel</b>
                      <div style={{ fontSize: 12, color: '#64748b' }}>
                        Displays rotating promo banner at top of Category Page
                      </div>
                    </div>
                    <button
                      type="button"
                      className={appFeatures.heroBannerEnabled !== false ? 'nav-btn active' : 'danger-btn'}
                      onClick={() =>
                        onUpdateAppFeatures?.({
                          heroBannerEnabled: appFeatures.heroBannerEnabled === false,
                        })
                      }
                    >
                      {appFeatures.heroBannerEnabled !== false ? 'ON' : 'OFF'}
                    </button>
                  </div>

                  <div className="banner-list-item">
                    <div>
                      <b>Portion Variants (Quarter / Half / Full)</b>
                      <div style={{ fontSize: 12, color: '#64748b' }}>
                        Opens Quarter / Half / Full selector popup when clicking ADD+
                      </div>
                    </div>
                    <button
                      type="button"
                      className={appFeatures.portionsEnabled !== false ? 'nav-btn active' : 'danger-btn'}
                      onClick={() =>
                        onUpdateAppFeatures?.({
                          portionsEnabled: appFeatures.portionsEnabled === false,
                        })
                      }
                    >
                      {appFeatures.portionsEnabled !== false ? 'ON' : 'OFF'}
                    </button>
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => {
                        setActiveTab('food');
                        setSubTab('banners');
                      }}
                    >
                      Add / Edit Home Offer Banners
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => {
                        setActiveTab('category');
                        setSubTab('app_services');
                      }}
                    >
                      Manage 4 Home Category Cards
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 9. ZONE */}
          {activeTab === 'zone' && (
            <div>
              <h1 className="sb-page-heading">Delivery Zones & Radius</h1>
              <div className="subtab-bar">
                <button type="button" className={`nav-btn ${subTab === 'default' ? 'active' : ''}`} onClick={() => setSubTab('default')}>
                  All Zones ({zones.length})
                </button>
                <button type="button" className={`nav-btn ${subTab === 'add' ? 'active' : ''}`} onClick={() => setSubTab('add')}>
                  Add Zone
                </button>
              </div>

              {subTab === 'default' ? (
                <div className="panel-card">
                  {zones.map((z) => (
                    <div key={z.id} className="banner-list-item" style={{ flexWrap: 'wrap' }}>
                      <div>
                        <b>{z.name}</b>
                        <div style={{ fontSize: 12, color: '#64748b' }}>
                          Delivery Charge: €{Number(z.deliveryCharge).toFixed(2)} • Radius: <b>{z.radiusKm ?? 5} km</b>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <label style={{ fontSize: 12, fontWeight: 700 }}>
                          Radius (km):
                          <input
                            type="number"
                            min="1"
                            max="50"
                            className="form-input"
                            style={{ width: 70, padding: '5px 8px', fontSize: 13, marginLeft: 6, display: 'inline-block' }}
                            value={z.radiusKm ?? 5}
                            onChange={(e) => onUpdateZoneRadius(z.id, Number(e.target.value || 1))}
                          />
                        </label>
                        <button type="button" className="nav-btn" onClick={() => onToggleZone(z.id)}>
                          {z.isActive ? 'Active' : 'Disabled'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="panel-card" style={{ maxWidth: 460 }}>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!zoneName.trim()) return;
                      onAddZone({
                        id: `z-${Date.now()}`,
                        name: zoneName.trim(),
                        deliveryCharge: Number(zoneFee || 2.5),
                        radiusKm: Number(zoneRadius || 5),
                        minOrder: 5,
                        isActive: true,
                      });
                      setZoneName('');
                      setSubTab('default');
                    }}
                  >
                    <div className="form-group">
                      <label className="form-label">Zone / City Name *</label>
                      <input type="text" className="form-input" value={zoneName} onChange={(e) => setZoneName(e.target.value)} required />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <div className="form-group">
                        <label className="form-label">Delivery Charge (€)</label>
                        <input type="number" step="0.5" className="form-input" value={zoneFee} onChange={(e) => setZoneFee(e.target.value)} />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Zone Radius (km) *</label>
                        <input type="number" min="1" max="50" className="form-input" value={zoneRadius} onChange={(e) => setZoneRadius(e.target.value)} required />
                      </div>
                    </div>
                    <button type="submit" className="btn-primary">Add Zone</button>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* 10. SETTLEMENTS / ACCOUNTS */}
          {activeTab === 'accounts' && (
            <div>
              <h1 className="sb-page-heading">Settlements & Accounts (Delivered Orders)</h1>
              <p className="section-subtitle" style={{ marginBottom: 14 }}>
                Only <b>Delivered</b> orders enter Settlements & Accounts and are locked from cancellation.
              </p>
              <div className="categories-grid" style={{ marginBottom: 18 }}>
                <div className="sb-kpi-card">
                  <div className="sb-kpi-label">Delivered Revenue (Accounts)</div>
                  <div className="sb-kpi-value" style={{ color: '#0284c7' }}>€{totalRevenue.toFixed(2)}</div>
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                    {deliveredAccountOrders.length} Delivered Orders Settled
                  </div>
                </div>
                <div className="sb-kpi-card">
                  <div className="sb-kpi-label">Online Delivered Payments</div>
                  <div className="sb-kpi-value" style={{ color: '#10b981' }}>€{onlineTotal.toFixed(2)}</div>
                </div>
                <div className="sb-kpi-card">
                  <div className="sb-kpi-label">Cash on Delivery (Delivered)</div>
                  <div className="sb-kpi-value" style={{ color: '#f59e0b' }}>€{codTotal.toFixed(2)}</div>
                </div>
                <div className="sb-kpi-card">
                  <div className="sb-kpi-label">GST / Platform / Delivery</div>
                  <div style={{ fontSize: 13, fontWeight: 700, marginTop: 6 }}>
                    GST: €{totalGst.toFixed(2)} • Platform: €{totalPlatformFees.toFixed(2)} • Delivery: €{totalDeliveryFees.toFixed(2)}
                  </div>
                </div>
              </div>

              <div className="panel-card">
                <h3 style={{ marginBottom: 10 }}>Settled Delivered Orders Ledger ({deliveredAccountOrders.length})</h3>
                {deliveredAccountOrders.length === 0 ? (
                  <p className="section-subtitle">
                    No Delivered orders recorded in Accounts yet. Marking an order as Delivered automatically adds it here and locks cancellation.
                  </p>
                ) : (
                  deliveredAccountOrders.map((ord) => {
                    const matchedShop = shops.find((s) => s.id === ord.shopId);
                    const commRate = Number(matchedShop?.commissionPercent ?? 15) / 100;
                    const gross = Number(ord.total || 0);
                    const commissionAmt = +(Number(ord.subtotal || gross) * commRate).toFixed(2);
                    const netShop = +Math.max(0, Number(ord.subtotal || gross) - commissionAmt).toFixed(2);
                    return (
                      <div key={ord.id} className="banner-list-item">
                        <div>
                          <b>{ord.id}</b> • {ord.shopName} ({ord.paymentMethod})
                          <div style={{ fontSize: 12, color: '#64748b' }}>
                            Settled: {new Date(ord.settledAt || ord.createdAt).toLocaleString()} • Commission ({Math.round(commRate * 100)}%): €{commissionAmt.toFixed(2)} • Shop Net: €{netShop.toFixed(2)}
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span className="status-badge open">✓ In Accounts (Locked)</span>
                          <b>€{gross.toFixed(2)}</b>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* 11. EMPLOYEES */}
          {activeTab === 'employees' && (
            <EmployeesSection
              employees={employees}
              shops={shops}
              empWorkLogs={empWorkLogs}
              onAddEmployee={onAddEmployee}
              onUpdateEmployee={onUpdateEmployee}
              onDeleteEmployee={onDeleteEmployee}
              onAddEmpWorkLog={onAddEmpWorkLog}
              onDeleteEmpWorkLog={onDeleteEmpWorkLog}
              subPerms={empSubPerms}
            />
          )}

          {/* 12. CUSTOMERS */}
          {activeTab === 'customers' && (
            <div>
              <h1 className="sb-page-heading">Customers, Support & Reviews</h1>
              <div className="subtab-bar">
                <button type="button" className={`nav-btn ${subTab === 'default' ? 'active' : ''}`} onClick={() => setSubTab('default')}>
                  Customer Directory ({customersList.length})
                </button>
                <button type="button" className={`nav-btn ${subTab === 'support' ? 'active' : ''}`} onClick={() => setSubTab('support')}>
                  Support Tickets ({supportTickets.length})
                </button>
                <button type="button" className={`nav-btn ${subTab === 'reviews' ? 'active' : ''}`} onClick={() => setSubTab('reviews')}>
                  Reviews ({reviews.length})
                </button>
              </div>

              {subTab === 'default' && (
                <div className="panel-card">
                  {customersList.map((c, idx) => (
                    <div key={idx} className="banner-list-item">
                      <div>
                        <button type="button" className="link-btn" style={{ fontSize: 15 }} onClick={() => setSelectedCustomer(c)}>
                          {c.name}
                        </button>
                        <div style={{ fontSize: 12, color: '#64748b' }}>
                          Email: {c.email || '-'} • Wallet: <b>€{Number(c.walletBalance || 0).toFixed(2)}</b>
                        </div>
                      </div>
                      {c.phone && (
                        <a href={`tel:${c.phone}`} className="nav-btn" style={{ textDecoration: 'none' }}>
                          <PhoneCall size={14} /> {c.phone}
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {subTab === 'support' && (
                <div className="panel-card">
                  {supportTickets.map((t) => (
                    <div key={t.id} className="banner-list-item">
                      <div>
                        <b>{t.subject}</b> — {t.customerName}
                        <div style={{ fontSize: 13 }}>{t.message}</div>
                      </div>
                      <span className="status-badge open">{t.status}</span>
                    </div>
                  ))}
                </div>
              )}

              {subTab === 'reviews' && (
                <div className="panel-card">
                  {reviews.map((r) => (
                    <div key={r.id} className="banner-list-item">
                      <div>
                        <b>{r.shopName}</b> ({'★'.repeat(r.rating)}) — {r.customerName}
                        <div style={{ fontSize: 13 }}>{r.comment}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 13. TERMS & CONDITIONS */}
          {activeTab === 'terms' && (
            <div>
              <h1 className="sb-page-heading">Terms & Conditions</h1>
              <div className="admin-grid" style={{ marginTop: 0 }}>
                <div className="panel-card">
                  <h3 style={{ marginBottom: 12 }}>
                    {editingTermId ? 'Edit Terms' : 'Add Category Terms'}
                  </h3>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!termTitle.trim() || !termContent.trim()) return;
                      const catObj = categories.find((c) => c.id === termCatId);
                      const catLabel = termCatId === 'general' ? 'zu online General App Terms' : catObj?.name || termCatId;
                      if (editingTermId) {
                        onUpdateTerm(editingTermId, {
                          categoryId: termCatId,
                          categoryName: catLabel,
                          title: termTitle.trim(),
                          content: termContent.trim(),
                          updatedAt: new Date().toISOString(),
                        });
                        setEditingTermId('');
                      } else {
                        onAddTerm({
                          id: `term-${Date.now()}`,
                          categoryId: termCatId,
                          categoryName: catLabel,
                          title: termTitle.trim(),
                          content: termContent.trim(),
                          updatedAt: new Date().toISOString(),
                        });
                      }
                      setTermTitle('');
                      setTermContent('');
                    }}
                  >
                    <div className="form-group">
                      <label className="form-label">Category / Application</label>
                      <select className="form-input" value={termCatId} onChange={(e) => setTermCatId(e.target.value)}>
                        <option value="general">zu online General App Terms</option>
                        {categories.map((cat) => <option key={cat.id} value={cat.id}>{cat.icon} {cat.name}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Title *</label>
                      <input type="text" className="form-input" value={termTitle} onChange={(e) => setTermTitle(e.target.value)} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Terms Text *</label>
                      <textarea rows={4} className="form-input" value={termContent} onChange={(e) => setTermContent(e.target.value)} required />
                    </div>
                    <button type="submit" className="btn-primary" style={{ width: '100%' }}>
                      {editingTermId ? 'Save Changes' : '+ Add Terms'}
                    </button>
                  </form>
                </div>

                <div className="panel-card">
                  <h3 style={{ marginBottom: 12 }}>Published Terms ({terms.length})</h3>
                  {terms.map((t) => (
                    <div key={t.id} className="banner-list-item" style={{ alignItems: 'flex-start' }}>
                      <div>
                        <span className="perm-badge" style={{ marginTop: 0 }}>{t.categoryName}</span>
                        <div style={{ fontWeight: 700, marginTop: 4 }}>{t.title}</div>
                        <div style={{ fontSize: 13, color: '#475569' }}>{t.content}</div>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <button
                          type="button"
                          className="nav-btn"
                          style={{ padding: '5px 10px', fontSize: 12 }}
                          onClick={() => {
                            setEditingTermId(t.id);
                            setTermCatId(t.categoryId || 'general');
                            setTermTitle(t.title);
                            setTermContent(t.content);
                          }}
                        >
                          Edit
                        </button>
                        <button type="button" className="danger-btn" onClick={() => onDeleteTerm(t.id)}>Delete</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      <CustomerProfileModal
        customer={activeModalCustomer}
        orders={orders}
        onClose={() => setSelectedCustomer(null)}
        onAdminAddWallet={onAdminAddWallet}
        onAdminRefund={onAdminRefund}
      />
    </div>
  );
}
