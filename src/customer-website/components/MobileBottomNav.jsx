import { Link, useLocation } from 'react-router-dom';
import { Home, UtensilsCrossed, Leaf, Bot, User } from 'lucide-react';

export default function MobileBottomNav() {
  const { pathname } = useLocation();
  const isProfile = pathname === '/profile';

  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile Navigation">
      <Link to="/" className={`mb-nav-item ${pathname === '/' ? 'active' : ''}`}>
        <Home size={20} />
        <span>Home</span>
      </Link>

      <Link to="/food" className={`mb-nav-item ${pathname.startsWith('/food') ? 'active' : ''}`}>
        <UtensilsCrossed size={20} />
        <span>Food</span>
      </Link>

      <Link to="/zu-fresh" className={`mb-nav-item ${pathname === '/zu-fresh' ? 'active' : ''}`}>
        <Leaf size={20} />
        <span>zu fresh</span>
      </Link>

      <Link to="/super-zu" className={`mb-nav-item ${pathname === '/super-zu' ? 'active' : ''}`}>
        <Bot size={20} />
        <span>Super Zu</span>
      </Link>

      <Link to="/profile" className={`mb-nav-item ${isProfile ? 'active' : ''}`}>
        <User size={20} />
        <span>Profile</span>
      </Link>
    </nav>
  );
}
