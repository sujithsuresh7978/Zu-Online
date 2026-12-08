import { useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  MapPin,
  ChevronDown,
  ChevronRight,
  Search,
  Home as HomeIcon,
  UtensilsCrossed,
  Leaf,
  Gamepad2,
  ShoppingBag,
  User,
  SlidersHorizontal,
  X,
  Star,
  Clock,
} from 'lucide-react';
import ShopCard, { getShopHeroPhoto } from '../components/ShopCard';
import TopBrandsStrip from '../components/TopBrandsStrip';
import BottomCartBar from '../components/BottomCartBar';
import { sortFoodCategoriesByTime } from '../../shared/services/timeSort';
import { t } from '../../shared/services/i18n';

export default function FoodPage({
  user,
  savedLocation,
  onChangeLocation,
  shops = [],
  foodCategories = [],
  foodItems = [],
  banners = [],
  cart = {},
  cartCount = 0,
  onAddToCart,
  onRemoveFromCart,
  onDeleteCartItem,
  onClearCart,
  language = 'en',
}) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const catStripRef = useRef(null);
  const newShopsRef = useRef(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');

  const FOOD_FILTERS = [
    { id: 'all', label: t(language, 'all') },
    { id: 'free_delivery', label: t(language, 'freeDelivery') },
    { id: 'top_rated', label: t(language, 'topRated') },
    { id: 'top_offers', label: t(language, 'topOffers') },
    { id: 'nearest', label: t(language, 'nearest') },
  ];

  const displayName = user?.name?.trim() || t(language, 'profile');
  const sortedCategories = useMemo(
    () => sortFoodCategoriesByTime(foodCategories),
    [foodCategories]
  );

  const categoryPageBanners = useMemo(
    () =>
      banners.filter(
        (b) => b.placement === 'category' || b.placement === 'food' || b.placement === 'all'
      ),
    [banners]
  );

  const filteredShops = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return shops
      .filter((shop) => {
        if (q) {
          const shopMatch =
            shop.name.toLowerCase().includes(q) ||
            (shop.cuisine || '').toLowerCase().includes(q) ||
            (shop.zone || '').toLowerCase().includes(q);
          const itemMatch = foodItems.some(
            (it) =>
              it.shopId === shop.id &&
              it.isAvailable !== false &&
              it.name.toLowerCase().includes(q)
          );
          if (!shopMatch && !itemMatch) return false;
        }

        if (activeFilter === 'free_delivery') return shop.freeDelivery;
        if (activeFilter === 'top_rated') return Number(shop.rating || 0) >= 4.6;
        if (activeFilter === 'top_offers') return shop.hasTopOffer;
        if (activeFilter === 'nearest') return shop.isNearest;
        return true;
      })
      .sort((a, b) => {
        if (a.isOpen !== b.isOpen) return a.isOpen ? -1 : 1;
        return Number(a.distanceKm || 99) - Number(b.distanceKm || 99);
      });
  }, [shops, foodItems, searchQuery, activeFilter]);

  // New shops: open shops that admin has flagged as newly onboarded.
  const newShops = useMemo(
    () => shops.filter((s) => s.isOpen && s.isNewShop),
    [shops]
  );

  const scrollCategoriesRight = () => {
    catStripRef.current?.scrollBy({ left: 260, behavior: 'smooth' });
  };

  return (
    <div style={{ paddingBottom: cartCount > 0 ? 150 : 90 }}>
      {/* Classic Zomato-Style Pure Food Top Bar */}
      <header className="z-classic-topbar">
        <div className="z-classic-topbar-inner">
          <div className="z-classic-brand-row">
            <Link to="/" className="brand-logo" style={{ textDecoration: 'none' }}>
              <div className="brand-badge sky-badge-glass">zu</div>
              <div className="brand-text" style={{ color: '#ffffff' }}>
                zu <span style={{ color: '#bae6fd' }}>food</span>
              </div>
            </Link>

            <button
              type="button"
              className="location-pill sky-location-glass"
              onClick={onChangeLocation}
            >
              <MapPin size={14} />
              <span className="location-pill-text">
                {savedLocation?.label || 'Set Location'}
              </span>
              <ChevronDown size={14} />
            </button>
          </div>

          <div className="z-classic-search-wrap">
            <Search size={17} className="z-classic-search-icon" />
            <input
              type="text"
              className="z-classic-search-input"
              placeholder={t(language, 'searchFoodPlaceholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="z-classic-search-clear"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </div>

          <nav className="header-actions desktop-only-nav">
            <Link
              to="/"
              className={`nav-btn sky-nav-btn ${pathname === '/' ? 'active' : ''}`}
              title={t(language, 'categories')}
              aria-label={t(language, 'categories')}
            >
              <HomeIcon size={17} />
            </Link>
            <Link
              to="/food"
              className={`nav-btn sky-nav-btn ${pathname.startsWith('/food') ? 'active' : ''}`}
              title={t(language, 'food')}
              aria-label={t(language, 'food')}
            >
              <UtensilsCrossed size={17} />
            </Link>
            <Link
              to="/zu-fresh"
              className={`nav-btn sky-nav-btn ${pathname === '/zu-fresh' ? 'active' : ''}`}
              title={t(language, 'zuFresh')}
              aria-label={t(language, 'zuFresh')}
            >
              <Leaf size={17} />
            </Link>
            <Link
              to="/games"
              className={`nav-btn sky-nav-btn ${pathname === '/games' ? 'active' : ''}`}
              title={t(language, 'games')}
              aria-label={t(language, 'games')}
            >
              <Gamepad2 size={17} />
            </Link>
            {cartCount > 0 && (
              <Link
                to="/cart"
                className={`nav-btn sky-nav-btn ${pathname === '/cart' ? 'active' : ''}`}
                title={t(language, 'cart')}
                aria-label={t(language, 'cart')}
              >
                <ShoppingBag size={17} />
                <span className="z-icon-badge">{cartCount}</span>
              </Link>
            )}
            <Link
              to="/profile"
              className={`nav-btn sky-nav-btn ${pathname === '/profile' ? 'active' : ''}`}
              title={displayName.split(' ')[0]}
              aria-label={displayName.split(' ')[0]}
            >
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={displayName}
                  style={{ width: 20, height: 20, borderRadius: '50%', objectFit: 'cover' }}
                />
              ) : (
                <User size={17} />
              )}
            </Link>
          </nav>
        </div>
      </header>

      <main className="app-container" style={{ paddingTop: 14 }}>
        {/* 1. Classic Filter Pills */}
        <section className="z-filter-bar" style={{ paddingTop: 2 }}>
          <span className="z-filter-label">
            <SlidersHorizontal size={14} /> {t(language, 'filters')}
          </span>
          {FOOD_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`z-filter-pill ${activeFilter === f.id ? 'active' : ''}`}
              onClick={() => setActiveFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </section>

        {/* Category Page Banners managed from Admin -> Banners -> Category Page Banner */}
        {categoryPageBanners.length > 0 && (
          <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12, marginTop: 14 }}>
            {categoryPageBanners.slice(0, 2).map((b) => (
              <div
                key={b.id}
                style={{
                  borderRadius: 16,
                  padding: '14px 16px',
                  background: 'linear-gradient(135deg, #0284c7 0%, #0ea5e9 55%, #1d4ed8 100%)',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  boxShadow: '0 6px 18px rgba(2, 132, 199, 0.18)',
                }}
              >
                <div>
                  <span style={{ fontSize: 10, fontWeight: 800, background: 'rgba(255,255,255,0.22)', padding: '2px 8px', borderRadius: 999 }}>
                    {b.tag || 'OFFER'}
                  </span>
                  <div style={{ fontSize: 16, fontWeight: 800, marginTop: 4 }}>{b.title}</div>
                  {b.subtitle && <div style={{ fontSize: 12, opacity: 0.92 }}>{b.subtitle}</div>}
                </div>
                {b.imageUrl && (
                  <img
                    src={b.imageUrl}
                    alt={b.title}
                    style={{ width: 58, height: 58, borderRadius: 12, objectFit: 'cover', flexShrink: 0 }}
                  />
                )}
              </div>
            ))}
          </section>
        )}

        {/* 2. Food Categories Strip — Clicking any category navigates to its SEPARATE page (/food/category/:catId)! */}
        {sortedCategories.length > 0 && (
          <section className="z-section-block" style={{ marginTop: 18 }}>
            <h2 className="z-classic-heading">{t(language, 'inspirationHeading')}</h2>

            <div className="z-scroll-row-wrap">
              <div className="fcat-strip" ref={catStripRef}>
                {sortedCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    className="fcat-chip-card"
                    onClick={() => navigate(`/food/category/${cat.id}`)}
                  >
                    <div className="fcat-avatar-wrap">
                      {cat.image ? (
                        <img
                          src={cat.image}
                          alt={cat.name}
                          className="fcat-avatar-img"
                          loading="lazy"
                        />
                      ) : (
                        <span style={{ fontSize: 28 }}>{cat.icon || '🍽️'}</span>
                      )}
                    </div>
                    <div className="fcat-name">{cat.name}</div>
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="z-scroll-arrow-btn"
                onClick={scrollCategoriesRight}
                aria-label="Scroll Food Categories Right"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </section>
        )}

        {/* 3. Top Brands For You (admin-selected branded shops) */}
        <TopBrandsStrip shops={shops} foodItems={foodItems} heading={t(language, 'topBrandsHeading')} />

        {/* 3b. New on zu online (auto-listed newly onboarded shops) */}
        {newShops.length > 0 && (
          <section className="z-section-block">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 className="z-classic-heading" style={{ margin: 0 }}>New on zu online</h2>
            </div>
            <div className="z-scroll-row-wrap">
              <div className="z-newshops-strip" ref={newShopsRef}>
                {newShops.map((shop) => (
                  <button
                    key={shop.id}
                    type="button"
                    className="z-newshop-card"
                    onClick={() => navigate(`/food/shop/${shop.id}`)}
                  >
                    <div className="z-newshop-media">
                      {getShopHeroPhoto(shop, foodItems) ? (
                        <img
                          src={getShopHeroPhoto(shop, foodItems)}
                          alt={shop.name}
                          className="z-newshop-img"
                          loading="lazy"
                        />
                      ) : (
                        <span style={{ fontSize: 36 }}>{shop.emoji || '🍽️'}</span>
                      )}
                      <span className="z-rating-badge">
                        <Star size={10} fill="#fff" color="#fff" /> {shop.rating}
                      </span>
                    </div>
                    <div className="z-newshop-info">
                      <div className="z-newshop-name">{shop.name}</div>
                      <div className="z-newshop-meta">
                        {shop.freeDelivery ? (
                          <span style={{ color: '#16a34a', fontWeight: 700 }}>Free Delivery</span>
                        ) : (
                          <span>€{shop.distanceKm || '1.50'} delivery</span>
                        )}
                        <span style={{ margin: '0 5px', color: '#cbd5e1' }}>•</span>
                        <span><Clock size={10} /> {shop.time}</span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="z-scroll-arrow-btn"
                onClick={() => newShopsRef.current?.scrollBy({ left: 280, behavior: 'smooth' })}
                aria-label="Scroll New Shops Right"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </section>
        )}

        {/* 4. Restaurants Grid (3 per row on Desktop, 1 per row on Phone) */}
        <section className="z-section-block">
          <h2 className="z-classic-heading">
            {t(language, 'restaurantsIn')} {savedLocation?.label || 'Your Area'}
          </h2>

          {filteredShops.length === 0 ? (
            <div className="panel-card" style={{ textAlign: 'center', padding: 28 }}>
              <p style={{ fontWeight: 700, fontSize: 15 }}>
                No matching open shops found for this selection.
              </p>
              <button
                type="button"
                className="nav-btn active"
                style={{ marginTop: 12 }}
                onClick={() => {
                  setSearchQuery('');
                  setActiveFilter('all');
                }}
              >
                Reset
              </button>
            </div>
          ) : (
            <div className="z-shops-grid">
              {filteredShops.map((shop) => (
                <ShopCard key={shop.id} shop={shop} foodItems={foodItems} />
              ))}
            </div>
          )}
        </section>
      </main>

      {/* App Footer — company logo + name + crafted with love in Malta */}
      <footer className="z-app-footer">
        <div className="z-footer-brand">
          <div className="brand-badge sky-badge-glass">zu</div>
          <span className="z-footer-brand-name">zu online</span>
        </div>
        <p className="z-footer-tagline">
          crafted with <span className="z-footer-heart">❤</span> in Malta
        </p>
      </footer>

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
