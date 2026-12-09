import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronRight, Clock, Search, Sparkles, Star, Store, X } from 'lucide-react';
import { getItemTotalQty } from '../../shared/services/billing';
import { isTimeWindowActive } from '../../shared/services/timeSort';
import { t } from '../../shared/services/i18n';
import ShopCard from '../components/ShopCard';
import BottomCartBar from '../components/BottomCartBar';
import ProductCustomizeModal from '../components/ProductCustomizeModal';

export default function CategoryProductsPage({
  shops = [],
  foodCategories = [],
  foodItems = [],
  banners = [],
  cart = {},
  onAddToCart,
  onRemoveFromCart,
  onDeleteCartItem,
  onClearCart,
  language = 'en',
}) {
  const { catId } = useParams();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubCat, setSelectedSubCat] = useState('ALL');
  const [customizingItem, setCustomizingItem] = useState(null);

  const category = foodCategories.find((c) => c.id === catId) || null;
  const openShopIds = useMemo(
    () => new Set(shops.filter((s) => s.isOpen).map((s) => s.id)),
    [shops]
  );

  const categoryBanners = useMemo(
    () =>
      banners.filter(
        (b) => b.placement === 'category' || b.placement === 'food' || b.placement === 'all'
      ),
    [banners]
  );

  const matchedItems = useMemo(() => {
    if (!category) return [];
    const catNameLower = category.name.toLowerCase();
    const q = searchQuery.trim().toLowerCase();

    return foodItems
      .filter((item) => {
        if (!openShopIds.has(item.shopId)) return false;
        if (item.isAvailable === false) return false;
        if (item.availableStart && item.availableEnd) {
          if (!isTimeWindowActive(item.availableStart, item.availableEnd)) return false;
        }

        const matchesCat =
          item.foodCategoryId === category.id ||
          (item.category || '').toLowerCase() === catNameLower ||
          (item.subCategory || '').toLowerCase().includes(catNameLower) ||
          item.name.toLowerCase().includes(catNameLower);
        if (!matchesCat) return false;

        if (selectedSubCat !== 'ALL') {
          if ((item.subCategory || '').toLowerCase() !== selectedSubCat.toLowerCase()) return false;
        }

        if (q) {
          return (
            item.name.toLowerCase().includes(q) ||
            (item.description || '').toLowerCase().includes(q) ||
            (item.restaurant || '').toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => (b.isSignature ? 1 : 0) - (a.isSignature ? 1 : 0));
  }, [category, foodItems, openShopIds, selectedSubCat, searchQuery]);

  const matchedShops = useMemo(() => {
    if (!category) return [];
    const catNameLower = category.name.toLowerCase();
    return shops.filter((shop) =>
      foodItems.some(
        (it) =>
          it.shopId === shop.id &&
          it.isAvailable !== false &&
          (it.foodCategoryId === category.id ||
            (it.category || '').toLowerCase() === catNameLower ||
            (it.subCategory || '').toLowerCase().includes(catNameLower) ||
            it.name.toLowerCase().includes(catNameLower))
      )
    );
  }, [category, shops, foodItems]);

  if (!category) {
    return (
      <main className="app-container" style={{ marginTop: 28, paddingBottom: 120 }}>
        <p>Food category not found.</p>
        <Link to="/food" className="nav-btn" style={{ marginTop: 12, display: 'inline-flex' }}>
          <ArrowLeft size={15} /> {t(language, 'backToFood')}
        </Link>
      </main>
    );
  }

  const subCategories = category.subCategories || [];

  return (
    <main className="app-container" style={{ paddingBottom: 150, paddingTop: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <Link to="/food" className="nav-btn" style={{ display: 'inline-flex' }}>
          <ArrowLeft size={15} /> {t(language, 'backToFood')}
        </Link>

        <div className="z-classic-search-wrap" style={{ minWidth: 220, maxWidth: 360 }}>
          <Search size={16} className="z-classic-search-icon" />
          <input
            type="text"
            className="z-classic-search-input"
            placeholder={`Search in ${category.name}...`}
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
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Category Page Banner(s) managed by Admin */}
      {categoryBanners.length > 0 && (
        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12, marginTop: 14 }}>
          {categoryBanners.slice(0, 2).map((b) => (
            <div
              key={b.id}
              style={{
                borderRadius: 18,
                padding: '16px 18px',
                background: 'linear-gradient(135deg, #0284c7 0%, #0ea5e9 55%, #1d4ed8 100%)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                boxShadow: '0 8px 22px rgba(2, 132, 199, 0.2)',
              }}
            >
              <div>
                <span style={{ fontSize: 10, fontWeight: 800, background: 'rgba(255,255,255,0.2)', padding: '3px 8px', borderRadius: 999 }}>
                  {b.tag || 'CATEGORY OFFER'}
                </span>
                <div style={{ fontSize: 17, fontWeight: 900, marginTop: 6 }}>{b.title}</div>
                {b.subtitle && <div style={{ fontSize: 12, opacity: 0.92, marginTop: 2 }}>{b.subtitle}</div>}
              </div>
              {b.imageUrl && (
                <img
                  src={b.imageUrl}
                  alt={b.title}
                  style={{ width: 68, height: 68, borderRadius: 14, objectFit: 'cover', flexShrink: 0 }}
                />
              )}
            </div>
          ))}
        </section>
      )}

      {/* Category Header Card */}
      <section className="panel-card" style={{ marginTop: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          {category.image ? (
            <img
              src={category.image}
              alt={category.name}
              style={{ width: 68, height: 68, borderRadius: 16, objectFit: 'cover' }}
            />
          ) : (
            <div className="category-icon-box" style={{ width: 68, height: 68, fontSize: 34 }}>
              {category.icon || '🍽️'}
            </div>
          )}
          <div style={{ flex: 1 }}>
            <h1 style={{ fontSize: 24, fontWeight: 900, margin: 0 }}>{category.name}</h1>
            <p className="section-subtitle">
              {matchedItems.length} dish{matchedItems.length === 1 ? '' : 'es'} available across {matchedShops.length} restaurant{matchedShops.length === 1 ? '' : 's'}
            </p>
          </div>
        </div>

        {subCategories.length > 0 && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
            <button
              type="button"
              className={`z-filter-pill ${selectedSubCat === 'ALL' ? 'active' : ''}`}
              onClick={() => setSelectedSubCat('ALL')}
            >
              All {category.name}
            </button>
            {subCategories.map((sc) => (
              <button
                key={sc}
                type="button"
                className={`z-filter-pill ${selectedSubCat === sc ? 'active' : ''}`}
                onClick={() => setSelectedSubCat(sc)}
              >
                {sc}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Food Products List (Same clean full-row styling as inside a Shop!) */}
      <section style={{ display: 'grid', gap: 12, marginTop: 18 }}>
        <h2 style={{ fontSize: 18, fontWeight: 800 }}>
          {category.name} Dishes ({matchedItems.length})
        </h2>

        {matchedItems.length === 0 ? (
          <div className="panel-card" style={{ textAlign: 'center', padding: 28 }}>
            <p className="section-subtitle">
              No currently open dishes found under {category.name}.
            </p>
          </div>
        ) : (
          matchedItems.map((item) => {
            const shop = shops.find((s) => s.id === item.shopId);
            const hasVariants = Array.isArray(item.variants) && item.variants.length > 0;
            const totalQty = getItemTotalQty(cart, item.id);
            const directQty = cart[item.id] || 0;
            const displayName =
              (language === 'ml' && item.translations?.ml?.name) ||
              (language === 'en' && item.translations?.en?.name) ||
              item.name;
            const displayDesc =
              (language === 'ml' && item.translations?.ml?.description) ||
              (language === 'en' && item.translations?.en?.description) ||
              item.description;
            const isVegType = item.itemType === 'Veg' || item.itemType === 'Vegan' || item.itemType === 'Halal';
            const offerBadge =
              (item.offerType === 'percent' || item.offerType === 'percentage') && Number(item.offerValue) > 0
                ? `${item.offerValue}% OFF`
                : item.offerType === 'amount' && Number(item.offerValue) > 0
                ? `€${Number(item.offerValue).toFixed(2)} OFF`
                : null;

            return (
              <div key={item.id} className="z-menu-row">
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    {item.itemType ? (
                      <span
                        style={{
                          fontSize: 10.5,
                          fontWeight: 700,
                          padding: '2px 7px',
                          borderRadius: 999,
                          background: isVegType ? '#ecfdf5' : '#fef2f2',
                          color: isVegType ? '#059669' : '#dc2626',
                        }}
                      >
                        {item.itemType}
                      </span>
                    ) : (
                      <span className="y-veg-mark" style={{ marginTop: 0 }} />
                    )}
                    {item.isSignature && (
                      <span className="status-badge open" style={{ background: '#fef3c7', color: '#b45309' }}>
                        <Sparkles size={11} style={{ marginRight: 3, verticalAlign: '-1px' }} /> Signature
                      </span>
                    )}
                    {offerBadge && (
                      <span className="status-badge open">{offerBadge}</span>
                    )}
                    {item.isTwoEuro && <span className="status-badge open">€2 Deal</span>}
                    {hasVariants && (
                      <span className="perm-badge" style={{ marginTop: 0 }}>
                        {item.variants.map((v) => v.label).join(' / ')}
                      </span>
                    )}
                  </div>

                  <div style={{ fontWeight: 800, fontSize: 16, marginTop: 4 }}>{displayName}</div>

                  {displayDesc && (
                    <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>
                      {displayDesc}
                    </div>
                  )}

                  <div style={{ fontSize: 12, color: '#64748b', marginTop: 3, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                    <span>{item.subCategory || item.category}</span>
                    {item.rating && <span>• ★ {item.rating}</span>}
                    {item.availableStart && item.availableEnd && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: '#0369a1' }}>
                        <Clock size={11} /> {item.availableStart}–{item.availableEnd}
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6, flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 800, fontSize: 15 }}>
                      {hasVariants
                        ? `From €${Math.min(...item.variants.map((v) => Number(v.price))).toFixed(2)}`
                        : `€${Number(item.price).toFixed(2)}`}
                    </span>
                    {item.originalPrice && Number(item.originalPrice) > Number(item.price) && (
                      <span className="original-price">€{Number(item.originalPrice).toFixed(2)}</span>
                    )}

                    {shop && (
                      <button
                        type="button"
                        className="nav-btn"
                        style={{ padding: '4px 10px', fontSize: 11.5 }}
                        onClick={() => navigate(`/food/shop/${shop.id}`)}
                      >
                        <Store size={12} /> {shop.name} <ChevronRight size={12} />
                      </button>
                    )}
                  </div>
                </div>

                <div className="z-menu-right">
                  <div className="z-menu-img-box">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="z-menu-img"
                        loading="lazy"
                      />
                    ) : (
                      <span style={{ fontSize: 40 }}>{item.emoji || '🍽️'}</span>
                    )}
                  </div>

                  <div className="z-menu-add-wrap">
                    {hasVariants || (Array.isArray(item.addonGroups) && item.addonGroups.length > 0) ? (
                      <button
                        type="button"
                        className="z-add-pill"
                        onClick={() => setCustomizingItem(item)}
                      >
                        {totalQty > 0 ? `ADD + (${totalQty})` : 'ADD +'}
                      </button>
                    ) : directQty === 0 ? (
                      <button
                        type="button"
                        className="z-add-pill"
                        onClick={() => setCustomizingItem(item)}
                      >
                        ADD +
                      </button>
                    ) : (
                      <div
                        className="qty-control"
                        style={{ background: '#0ea5e9', borderColor: '#0284c7', color: '#fff' }}
                      >
                        <button
                          type="button"
                          className="qty-btn"
                          style={{ background: 'transparent' }}
                          onClick={() => onRemoveFromCart(item.id)}
                        >
                          -
                        </button>
                        <span style={{ fontWeight: 800, fontSize: 14 }}>{directQty}</span>
                        <button
                          type="button"
                          className="qty-btn"
                          style={{ background: 'transparent' }}
                          onClick={() => onAddToCart(item.id)}
                        >
                          +
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </section>

      {matchedShops.length > 0 && (
        <section className="z-section-block" style={{ marginTop: 26 }}>
          <h2 className="z-classic-heading">
            {category.name} Restaurants ({matchedShops.length})
          </h2>
          <div className="z-shops-grid">
            {matchedShops.map((shop) => (
              <ShopCard key={shop.id} shop={shop} foodItems={foodItems} />
            ))}
          </div>
        </section>
      )}

      {customizingItem && (
        <ProductCustomizeModal
          item={customizingItem}
          language={language}
          onClose={() => setCustomizingItem(null)}
          onAddToCart={onAddToCart}
        />
      )}

      <BottomCartBar
        cart={cart}
        shops={shops}
        foodItems={foodItems}
        onAddToCart={onAddToCart}
        onRemoveFromCart={onRemoveFromCart}
        onDeleteCartItem={onDeleteCartItem}
        onClearCart={onClearCart}
      />
    </main>
  );
}
