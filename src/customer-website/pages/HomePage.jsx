import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  ChevronDown,
  Search,
  Home as HomeIcon,
  UtensilsCrossed,
  Leaf,
  Bot,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import BottomCartBar from '../components/BottomCartBar';

export default function HomePage({
  user,
  savedLocation,
  onChangeLocation,
  cart = {},
  cartCount = 0,
  onAddToCart,
  onRemoveFromCart,
  onDeleteCartItem,
  onClearCart,
  banners = [],
  categories = [],
  shops = [],
  foodItems = [],
  appFeatures = {},
}) {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [failedImages, setFailedImages] = useState({});
  const [bannerIndex, setBannerIndex] = useState(0);

  const homeBanners = banners.filter(
    (b) => b.placement === 'all' || b.placement === 'home'
  );

  useEffect(() => {
    if (homeBanners.length <= 1) return;
    const timer = setInterval(() => {
      setBannerIndex((prev) => (prev + 1) % homeBanners.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [homeBanners.length]);

  const currentBanner = homeBanners[bannerIndex % Math.max(1, homeBanners.length)] || {
    tag: 'FREE DELIVERY',
    title: 'Wake Up to Tasty Savings!!',
    subtitle: 'Enjoy 30% OFF (Up to €5) on Food orders',
  };

  // Show only categories marked visible by Admin (default 4: Food, zu fresh, Super Zu, Pharmacy)
  const visibleCategories = categories.filter((cat) => {
    if (cat.isVisible === false) return false;
    if (cat.id === 'super-zu' && appFeatures.superZuEnabled === false) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      cat.name.toLowerCase().includes(q) ||
      (cat.description || '').toLowerCase().includes(q)
    );
  });

  const displayName = user?.name?.trim() || 'Profile';

  return (
    <div style={{ paddingBottom: cartCount > 0 ? 150 : 90 }}>
      {/* Unified Sky-Blue + Royal-Blue Hero (Yumitto Reference Model) */}
      <section className="y-hero-wrapper">
        <div className="sky-hero-glow" aria-hidden="true" />
        <div className="y-hero-inner">
          {/* Row 1: Location Selector + Desktop Nav */}
          <div className="y-hero-topbar">
            <button
              type="button"
              className="y-loc-btn"
              onClick={onChangeLocation}
            >
              <MapPin size={20} style={{ flexShrink: 0 }} />
              <div style={{ textAlign: 'left', minWidth: 0 }}>
                <div style={{ fontWeight: 800, fontSize: 16, display: 'flex', alignItems: 'center', gap: 4 }}>
                  Home <ChevronDown size={16} />
                </div>
                <div className="y-loc-sub">
                  {savedLocation?.label || 'Tap to set delivery location'}
                </div>
              </div>
            </button>

            <nav className="header-actions desktop-only-nav">
              <Link to="/" className="nav-btn sky-nav-btn active">
                <HomeIcon size={15} /> Home
              </Link>
              <Link to="/food" className="nav-btn sky-nav-btn">
                <UtensilsCrossed size={15} /> Food
              </Link>
              <Link to="/zu-fresh" className="nav-btn sky-nav-btn">
                <Leaf size={15} /> zu fresh
              </Link>
              {appFeatures.superZuEnabled !== false && (
                <Link to="/super-zu" className="nav-btn sky-nav-btn">
                  <Bot size={15} /> Super Zu
                </Link>
              )}
              {cartCount > 0 && (
                <Link to="/cart" className="nav-btn sky-nav-btn">
                  <ShoppingBag size={15} /> Cart ({cartCount})
                </Link>
              )}
              <Link to="/profile" className="nav-btn sky-nav-btn">
                <User size={15} /> {displayName.split(' ')[0]}
              </Link>
            </nav>
          </div>

          {/* Row 2: Translucent Search Input */}
          <div className="y-hero-search-wrap">
            <Search size={18} className="y-hero-search-icon" />
            <input
              type="text"
              className="y-hero-search-input"
              placeholder="Search food, zu fresh, Super Zu, pharmacy..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{
                  position: 'absolute',
                  right: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'transparent',
                  border: 'none',
                  color: '#fff',
                  cursor: 'pointer',
                }}
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {/* Row 3: Dynamic Offers & Banner Carousel (Admin Managed) */}
          {appFeatures.heroBannerEnabled !== false && (
            <>
              <div className="y-hero-banner-grid">
                <div style={{ zIndex: 2 }}>
                  <h1 className="y-hero-title">{currentBanner.title}</h1>
                  <p className="y-hero-subtitle">{currentBanner.subtitle}</p>
                  <span className="y-hero-pill">
                    {currentBanner.tag || 'FREE DELIVERY'}
                  </span>
                </div>

                <div className="y-hero-visual">
                  <img
                    src={currentBanner.imageUrl || '/images/cat-food-cutout.jpg'}
                    alt={currentBanner.title}
                    className="y-hero-food-img"
                  />
                </div>
              </div>

              {homeBanners.length > 1 && (
                <div className="y-hero-dots">
                  {homeBanners.map((b, idx) => (
                    <button
                      key={b.id}
                      type="button"
                      className={`banner-dot ${idx === bannerIndex % homeBanners.length ? 'active' : ''}`}
                      onClick={() => setBannerIndex(idx)}
                      aria-label={`Banner ${idx + 1}`}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* Stylish 4-Category 2x2 Grid (Yumitto Reference Model) */}
      <main className="app-container" style={{ paddingTop: 18 }}>
        <section className="y-cat-grid-4" aria-label="Service Categories">
          {visibleCategories.map((cat) => {
            const showPhoto = cat.image && !failedImages[cat.id];
            const isBot = cat.id === 'super-zu';
            return (
              <div
                key={cat.id}
                role={cat.isActive ? 'button' : undefined}
                tabIndex={cat.isActive ? 0 : undefined}
                aria-disabled={!cat.isActive}
                className={`y-cat-card-pro ${cat.isActive ? 'active' : 'locked'} ${isBot ? 'bot-accent' : ''}`}
                onClick={() => {
                  if (cat.isActive) navigate(cat.route);
                }}
                onKeyDown={(e) => {
                  if (cat.isActive && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    navigate(cat.route);
                  }
                }}
              >
                <div className="y-cat-pro-top">
                  <h2 className="y-cat-pro-title">{cat.name.toUpperCase()}</h2>
                  <p className="y-cat-pro-sub">{cat.description.toUpperCase()}</p>
                  <span className={`y-cat-pro-pill ${cat.isActive ? (isBot ? 'bot' : 'open') : 'soon'}`}>
                    {cat.badge || (cat.isActive ? 'OPEN NOW' : 'COMING SOON')}
                  </span>
                </div>

                <div className="y-cat-pro-img-wrap">
                  {showPhoto ? (
                    <img
                      src={cat.image}
                      alt={cat.name}
                      className="y-cat-pro-img"
                      loading="lazy"
                      onError={() => setFailedImages((prev) => ({ ...prev, [cat.id]: true }))}
                    />
                  ) : (
                    <span style={{ fontSize: 44 }}>{cat.icon}</span>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      </main>

      <BottomCartBar
        cart={cart}
        shops={shops}
        foodItems={foodItems}
        onAddToCart={onAddToCart}
        onRemoveFromCart={onRemoveFromCart}
        onDeleteCartItem={onDeleteCartItem}
        onClearCart={onClearCart}
      />
    </div>
  );
}
