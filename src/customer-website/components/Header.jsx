import { Link, useLocation } from 'react-router-dom';
import { MapPin, UtensilsCrossed, Home, ShoppingBag, User, Leaf, Bot } from 'lucide-react';

export default function Header({ user, savedLocation, onChangeLocation, cartCount }) {
  const { pathname } = useLocation();
  const displayName = user?.name?.trim() || 'Profile';

  return (
    <header className="top-header sky-seamless-header">
      <div className="header-inner">
        <div className="header-left">
          <Link to="/" className="brand-logo">
            <div className="brand-badge sky-badge-glass">zu</div>
            <div className="brand-text" style={{ color: '#ffffff' }}>
              zu <span style={{ color: '#bae6fd' }}>online</span>
            </div>
          </Link>

          <button
            type="button"
            className="location-pill sky-location-glass"
            onClick={onChangeLocation}
            title="Click to update your saved location"
          >
            <MapPin size={15} />
            <span className="location-pill-text">
              {savedLocation?.label || 'Set Location'}
            </span>
          </button>
        </div>

        <nav className="header-actions desktop-only-nav">
          <Link
            to="/"
            className={`nav-btn sky-nav-btn ${pathname === '/' ? 'active' : ''}`}
            title="Home"
            aria-label="Home"
          >
            <Home size={17} />
          </Link>

          <Link
            to="/food"
            className={`nav-btn sky-nav-btn ${pathname.startsWith('/food') ? 'active' : ''}`}
            title="Food"
            aria-label="Food"
          >
            <UtensilsCrossed size={17} />
          </Link>

          <Link
            to="/zu-fresh"
            className={`nav-btn sky-nav-btn ${pathname === '/zu-fresh' ? 'active' : ''}`}
            title="zu fresh"
            aria-label="zu fresh"
          >
            <Leaf size={17} />
          </Link>

          <Link
            to="/super-zu"
            className={`nav-btn sky-nav-btn ${pathname === '/super-zu' ? 'active' : ''}`}
            title="Super Zu"
            aria-label="Super Zu"
          >
            <Bot size={17} />
          </Link>

          {cartCount > 0 && (
            <Link
              to="/cart"
              className={`nav-btn sky-nav-btn ${pathname === '/cart' ? 'active' : ''}`}
              title="Cart"
              aria-label="Cart"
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
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: '50%',
                  objectFit: 'cover',
                }}
              />
            ) : (
              <User size={17} />
            )}
          </Link>
        </nav>
      </div>
    </header>
  );
}
