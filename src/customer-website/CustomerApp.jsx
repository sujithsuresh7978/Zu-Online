import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import SplashScreen from './components/SplashScreen';
import OtpAuth from './components/OtpAuth';
import LocationGate from './components/LocationGate';
import Header from './components/Header';
import MobileBottomNav from './components/MobileBottomNav';
import HomePage from './pages/HomePage';
import FoodPage from './pages/FoodPage';

const ShopDetailPage = lazy(() => import('./pages/ShopDetailPage'));
const CartPage = lazy(() => import('./pages/CartPage'));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const ZuFreshPage = lazy(() => import('./pages/ZuFreshPage'));
const GamesPage = lazy(() => import('./pages/GamesPage'));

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
  categories,
  shops,
  foodCategories,
  foodItems,
  zones,
  orders,
  supportTickets,
  reviews,
  cart,
  appliedCoupon,
  tipAmount,
  walletApplied,
  restaurantNote,
  deliveryNote,
  themeMode,
  onChangeTheme,
  onApplyCoupon,
  onChangeTip,
  onChangeWalletApplied,
  onChangeRestaurantNote,
  onChangeDeliveryNote,
  onAddToCart,
  onRemoveFromCart,
  onCompleteOrder,
  onAddSupportTicket,
  onAddReview,
}) {
  const { pathname } = useLocation();

  // Always show Superhero Splash Intro first on app open
  if (showSplash) {
    return <SplashScreen isLoggedIn={Boolean(user)} onFinish={onFinishSplash} />;
  }

  // Only show OTP Login if customer is NOT logged in (e.g. first time or after Logout)
  if (!user) {
    return <OtpAuth terms={terms} onLoginSuccess={onLoginSuccess} />;
  }

  if (!savedLocation || editingLocation) {
    return (
      <LocationGate
        onLocationSaved={onLocationSaved}
        isModal={editingLocation}
        onCancel={onCancelEditLocation}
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
          onChangeLocation={onStartEditLocation}
          cartCount={totalCartCount}
        />
      )}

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
              shops={shops}
              foodCategories={foodCategories}
              foodItems={foodItems}
              cart={cart}
              onAddToCart={onAddToCart}
              onRemoveFromCart={onRemoveFromCart}
            />
          }
        />
        <Route
          path="/food"
          element={
            <FoodPage
              banners={banners}
              shops={shops}
              foodCategories={foodCategories}
              foodItems={foodItems}
              cart={cart}
              onAddToCart={onAddToCart}
              onRemoveFromCart={onRemoveFromCart}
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
              onApplyCoupon={onApplyCoupon}
              onAddToCart={onAddToCart}
              onRemoveFromCart={onRemoveFromCart}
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
              onApplyCoupon={onApplyCoupon}
              onAddToCart={onAddToCart}
              onRemoveFromCart={onRemoveFromCart}
              tipAmount={tipAmount}
              onChangeTip={onChangeTip}
              restaurantNote={restaurantNote}
              onChangeRestaurantNote={onChangeRestaurantNote}
              deliveryNote={deliveryNote}
              onChangeDeliveryNote={onChangeDeliveryNote}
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
              onChangeWalletApplied={onChangeWalletApplied}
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
              supportTickets={supportTickets}
              onAddSupportTicket={onAddSupportTicket}
              reviews={reviews}
              onAddReview={onAddReview}
              themeMode={themeMode}
              onChangeTheme={onChangeTheme}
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
        <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>

      {!hideMobileNav && <MobileBottomNav />}
    </>
  );
}
