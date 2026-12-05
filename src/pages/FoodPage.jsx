import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Star,
  Clock,
  ArrowLeft,
  Tag,
  ShoppingBag,
  Lock,
} from 'lucide-react';
import BannerCarousel from '../components/BannerCarousel';

const FILTERS = [
  { id: 'all', label: 'All Shops' },
  { id: 'top_offers', label: 'Top Offers' },
  { id: 'nearest', label: 'Nearest Shops' },
  { id: 'budget', label: 'Budget Friendly' },
  { id: 'free_delivery', label: 'Free Delivery' },
];

export default function FoodPage({
  banners,
  shops,
  foodItems,
  cart,
  onAddToCart,
  onRemoveFromCart,
}) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [failedFoodImg, setFailedFoodImg] = useState({});

  const openShopIds = new Set(shops.filter((s) => s.isOpen).map((s) => s.id));
  const highlightedFoods = foodItems.filter(
    (item) =>
      openShopIds.has(item.shopId) &&
      (item.isTwoEuro || item.isTopOffer) &&
      (item.name.toLowerCase().includes(query.toLowerCase()) ||
        item.restaurant.toLowerCase().includes(query.toLowerCase()))
  );

  const filteredShops = shops.filter((shop) => {
    const matchesSearch =
      shop.name.toLowerCase().includes(query.toLowerCase()) ||
      shop.cuisine.toLowerCase().includes(query.toLowerCase());
    if (!matchesSearch) return false;

    if (activeFilter === 'top_offers') return shop.hasTopOffer;
    if (activeFilter === 'nearest') return shop.isNearest || shop.distanceKm <= 2;
    if (activeFilter === 'budget') return shop.isBudgetFriendly;
    if (activeFilter === 'free_delivery') return shop.freeDelivery;
    return true;
  });

  // Open shops first, Closed shops always at the very bottom
  const sortedShops = [...filteredShops].sort((a, b) => {
    if (a.isOpen !== b.isOpen) return a.isOpen ? -1 : 1;
    return a.distanceKm - b.distanceKm;
  });

  const firstBatchShops = sortedShops.slice(0, 3);
  const restShops = sortedShops.slice(3);

  const totalCartCount = Object.values(cart).reduce((sum, q) => sum + q, 0);

  const getShopHeroPhoto = (shop) => {
    if (shop.mainImage) return shop.mainImage;
    const itemWithImg = foodItems.find((f) => f.shopId === shop.id && f.image);
    return itemWithImg?.image || '';
  };

  const renderShopCard = (shop) => {
    const heroPhoto = getShopHeroPhoto(shop);
    return (
      <div
        key={shop.id}
        role={shop.isOpen ? 'button' : undefined}
        tabIndex={shop.isOpen ? 0 : undefined}
        className={`z-shop-card ${shop.isOpen ? '' : 'closed'}`}
        onClick={() => {
          if (shop.isOpen) navigate(`/food/shop/${shop.id}`);
        }}
        onKeyDown={(e) => {
          if (shop.isOpen && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            navigate(`/food/shop/${shop.id}`);
          }
        }}
      >
        <div className="z-shop-media">
          {heroPhoto ? (
            <img src={heroPhoto} alt={shop.name} className="z-shop-img" />
          ) : (
            <span style={{ fontSize: 54 }}>{shop.emoji}</span>
          )}
          <div className="z-shop-scrim" />

          {/* Top-right Delivery Time & Distance */}
          <span className="z-shop-time-pill">
            <Clock size={12} /> {shop.time} • {shop.distanceKm} km
          </span>

          {/* Bottom-left Bold Zomato-Style Offer */}
          <div className="z-shop-offer-text">
            {shop.isOpen ? (
              shop.offerBadge || 'GREAT OFFERS'
            ) : (
              <>
                <Lock size={13} style={{ marginRight: 5, verticalAlign: '-2px' }} />
                CURRENTLY CLOSED
              </>
            )}
          </div>
        </div>

        <div className="z-shop-body">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <h3 className="z-shop-name">{shop.name}</h3>
            <span className="z-rating-badge">
              {shop.rating} <Star size={11} fill="#fff" color="#fff" />
            </span>
          </div>

          <p className="z-shop-cuisine">{shop.cuisine}</p>

          <div className="z-shop-footer">
            <span style={{ color: shop.freeDelivery ? '#16a34a' : '#64748b', fontWeight: 700 }}>
              {shop.freeDelivery ? 'Free Delivery' : `${shop.zone} Delivery`}
            </span>
            <span style={{ color: shop.isOpen ? '#0284c7' : '#64748b', fontWeight: 800 }}>
              {shop.isOpen ? 'Order Now →' : 'Closed'}
            </span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <main className="app-container" style={{ paddingBottom: 105 }}>
      <div style={{ marginTop: 16 }}>
        <Link to="/" className="nav-btn" style={{ display: 'inline-flex' }}>
          <ArrowLeft size={15} />
          Back to Categories
        </Link>
      </div>

      {/* Top Auto-Scrolling Banner: Shop Offers & Company Offers */}
      <BannerCarousel banners={banners} placement="food-top" />

      {/* Search Bar */}
      <div className="food-toolbar">
        <div>
          <h1 className="section-title">What’s on your mind?</h1>
          <p className="section-subtitle">
            Shop offers, €2 deals & top-rated restaurants near you
          </p>
        </div>

        <div className="search-box">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search restaurants, €2 foods, biryani, pizza..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Top Offers & €2 Foods Strip */}
      {highlightedFoods.length > 0 && (
        <section style={{ marginTop: 22 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <Tag size={18} color="#0284c7" />
            <h2 style={{ fontSize: 18, fontWeight: 800 }}>Top Offers & €2 Foods</h2>
          </div>

          <div className="horizontal-strip">
            {highlightedFoods.map((item) => {
              const qty = cart[item.id] || 0;
              return (
                <div key={item.id} className="deal-mini-card" style={{ padding: 0, overflow: 'hidden' }}>
                  <div style={{ height: 118, position: 'relative', background: '#e0f2fe', display: 'grid', placeItems: 'center' }}>
                    {item.image && !failedFoodImg[item.id] ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        onError={() => setFailedFoodImg((prev) => ({ ...prev, [item.id]: true }))}
                      />
                    ) : (
                      <span style={{ fontSize: 38 }}>{item.emoji}</span>
                    )}
                    {item.isTwoEuro ? (
                      <span className="status-badge open" style={{ background: '#0284c7', position: 'absolute', top: 8, left: 8 }}>
                        €2 DEAL
                      </span>
                    ) : (
                      <span className="status-badge open" style={{ position: 'absolute', top: 8, left: 8 }}>
                        TOP OFFER
                      </span>
                    )}
                  </div>
                  <div style={{ padding: 12 }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{item.name}</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>{item.restaurant}</div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }}>
                      <div>
                        <span style={{ fontWeight: 800, fontSize: 15 }}>€{Number(item.price).toFixed(2)}</span>
                        {item.originalPrice > item.price && (
                          <span style={{ fontSize: 12, color: '#94a3b8', textDecoration: 'line-through', marginLeft: 5 }}>
                            €{Number(item.originalPrice).toFixed(2)}
                          </span>
                        )}
                      </div>

                      {qty === 0 ? (
                        <button type="button" className="add-btn" onClick={() => onAddToCart(item.id)}>
                          + Add
                        </button>
                      ) : (
                        <div className="qty-control">
                          <button type="button" className="qty-btn" onClick={() => onRemoveFromCart(item.id)}>
                            -
                          </button>
                          <span style={{ fontWeight: 700, fontSize: 13 }}>{qty}</span>
                          <button type="button" className="qty-btn" onClick={() => onAddToCart(item.id)}>
                            +
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Shop Filter Pills */}
      <section style={{ marginTop: 26 }}>
        <h2 style={{ fontSize: 19, fontWeight: 800, marginBottom: 12 }}>
          All Restaurants Delivering to You
        </h2>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`nav-btn ${activeFilter === f.id ? 'active' : ''}`}
              onClick={() => setActiveFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="z-shops-grid">{firstBatchShops.map(renderShopCard)}</div>

        {sortedShops.length > 0 && (
          <div style={{ margin: '26px 0' }}>
            <BannerCarousel banners={banners} placement="food-mid" />
          </div>
        )}

        {restShops.length > 0 && <div className="z-shops-grid">{restShops.map(renderShopCard)}</div>}
      </section>

      {totalCartCount > 0 && (
        <div className="floating-cart-bar">
          <div>
            <strong>{totalCartCount} item(s) in cart</strong>
            <div style={{ fontSize: 12, opacity: 0.9 }}>Offers, GST & delivery calculated in cart</div>
          </div>
          <Link to="/cart" className="btn-secondary" style={{ fontWeight: 800 }}>
            <ShoppingBag size={16} />
            View Cart →
          </Link>
        </div>
      )}
    </main>
  );
}
