import { Link, useLocation } from 'react-router-dom';
import { Home, Wallet, Leaf, Gamepad2, User } from 'lucide-react';

export default function MobileBottomNav() {
  const { pathname, search } = useLocation();
  const isWallet = pathname === '/profile' && search.includes('tab=wallet');
  const isProfile = pathname === '/profile' && !isWallet;

  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile Navigation">
      <Link to="/" className={`mb-nav-item ${pathname === '/' ? 'active' : ''}`}>
        <Home size={20} />
        <span>Home</span>
      </Link>

      <Link to="/profile?tab=wallet" className={`mb-nav-item ${isWallet ? 'active' : ''}`}>
        <Wallet size={20} />
        <span>Wallet</span>
      </Link>

      <Link to="/zu-fresh" className={`mb-nav-item ${pathname === '/zu-fresh' ? 'active' : ''}`}>
        <Leaf size={20} />
        <span>zu fresh</span>
      </Link>

      <Link to="/games" className={`mb-nav-item ${pathname === '/games' ? 'active' : ''}`}>
        <Gamepad2 size={20} />
        <span>Games</span>
      </Link>

      <Link to="/profile" className={`mb-nav-item ${isProfile ? 'active' : ''}`}>
        <User size={20} />
        <span>Profile</span>
      </Link>
    </nav>
  );
}
