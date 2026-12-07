import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Star, Clock, MapPin, Sparkles } from 'lucide-react';
import { getItemTotalQty } from '../../shared/services/billing';
import { isTimeWindowActive } from '../../shared/services/timeSort';
import { t } from '../../shared/services/i18n';
import BottomCartBar from '../components/BottomCartBar';

export default function ShopDetailPage({
  shops,
  foodItems,
  cart,
  onAddToCart,
  onRemoveFromCart,
  onDeleteCartItem,
  onClearCart,
  language = 'en',
}) {
  const { shopId } = useParams();
  const [failedImg, setFailedImg] = useState({});

  const shop = shops.find((s) => s.id === shopId);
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

  const shopMenu = foodItems.filter((item) => {
    if (item.shopId !== shop.id || item.isAvailable === false) return false;
    if (item.availableStart && item.availableEnd) {
      return isTimeWindowActive(item.availableStart, item.availableEnd);
    }
    return true;
  });

  const signatureItems = shopMenu.filter((item) => item.isSignature);
  const regularItems = shopMenu.filter((item) => !item.isSignature);

  const renderMenuRow = (item) => {
    const hasVariants = Array.isArray(item.variants) && item.variants.length > 0;
    const totalQty = getItemTotalQty(cart, item.id);
    const directQty = cart[item.id] || 0;
    const offerBadge =
      item.offerType === 'percent' && Number(item.offerValue) > 0
        ? `${item.offerValue}% OFF`
        : item.offerType === 'amount' && Number(item.offerValue) > 0
        ? `€${Number(item.offerValue).toFixed(2)} OFF`
        : null;

    return (
      <div key={item.id} className="z-menu-row">
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span className="y-veg-mark" style={{ marginTop: 0 }} />
            {item.isSignature && (
              <span className="status-badge open" style={{ background: '#fef3c7', color: '#b45309' }}>
                <Sparkles size={11} style={{ marginRight: 3, verticalAlign: '-1px' }} /> Signature
              </span>
            )}
            {offerBadge && <span className="status-badge open">{offerBadge}</span>}
            {item.isTwoEuro && <span className="status-badge open">€2 Deal</span>}
            {item.isTopOffer && !item.isTwoEuro && !offerBadge && !item.isSignature && (
              <span className="status-badge open">Bestseller</span>
            )}
            {hasVariants && (
              <span className="perm-badge" style={{ marginTop: 0 }}>
                {item.variants.map((v) => v.label).join(' / ')}
              </span>
            )}
          </div>

          <h3 style={{ fontSize: 16, fontWeight: 800, marginTop: 6 }}>{item.name}</h3>
          {item.description && (
            <p style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>{item.description}</p>
          )}
          <div style={{ fontSize: 12, color: '#64748b', marginTop: 2, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <span>{item.category} • ★ {item.rating}</span>
            {item.availableStart && item.availableEnd && (
              <span style={{ color: '#0369a1' }}>
                • Available {item.availableStart}–{item.availableEnd}
              </span>
            )}
          </div>

          <div style={{ marginTop: 8 }}>
            <span style={{ fontWeight: 800, fontSize: 16 }}>
              {hasVariants
                ? `From €${Math.min(...item.variants.map((v) => Number(v.price))).toFixed(2)}`
                : `€${Number(item.price).toFixed(2)}`}
            </span>
            {item.originalPrice > item.price && !hasVariants && (
              <span style={{ fontSize: 12, color: '#94a3b8', textDecoration: 'line-through', marginLeft: 6 }}>
                €{Number(item.originalPrice).toFixed(2)}
              </span>
            )}
          </div>
        </div>

        <div className="z-menu-right">
          <div className="z-menu-img-box">
            {item.image && !failedImg[item.id] ? (
              <img
                src={item.image}
                alt={item.name}
                className="z-menu-img"
                onError={() => setFailedImg((prev) => ({ ...prev, [item.id]: true }))}
              />
            ) : (
              <span style={{ fontSize: 40 }}>{item.emoji}</span>
            )}
          </div>

          <div className="z-menu-add-wrap">
            {hasVariants ? (
              <button
                type="button"
                className="z-add-pill"
                onClick={() => onAddToCart(item.id)}
              >
                {totalQty > 0 ? `ADD + (${totalQty})` : 'ADD +'}
              </button>
            ) : directQty === 0 ? (
              <button
                type="button"
                className="z-add-pill"
                onClick={() => onAddToCart(item.id)}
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
  };

  return (
    <main className="app-container" style={{ paddingBottom: 150 }}>
      <div style={{ marginTop: 18 }}>
        <Link to="/food" className="nav-btn" style={{ display: 'inline-flex' }}>
          <ArrowLeft size={15} />
          Back to Restaurants
        </Link>
      </div>

      {/* Shop Top Banner Image (Shown when clicked into Shop) */}
      {(shop.coverBannerImage || shop.mainImage) && (
        <div
          style={{
            marginTop: 14,
            borderRadius: 18,
            overflow: 'hidden',
            height: 'clamp(150px, 24vw, 240px)',
            boxShadow: '0 8px 24px rgba(15, 23, 42, 0.1)',
            position: 'relative',
          }}
        >
          <img
            src={shop.coverBannerImage || shop.mainImage}
            alt={`${shop.name} Banner`}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(180deg, transparent 40%, rgba(15, 23, 42, 0.55) 100%)',
            }}
          />
        </div>
      )}

      {/* Shop Header */}
      <section className="panel-card" style={{ marginTop: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          {shop.mainImage ? (
            <img
              src={shop.mainImage}
              alt={shop.name}
              style={{ width: 72, height: 72, borderRadius: 16, objectFit: 'cover' }}
            />
          ) : (
            <div className="category-icon-box" style={{ width: 72, height: 72, fontSize: 36 }}>
              {shop.emoji}
            </div>
          )}
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: 24, fontWeight: 800 }}>{shop.name}</h1>
              <span className="z-rating-badge" style={{ fontSize: 13, padding: '5px 10px' }}>
                {shop.rating} <Star size={12} fill="#fff" color="#fff" />
              </span>
            </div>
            <p className="section-subtitle">{shop.cuisine}</p>
            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: 6, fontSize: 13, fontWeight: 700, color: '#0369a1' }}>
              <span>
                <Clock size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                {shop.time}
              </span>
              <span>
                <MapPin size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                {shop.distanceKm} km ({shop.zone})
              </span>
              {shop.freeDelivery && <span style={{ color: '#16a34a' }}>Free Delivery</span>}
            </div>
          </div>
        </div>

        {/* Shop Special Mention shown FIRST */}
        {shop.specialMention && (
          <div className="special-mention-box">
            <Sparkles size={18} color="#0284c7" style={{ flexShrink: 0 }} />
            <div>
              <div style={{ fontSize: 12, fontWeight: 800, color: '#0369a1', textTransform: 'uppercase' }}>
                Shop Special Mention
              </div>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#0f172a' }}>
                {shop.specialMention}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 1. Signature Products Highlighted at the TOP when Shop Opens */}
      {signatureItems.length > 0 && (
        <section style={{ display: 'grid', gap: 12, marginTop: 20 }}>
          <h2 style={{ fontSize: 18, fontWeight: 900, display: 'flex', alignItems: 'center', gap: 8, color: '#0369a1' }}>
            <Sparkles size={18} color="#f59e0b" /> {t(language, 'signatureSpecials')} ({signatureItems.length})
          </h2>
          {signatureItems.map(renderMenuRow)}
        </section>
      )}

      {/* 2. Regular Recommended Menu */}
      <section style={{ display: 'grid', gap: 12, marginTop: 22 }}>
        <h2 style={{ fontSize: 18, fontWeight: 800 }}>
          {t(language, 'recommendedMenu')} ({regularItems.length})
        </h2>

        {regularItems.map(renderMenuRow)}
      </section>

      {/* Bottom Popup Cart Bar — only visible when customer adds/books items */}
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
