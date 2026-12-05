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
  Store,
  X,
} from 'lucide-react';
import BannerCarousel from '../components/BannerCarousel';
import { sortFoodCategoriesByTime } from '../../shared/services/timeSort';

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
  foodCategories = [],
  foodItems,
  cart,
  onAddToCart,
  onRemoveFromCart,
}) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [selectedFoodCatId, setSelectedFoodCatId] = useState(null);
  const [selectedSubCat, setSelectedSubCat] = useState('ALL');
  const [failedFoodImg, setFailedFoodImg] = useState({});

  const openShopIds = new Set(shops.filter((s) => s.isOpen).map((s) => s.id));
  const sortedCategories = sortFoodCategoriesByTime(foodCategories);

  const selectedCategoryObj = sortedCategories.find((c) => c.id === selectedFoodCatId) || null;

  // Category-wise multi-shop food items when a Food Category (e.g. Biryani, Mandhi, Salad) is clicked
  const categoryMatchedFoods = selectedCategoryObj
    ? foodItems.filter((item) => {
        if (!openShopIds.has(item.shopId)) return false;
        const matchesCat =
          item.foodCategoryId === selectedCategoryObj.id ||
          (item.category || '').toLowerCase() === selectedCategoryObj.name.toLowerCase() ||
          item.name.toLowerCase().includes(selectedCategoryObj.name.toLowerCase());
        if (!matchesCat) return false;
        if (selectedSubCat !== 'ALL') {
          return (
            (item.subCategory || '').toLowerCase() === selectedSubCat.toLowerCase() ||
            item.name.toLowerCase().includes(selectedSubCat.toLowerCase())
          );
        }
        return true;
      })
    : [];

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

          <span className="z-shop-time-pill">
            <Clock size={12} /> {shop.time} • {shop.distanceKm} km
          </span>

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
      <div style={{ marginTop: 14 }}>
        <Link to="/" className="nav-btn" style={{ display: 'inline-flex' }}>
          <ArrowLeft size={15} />
          Back to Services
        </Link>
      </div>

      {/* Compact Top Offer Banner (Reduced width & sleek height) */}
      <div className="compact-food-banner-wrap">
        <BannerCarousel banners={banners} placement="food-top" />
      </div>

      {/* Time-Sorted Food Categories Strip Directly Below Banner (Biryani, Mandhi, Salad, Breakfast Special...) */}
      <section style={{ marginTop: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, gap: 8 }}>
          <h2 style={{ fontSize: 17, fontWeight: 800 }}>Explore by Food Category</h2>
          {selectedCategoryObj && (
            <button
              type="button"
              className="nav-btn"
              style={{ padding: '5px 10px', fontSize: 12 }}
              onClick={() => {
                setSelectedFoodCatId(null);
                setSelectedSubCat('ALL');
              }}
            >
              <X size={13} /> Clear Category
            </button>
          )}
        </div>

        <div className="fcat-strip">
          {sortedCategories.map((cat) => {
            const isSelected = selectedFoodCatId === cat.id;
            const isEnded = cat._hasTime && !cat._inWindow;
            return (
              <button
                key={cat.id}
                type="button"
                className={`fcat-chip-card ${isSelected ? 'selected' : ''} ${isEnded ? 'ended' : ''}`}
                onClick={() => {
                  if (isSelected) {
                    setSelectedFoodCatId(null);
                    setSelectedSubCat('ALL');
                  } else {
                    setSelectedFoodCatId(cat.id);
                    setSelectedSubCat('ALL');
                  }
                }}
              >
                <div className="fcat-avatar-wrap">
                  {cat.image ? (
                    <img src={cat.image} alt={cat.name} className="fcat-avatar-img" />
                  ) : (
                    <span style={{ fontSize: 28 }}>{cat.icon || '🍽️'}</span>
                  )}
                </div>
                <div className="fcat-name">{cat.name}</div>
                {cat._hasTime && (
                  <span className={`fcat-time-tag ${cat._inWindow ? 'live' : 'off'}`}>
                    {cat._inWindow ? 'Active Now' : `${cat.startTime}-${cat.endTime}`}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Multi-Shop Food Listing when a Food Category is selected (Shop Name clearly on RIGHT!) */}
      {selectedCategoryObj && (
        <section className="panel-card" style={{ marginTop: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
            <div>
              <h2 style={{ fontSize: 19, fontWeight: 800 }}>
                {selectedCategoryObj.icon} {selectedCategoryObj.name} Across All Shops
              </h2>
              <p className="section-subtitle">
                Pick a subcategory or add directly — shop name is shown on the right!
              </p>
            </div>
          </div>

          {/* Subcategories Filter Pills */}
          {(selectedCategoryObj.subCategories || []).length > 0 && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
              <button
                type="button"
                className={`nav-btn ${selectedSubCat === 'ALL' ? 'active' : ''}`}
                style={{ padding: '6px 12px', fontSize: 12 }}
                onClick={() => setSelectedSubCat('ALL')}
              >
                All {selectedCategoryObj.name}
              </button>
              {selectedCategoryObj.subCategories.map((sub) => (
                <button
                  key={sub}
                  type="button"
                  className={`nav-btn ${selectedSubCat === sub ? 'active' : ''}`}
                  style={{ padding: '6px 12px', fontSize: 12 }}
                  onClick={() => setSelectedSubCat(sub)}
                >
                  {sub}
                </button>
              ))}
            </div>
          )}

          {categoryMatchedFoods.length === 0 ? (
            <p className="section-subtitle">
              No items found in this subcategory yet.
            </p>
          ) : (
            <div style={{ display: 'grid', gap: 12 }}>
              {categoryMatchedFoods.map((item) => {
                const qty = cart[item.id] || 0;
                const shop = shops.find((s) => s.id === item.shopId);
                return (
                  <div key={item.id} className="cat-food-row">
                    {/* Left: Food Photo + Dish Info + Add */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1 }}>
                      <div className="cat-food-thumb">
                        {item.image && !failedFoodImg[item.id] ? (
                          <img
                            src={item.image}
                            alt={item.name}
                            onError={() => setFailedFoodImg((p) => ({ ...p, [item.id]: true }))}
                          />
                        ) : (
                          <span style={{ fontSize: 28 }}>{item.emoji}</span>
                        )}
                      </div>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 15 }}>{item.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--slate-500)' }}>
                          {item.subCategory || item.category} • ★ {item.rating}
                        </div>
                        <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span style={{ fontWeight: 800, fontSize: 15 }}>€{Number(item.price).toFixed(2)}</span>
                          {qty === 0 ? (
                            <button type="button" className="add-btn" onClick={() => onAddToCart(item.id)}>
                              + Add
                            </button>
                          ) : (
                            <div className="qty-control">
                              <button type="button" className="qty-btn" onClick={() => onRemoveFromCart(item.id)}>-</button>
                              <span style={{ fontWeight: 700, fontSize: 13 }}>{qty}</span>
                              <button type="button" className="qty-btn" onClick={() => onAddToCart(item.id)}>+</button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right Side: Shop Name & Quick Visit */}
                    <button
                      type="button"
                      className="cat-food-shop-right"
                      onClick={() => navigate(`/food/shop/${item.shopId}`)}
                      title={`Open ${item.restaurant}`}
                    >
                      <Store size={15} color="#0284c7" />
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontWeight: 800, fontSize: 13, color: '#0369a1' }}>
                          {shop?.name || item.restaurant}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--slate-500)' }}>
                          {shop?.time || item.time} • View Shop →
                        </div>
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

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
            placeholder="Search restaurants, €2 foods, biryani, mandhi..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Top Offers & €2 Foods Strip */}
      {highlightedFoods.length > 0 && (
        <section style={{ marginTop: 20 }}>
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

      {/* Shop Filter Pills & Restaurants Grid */}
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
