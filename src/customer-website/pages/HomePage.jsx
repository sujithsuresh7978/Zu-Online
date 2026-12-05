import { useMemo, useState } from 'react';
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
  SlidersHorizontal,
  X,
} from 'lucide-react';
import ShopCard from '../components/ShopCard';
import TopBrandsStrip from '../components/TopBrandsStrip';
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
  cartCount,
  categories = [],
  shops = [],
  foodCategories = [],
  foodItems = [],
}) {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [selectedFoodCatId, setSelectedFoodCatId] = useState(null);

  const displayName = user?.name?.trim() || 'Profile';
  const sortedCategories = useMemo(
    () => sortFoodCategoriesByTime(foodCategories),
    [foodCategories]
  );

  const selectedCatObj = sortedCategories.find((c) => c.id === selectedFoodCatId) || null;

  const filteredShops = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return shops
      .filter((shop) => {
        // Search query match across shop name, cuisine, zone, or matching food item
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

        // Selected food category filter
        if (selectedCatObj) {
          const hasMatchingFood = foodItems.some(
            (it) =>
              it.shopId === shop.id &&
              it.isAvailable !== false &&
              (it.foodCategoryId === selectedCatObj.id ||
                (it.category || '').toLowerCase() === selectedCatObj.name.toLowerCase() ||
                it.name.toLowerCase().includes(selectedCatObj.name.toLowerCase()))
          );
          if (!hasMatchingFood) return false;
        }

        // Zomato-style quick filters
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

  return (
    <div style={{ paddingBottom: 88 }}>
      {/* Clean Classic Zomato-Standard Header (Sky Blue + Blue Brand Bar) */}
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
              placeholder="Search for restaurant, cuisine, dish or service..."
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
        {/* 1. Super App Service Categories Strip at the Very Top */}
        <section className="z-service-strip" aria-label="All Services">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`z-service-chip ${cat.isActive ? 'live' : 'soon'}`}
              onClick={() => {
                if (cat.isActive) navigate(cat.route);
              }}
              title={cat.description}
            >
              <span className="z-service-chip-icon">{cat.icon}</span>
              <span className="z-service-chip-name">{cat.name}</span>
              {!cat.isActive && <span className="z-service-soon-dot">Soon</span>}
            </button>
          ))}
        </section>

        {/* 2. Classic Filter Pills (Zomato Reference Bar) */}
        <section className="z-filter-bar">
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

        {/* 3. Classic Food Categories Strip ("Inspiration for your first order") */}
        {sortedCategories.length > 0 && (
          <section className="z-section-block">
            <div className="z-section-head">
              <h2 className="z-classic-heading" style={{ marginBottom: 0 }}>
                Inspiration for your order
              </h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {selectedCatObj && (
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => setSelectedFoodCatId(null)}
                  >
                    Clear ({selectedCatObj.name})
                  </button>
                )}
                <Link to="/food" className="link-btn" style={{ textDecoration: 'none' }}>
                  Full Food Menu →
                </Link>
              </div>
            </div>

            <div className="fcat-strip" style={{ marginTop: 12 }}>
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
          </section>
        )}

        {/* 4. Top Brands For You (Exact Zomato Circular Brand Strip) */}
        <TopBrandsStrip shops={shops} foodItems={foodItems} />

        {/* 5. Restaurants & Shops Grid (3 per row on Desktop, 1 per row on Mobile) */}
        <section className="z-section-block">
          <h2 className="z-classic-heading">
            {selectedCatObj
              ? `${selectedCatObj.name} Restaurants in ${savedLocation?.label || 'Your Area'}`
              : `Food Delivery Restaurants in ${savedLocation?.label || 'Your Area'}`}
          </h2>

          {filteredShops.length === 0 ? (
            <div className="panel-card" style={{ textAlign: 'center', padding: 28 }}>
              <p style={{ fontWeight: 700, fontSize: 15 }}>
                No matching open shops found for this filter.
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
                Reset Filters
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
    </div>
  );
}
