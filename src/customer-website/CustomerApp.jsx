import { Suspense, lazy, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import SectionErrorBoundary from '../shared/components/SectionErrorBoundary';
import { X, AlertTriangle, Check } from 'lucide-react';
import SplashScreen from './components/SplashScreen';
import OtpAuth from './components/OtpAuth';
import LocationGate from './components/LocationGate';
import Header from './components/Header';
import MobileBottomNav from './components/MobileBottomNav';
import BottomOrderTracker from './components/BottomOrderTracker';
import HomePage from './pages/HomePage';
import FoodPage from './pages/FoodPage';

const ShopDetailPage = lazy(() => import('./pages/ShopDetailPage'));
const CategoryProductsPage = lazy(() => import('./pages/CategoryProductsPage'));
const CartPage = lazy(() => import('./pages/CartPage'));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const ZuFreshPage = lazy(() => import('./pages/ZuFreshPage'));
const GamesPage = lazy(() => import('./pages/GamesPage'));
const SuperZuPage = lazy(() => import('./pages/SuperZuPage'));

export default function CustomerApp({
  user,
  showSplash,
  onFinishSplash,
  savedLocation,
  editingLocation,
  onStartEditLocation,
  onCancelEditLocation,
  onLocationSaved,
  onLoginSuccess,
  onUpdateUser,
  onLogout,
  terms,
  banners,
  coupons = [],
  categories,
  appFeatures = {},
  shops,
  foodCategories,
  foodItems,
  zones,
  orders,
  pushNotifications = [],
  supportTickets,
  reviews,
  cart,
  appliedCoupon,
  tipAmount,
  walletApplied,
  restaurantNote,
  deliveryNote,
  orderType = 'delivery',
  scheduledFor = '',
  needCutlery = false,
  onChangeOrderType,
  onChangeScheduledFor,
  onChangeNeedCutlery,
  themeMode,
  onChangeTheme,
  language = 'en',
  onChangeLanguage,
  onCustomerDeleteOrder,
  onApplyCoupon,
  onChangeTip,
  onChangeWalletApplied,
  onChangeRestaurantNote,
  onChangeDeliveryNote,
  onAddToCart,
  onRemoveFromCart,
  onDeleteCartItem,
  onClearCart,
  pendingShopSwitch,
  onConfirmShopSwitch,
  onCancelShopSwitch,
  onCompleteOrder,
  onAddSupportTicket,
  onAddReview,
}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [variantModalProduct, setVariantModalProduct] = useState(null);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);

  const handleSplashComplete = () => {
    // Always land on Category Home Page (/) after Splash if sitting on empty checkout/cart
    if (pathname === '/checkout' || (pathname === '/cart' && Object.keys(cart).length === 0)) {
      navigate('/', { replace: true });
    }
    onFinishSplash();
  };

  const handleAuthComplete = (loggedInUser) => {
    onLoginSuccess(loggedInUser);
    navigate('/', { replace: true });
  };

  const handleRequestAdd = (cartKey) => {
    if (cartKey.includes('::')) {
      onAddToCart(cartKey);
      return;
    }
    const product = foodItems.find((f) => f.id === cartKey);
    if (appFeatures.portionsEnabled !== false && product?.variants && product.variants.length > 0) {
      setVariantModalProduct(product);
      setSelectedVariantIdx(0);
      return;
    }
    onAddToCart(cartKey);
  };

  // Always show Superhero Splash Intro first on app open
  if (showSplash) {
    return <SplashScreen isLoggedIn={Boolean(user)} onFinish={handleSplashComplete} />;
  }

  // Only show Login / Register if customer is NOT logged in
  if (!user) {
    return <OtpAuth terms={terms} onLoginSuccess={handleAuthComplete} />;
  }

  if (!savedLocation) {
    return (
      <LocationGate
        zones={zones}
        savedLocation={savedLocation}
        onLocationSaved={onLocationSaved}
      />
    );
  }

  const totalCartCount = Object.values(cart).reduce((sum, q) => sum + q, 0);
  const hideTopHeader =
    pathname === '/' || pathname === '/food' || pathname === '/cart' || pathname === '/checkout';
  const hideMobileNav = pathname === '/cart' || pathname === '/checkout';

  return (
    <>
      {!hideTopHeader && (
        <Header
          user={user}
          savedLocation={savedLocation}
          onChangeLocation={onStartEditLocation}
          cartCount={totalCartCount}
        />
      )}

      <SectionErrorBoundary sectionName="Page View">
        <Suspense fallback={<div style={{ padding: 32, textAlign: 'center', fontWeight: 700, color: '#0284c7' }}>Loading...</div>}>
          <Routes>
        <Route
          path="/"
          element={
            <HomePage
              user={user}
              savedLocation={savedLocation}
              onChangeLocation={onStartEditLocation}
              cartCount={totalCartCount}
              banners={banners}
              categories={categories}
              appFeatures={appFeatures}
              shops={shops}
              foodCategories={foodCategories}
              foodItems={foodItems}
              cart={cart}
              onAddToCart={handleRequestAdd}
              onRemoveFromCart={onRemoveFromCart}
              onDeleteCartItem={onDeleteCartItem}
              onClearCart={onClearCart}
            />
          }
        />
        <Route
          path="/food"
          element={
            <FoodPage
              user={user}
              savedLocation={savedLocation}
              onChangeLocation={onStartEditLocation}
              shops={shops}
              foodCategories={foodCategories}
              foodItems={foodItems}
              banners={banners}
              cart={cart}
              cartCount={totalCartCount}
              onAddToCart={handleRequestAdd}
              onRemoveFromCart={onRemoveFromCart}
              onDeleteCartItem={onDeleteCartItem}
              onClearCart={onClearCart}
              language={language}
            />
          }
        />
        <Route
          path="/food/category/:catId"
          element={
            <CategoryProductsPage
              shops={shops}
              foodCategories={foodCategories}
              foodItems={foodItems}
              banners={banners}
              cart={cart}
              onAddToCart={handleRequestAdd}
              onRemoveFromCart={onRemoveFromCart}
              onDeleteCartItem={onDeleteCartItem}
              onClearCart={onClearCart}
              language={language}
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
              onAddToCart={handleRequestAdd}
              onRemoveFromCart={onRemoveFromCart}
              onDeleteCartItem={onDeleteCartItem}
              onClearCart={onClearCart}
              language={language}
            />
          }
        />
        <Route
          path="/cart"
          element={
            <CartPage
              user={user}
              savedLocation={savedLocation}
              shops={shops}
              foodItems={foodItems}
              zones={zones}
              coupons={coupons}
              orders={orders}
              cart={cart}
              appliedCoupon={appliedCoupon}
              language={language}
              onApplyCoupon={onApplyCoupon}
              onAddToCart={handleRequestAdd}
              onRemoveFromCart={onRemoveFromCart}
              onDeleteCartItem={onDeleteCartItem}
              onClearCart={onClearCart}
              tipAmount={tipAmount}
              onChangeTip={onChangeTip}
              restaurantNote={restaurantNote}
              onChangeRestaurantNote={onChangeRestaurantNote}
              deliveryNote={deliveryNote}
              onChangeDeliveryNote={onChangeDeliveryNote}
              orderType={orderType}
              onChangeOrderType={onChangeOrderType}
              scheduledFor={scheduledFor}
              onChangeScheduledFor={onChangeScheduledFor}
              needCutlery={needCutlery}
              onChangeNeedCutlery={onChangeNeedCutlery}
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
              coupons={coupons}
              orders={orders}
              cart={cart}
              appliedCoupon={appliedCoupon}
              tipAmount={tipAmount}
              walletApplied={walletApplied}
              onChangeWalletApplied={onChangeWalletApplied}
              orderType={orderType}
              onChangeOrderType={onChangeOrderType}
              scheduledFor={scheduledFor}
              onChangeScheduledFor={onChangeScheduledFor}
              needCutlery={needCutlery}
              onChangeNeedCutlery={onChangeNeedCutlery}
              onCompleteOrder={onCompleteOrder}
            />
          }
        />
        <Route
          path="/profile"
          element={
            <ProfilePage
              user={user}
              savedLocation={savedLocation}
              onChangeLocation={onStartEditLocation}
              onUpdateUser={onUpdateUser}
              onLogout={onLogout}
              orders={orders}
              shops={shops}
              onCancelOrder={onCustomerDeleteOrder}
              supportTickets={supportTickets}
              onAddSupportTicket={onAddSupportTicket}
              reviews={reviews}
              onAddReview={onAddReview}
              themeMode={themeMode}
              onChangeTheme={onChangeTheme}
              language={language}
              onChangeLanguage={onChangeLanguage}
              appFeatures={appFeatures}
            />
          }
        />
        <Route
          path="/zu-fresh"
          element={
            <ZuFreshPage
              cart={cart}
              onAddToCart={onAddToCart}
              onRemoveFromCart={onRemoveFromCart}
            />
          }
        />
        <Route
          path="/games"
          element={<GamesPage user={user} onUpdateUser={onUpdateUser} />}
        />
        <Route
          path="/super-zu"
          element={
            <SuperZuPage
              user={user}
              shops={shops}
              foodItems={foodItems}
              orders={orders}
              appFeatures={appFeatures}
            />
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </SectionErrorBoundary>

      {!hideMobileNav && (
        <BottomOrderTracker
          user={user}
          orders={orders}
          pushNotifications={pushNotifications}
          hasBottomCart={totalCartCount > 0}
          onDeleteOrder={onCustomerDeleteOrder}
        />
      )}

      {!hideMobileNav && <MobileBottomNav />}

      {/* Portion / Variant Suggestion Modal (Quarter / Half / Full) */}
      {variantModalProduct && (
        <div className="modal-backdrop" onClick={() => setVariantModalProduct(null)}>
          <div
            className="auth-card"
            style={{ maxWidth: 420 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 800 }}>{variantModalProduct.name}</h3>
                <p className="section-subtitle">
                  {variantModalProduct.restaurant} • Choose portion size
                </p>
              </div>
              <button
                type="button"
                className="nav-btn"
                style={{ padding: '6px 8px' }}
                onClick={() => setVariantModalProduct(null)}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'grid', gap: 10, marginBottom: 18 }}>
              {(variantModalProduct.variants || []).map((v, idx) => {
                const isSelected = selectedVariantIdx === idx;
                return (
                  <button
                    key={v.label}
                    type="button"
                    className={`variant-option-btn ${isSelected ? 'selected' : ''}`}
                    onClick={() => setSelectedVariantIdx(idx)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span className={`variant-radio ${isSelected ? 'on' : ''}`}>
                        {isSelected && <Check size={12} color="#fff" />}
                      </span>
                      <span style={{ fontWeight: 700, fontSize: 15 }}>{v.label}</span>
                    </div>
                    <span style={{ fontWeight: 800, fontSize: 15, color: '#0284c7' }}>
                      €{Number(v.price).toFixed(2)}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className="btn-primary"
              style={{ width: '100%' }}
              onClick={() => {
                const chosen = variantModalProduct.variants[selectedVariantIdx];
                if (chosen) {
                  onAddToCart(`${variantModalProduct.id}::${chosen.label}`);
                }
                setVariantModalProduct(null);
              }}
            >
              Add Portion — €
              {Number(
                variantModalProduct.variants?.[selectedVariantIdx]?.price ?? variantModalProduct.price
              ).toFixed(2)}
            </button>
          </div>
        </div>
      )}

      {/* Single-Shop Cart Rule Confirmation Modal */}
      {pendingShopSwitch && (
        <div className="modal-backdrop" onClick={onCancelShopSwitch}>
          <div
            className="auth-card"
            style={{ maxWidth: 420 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  background: '#fef3c7',
                  color: '#d97706',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                <AlertTriangle size={20} />
              </div>
              <h3 style={{ fontSize: 18, fontWeight: 800 }}>Replace cart item?</h3>
            </div>
            <p className="section-subtitle" style={{ marginBottom: 18, lineHeight: 1.5 }}>
              Your cart already has items from <b>{pendingShopSwitch.oldShopName}</b>. You can order from only one shop at a time. Clear previous cart and add <b>{pendingShopSwitch.itemName}</b> from <b>{pendingShopSwitch.newShopName}</b>?
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button type="button" className="btn-secondary" onClick={onCancelShopSwitch}>
                Keep Previous
              </button>
              <button type="button" className="btn-primary" onClick={onConfirmShopSwitch}>
                Replace & Add
              </button>
            </div>
          </div>
        </div>
      )}
      {editingLocation && (
        <LocationGate
          zones={zones}
          savedLocation={savedLocation}
          onLocationSaved={onLocationSaved}
          isModal={true}
          onCancel={onCancelEditLocation}
        />
      )}
    </>
  );
}
