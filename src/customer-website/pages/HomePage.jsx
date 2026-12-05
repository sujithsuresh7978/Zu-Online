import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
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
} from 'lucide-react';
import ShopCard from '../components/ShopCard';
import TopBrandsStrip from '../components/TopBrandsStrip';
import CategoryProductList from '../components/CategoryProductList';
import { sortFoodCategoriesByTime } from '../../shared/services/timeSort';

const HOME_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'free_delivery', label: 'Free Delivery' },
  { id: 'top_rated', label: 'Rating 4.6+' },
  { id: 'top_offers', label: 'Top Offers' },
  { id: 'nearest', label: 'Nearest' },
];

export default function HomePage({
  user,
  savedLocation,
  onChangeLocation,
  cart = {},
  cartCount = 0,
  onAddToCart,
  onRemoveFromCart,
  shops = [],
  foodCategories = [],
  foodItems = [],
}) {
  const catStripRef = useRef(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [selectedFoodCatId, setSelectedFoodCatId] = useState(null);

  const displayName = user?.name?.trim() || 'Profile';
  const sortedCategories = useMemo(
    () => sortFoodCategoriesByTime(foodCategories),
    [foodCategories]
  );

  const openShopIds = useMemo(
    () => new Set(shops.filter((s) => s.isOpen).map((s) => s.id)),
    [shops]
  );

  const selectedCatObj = sortedCategories.find((c) => c.id === selectedFoodCatId) || null;

  // All matching products for clicked category (across open shops only)
  const categoryMatchedFoods = useMemo(() => {
    if (!selectedCatObj) return [];
    const q = searchQuery.trim().toLowerCase();
    return foodItems.filter((item) => {
      if (!openShopIds.has(item.shopId)) return false;
      if (item.isAvailable === false) return false;
      const catNameLower = selectedCatObj.name.toLowerCase();
      const matchesCat =
        item.foodCategoryId === selectedCatObj.id ||
        (item.category || '').toLowerCase() === catNameLower ||
        (item.subCategory || '').toLowerCase().includes(catNameLower) ||
        item.name.toLowerCase().includes(catNameLower);
      if (!matchesCat) return false;
      if (q) {
        return (
          item.name.toLowerCase().includes(q) ||
          (item.restaurant || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [selectedCatObj, foodItems, openShopIds, searchQuery]);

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

        if (selectedCatObj) {
          const catNameLower = selectedCatObj.name.toLowerCase();
          const hasMatchingFood = foodItems.some(
            (it) =>
              it.shopId === shop.id &&
              it.isAvailable !== false &&
              (it.foodCategoryId === selectedCatObj.id ||
                (it.category || '').toLowerCase() === catNameLower ||
                (it.subCategory || '').toLowerCase().includes(catNameLower) ||
                it.name.toLowerCase().includes(catNameLower))
          );
          if (!hasMatchingFood) return false;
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
  }, [shops, foodItems, searchQuery, selectedCatObj, activeFilter]);

  const scrollCategoriesRight = () => {
    catStripRef.current?.scrollBy({ left: 260, behavior: 'smooth' });
  };

  return (
    <div style={{ paddingBottom: cartCount > 0 ? 140 : 88 }}>
      {/* Clean Classic Zomato-Standard Header (Sky Blue + Royal Blue) */}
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
              placeholder="Search for restaurant, biryani, porotta, dish..."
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

      <main className="app-container" style={{ paddingTop: 14 }}>
        {/* 1. Classic Filter Pills (Pure Food — No Grocery/Taxi Clutter!) */}
        <section className="z-filter-bar" style={{ paddingTop: 2 }}>
          <span className="z-filter-label">
            <SlidersHorizontal size={14} /> Filters
          </span>
          {HOME_FILTERS.map((f) => (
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

        {/* 2. Food Categories Strip ("Inspiration for your order") with Right Scroll Button */}
        {sortedCategories.length > 0 && (
          <section className="z-section-block" style={{ marginTop: 18 }}>
            <h2 className="z-classic-heading">Inspiration for your order</h2>

            <div className="z-scroll-row-wrap">
              <div className="fcat-strip" ref={catStripRef}>
                {sortedCategories.map((cat) => {
                  const isSelected = selectedFoodCatId === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      className={`fcat-chip-card ${isSelected ? 'selected' : ''}`}
                      onClick={() =>
                        setSelectedFoodCatId(isSelected ? null : cat.id)
                      }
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
                  );
                })}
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

        {/* 3. When a Food Category is Clicked: List ALL Matching Products FIRST with Shop Name & + Add! */}
        {selectedCatObj && (
          <CategoryProductList
            title={`${selectedCatObj.name} Items`}
            items={categoryMatchedFoods}
            shops={shops}
            cart={cart}
            onAddToCart={onAddToCart}
            onRemoveFromCart={onRemoveFromCart}
          />
        )}

        {/* 4. Top Brands For You */}
        <TopBrandsStrip shops={shops} foodItems={foodItems} />

        {/* 5. Restaurants & Shops Grid (3 per row on Desktop, 1 per row on Phone) */}
        <section className="z-section-block">
          <h2 className="z-classic-heading">
            {selectedCatObj
              ? `${selectedCatObj.name} Restaurants in ${savedLocation?.label || 'Your Area'}`
              : `Food Delivery Restaurants in ${savedLocation?.label || 'Your Area'}`}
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
                  setSelectedFoodCatId(null);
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

      {cartCount > 0 && (
        <div className="floating-cart-bar">
          <div>
            <div style={{ fontSize: 12, opacity: 0.9 }}>
              {cartCount} item{cartCount > 1 ? 's' : ''} added
            </div>
            <div style={{ fontWeight: 800, fontSize: 15 }}>Ready to checkout</div>
          </div>
          <Link
            to="/cart"
            className="btn-primary"
            style={{ background: '#fff', color: '#0284c7', textDecoration: 'none' }}
          >
            <ShoppingBag size={16} /> View Cart →
          </Link>
        </div>
      )}
    </div>
  );
}
