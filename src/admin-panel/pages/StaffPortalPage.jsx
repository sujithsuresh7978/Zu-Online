import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import SectionErrorBoundary from '../../shared/components/SectionErrorBoundary';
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
  Image,
  Tag,
  Settings,
  BarChart3,
  Database,
} from 'lucide-react';
import { AVAILABLE_PERMISSIONS, getAllowedSubPerms, getMongoDbStatus } from '../../shared/services/storage';
import { api } from '../../shared/services/api';
import { WEEK_DAYS, createDefaultWeeklySchedule } from '../../shared/services/timeSort';
import OrdersSection from '../components/OrdersSection';
import CodSettlementSection from '../components/CodSettlementSection';
import RestaurantsSection from '../components/RestaurantsSection';
import DeliveryBoysSection from '../components/DeliveryBoysSection';
import EmployeesSection from '../components/EmployeesSection';
import CustomerProfileModal from '../components/CustomerProfileModal';
import CategoryManagerSection from '../components/CategoryManagerSection';
import FoodManagerSection, { FOOD_SUB_PAGES } from '../components/FoodManagerSection';
import BannersManagerSection, { BANNER_SUB_PAGES } from '../components/BannersManagerSection';
import CouponsManagerSection from '../components/CouponsManagerSection';
import StoreConfigSection from '../components/StoreConfigSection';
import StoreReportsSection, { REPORT_SUB_PAGES } from '../components/StoreReportsSection';
import ZonesMapSection from '../components/ZonesMapSection';

