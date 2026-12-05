import { Link } from 'react-router-dom';
import { Leaf, ArrowLeft, ShoppingBag } from 'lucide-react';

const FRESH_ITEMS = [
  {
    id: 'f9',
    name: 'Iced Mango Smoothie Bowl',
    desc: 'Fresh Alphonso mango, chia seeds & organic berries',
    price: 6.5,
    image: '/images/cat-fresh.jpg',
    tag: 'Cold-Pressed',
  },
  {
    id: 'f2',
    name: 'Fresh Herb & Veg Box',
    desc: 'Farm-fresh greens & crispy veg starters',
    price: 2.0,
    image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=500&h=500&q=80',
    tag: '€2 Fresh Deal',
  },
  {
    id: 'f4',
    name: 'Artisan Herb Garlic Bread',
    desc: 'Freshly baked warm rosemary garlic loaf',
    price: 2.0,
    image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=500&h=500&q=80',
    tag: 'Daily Bake',
  },
];

export default function ZuFreshPage({ cart, onAddToCart, onRemoveFromCart }) {
  const totalCartCount = Object.values(cart).reduce((sum, q) => sum + q, 0);

  return (
    <main className="app-container" style={{ paddingBottom: 95 }}>
      <div style={{ marginTop: 18 }}>
        <Link to="/" className="nav-btn" style={{ display: 'inline-flex' }}>
          <ArrowLeft size={15} /> Back to Home
        </Link>
      </div>

      <section className="banner-carousel" style={{ marginTop: 18, minHeight: 190 }}>
        <img src="/images/cat-fresh.jpg" alt="zu fresh" className="banner-bg-image" style={{ opacity: 0.36 }} />
        <div className="banner-content">
          <span className="banner-tag">
            <Leaf size={12} style={{ verticalAlign: '-2px', marginRight: 4 }} />
            zu fresh Express
          </span>
          <h1 className="banner-title">Farm Fresh Smoothies, Salads & Daily Picks</h1>
          <p className="banner-subtitle">Picked fresh every morning — delivered in 20 minutes.</p>
        </div>
      </section>

      <section className="food-grid" style={{ marginTop: 22 }}>
        {FRESH_ITEMS.map((item) => {
          const qty = cart[item.id] || 0;
          return (
            <div key={item.id} className="food-card">
              <div className="food-thumb">
                <img
                  src={item.image}
                  alt={item.name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>
              <div className="food-body">
                <div className="food-meta">
                  <span>{item.tag}</span>
                </div>
                <h3 className="food-title">{item.name}</h3>
                <p className="food-restaurant">{item.desc}</p>
                <div className="food-footer">
                  <span className="food-price">€{item.price.toFixed(2)}</span>
                  {qty === 0 ? (
                    <button type="button" className="add-btn" onClick={() => onAddToCart(item.id)}>
                      + Add
                    </button>
                  ) : (
                    <div className="qty-control">
                      <button type="button" className="qty-btn" onClick={() => onRemoveFromCart(item.id)}>-</button>
                      <span style={{ fontWeight: 700, fontSize: 14 }}>{qty}</span>
                      <button type="button" className="qty-btn" onClick={() => onAddToCart(item.id)}>+</button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {totalCartCount > 0 && (
        <div className="floating-cart-bar">
          <strong>{totalCartCount} item(s) in cart</strong>
          <Link to="/cart" className="btn-secondary" style={{ fontWeight: 800 }}>
            <ShoppingBag size={16} /> Checkout →
          </Link>
        </div>
      )}
    </main>
  );
}
