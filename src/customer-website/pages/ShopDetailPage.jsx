import { useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Star,
  Clock,
  MapPin,
  Sparkles,
  Heart,
  Search,
  Bike,
  ChevronRight,
  Plus,
  X,
} from 'lucide-react';
import { getItemTotalQty } from '../../shared/services/billing';
import { WEEK_DAYS, isTimeWindowActive } from '../../shared/services/timeSort';
import { t } from '../../shared/services/i18n';
import BottomCartBar from '../components/BottomCartBar';
import ProductCustomizeModal from '../components/ProductCustomizeModal';
import ShopLocationMap from '../components/ShopLocationMap';

const FAV_SHOPS_KEY = 'zu_fav_shops';

export default function ShopDetailPage({
  shops,
  foodItems,
  zones = [],
  savedLocation = null,
  cart,
  onAddToCart,
  onRemoveFromCart,
  onDeleteCartItem,
  onClearCart,
  language = 'en',
}) {
  const { shopId } = useParams();
  const [failedImg, setFailedImg] = useState({});
  const [activeMenuKey, setActiveMenuKey] = useState('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [customizingItem, setCustomizingItem] = useState(null);
  const [favShopIds, setFavShopIds] = useState(() => {
    try {
      const raw = localStorage.getItem(FAV_SHOPS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const sectionRefs = useRef({});
  const shop = shops.find((s) => s.id === shopId);

  const toggleFavorite = () => {
    if (!shop) return;
    setFavShopIds((prev) => {
      const next = prev.includes(shop.id)
        ? prev.filter((id) => id !== shop.id)
        : [...prev, shop.id];
      try {
        localStorage.setItem(FAV_SHOPS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage error
      }
      return next;
    });
  };

  // All available dishes for this shop respecting active time slots & Veg / Non Veg config
  const shopMenu = useMemo(() => {
    if (!shop) return [];
    return foodItems.filter((item) => {
      if (item.shopId !== shop.id || item.isAvailable === false) return false;
      const isVegDish =
        item.itemType === 'Veg' || item.itemType === 'Vegan';
      const isNonVegDish = item.itemType === 'Non veg';
      if (shop.servesVeg === false && isVegDish) return false;
      if (shop.servesNonVeg === false && isNonVegDish) return false;
      if (item.availableStart && item.availableEnd) {
        return isTimeWindowActive(item.availableStart, item.availableEnd);
      }
      return true;
    });
  }, [foodItems, shop]);

  // Apply search filter cleanly if search query is active
  const visibleMenu = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return shopMenu;
    return shopMenu.filter(
      (item) =>
        (item.name || '').toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q)
    );
  }, [shopMenu, searchQuery]);

  // Group dishes into structured sections for Left Sidebar Menu & Center Feed
  const menuSections = useMemo(() => {
    const sections = [];
    const signatureItems = visibleMenu.filter((i) => i.isSignature);
    if (signatureItems.length > 0) {
      sections.push({
        id: 'sec-signature',
        label: 'Signature Specials',
        items: signatureItems,
      });
    }

    const catMap = new Map();
    visibleMenu.forEach((item) => {
      const catLabel = (item.category || 'Food').trim();
      if (!catMap.has(catLabel)) catMap.set(catLabel, []);
      catMap.get(catLabel).push(item);
    });

    catMap.forEach((items, catLabel) => {
      sections.push({
        id: `sec-${catLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        label: catLabel,
        items,
      });
    });

    return sections;
  }, [visibleMenu]);

  if (!shop) {
    return (
      <main className="app-container" style={{ marginTop: 30 }}>
        <p>Shop not found.</p>
        <Link to="/food" className="nav-btn" style={{ marginTop: 12, display: 'inline-flex' }}>
          {t(language, 'backToFood')}
        </Link>
      </main>
    );
  }

  const isFav = favShopIds.includes(shop.id);
  const heroBg = shop.coverBannerImage || shop.mainImage;

  const handleSelectSidebarSection = (sectionId) => {
    setActiveMenuKey(sectionId);
    if (sectionId === 'all') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const targetEl = sectionRefs.current[sectionId];
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const renderDishRow = (item) => {
    const hasVariants = Array.isArray(item.variants) && item.variants.length > 0;
    const totalQty = getItemTotalQty(cart, item.id);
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
      (item.offerType === 'percentage' || item.offerType === 'percent') &&
      Number(item.offerValue) > 0
        ? `${item.offerValue}% OFF`
        : item.offerType === 'amount' && Number(item.offerValue) > 0
        ? `€${Number(item.offerValue).toFixed(2)} OFF`
        : null;

    return (
      <div
        key={item.id}
        role="button"
        tabIndex={0}
        className="bolt-dish-row"
        onClick={() => setCustomizingItem(item)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setCustomizingItem(item);
          }
        }}
      >
        <div className="bolt-dish-info">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            {item.itemType && (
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
            )}
            {item.isSignature && (
              <span className="pcm-sig-pill">
                <Sparkles size={10} /> Signature
              </span>
            )}
            {(item.isPopular || item.isTopOffer) && (
              <span className="pcm-popular-pill">Popular</span>
            )}
            {offerBadge && <span className="pcm-offer-pill">{offerBadge}</span>}
            {item.isTwoEuro && <span className="pcm-offer-pill">€2 Deal</span>}
          </div>

          <h3 className="bolt-dish-name">{displayName}</h3>

          <div className="bolt-dish-price-line">
            <span className="bolt-dish-price">
              {hasVariants
                ? `From €${Math.min(...item.variants.map((v) => Number(v.price))).toFixed(2)}`
                : `€${Number(item.price).toFixed(2)}`}
            </span>
            {item.originalPrice > item.price && !hasVariants && (
              <span className="bolt-dish-price-orig">
                €{Number(item.originalPrice).toFixed(2)}
              </span>
            )}
          </div>

          {displayDesc && (
            <p className="bolt-dish-desc">{displayDesc}</p>
          )}
          {item.availableStart && item.availableEnd && (
            <div className="bolt-dish-time">
              Available {item.availableStart}–{item.availableEnd}
            </div>
          )}
        </div>

        <div className="bolt-dish-media">
          {item.image && !failedImg[item.id] ? (
            <img
              src={item.image}
              alt={item.name}
              className="bolt-dish-img"
              onError={() => setFailedImg((prev) => ({ ...prev, [item.id]: true }))}
            />
          ) : (
            <div className="bolt-dish-emoji">{item.emoji || '🍽️'}</div>
          )}

          <button
            type="button"
            disabled={!shop.isOpen}
            className={`bolt-dish-plus ${totalQty > 0 ? 'has-qty' : ''}`}
            style={!shop.isOpen ? { opacity: 0.45, cursor: 'not-allowed' } : undefined}
            onClick={(e) => {
              e.stopPropagation();
              if (!shop.isOpen) return;
              setCustomizingItem(item);
            }}
            aria-label={`Customize and add ${item.name}`}
          >
            {totalQty > 0 ? totalQty : <Plus size={18} strokeWidth={2.8} />}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="bolt-shop-page">
      <div className="app-container" style={{ paddingTop: 14, paddingBottom: 150 }}>
        <div style={{ marginBottom: 12 }}>
          <Link to="/food" className="nav-btn" style={{ display: 'inline-flex' }}>
            <ArrowLeft size={15} /> Back to Restaurants
          </Link>
        </div>

        {/* 2-Column Reference Layout: Left Sticky Menu + Centered Shop Feed */}
        <div className="bolt-shop-grid">
          {/* LEFT STICKY CATEGORY MENU */}
          <aside className="bolt-left-menu" aria-label="Shop menu categories">
            <button
              type="button"
              className={`bolt-menu-link ${activeMenuKey === 'all' ? 'active' : ''}`}
              onClick={() => handleSelectSidebarSection('all')}
            >
              <span>All Food</span>
              <span className="bolt-menu-count">{visibleMenu.length}</span>
            </button>

            {menuSections.map((sec) => (
              <button
                key={sec.id}
                type="button"
                className={`bolt-menu-link ${activeMenuKey === sec.id ? 'active' : ''}`}
                onClick={() => handleSelectSidebarSection(sec.id)}
              >
                <span>{sec.label}</span>
                <span className="bolt-menu-count">{sec.items.length}</span>
              </button>
            ))}

            <button
              type="button"
              className="bolt-menu-link"
              onClick={() => setShowInfoModal(true)}
            >
              <span>Shop Details & Hours</span>
            </button>

            {/* Desktop Sticky Mini-Map (Restaurant Location & Zone Coverage) */}
            <div className="bolt-sidebar-map-card">
              <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 6, color: 'var(--slate-700)' }}>
                Shop Location & Map
              </div>
              <ShopLocationMap shop={shop} zones={zones} savedLocation={savedLocation} height={145} />
            </div>
          </aside>

          {/* CENTER SHOP FEED */}
          <main className="bolt-shop-center">
            {/* Hero Cover Card with Heart, Search, Shop Name & More info > */}
            <div className="bolt-hero-card">
              {heroBg ? (
                <img src={heroBg} alt={shop.name} className="bolt-hero-img" />
              ) : (
                <div className="bolt-hero-fallback">
                  <span style={{ fontSize: 56 }}>{shop.emoji || '🍽️'}</span>
                </div>
              )}
              <div className="bolt-hero-scrim" />

              <div className="bolt-hero-top-actions">
                <button
                  type="button"
                  className={`bolt-hero-icon-btn ${isFav ? 'fav-active' : ''}`}
                  onClick={toggleFavorite}
                  aria-label="Favorite restaurant"
                >
                  <Heart size={16} fill={isFav ? '#ef4444' : 'none'} color={isFav ? '#ef4444' : '#ffffff'} />
                </button>
                <button
                  type="button"
                  className="bolt-hero-search-btn"
                  onClick={() => setSearchOpen((prev) => !prev)}
                >
                  <Search size={14} /> Search
                </button>
              </div>

              <div className="bolt-hero-center-info">
                <h1 className="bolt-hero-title">{shop.name}</h1>
                <button
                  type="button"
                  className="bolt-more-info-btn"
                  onClick={() => setShowInfoModal(true)}
                >
                  More info <ChevronRight size={14} />
                </button>
              </div>
            </div>

            {/* Inline Temporarily Closed Notice */}
            {!shop.isOpen && (
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 10,
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  color: '#b91c1c',
                  fontSize: 13,
                  fontWeight: 700,
                  marginBottom: 12,
                }}
              >
                {shop.tempClosed && shop.tempClosedTitle
                  ? shop.tempClosedTitle
                  : 'This store is currently closed and not accepting orders right now.'}
              </div>
            )}

            {/* Inline Menu Search Bar */}
            {searchOpen && (
              <div className="bolt-inline-search">
                <Search size={16} color="#64748b" />
                <input
                  type="text"
                  placeholder={`Search dishes in ${shop.name}...`}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  autoFocus
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear dish search"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
            )}

            {/* 3-Column Quick Stats Bar (Rating | Delivery Fee | Delivery Time) */}
            <div className="bolt-stats-strip">
              <div className="bolt-stat-item">
                <div className="bolt-stat-val">
                  <Star size={14} fill="#f59e0b" color="#f59e0b" /> {shop.rating}
                </div>
                <div className="bolt-stat-sub">Rating</div>
              </div>
              <div className="bolt-stat-item">
                <div className="bolt-stat-val">
                  <Bike size={14} color="#0284c7" />{' '}
                  {shop.freeDelivery ? 'Free' : `€${Number(shop.distanceKm || 2.5).toFixed(2)}`}
                </div>
                <div className="bolt-stat-sub">delivery</div>
              </div>
              <div className="bolt-stat-item">
                <div className="bolt-stat-val">
                  <Clock size={14} color="#0284c7" /> {shop.time || '25-35 min'}
                </div>
                <div className="bolt-stat-sub">est. time</div>
              </div>
            </div>

            {shop.specialMention && (
              <div className="special-mention-box" style={{ marginTop: 12 }}>
                <Sparkles size={16} color="#0284c7" style={{ flexShrink: 0 }} />
                <span style={{ fontSize: 13, fontWeight: 600 }}>{shop.specialMention}</span>
              </div>
            )}

            {/* Menu Sections Stacked by Category */}
            {menuSections.length === 0 ? (
              <div className="panel-card" style={{ marginTop: 18, textAlign: 'center', padding: 28 }}>
                <p className="section-subtitle">
                  {searchQuery
                    ? `No dishes matching "${searchQuery}" in ${shop.name}.`
                    : 'No dishes available right now.'}
                </p>
              </div>
            ) : (
              <div className="bolt-sections-stack">
                {menuSections.map((sec) => (
                  <section
                    key={sec.id}
                    ref={(el) => {
                      sectionRefs.current[sec.id] = el;
                    }}
                    className="bolt-menu-section"
                  >
                    <h2 className="bolt-section-title">
                      {sec.id === 'sec-signature' && (
                        <Sparkles size={17} color="#f59e0b" style={{ marginRight: 6, verticalAlign: '-2px' }} />
                      )}
                      {sec.label}
                    </h2>
                    <div className="bolt-dish-list">
                      {sec.items.map(renderDishRow)}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Product Customization / Cart Suggestions Modal (Screenshot 2) */}
      {customizingItem && (
        <ProductCustomizeModal
          item={customizingItem}
          language={language}
          onClose={() => setCustomizingItem(null)}
          onAddToCart={onAddToCart}
        />
      )}

      {/* Shop More Info Modal */}
      {showInfoModal && (
        <div className="modal-backdrop" onClick={() => setShowInfoModal(false)} style={{ zIndex: 110 }}>
          <div className="auth-card" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {shop.metaImage && (
                  <img
                    src={shop.metaImage}
                    alt={shop.name}
                    style={{ width: 42, height: 42, borderRadius: 10, objectFit: 'cover' }}
                  />
                )}
                <div>
                  <h3 style={{ margin: 0, fontSize: 19, fontWeight: 900 }}>
                    {(language === 'ml' && shop.metaData?.ml?.title) ||
                      shop.metaData?.en?.title ||
                      shop.metaData?.default?.title ||
                      shop.name}
                  </h3>
                </div>
              </div>
              <button type="button" className="nav-btn" onClick={() => setShowInfoModal(false)}>
                <X size={16} />
              </button>
            </div>
            <p className="section-subtitle" style={{ marginBottom: 12 }}>
              {(language === 'ml' && shop.metaData?.ml?.description) ||
                shop.metaData?.en?.description ||
                shop.metaData?.default?.description ||
                shop.cuisine}
            </p>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
              {shop.allowDelivery !== false && <span className="perm-badge">Delivery</span>}
              {shop.allowTakeAway !== false && <span className="perm-badge">Take Away</span>}
              {shop.allowScheduledOrder && <span className="perm-badge">Scheduled Order</span>}
              {shop.allowCutlery && <span className="perm-badge">Cutlery Option</span>}
              {Number(shop.minOrderAmount || 0) > 0 && (
                <span className="perm-badge">Min Order €{Number(shop.minOrderAmount).toFixed(2)}</span>
              )}
              <span className="perm-badge">
                {shop.gstEnabled === false ? 'GST 0%' : `GST ${shop.gstPercent ?? 5}%`}
              </span>
            </div>
            <div style={{ display: 'grid', gap: 8, fontSize: 13, marginBottom: 14 }}>
              <div>
                <MapPin size={14} style={{ verticalAlign: '-2px', marginRight: 6 }} />
                Zone: <b>{shop.zone}</b> ({shop.distanceKm} km away)
              </div>
              {shop.fssaiNumber && (
                <div>FSSAI License: <b>{shop.fssaiNumber}</b></div>
              )}
              {shop.gstNumber && (
                <div>GST / VAT: <b>{shop.gstNumber}</b></div>
              )}
            </div>
            <div style={{ marginBottom: 14 }}>
              <ShopLocationMap shop={shop} zones={zones} savedLocation={savedLocation} height={185} />
            </div>
            <div className="otp-demo-box" style={{ fontSize: 12, marginBottom: 0 }}>
              <b style={{ display: 'block', marginBottom: 6 }}>Opening Hours</b>
              {shop.weeklySchedule ? (
                WEEK_DAYS.map((d) => {
                  const cfg = shop.weeklySchedule[d.key];
                  const slotTexts = [];
                  if (cfg?.enabled && cfg.slot1Start && cfg.slot1End) {
                    slotTexts.push(`${cfg.slot1Start}–${cfg.slot1End}`);
                  }
                  if (cfg?.enabled && cfg.slot2Start && cfg.slot2End) {
                    slotTexts.push(`${cfg.slot2Start}–${cfg.slot2End}`);
                  }
                  return (
                    <div key={d.key} style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0' }}>
                      <span>{d.label}</span>
                      <b>{slotTexts.length > 0 ? slotTexts.join(', ') : 'Closed'}</b>
                    </div>
                  );
                })
              ) : (
                <div>
                  Daily: <b>{shop.openTime || '09:00'} – {shop.closeTime || '23:00'}</b>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Live Bottom Cart Bar */}
      <BottomCartBar
        cart={cart}
        shops={shops}
        foodItems={foodItems}
        onAddToCart={onAddToCart}
        onRemoveFromCart={onRemoveFromCart}
        onDeleteCartItem={onDeleteCartItem}
        onClearCart={onClearCart}
      />
    </div>
  );
}