const ADMIN_NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'cod', label: 'Cash On Delivery', icon: Banknote },
  { id: 'unassigned', label: 'Unassigned Orders', icon: AlertCircle },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'push', label: 'Push Notification', icon: Bell },
  { id: 'delivery', label: 'Delivery Boy', icon: Bike },
  { id: 'category', label: 'Category', icon: Layers },
  { id: 'restaurant', label: 'Vendor', icon: Store },
  { id: 'store_config', label: 'Store Config', icon: Settings },
  { id: 'food', label: 'Food', icon: UtensilsCrossed },
  { id: 'coupons', label: 'Coupons', icon: Tag },
  { id: 'banners', label: 'Banners', icon: Image },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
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
  onRefreshOrders,
  onUpdateOrder,
  onCreateOrder,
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
  coupons = [],
  onAddCoupon,
  onUpdateCoupon,
  onToggleCoupon,
  onDeleteCoupon,
  deliveryBoys,
  onAddDeliveryBoy,
  onUpdateDeliveryBoy,
  onDeleteDeliveryBoy,
  onToggleRiderDuty,
  onBulkSetRiderDuty,
  onCollectAllRiderCod,
  zones,
  onAddZone,
  onUpdateZone,
  onToggleZone,
  onUpdateZoneRadius,
  onDeleteZone,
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
  const navigate = useNavigate();
  const isVendorRoute = pathname.startsWith('/vendor');
  const vendorSlugFromUrl = isVendorRoute
    ? decodeURIComponent(pathname.replace(/^\/vendor\/?/, '').replace(/\/+$/, ''))
    : '';
  const matchedUrlVendor = vendorSlugFromUrl
    ? shops.find(
        (s) =>
          s.id.toLowerCase() === vendorSlugFromUrl.toLowerCase() ||
          (s.partnerLoginId || '').toLowerCase() === vendorSlugFromUrl.toLowerCase()
      ) || null
    : null;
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
    () =>
      matchedUrlStaff?.email ||
      matchedUrlStaff?.id ||
      matchedUrlVendor?.partnerLoginId ||
      matchedUrlVendor?.email ||
      searchParams.get('emp') ||
      ''
  );

  useEffect(() => {
    if (!empIdInput && matchedUrlStaff) {
      setEmpIdInput(matchedUrlStaff.email || matchedUrlStaff.id);
    } else if (!empIdInput && matchedUrlVendor) {
      setEmpIdInput(matchedUrlVendor.partnerLoginId || matchedUrlVendor.email);
    }
  }, [matchedUrlStaff, matchedUrlVendor, empIdInput]);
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
  const [foodSubPage, setFoodSubPage] = useState('list');
  const [bannerSubPage, setBannerSubPage] = useState('home_banner');
  const [reportSubPage, setReportSubPage] = useState('transaction');
  const [selectedConfigShopId, setSelectedConfigShopId] = useState(() => shops[0]?.id || '');
  const [selectedVertical, setSelectedVertical] = useState('food');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [dbStatus, setDbStatus] = useState(null);

  useEffect(() => {
    let active = true;
    const loadDb = async () => {
      const s = await getMongoDbStatus();
      if (active) setDbStatus(s);
    };
    loadDb();
    return () => {
      active = false;
    };
  }, [activeTab]);

  // Push Notification Form (Zone-wise + Monday-Sunday Schedule)
  const [pushTarget, setPushTarget] = useState('All Customers');
  const [pushZone, setPushZone] = useState('All Zones');
  const [pushTitle, setPushTitle] = useState('');
  const [pushBody, setPushBody] = useState('');
  const [pushEnableSchedule, setPushEnableSchedule] = useState(true);
  const [pushSchedule, setPushSchedule] = useState(() =>
    createDefaultWeeklySchedule('09:00', '22:00')
  );

  // Terms Form
  const [termCatId, setTermCatId] = useState('general');
  const [termTitle, setTermTitle] = useState('');
  const [termContent, setTermContent] = useState('');
  const [editingTermId, setEditingTermId] = useState('');

  // Zone Form state moved to ZonesMapSection component

  const VENDOR_PANEL_PERMS = [
    'dashboard',
    'orders',
    'food',
    'coupons',
    'store_config',
    'restaurant',
    'reports',
  ];

  const resolvedVendorShop = staffSession?.isVendorSession
    ? shops.find((s) => s.id === staffSession.vendorShopId) || null
    : null;

  const currentEmployee = staffSession
    ? staffSession.isVendorSession
      ? {
          ...staffSession,
          name: resolvedVendorShop?.name || staffSession.name,
          assignedShopIds: [staffSession.vendorShopId],
          permissions: VENDOR_PANEL_PERMS,
          isSuperAdmin: false,
        }
      : employees.find((e) => e.id === staffSession.id) || staffSession
    : null;

  const rawPerms = currentEmployee
    ? currentEmployee.isSuperAdmin
      ? AVAILABLE_PERMISSIONS.map((p) => p.id)
      : currentEmployee.permissions || []
    : [];
  const withBanners =
    rawPerms.includes('food') && !rawPerms.includes('banners')
      ? [...rawPerms, 'banners']
      : rawPerms;
  const withCoupons =
    (withBanners.includes('banners') || withBanners.includes('food')) && !withBanners.includes('coupons')
      ? [...withBanners, 'coupons']
      : withBanners;
  const withStoreConfig =
    (withCoupons.includes('restaurant') || withCoupons.includes('food')) && !withCoupons.includes('store_config')
      ? [...withCoupons, 'store_config']
      : withCoupons;
  const perms =
    (withStoreConfig.includes('restaurant') || withStoreConfig.includes('orders')) &&
    !withStoreConfig.includes('reports')
      ? [...withStoreConfig, 'reports']
      : withStoreConfig;

  useEffect(() => {
    if (currentEmployee && perms.length > 0) {
      if (!activeTab || !perms.includes(activeTab)) {
        setActiveTab(currentEmployee.isVendorSession ? 'dashboard' : perms.includes('cod') ? 'cod' : perms[0]);
        setSubTab('default');
      }
    }
  }, [currentEmployee, perms, activeTab]);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');

    if (verifyInput.trim() !== verifyCode) {
      setLoginError('Verification code does not match. Please check and try again.');
      return;
    }

    const identifier = empIdInput.trim();
    if (!identifier || !passwordInput) {
      setLoginError('Login ID / Email and Password are required.');
      return;
    }

    // 1. Primary authentication via backend Auth layer (/api/auth/staff/login & /api/auth/partner/login)
    try {
      const staffRes = await api.auth.staffLogin(identifier, passwordInput);
      if (staffRes?.employee) {
        onStaffLogin(staffRes.employee);
        setPasswordInput('');
        setVerifyInput('');
        return;
      }
    } catch (staffErr) {
      const staffMsg = String(staffErr?.message || '').toLowerCase();
      if (!staffMsg.includes('invalid') && !staffMsg.includes('401')) {
        // Backend unreachable or offline static mode — fall through to dev/offline check
      } else {
        try {
          const partnerRes = await api.auth.partnerLogin(identifier, passwordInput);
          if (partnerRes?.shop) {
            const matchedShop = partnerRes.shop;
            onStaffLogin({
              id: matchedShop.partnerLoginId || matchedShop.id,
              companyId: matchedShop.partnerLoginId || matchedShop.id,
              name: matchedShop.name,
              email: matchedShop.email || '',
              roleTitle: 'Vendor Partner',
              isVendorSession: true,
              vendorShopId: matchedShop.id,
              assignedShopIds: [matchedShop.id],
              permissions: VENDOR_PANEL_PERMS,
              isSuperAdmin: false,
            });
            setPasswordInput('');
            setVerifyInput('');
            return;
          }
        } catch {
          setLoginError('Invalid Login ID / Email or Password.');
          return;
        }
      }
    }

    // 2. Local development / offline fallback (only active in Vite DEV mode via .env config)
    if (import.meta.env.DEV) {
      const matchedEmployee = employees.find(
        (emp) =>
          (emp.id.toUpperCase() === identifier.toUpperCase() ||
            (emp.companyId || '').toUpperCase() === identifier.toUpperCase() ||
            (emp.email && emp.email.toLowerCase() === identifier.toLowerCase())) &&
          Boolean(emp.password) &&
          emp.password === passwordInput
      );
      if (matchedEmployee) {
        onStaffLogin(matchedEmployee);
        setPasswordInput('');
        setVerifyInput('');
        return;
      }

      const devVendorPass = String(import.meta.env.VITE_DEMO_VENDOR_PASS || '').trim();
      const matchedShop = shops.find(
        (s) =>
          ((s.partnerLoginId && s.partnerLoginId.toUpperCase() === identifier.toUpperCase()) ||
            (s.email && s.email.toLowerCase() === identifier.toLowerCase()) ||
            s.id.toLowerCase() === identifier.toLowerCase()) &&
          ((s.partnerPassword && s.partnerPassword === passwordInput) ||
            (Boolean(devVendorPass) && passwordInput === devVendorPass))
      );
      if (matchedShop) {
        onStaffLogin({
          id: matchedShop.partnerLoginId || matchedShop.id,
          companyId: matchedShop.partnerLoginId || matchedShop.id,
          name: matchedShop.name,
          email: matchedShop.email || '',
          roleTitle: 'Vendor Partner',
          isVendorSession: true,
          vendorShopId: matchedShop.id,
          assignedShopIds: [matchedShop.id],
          permissions: VENDOR_PANEL_PERMS,
          isSuperAdmin: false,
        });
        setPasswordInput('');
        setVerifyInput('');
        return;
      }
    }

    setLoginError('Invalid Login ID / Email or Password.');
  };

  const isUnknownStaffUrl =
    pathname.startsWith('/staff/') && Boolean(staffSlugFromUrl) && !matchedUrlStaff;
  const isUnknownVendorUrl =
    isVendorRoute && Boolean(vendorSlugFromUrl) && !matchedUrlVendor;

  if (!currentEmployee) {
    if (isUnknownStaffUrl || isUnknownVendorUrl) {
      return (
        <div className="split-login-shell" style={{ alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <div className="panel-card" style={{ maxWidth: 460, textAlign: 'center', padding: 28 }}>
            <h2 style={{ margin: '0 0 8px', color: '#0f172a' }}>Portal Link Not Found</h2>
            <p className="section-subtitle" style={{ marginBottom: 18 }}>
              This direct {isUnknownStaffUrl ? 'staff' : 'vendor'} URL does not match any active account.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn-primary"
                style={{ width: 'auto', padding: '10px 18px' }}
                onClick={() => navigate('/superadmin', { replace: true })}
              >
                Go to Staff Login
              </button>
              <button
                type="button"
                className="nav-btn"
                onClick={() => navigate('/', { replace: true })}
              >
                Back to Customer Store
              </button>
            </div>
          </div>
        </div>
      );
    }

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
          <div className="split-version-tag">Software Version : v2.14.0</div>

          <div className="split-form-box">
            <h1 className="split-form-title">
              {isVendorRoute
                ? 'Vendor / Store Panel Signin'
                : matchedUrlStaff
                ? 'Staff Portal Signin'
                : 'Super Admin, Staff & Vendor Signin'}
            </h1>
            <p className="split-form-sub">
              {isVendorRoute
                ? matchedUrlVendor
                  ? `Welcome ${matchedUrlVendor.name} • Partner ID: ${matchedUrlVendor.partnerLoginId || matchedUrlVendor.id}`
                  : 'Welcome back, log in with your Shop Partner ID or Email to open your Store Panel.'
                : matchedUrlStaff
                ? `Welcome ${matchedUrlStaff.name} (${matchedUrlStaff.roleTitle}) • ID: ${matchedUrlStaff.companyId || matchedUrlStaff.id}`
                : 'Welcome back, login to your Super Admin or Store Partner panel.'}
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
              <div>
                <b>Security &amp; Auth Layer:</b> Staff &amp; Vendor credentials verify against backend{' '}
                <code>/api/auth</code> or local <code>.env</code> configuration (never hardcoded in production).
              </div>
              {import.meta.env.DEV && import.meta.env.VITE_SHOW_DEMO_HINTS === 'true' && (
                <div style={{ marginTop: 6 }}>
                  <b>Local Dev Config:</b>{' '}
                  <code>{import.meta.env.VITE_DEMO_ADMIN_ID || 'ADMIN01'}</code> /{' '}
                  <code>{import.meta.env.VITE_DEMO_ADMIN_EMAIL || 'admin@zuonline.example'}</code>
                </div>
              )}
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
  const codSubPerms = getAllowedSubPerms(currentEmployee, 'cod');
  const customersSubPerms = getAllowedSubPerms(currentEmployee, 'customers');
  const deliverySubPerms = getAllowedSubPerms(currentEmployee, 'delivery');
  const categorySubPerms = getAllowedSubPerms(currentEmployee, 'category');
  const restaurantSubPerms = getAllowedSubPerms(currentEmployee, 'restaurant');
  const foodSubPerms = getAllowedSubPerms(currentEmployee, 'food');
  const empSubPerms = getAllowedSubPerms(currentEmployee, 'employees');

  // Direct URL RBAC Guardrail: prevent non-SuperAdmin sessions from viewing another staff/vendor URL
  const isCrossStaffUrlMismatch =
    !currentEmployee.isSuperAdmin &&
    Boolean(matchedUrlStaff) &&
    matchedUrlStaff.id !== currentEmployee.id;
  const isCrossVendorUrlMismatch =
    !currentEmployee.isSuperAdmin &&
    Boolean(currentEmployee.isVendorSession) &&
    Boolean(matchedUrlVendor) &&
    matchedUrlVendor.id !== currentEmployee.vendorShopId;

  if (isCrossStaffUrlMismatch || isCrossVendorUrlMismatch) {
    const myPortalPath = currentEmployee.isVendorSession
      ? '/vendor'
      : `/staff/${currentEmployee.slug || currentEmployee.id}`;
    return (
      <div className="split-login-shell" style={{ alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div className="panel-card" style={{ maxWidth: 480, textAlign: 'center', padding: 28 }}>
          <h2 style={{ margin: '0 0 8px', color: '#991b1b' }}>Access Restricted</h2>
          <p className="section-subtitle" style={{ marginBottom: 18 }}>
            You are signed in as <b>{currentEmployee.name}</b>. Direct URL access to another staff or store portal requires Super Admin clearance.
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-primary"
              style={{ width: 'auto', padding: '10px 18px' }}
              onClick={() => navigate(myPortalPath, { replace: true })}
            >
              Open My Assigned Portal
            </button>
            <button type="button" className="nav-btn" onClick={onStaffLogout}>
              Switch Account (Logout)
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Handler-level RBAC enforcement (defense beyond hidden UI buttons)
  const guardedUpdateOrder = (orderId, patch = {}) => {
    const canAnyOrderEdit = perms.includes('orders') || perms.includes('unassigned');
    if (!canAnyOrderEdit) return;
    if (allowedShopSet) {
      const targetOrder = orders.find((o) => o.id === orderId);
      if (targetOrder && !allowedShopSet.has(targetOrder.shopId)) return;
    }
    if (patch.status !== undefined && !ordersSubPerms.includes('edit_status')) return;
    if (patch.deliveryBoyId !== undefined && !ordersSubPerms.includes('assign_rider') && !perms.includes('unassigned')) return;
    if (patch.items !== undefined && !ordersSubPerms.includes('replace_items')) return;
    onUpdateOrder?.(orderId, patch);
  };

  const guardedMarkCodReceived = (orderId, receivedBy) => {
    if (!perms.includes('cod') || !codSubPerms.includes('receive_cod')) return;
    onMarkCodReceived?.(orderId, receivedBy);
  };

  const guardedAdminAddWallet = (cust, amt, note) => {
    if (!perms.includes('customers') || !customersSubPerms.includes('wallet_refund')) return;
    onAdminAddWallet?.(cust, amt, note);
  };

  const guardedAdminRefund = (cust, amt, ordId, reason) => {
    if (!perms.includes('customers') || !customersSubPerms.includes('wallet_refund')) return;
    onAdminRefund?.(cust, amt, ordId, reason);
  };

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
            const isVendorParent = item.id === 'restaurant' && !currentEmployee?.isVendorSession;
            const isFoodParent = item.id === 'food';
            const isBannersParent = item.id === 'banners';
            const isReportsParent = item.id === 'reports';
            const navLabel =
              item.id === 'restaurant' && currentEmployee?.isVendorSession
                ? 'My Shop'
                : item.label;

            return (
              <div key={item.id}>
                <button
                  type="button"
                  className={`sb-nav-item ${activeTab === item.id ? 'active' : ''}`}
                  onClick={() => {
                    setActiveTab(item.id);
                    setSubTab('default');
                    if (
                      isOrdersParent ||
                      isVendorParent ||
                      isFoodParent ||
                      isBannersParent ||
                      isReportsParent
                    ) {
                      setSidebarExpanded(true);
                    }
                  }}
                  title={navLabel}
                >
                  <Icon size={18} />
                  <span className="sb-nav-label">{navLabel}</span>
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

                {sidebarExpanded && isFoodParent && activeTab === 'food' && (
                  <div className="sb-subnav-list">
                    {FOOD_SUB_PAGES.map((sub) => {
                      const badgeCount =
                        sub.id === 'list'
                          ? scopedFoodItems.filter((f) => f.approvalStatus !== 'pending').length
                          : sub.id === 'new_request'
                          ? scopedFoodItems.filter((f) => f.approvalStatus === 'pending').length
                          : null;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          className={`sb-subnav-item ${foodSubPage === sub.id ? 'active' : ''}`}
                          onClick={() => setFoodSubPage(sub.id)}
                        >
                          <span>{sub.label}</span>
                          {badgeCount !== null && (
                            <span className="sb-subnav-count">{badgeCount}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {sidebarExpanded && isBannersParent && activeTab === 'banners' && (
                  <div className="sb-subnav-list">
                    {BANNER_SUB_PAGES.map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        className={`sb-subnav-item ${bannerSubPage === sub.id ? 'active' : ''}`}
                        onClick={() => setBannerSubPage(sub.id)}
                      >
                        <span>{sub.label}</span>
                      </button>
                    ))}
                  </div>
                )}

                {sidebarExpanded && isReportsParent && activeTab === 'reports' && (
                  <div className="sb-subnav-list">
                    {REPORT_SUB_PAGES.map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        className={`sb-subnav-item ${reportSubPage === sub.id ? 'active' : ''}`}
                        onClick={() => setReportSubPage(sub.id)}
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
            {dbStatus && (
              <span
                className={`status-badge ${dbStatus.connected ? 'open' : 'soon'}`}
                style={{ fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                title={dbStatus.connected ? `MongoDB: ${dbStatus.uri}/${dbStatus.dbName}` : 'Fallback JSON mode'}
              >
                <Database size={11} />
                {dbStatus.connected ? `MongoDB: ${dbStatus.dbName}` : 'JSON Fallback'}
              </span>
            )}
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
          <SectionErrorBoundary
            key={activeTab}
            sectionName={ADMIN_NAV.find((n) => n.id === activeTab)?.label || 'Admin Module'}
            onReset={() => setActiveTab('dashboard')}
          >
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

              {/* Separate MongoDB Collections Health Card */}
              <div className="panel-card" style={{ marginTop: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
                  <div>
                    <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Database size={18} color="#0284c7" />
                      MongoDB Database Architecture ({dbStatus?.dbName || 'zu_online'})
                    </h3>
                    <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                      {dbStatus?.connected
                        ? `Connected cleanly to ${dbStatus.uri} • Separate collections & scrypt hashed credentials active`
                        : 'Connecting to MongoDB on 127.0.0.1:27017...'}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="nav-btn active"
                    style={{ fontSize: 12 }}
                    onClick={async () => setDbStatus(await getMongoDbStatus())}
                  >
                    <RefreshCw size={13} /> Refresh DB Status
                  </button>
                </div>

                {dbStatus?.collections && Object.keys(dbStatus.collections).length > 0 && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 10 }}>
                    {[
                      { key: 'customers', label: 'Customers Collection', tab: 'customers' },
                      { key: 'delivery_boys', label: 'Delivery Boys', tab: 'delivery' },
                      { key: 'vendors', label: 'Vendors / Shops', tab: 'restaurant' },
                      { key: 'employees', label: 'Employees / Staff', tab: 'employees' },
                      { key: 'auth_credentials', label: 'ID & Passwords (Hashed)', tab: 'employees' },
                      { key: 'orders', label: 'Orders', tab: 'orders' },
                      { key: 'food_items', label: 'Food Catalog', tab: 'food' },
                      { key: 'coupons', label: 'Coupons', tab: 'coupons' },
                      { key: 'zones', label: 'Delivery Zones', tab: 'zone' },
                    ].map((col) => (
                      <div
                        key={col.key}
                        className="detail-subcard"
                        style={{ cursor: 'pointer', padding: 10 }}
                        onClick={() => setActiveTab(col.tab)}
                      >
                        <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>
                          {col.label}
                        </div>
                        <div style={{ fontSize: 18, fontWeight: 900, color: '#0284c7', marginTop: 2 }}>
                          {dbStatus.collections[col.key] ?? 0}
                        </div>
                        <div style={{ fontSize: 10.5, color: '#94a3b8' }}>
                          <code>{col.key}</code>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 2. CASH ON DELIVERY VIEW (Exact Reference Table!) */}
          {activeTab === 'cod' && (
            <CodSettlementSection
              orders={scopedOrders}
              currentEmployee={currentEmployee}
              onMarkCodReceived={guardedMarkCodReceived}
              onRefreshOrders={onRefreshOrders}
            />
          )}

          {/* 3. UNASSIGNED ORDERS */}
          {activeTab === 'unassigned' && (
            <OrdersSection
              orders={unassignedOrders}
              shops={scopedShops}
              foodItems={scopedFoodItems}
              deliveryBoys={deliveryBoys}
              zones={zones}
              coupons={coupons}
              customersDirectory={customersDirectory}
              selectedVertical={selectedVertical}
              onUpdateOrder={guardedUpdateOrder}
              onCreateOrder={onCreateOrder}
              onRefreshOrders={onRefreshOrders}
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
                  zones={zones}
                  coupons={coupons}
                  customersDirectory={customersDirectory}
                  selectedVertical={selectedVertical}
                  onUpdateOrder={guardedUpdateOrder}
                  onCreateOrder={onCreateOrder}
                  onRefreshOrders={onRefreshOrders}
                  onSendOrderChat={onSendOrderChat}
                  onSelectCustomerFromOrder={openCustomerFromOrder}
                  headingTitle={activeOrderView.label}
                  subPerms={ordersSubPerms}
                />
              </div>
            );
          })()}

          {/* 5. PUSH NOTIFICATION (Zone-Wise + Mon-Sun Schedule) */}
          {activeTab === 'push' && (
            <div>
              <h1 className="sb-page-heading">Zone-Wise Push Notifications & Weekly Schedule</h1>
              <div className="admin-grid" style={{ marginTop: 0 }}>
                <div className="panel-card">
                  <h3 style={{ marginBottom: 12 }}>Send Zone Push Notification</h3>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!pushTitle.trim() || !pushBody.trim()) return;
                      onSendPushNotification({
                        id: `PUSH-${Date.now()}`,
                        target: pushTarget,
                        targetZone: pushZone,
                        title: pushTitle.trim(),
                        body: pushBody.trim(),
                        scheduleEnabled: pushEnableSchedule,
                        schedule: pushEnableSchedule ? pushSchedule : null,
                        sentBy: currentEmployee.name,
                        sentAt: new Date().toISOString(),
                      });
                      setPushTitle('');
                      setPushBody('');
                    }}
                  >
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <div className="form-group">
                        <label className="form-label">Target Audience</label>
                        <select className="form-input" value={pushTarget} onChange={(e) => setPushTarget(e.target.value)}>
                          <option value="All Customers">All Customers</option>
                          <option value="All Delivery Boys">All Delivery Boys</option>
                          <option value="All Vendors">All Vendors / Restaurants</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label className="form-label">Target Zone</label>
                        <select className="form-input" value={pushZone} onChange={(e) => setPushZone(e.target.value)}>
                          <option value="All Zones">All Zones (Country-Wide)</option>
                          {zones.map((z) => (
                            <option key={z.id} value={z.name}>
                              {z.name} Zone
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Title *</label>
                      <input type="text" className="form-input" placeholder="e.g. Flash 50% OFF in Sliema!" value={pushTitle} onChange={(e) => setPushTitle(e.target.value)} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Message *</label>
                      <textarea rows={3} className="form-input" placeholder="Write push alert message..." value={pushBody} onChange={(e) => setPushBody(e.target.value)} required />
                    </div>

                    <div className="otp-demo-box" style={{ marginBottom: 14 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: pushEnableSchedule ? 10 : 0 }}>
                        <b style={{ fontSize: 13 }}>Monday to Sunday Push Time Schedule</b>
                        <label className="perm-check">
                          <input
                            type="checkbox"
                            checked={pushEnableSchedule}
                            onChange={(e) => setPushEnableSchedule(e.target.checked)}
                          />
                          Enable Weekly Schedule
                        </label>
                      </div>

                      {pushEnableSchedule && (
                        <div style={{ display: 'grid', gap: 6 }}>
                          {WEEK_DAYS.map((day) => {
                            const cfg = pushSchedule[day.key] || {
                              enabled: true,
                              slots: [{ open: '09:00', close: '22:00' }],
                            };
                            const slot = cfg.slots?.[0] || { open: '09:00', close: '22:00' };
                            return (
                              <div
                                key={day.key}
                                style={{
                                  display: 'grid',
                                  gridTemplateColumns: '110px 70px 1fr 1fr',
                                  gap: 8,
                                  alignItems: 'center',
                                  fontSize: 12,
                                }}
                              >
                                <b>{day.label}</b>
                                <label className="perm-check" style={{ fontSize: 12 }}>
                                  <input
                                    type="checkbox"
                                    checked={Boolean(cfg.enabled)}
                                    onChange={(e) =>
                                      setPushSchedule((prev) => ({
                                        ...prev,
                                        [day.key]: {
                                          ...cfg,
                                          enabled: e.target.checked,
                                          slots: cfg.slots?.length ? cfg.slots : [{ open: '09:00', close: '22:00' }],
                                        },
                                      }))
                                    }
                                  />
                                  {cfg.enabled ? 'On' : 'Off'}
                                </label>
                                <input
                                  type="time"
                                  className="form-input"
                                  style={{ padding: '4px 6px', fontSize: 12 }}
                                  disabled={!cfg.enabled}
                                  value={slot.open}
                                  onChange={(e) =>
                                    setPushSchedule((prev) => ({
                                      ...prev,
                                      [day.key]: {
                                        ...cfg,
                                        slots: [{ ...slot, open: e.target.value }],
                                      },
                                    }))
                                  }
                                />
                                <input
                                  type="time"
                                  className="form-input"
                                  style={{ padding: '4px 6px', fontSize: 12 }}
                                  disabled={!cfg.enabled}
                                  value={slot.close}
                                  onChange={(e) =>
                                    setPushSchedule((prev) => ({
                                      ...prev,
                                      [day.key]: {
                                        ...cfg,
                                        slots: [{ ...slot, close: e.target.value }],
                                      },
                                    }))
                                  }
                                />
                              </div>
                            );
                          })}
                        </div>
                      )}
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
                          <b>{n.title}</b>{' '}
                          <span className="perm-badge">{n.target}</span>{' '}
                          <span className="status-badge open">{n.targetZone || 'All Zones'}</span>
                          <div style={{ fontSize: 13, marginTop: 4 }}>{n.body}</div>
                          {n.scheduleEnabled && n.schedule && (
                            <div style={{ fontSize: 11, color: '#0369a1', marginTop: 4 }}>
                              Scheduled Days:{' '}
                              {WEEK_DAYS.filter((d) => n.schedule[d.key]?.enabled)
                                .map((d) => {
                                  const sl = n.schedule[d.key]?.slots?.[0];
                                  return `${d.short} (${sl?.open || '09:00'}–${sl?.close || '22:00'})`;
                                })
                                .join(' • ') || 'None'}
                            </div>
                          )}
                          <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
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
              currentEmployee={currentEmployee}
              onAddDeliveryBoy={onAddDeliveryBoy}
              onUpdateDeliveryBoy={onUpdateDeliveryBoy}
              onDeleteDeliveryBoy={onDeleteDeliveryBoy}
              onToggleRiderDuty={onToggleRiderDuty}
              onBulkSetRiderDuty={onBulkSetRiderDuty}
              onCollectAllRiderCod={onCollectAllRiderCod}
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
              isVendorSession={Boolean(currentEmployee?.isVendorSession)}
              defaultSelectedShopId={currentEmployee?.vendorShopId || ''}
              subTab={vendorSubPage}
              onChangeSubTab={setVendorSubPage}
            />
          )}

          {/* 7B. STORE CONFIGURATION MODULE (Store Setup, Store Meta Data, Daily Time Schedule) */}
          {activeTab === 'store_config' && (
            <StoreConfigSection
              shops={scopedShops}
              selectedShopId={selectedConfigShopId || scopedShops[0]?.id}
              onSelectShop={setSelectedConfigShopId}
              onUpdateShop={onUpdateShop}
            />
          )}

          {/* 8A. SEPARATE FOOD MODULE (List, New Request, Add New, Import, Export) */}
          {activeTab === 'food' && (
            <FoodManagerSection
              activeSubPage={foodSubPage}
              onChangeSubPage={setFoodSubPage}
              foodItems={scopedFoodItems}
              shops={scopedShops}
              foodCategories={foodCategories}
              canAddFood={foodSubPerms.includes('add_food')}
              onAddFoodItem={onAddFoodItem}
              onUpdateFoodItem={onUpdateFoodItem}
              onDeleteFoodItem={onDeleteFoodItem}
              onUpdateFoodImage={onUpdateFoodImage}
              onToggleFoodAvailable={onToggleFoodAvailable}
            />
          )}

          {/* 8A. COUPONS MANAGEMENT MODULE (Store-Panel Style) */}
          {activeTab === 'coupons' && (
            <CouponsManagerSection
              coupons={coupons}
              shops={scopedShops}
              zones={zones}
              onAddCoupon={onAddCoupon}
              onUpdateCoupon={onUpdateCoupon}
              onToggleCoupon={onToggleCoupon}
              onDeleteCoupon={onDeleteCoupon}
            />
          )}

          {/* 8B. SEPARATE BANNERS MODULE (Home Page Banner, Category Page Banner) */}
          {activeTab === 'banners' && (
            <BannersManagerSection
              activeSubPage={bannerSubPage}
              onChangeSubPage={setBannerSubPage}
              banners={banners}
              onAddBanner={onAddBanner}
              onDeleteBanner={onDeleteBanner}
            />
          )}

          {/* 8C. VENDOR & ADMIN REPORTS (Expense Report, Disbursement Report, Transaction Report) */}
          {activeTab === 'reports' && (
            <StoreReportsSection
              activeSubPage={reportSubPage}
              onChangeSubPage={setReportSubPage}
              orders={scopedOrders}
              shops={scopedShops}
              foodItems={scopedFoodItems}
              isVendorScoped={Boolean(currentEmployee?.isVendorSession || isShopScoped)}
            />
          )}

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

                {/* Wallet Cashback & Scratch Card Rules */}
                <div className="panel-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                    <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Wallet size={18} color="#0284c7" />
                      Wallet Cashback &amp; Scratch Cards
                    </h3>
                    <button
                      type="button"
                      className={appFeatures.walletCashbackEnabled !== false ? 'nav-btn active' : 'danger-btn'}
                      onClick={() =>
                        onUpdateAppFeatures?.({
                          walletCashbackEnabled: appFeatures.walletCashbackEnabled === false,
                        })
                      }
                    >
                      {appFeatures.walletCashbackEnabled !== false ? 'OFFER ON' : 'OFFER OFF'}
                    </button>
                  </div>

                  <p className="section-subtitle" style={{ marginBottom: 12, fontSize: 12 }}>
                    Customers receive a Scratch Card in Wallet after an eligible order is marked <b>Delivered</b>. Unscratched cards automatically expire after the time period below.
                  </p>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div className="form-group">
                      <label className="form-label">Min Order Amount (€)</label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        className="form-input"
                        value={appFeatures.walletCashbackMinOrder ?? 299}
                        onChange={(e) =>
                          onUpdateAppFeatures?.({
                            walletCashbackMinOrder: Math.max(0, Number(e.target.value || 0)),
                          })
                        }
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Cashback (%)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.5"
                        className="form-input"
                        value={appFeatures.walletCashbackPercent ?? 8}
                        onChange={(e) =>
                          onUpdateAppFeatures?.({
                            walletCashbackPercent: Math.min(100, Math.max(0, Number(e.target.value || 0))),
                          })
                        }
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div className="form-group">
                      <label className="form-label">Scratch Expiry (Days)</label>
                      <input
                        type="number"
                        min="1"
                        max="365"
                        step="1"
                        className="form-input"
                        value={appFeatures.walletScratchExpiryDays ?? 7}
                        onChange={(e) =>
                          onUpdateAppFeatures?.({
                            walletScratchExpiryDays: Math.max(0.25, Number(e.target.value || 1)),
                          })
                        }
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Max Reward Cap (€, 0 = None)</label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        className="form-input"
                        value={appFeatures.walletCashbackMaxReward ?? 0}
                        onChange={(e) =>
                          onUpdateAppFeatures?.({
                            walletCashbackMaxReward: Math.max(0, Number(e.target.value || 0)),
                          })
                        }
                      />
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
                    {[1, 3, 7, 14, 30].map((days) => (
                      <button
                        key={days}
                        type="button"
                        className={`nav-btn ${Number(appFeatures.walletScratchExpiryDays ?? 7) === days ? 'active' : ''}`}
                        style={{ padding: '4px 10px', fontSize: 11.5 }}
                        onClick={() => onUpdateAppFeatures?.({ walletScratchExpiryDays: days })}
                      >
                        {days} {days === 1 ? 'Day' : 'Days'}
                      </button>
                    ))}
                  </div>

                  <div className="otp-demo-box" style={{ marginBottom: 0, fontSize: 12 }}>
                    {appFeatures.walletCashbackEnabled !== false ? (
                      <span>
                        <b>Active Rule:</b> Delivered orders ≥{' '}
                        <b>€{Number(appFeatures.walletCashbackMinOrder ?? 299)}</b> award an{' '}
                        <b>{Number(appFeatures.walletCashbackPercent ?? 8)}%</b> Scratch Card • Expires in{' '}
                        <b>{Number(appFeatures.walletScratchExpiryDays ?? 7)} day(s)</b> if unscratched.
                      </span>
                    ) : (
                      <span>Scratch card cashback rewards are currently turned OFF.</span>
                    )}
                  </div>
                </div>

                {/* Online Wallet Top-Up Bonus Control */}
                <div className="panel-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                    <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Tag size={18} color="#0284c7" />
                      Wallet Add-Money Bonus (Online Only)
                    </h3>
                    <button
                      type="button"
                      className={appFeatures.walletTopupBonusEnabled !== false ? 'nav-btn active' : 'danger-btn'}
                      onClick={() =>
                        onUpdateAppFeatures?.({
                          walletTopupBonusEnabled: appFeatures.walletTopupBonusEnabled === false,
                        })
                      }
                    >
                      {appFeatures.walletTopupBonusEnabled !== false ? 'BONUS ON' : 'BONUS OFF'}
                    </button>
                  </div>

                  <p className="section-subtitle" style={{ marginBottom: 12, fontSize: 12 }}>
                    Wallet top-ups support <b>Online Payment Only</b>. Set an extra credit percentage when active, or turn Bonus OFF / 0% anytime to credit exact amount only.
                  </p>

                  <div className="form-group">
                    <label className="form-label">Extra Top-Up Bonus Percentage (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      disabled={appFeatures.walletTopupBonusEnabled === false}
                      className="form-input"
                      value={appFeatures.walletTopupBonusPercent ?? 5}
                      onChange={(e) =>
                        onUpdateAppFeatures?.({
                          walletTopupBonusPercent: Math.min(100, Math.max(0, Number(e.target.value || 0))),
                        })
                      }
                    />
                  </div>

                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
                    {[0, 2, 5, 8, 10].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        className={`nav-btn ${
                          appFeatures.walletTopupBonusEnabled !== false &&
                          Number(appFeatures.walletTopupBonusPercent ?? 5) === pct
                            ? 'active'
                            : ''
                        }`}
                        style={{ padding: '4px 10px', fontSize: 11.5 }}
                        onClick={() =>
                          onUpdateAppFeatures?.({
                            walletTopupBonusEnabled: pct > 0,
                            walletTopupBonusPercent: pct,
                          })
                        }
                      >
                        {pct === 0 ? 'Remove Bonus (0%)' : `+${pct}%`}
                      </button>
                    ))}
                  </div>

                  <div className="otp-demo-box" style={{ marginBottom: 0, fontSize: 12 }}>
                    {appFeatures.walletTopupBonusEnabled !== false &&
                    Number(appFeatures.walletTopupBonusPercent ?? 5) > 0 ? (
                      <span>
                        <b>Live Example:</b> Customer pays <b>€100.00</b> online → Wallet receives{' '}
                        <b>
                          €{(100 + (100 * Number(appFeatures.walletTopupBonusPercent ?? 5)) / 100).toFixed(2)}
                        </b>{' '}
                        (+{Number(appFeatures.walletTopupBonusPercent ?? 5)}% admin bonus).
                      </span>
                    ) : (
                      <span>
                        <b>Bonus Disabled:</b> Customer pays <b>€100.00</b> online → Exact{' '}
                        <b>€100.00</b> credited to Wallet.
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 9. ZONE (Interactive OpenStreetMap Radius & Boundary Map) */}
          {activeTab === 'zone' && (
            <ZonesMapSection
              zones={zones}
              subTab={subTab}
              onChangeSubTab={setSubTab}
              onAddZone={onAddZone}
              onUpdateZone={onUpdateZone}
              onToggleZone={onToggleZone}
              onUpdateZoneRadius={onUpdateZoneRadius}
              onDeleteZone={onDeleteZone}
            />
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
          </SectionErrorBoundary>
        </main>
      </div>

      <CustomerProfileModal
        customer={activeModalCustomer}
        orders={orders}
        onClose={() => setSelectedCustomer(null)}
        onAdminAddWallet={guardedAdminAddWallet}
        onAdminRefund={guardedAdminRefund}
      />
    </div>
  );
}
