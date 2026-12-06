import { useState } from 'react';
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
  X,
  ArrowRight,
  Lock,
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
  categories = [],
  shops = [],
  foodItems = [],
}) {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [failedImages, setFailedImages] = useState({});

  const displayName = user?.name?.trim() || 'Profile';

  const filteredCategories = categories.filter(
    (cat) =>
      cat.name.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
      (cat.description || '').toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  return (
    <div style={{ paddingBottom: cartCount > 0 ? 140 : 90 }}>
      {/* Clean Sky-Blue + Royal-Blue Category Home Header */}
      <header className="z-classic-topbar">
        <div className="z-classic-topbar-inner">
          <div className="z-classic-brand-row">
            <Link to="/" className="brand-logo" style={{ textDecoration: 'none' }}>
              <div className="brand-badge sky-badge-glass">zu</div>
              <div className="brand-text" style={{ color: '#ffffff' }}>
                zu <span style={{ color: '#bae6fd' }}>online</span>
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
              placeholder="Search services: Food, Grocery, Pharmacy, Taxi..."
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
      </header>

      {/* Main Super App Service Categories Grid */}
      <main className="app-container" style={{ paddingTop: 22 }}>
        <div style={{ marginBottom: 16 }}>
          <h1 className="z-classic-heading" style={{ marginBottom: 4 }}>
            Choose a Service on zu online
          </h1>
          <p className="section-subtitle">
            Tap <b>Food</b> to explore restaurants, Biryani, Mandhi, Porotta & offers near {savedLocation?.label || 'you'}.
          </p>
        </div>

        <section className="z-shops-grid" aria-label="Super App Service Categories">
          {filteredCategories.map((cat) => {
            const showPhoto = cat.image && !failedImages[cat.id];
            return (
              <div
                key={cat.id}
                role={cat.isActive ? 'button' : undefined}
                tabIndex={cat.isActive ? 0 : undefined}
                aria-disabled={!cat.isActive}
                className={`z-shop-card ${cat.isActive ? '' : 'closed'}`}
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
                <div className="z-shop-media" style={{ height: 155 }}>
                  {showPhoto ? (
                    <img
                      src={cat.image}
                      alt={cat.name}
                      className="z-shop-img"
                      loading="lazy"
                      onError={() => setFailedImages((p) => ({ ...p, [cat.id]: true }))}
                    />
                  ) : (
                    <span style={{ fontSize: 52 }}>{cat.icon}</span>
                  )}
                  <div className="z-shop-scrim" />

                  <div className="z-shop-offer-text">
                    {cat.isActive ? (
                      'OPEN NOW • ORDER FOOD'
                    ) : (
                      <>
                        <Lock size={13} style={{ marginRight: 5, verticalAlign: '-2px' }} />
                        COMING SOON
                      </>
                    )}
                  </div>
                </div>

                <div className="z-shop-body">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <h2 className="z-shop-name">
                      {cat.icon} {cat.name}
                    </h2>
                    <span className={`status-badge ${cat.isActive ? 'open' : 'soon'}`}>
                      {cat.isActive ? 'Live' : 'Soon'}
                    </span>
                  </div>
                  <p className="z-shop-cuisine" style={{ marginTop: 4 }}>
                    {cat.description}
                  </p>
                  <div className="z-shop-footer">
                    <span style={{ color: cat.isActive ? '#16a34a' : '#64748b', fontWeight: 700 }}>
                      {cat.isActive ? 'Fast Delivery' : 'Launching Soon'}
                    </span>
                    {cat.isActive && (
                      <span style={{ color: '#0284c7', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        Explore <ArrowRight size={14} />
                      </span>
                    )}
                  </div>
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
