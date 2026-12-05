import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  ChevronDown,
  Search,
  Home as HomeIcon,
  UtensilsCrossed,
  Leaf,
  Gamepad2,
  ShoppingBag,
  User,
} from 'lucide-react';

export default function HomePage({
  user,
  savedLocation,
  onChangeLocation,
  cartCount,
  banners,
  categories,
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

  const filteredCategories = categories.filter(
    (cat) =>
      cat.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cat.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const displayName = user?.name?.trim() || 'Profile';

  return (
    <div style={{ paddingBottom: 86 }}>
      {/* Unified Sky-Blue Hero: Location -> Search -> Banner (Screenshot 1 Model) */}
      <section className="y-hero-wrapper">
        <div className="sky-hero-glow" aria-hidden="true" />
        <div className="y-hero-inner">
          {/* Top Location + Desktop Nav */}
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
              <Link to="/games" className="nav-btn sky-nav-btn">
                <Gamepad2 size={15} /> Games
              </Link>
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

          {/* Translucent Search Input */}
          <div className="y-hero-search-wrap">
            <Search size={18} className="y-hero-search-icon" />
            <input
              type="text"
              className="y-hero-search-input"
              placeholder="Search food, grocery, pharmacy..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Hero Promo Banner Content */}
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
                src={
                  currentBanner.imageUrl ||
                  'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=500&h=500&q=80'
                }
                alt={currentBanner.title}
                className="y-hero-food-img"
              />
            </div>
          </div>

          {/* Carousel Dots */}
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
        </div>
      </section>

      {/* 2-Column Clean Category Cards (Screenshot 1 Model) */}
      <main className="app-container" style={{ paddingTop: 18 }}>
        <section className="y-cat-grid" aria-label="Service Categories">
          {filteredCategories.map((cat) => {
            const showPhoto = cat.image && !failedImages[cat.id];
            return (
              <div
                key={cat.id}
                role={cat.isActive ? 'button' : undefined}
                tabIndex={cat.isActive ? 0 : undefined}
                aria-disabled={!cat.isActive}
                className={`y-cat-card ${cat.isActive ? 'active' : 'locked'}`}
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
                <div className="y-cat-text-area">
                  <h2 className="y-cat-title">{cat.name.toUpperCase()}</h2>
                  <p className="y-cat-sub">{cat.description}</p>
                  <span className={`y-cat-pill ${cat.isActive ? 'open' : 'soon'}`}>
                    {cat.isActive ? 'UPTO 60% OFFER' : 'COMING SOON'}
                  </span>
                </div>

                <div className="y-cat-img-wrap">
                  {showPhoto ? (
                    <img
                      src={cat.image}
                      alt={cat.name}
                      className="y-cat-img"
                      onError={() => setFailedImages((prev) => ({ ...prev, [cat.id]: true }))}
                    />
                  ) : (
                    <span style={{ fontSize: 38 }}>{cat.icon}</span>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      </main>
    </div>
  );
}
