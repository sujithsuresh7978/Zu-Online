import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Star,
  Clock,
  MapPin,
  Sparkles,
  ShoppingBag,
  Tag,
} from 'lucide-react';
import { DEFAULT_COUPONS } from '../../shared/data/initialData';
import { calculateBill } from '../../shared/services/billing';

export default function ShopDetailPage({
  shops,
  foodItems,
  zones,
  savedLocation,
  cart,
  appliedCoupon,
  onApplyCoupon,
  onAddToCart,
  onRemoveFromCart,
}) {
  const { shopId } = useParams();
  const navigate = useNavigate();
  const [couponInput, setCouponInput] = useState(appliedCoupon || '');
  const [failedImg, setFailedImg] = useState({});

  const shop = shops.find((s) => s.id === shopId);
  if (!shop) {
    return (
      <main className="app-container" style={{ marginTop: 30 }}>
        <p>Shop not found.</p>
        <Link to="/food" className="nav-btn" style={{ marginTop: 12, display: 'inline-flex' }}>
          Back to Food
        </Link>
      </main>
    );
  }

  const shopMenu = foodItems.filter((item) => item.shopId === shop.id);

  const cartItemsList = Object.entries(cart)
    .map(([id, qty]) => {
      const product = foodItems.find((item) => item.id === id);
      return product ? { ...product, qty } : null;
    })
    .filter(Boolean);

  const bill = calculateBill(
    cartItemsList,
    shops,
    zones,
    savedLocation?.label,
    appliedCoupon
  );

  const handleApplyCouponSubmit = (e) => {
    e.preventDefault();
    onApplyCoupon(couponInput.trim().toUpperCase());
  };

  return (
    <main className="app-container" style={{ paddingBottom: 100 }}>
      <div style={{ marginTop: 18 }}>
        <Link to="/food" className="nav-btn" style={{ display: 'inline-flex' }}>
          <ArrowLeft size={15} />
          Back to Restaurants
        </Link>
      </div>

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

      {/* Zomato-Style Horizontal Menu Rows + Cart Summary */}
      <div className="food-layout">
        <section style={{ display: 'grid', gap: 12 }}>
          <h2 style={{ fontSize: 18, fontWeight: 800 }}>Recommended Menu ({shopMenu.length})</h2>
          {shopMenu.map((item) => {
            const qty = cart[item.id] || 0;
            return (
              <div key={item.id} className="z-menu-row">
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="y-veg-mark" style={{ marginTop: 0 }} />
                    {item.isTwoEuro && <span className="status-badge open">€2 Deal</span>}
                    {item.isTopOffer && !item.isTwoEuro && <span className="status-badge open">Bestseller</span>}
                  </div>
                  <h3 style={{ fontSize: 16, fontWeight: 800, marginTop: 6 }}>{item.name}</h3>
                  <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                    {item.category} • ★ {item.rating}
                  </div>
                  <div style={{ marginTop: 8 }}>
                    <span style={{ fontWeight: 800, fontSize: 16 }}>€{Number(item.price).toFixed(2)}</span>
                    {item.originalPrice > item.price && (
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
                    {qty === 0 ? (
                      <button type="button" className="z-add-pill" onClick={() => onAddToCart(item.id)}>
                        ADD +
                      </button>
                    ) : (
                      <div className="qty-control" style={{ background: '#0ea5e9', borderColor: '#0284c7', color: '#fff' }}>
                        <button type="button" className="qty-btn" style={{ background: 'transparent' }} onClick={() => onRemoveFromCart(item.id)}>
                          -
                        </button>
                        <span style={{ fontWeight: 800, fontSize: 14 }}>{qty}</span>
                        <button type="button" className="qty-btn" style={{ background: 'transparent' }} onClick={() => onAddToCart(item.id)}>
                          +
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        <aside className="cart-panel">
          <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <ShoppingBag size={18} color="#0284c7" />
            Cart & Bill Summary
          </h3>

          {cartItemsList.length === 0 ? (
            <p className="section-subtitle">Add items from the menu to see offers, GST & delivery fees.</p>
          ) : (
            <>
              {cartItemsList.map((item) => (
                <div key={item.id} className="cart-item-row">
                  <div>
                    <div style={{ fontWeight: 700 }}>{item.name}</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>
                      {item.qty} × €{Number(item.price).toFixed(2)}
                    </div>
                  </div>
                  <div style={{ fontWeight: 700 }}>
                    €{(item.qty * item.price).toFixed(2)}
                  </div>
                </div>
              ))}

              <form onSubmit={handleApplyCouponSubmit} style={{ marginTop: 14 }}>
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Tag size={13} color="#0284c7" />
                  Apply Offer Code
                </label>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    type="text"
                    className="form-input"
                    style={{ padding: '8px 10px', fontSize: 13 }}
                    placeholder="e.g. ZU50"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                  />
                  <button type="submit" className="add-btn">
                    Apply
                  </button>
                </div>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                  {DEFAULT_COUPONS.map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      className="perm-badge"
                      style={{ border: 'none', cursor: 'pointer' }}
                      onClick={() => {
                        setCouponInput(c.code);
                        onApplyCoupon(c.code);
                      }}
                    >
                      {c.code} ({c.label})
                    </button>
                  ))}
                </div>

                {bill.couponError && (
                  <p className="error-text" style={{ marginTop: 6, marginBottom: 0 }}>
                    {bill.couponError}
                  </p>
                )}
              </form>

              <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px dashed #cbd5e1', fontSize: 13, display: 'grid', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Item Subtotal</span>
                  <span>€{bill.itemSubtotal.toFixed(2)}</span>
                </div>
                {bill.couponDiscount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#10b981', fontWeight: 700 }}>
                    <span>Offer Discount</span>
                    <span>-€{bill.couponDiscount.toFixed(2)}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>GST (5%)</span>
                  <span>€{bill.gst.toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Delivery Charge</span>
                  <span>{bill.deliveryFee === 0 ? 'FREE' : `€${bill.deliveryFee.toFixed(2)}`}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Platform Fee</span>
                  <span>€{bill.platformFee.toFixed(2)}</span>
                </div>
              </div>

              <div className="cart-total-row">
                <span>Grand Total</span>
                <span>€{bill.grandTotal.toFixed(2)}</span>
              </div>

              <button
                type="button"
                className="btn-primary"
                style={{ width: '100%' }}
                onClick={() => navigate('/cart')}
              >
                View Cart & Proceed →
              </button>
            </>
          )}
        </aside>
      </div>
    </main>
  );
}
