import { Link, useLocation } from 'react-router-dom';
import { MapPin, UtensilsCrossed, Home, ShoppingBag, User, Leaf, Gamepad2 } from 'lucide-react';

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
          <Link to="/" className={`nav-btn sky-nav-btn ${pathname === '/' ? 'active' : ''}`}>
            <Home size={15} />
            Home
          </Link>

          <Link
            to="/food"
            className={`nav-btn sky-nav-btn ${pathname.startsWith('/food') ? 'active' : ''}`}
          >
            <UtensilsCrossed size={15} />
            Food
          </Link>

          <Link
            to="/zu-fresh"
            className={`nav-btn sky-nav-btn ${pathname === '/zu-fresh' ? 'active' : ''}`}
          >
            <Leaf size={15} />
            zu fresh
          </Link>

          <Link
            to="/games"
            className={`nav-btn sky-nav-btn ${pathname === '/games' ? 'active' : ''}`}
          >
            <Gamepad2 size={15} />
            Games
          </Link>

          {cartCount > 0 && (
            <Link
              to="/cart"
              className={`nav-btn sky-nav-btn ${pathname === '/cart' ? 'active' : ''}`}
            >
              <ShoppingBag size={15} />
              Cart ({cartCount})
            </Link>
          )}

          <Link
            to="/profile"
            className={`nav-btn sky-nav-btn ${pathname === '/profile' ? 'active' : ''}`}
            style={{ paddingLeft: 8 }}
          >
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={displayName}
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: '50%',
                  objectFit: 'cover',
                }}
              />
            ) : (
              <User size={15} />
            )}
            <span>{displayName.split(' ')[0]}</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
