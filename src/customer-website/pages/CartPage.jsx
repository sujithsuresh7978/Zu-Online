import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Home,
  ChevronDown,
  PlusCircle,
  FileText,
  Lightbulb,
  Tag,
  ChevronRight,
  Trash2,
  Bike,
  Store,
  Calendar,
  UtensilsCrossed,
  AlertTriangle,
} from 'lucide-react';
import { DEFAULT_COUPONS } from '../../shared/data/initialData';
import { calculateBill, resolveCartItems } from '../../shared/services/billing';

export default function CartPage({
  user,
  savedLocation,
  shops,
  foodItems,
  zones,
  coupons = DEFAULT_COUPONS,
  orders = [],
  cart,
  appliedCoupon,
  language = 'en',
  onApplyCoupon,
  onAddToCart,
  onRemoveFromCart,
  onDeleteCartItem,
  onClearCart,
  tipAmount,
  onChangeTip,
  restaurantNote,
  onChangeRestaurantNote,
  deliveryNote,
  onChangeDeliveryNote,
  orderType = 'delivery',
  onChangeOrderType,
  scheduledFor = '',
  onChangeScheduledFor,
  needCutlery = false,
  onChangeNeedCutlery,
}) {
  const navigate = useNavigate();
  const [bottomTab, setBottomTab] = useState('tip'); // 'tip' | 'instructions'
  const [showCouponModal, setShowCouponModal] = useState(false);
  const [customCoupon, setCustomCoupon] = useState(appliedCoupon || '');
  const [customTipOpen, setCustomTipOpen] = useState(false);

  const cartItemsList = resolveCartItems(cart, foodItems);
  const activeCoupons = (coupons.length > 0 ? coupons : DEFAULT_COUPONS).filter(
    (c) => c.isActive !== false
  );
  const normalizedCode = (appliedCoupon || '').trim().toUpperCase();
  const userOrdersList = orders.filter(
    (o) =>
      user &&
      ((o.customerPhone && o.customerPhone === user.phone) ||
        (o.customerEmail && o.customerEmail === user.email) ||
        (o.customer && o.customer === user.contact))
  );
  const couponUseCount = normalizedCode
    ? userOrdersList.filter((o) => (o.couponCode || '').toUpperCase() === normalizedCode).length
    : 0;

  const primaryShopId = cartItemsList[0]?.shopId;
  const primaryShopObj = shops.find((s) => s.id === primaryShopId);
  const canDelivery = primaryShopObj?.allowDelivery !== false;
  const canTakeAway = primaryShopObj?.allowTakeAway !== false;
  const resolvedOrderType =
    !canDelivery && canTakeAway
      ? 'takeaway'
      : canDelivery && !canTakeAway
      ? 'delivery'
      : orderType;

  const bill = calculateBill(
    cartItemsList,
    shops,
    zones,
    savedLocation?.label,
    appliedCoupon,
    tipAmount,
    0,
    coupons,
    { userOrdersCount: userOrdersList.length, couponUseCount, orderType: resolvedOrderType }
  );

  const shop = bill.primaryShop;
  const featuredCoupon = activeCoupons[0] || DEFAULT_COUPONS[0];
  const featuredTitle =
    (language === 'ml' && featuredCoupon.translations?.ml?.title) ||
    featuredCoupon.title ||
    featuredCoupon.label;
  const featuredMin = Number(featuredCoupon.minPurchase ?? featuredCoupon.minOrder ?? 0);

  if (cartItemsList.length === 0) {
    return (
      <main className="app-container" style={{ paddingTop: 24, paddingBottom: 95 }}>
        <Link to="/food" className="nav-btn" style={{ display: 'inline-flex', marginBottom: 16 }}>
          <ArrowLeft size={15} /> Back to Food
        </Link>
        <div className="panel-card" style={{ textAlign: 'center', padding: 36 }}>
          <h2 className="section-title">Your Cart is Empty</h2>
          <p className="section-subtitle" style={{ marginTop: 6, marginBottom: 18 }}>
            Add delicious items from our restaurants to see offers & checkout.
          </p>
          <Link to="/food" className="btn-primary">
            Browse Restaurants
          </Link>
        </div>
      </main>
    );
  }

  return (
    <div style={{ background: '#f8fafc', minHeight: '100vh', paddingBottom: 140 }}>
      {/* Top App Header (Screenshot 3 style) */}
      <div className="y-top-backbar">
        <div className="y-backbar-inner">
          <button type="button" className="y-icon-back" onClick={() => navigate(-1)} aria-label="Go back">
            <ArrowLeft size={20} />
          </button>
          <div>
            <div style={{ fontWeight: 800, fontSize: 16 }}>{shop?.name || 'zu Food'}</div>
            <div style={{ fontSize: 12, color: '#64748b' }}>{shop?.time || '25-35 min'}</div>
          </div>
        </div>
        <div className="y-addr-subbar">
          <Home size={14} />
          <span>
            <b>Home</b> | {savedLocation?.label || 'Set location'}
          </span>
          <ChevronDown size={15} style={{ marginLeft: 'auto' }} />
        </div>
      </div>

      {/* Mint Savings Strip */}
      {bill.totalSaved > 0 && (
        <div className="y-savings-strip">
          <span>
            <b>€{bill.totalSaved.toFixed(2)} saved</b> on this order
            {bill.unlockedFreeDelivery ? ' + free delivery' : ''}
          </span>
        </div>
      )}

      <main className="app-container" style={{ paddingTop: 14 }}>
        {/* Cart Items White Card */}
        <section className="panel-card" style={{ padding: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ fontWeight: 800, fontSize: 13, color: '#0369a1' }}>
              Ordered Items ({cartItemsList.length})
            </span>
            {onClearCart && (
              <button
                type="button"
                className="danger-btn"
                style={{ padding: '4px 10px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                onClick={onClearCart}
              >
                <Trash2 size={12} /> Clear Cart
              </button>
            )}
          </div>
          {cartItemsList.map((item) => (
            <div key={item.cartKey} className="y-cart-item-row">
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <span className="y-veg-mark" title="Food item" />
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{item.name}</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>
                    {item.category} • €{Number(item.price).toFixed(2)}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div className="y-qty-pill">
                  <button type="button" onClick={() => onRemoveFromCart(item.cartKey)}>-</button>
                  <span>{item.qty}</span>
                  <button type="button" onClick={() => onAddToCart(item.cartKey)}>+</button>
                </div>
                <div style={{ fontWeight: 700, minWidth: 52, textAlign: 'right' }}>
                  €{(item.price * item.qty).toFixed(2)}
                </div>
                {onDeleteCartItem && (
                  <button
                    type="button"
                    className="bottom-cart-del-btn"
                    onClick={() => onDeleteCartItem(item.cartKey)}
                    title="Remove item"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>
          ))}

          <Link
            to={shop ? `/food/shop/${shop.id}` : '/food'}
            className="y-add-more-row"
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#0284c7', fontWeight: 700 }}>
              <PlusCircle size={17} /> Add More Items
            </span>
            <ChevronRight size={16} color="#64748b" />
          </Link>

          <div className="y-note-row">
            <FileText size={16} color="#94a3b8" style={{ flexShrink: 0 }} />
            <input
              type="text"
              className="y-note-input"
              placeholder="Write instructions for the restaurant e.g. less spicy, no onion..."
              value={restaurantNote}
              onChange={(e) => onChangeRestaurantNote(e.target.value)}
            />
          </div>
        </section>

        {/* Store Options: Delivery / Take Away, Scheduled Order & Cutlery */}
        {shop && (
          <section className="panel-card" style={{ marginTop: 14, padding: 16 }}>
            <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 10 }}>
              Order Preferences ({shop.name})
            </div>

            {/* Delivery vs Take Away */}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
              {canDelivery && (
                <button
                  type="button"
                  onClick={() => onChangeOrderType?.('delivery')}
                  style={{
                    flex: 1,
                    minWidth: 130,
                    padding: '10px 12px',
                    borderRadius: 10,
                    border:
                      resolvedOrderType === 'delivery'
                        ? '2px solid #0891b2'
                        : '1px solid #e2e8f0',
                    background: resolvedOrderType === 'delivery' ? '#ecfeff' : '#ffffff',
                    color: resolvedOrderType === 'delivery' ? '#0e7490' : '#334155',
                    fontWeight: 700,
                    fontSize: 13,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    cursor: 'pointer',
                  }}
                >
                  <Bike size={15} /> Delivery
                </button>
              )}
              {canTakeAway && (
                <button
                  type="button"
                  onClick={() => onChangeOrderType?.('takeaway')}
                  style={{
                    flex: 1,
                    minWidth: 130,
                    padding: '10px 12px',
                    borderRadius: 10,
                    border:
                      resolvedOrderType === 'takeaway'
                        ? '2px solid #0891b2'
                        : '1px solid #e2e8f0',
                    background: resolvedOrderType === 'takeaway' ? '#ecfeff' : '#ffffff',
                    color: resolvedOrderType === 'takeaway' ? '#0e7490' : '#334155',
                    fontWeight: 700,
                    fontSize: 13,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    cursor: 'pointer',
                  }}
                >
                  <Store size={15} /> Take Away (Free Pickup)
                </button>
              )}
            </div>

            {/* Scheduled Order (if enabled on store config) */}
            {shop.allowScheduledOrder && (
              <div style={{ marginBottom: 12, padding: 10, borderRadius: 8, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 700, color: '#334155', marginBottom: 6 }}>
                  <Calendar size={14} color="#0891b2" /> Scheduled Order (Optional)
                </label>
                <input
                  type="datetime-local"
                  className="form-input"
                  style={{ padding: '7px 10px', fontSize: 13 }}
                  value={scheduledFor}
                  onChange={(e) => onChangeScheduledFor?.(e.target.value)}
                />
                {scheduledFor && (
                  <button
                    type="button"
                    className="link-btn"
                    style={{ fontSize: 11.5, marginTop: 4 }}
                    onClick={() => onChangeScheduledFor?.('')}
                  >
                    Switch back to Deliver Now
                  </button>
                )}
              </div>
            )}

            {/* Cutlery toggle (if enabled on store config) */}
            {shop.allowCutlery && (
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  padding: '9px 12px',
                  borderRadius: 8,
                  border: '1px solid #e2e8f0',
                  cursor: 'pointer',
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                  <UtensilsCrossed size={15} color="#0891b2" />
                  Need Cutlery (spoons, forks & napkins)
                </span>
                <input
                  type="checkbox"
                  checked={Boolean(needCutlery)}
                  onChange={(e) => onChangeNeedCutlery?.(e.target.checked)}
                />
              </label>
            )}
          </section>
        )}

        {/* Minimum Order Amount Enforcement Banner */}
        {bill.belowMinOrder && shop && (
          <div
            style={{
              marginTop: 14,
              padding: '11px 14px',
              borderRadius: 10,
              background: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#b91c1c',
              fontSize: 13,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <AlertTriangle size={16} />
            Minimum order amount for {shop.name} is €{bill.minOrderAmount.toFixed(2)}. Add €
            {(bill.minOrderAmount - bill.itemSubtotal).toFixed(2)} more to checkout.
          </div>
        )}

        {/* Offers & Benefits Section */}
        <h2 style={{ fontSize: 16, fontWeight: 800, margin: '20px 0 10px' }}>
          Offers & Benefits
        </h2>

        <section className="panel-card" style={{ padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
              <Lightbulb size={20} color="#0ea5e9" style={{ marginTop: 2, flexShrink: 0 }} />
              <div>
                <div style={{ fontWeight: 800, fontSize: 15 }}>{featuredCoupon.code}</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
                  {featuredTitle}
                </div>
                <div style={{ fontSize: 12, color: '#64748b' }}>
                  Min purchase €{featuredMin.toFixed(2)}
                </div>
              </div>
            </div>

            <button
              type="button"
              className="btn-primary"
              style={{ padding: '8px 16px', fontSize: 13 }}
              onClick={() =>
                onApplyCoupon(
                  appliedCoupon === featuredCoupon.code ? '' : featuredCoupon.code
                )
              }
            >
              {appliedCoupon === featuredCoupon.code ? 'APPLIED ✓' : 'APPLY'}
            </button>
          </div>
        </section>

        <button
          type="button"
          className="panel-card y-coupon-trigger"
          onClick={() => setShowCouponModal(!showCouponModal)}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 600 }}>
            <Tag size={17} color="#0284c7" />
            {appliedCoupon ? `Coupon Applied: ${appliedCoupon}` : 'Apply Coupon'}
          </span>
          <ChevronRight size={17} color="#64748b" />
        </button>

        {showCouponModal && (
          <div className="panel-card" style={{ marginTop: 10, padding: 14 }}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onApplyCoupon(customCoupon.trim().toUpperCase());
              }}
              style={{ display: 'flex', gap: 8 }}
            >
              <input
                type="text"
                className="form-input"
                style={{ padding: '9px 12px', fontSize: 13 }}
                placeholder="Enter ZU50, SAVE2, or FREEDEL"
                value={customCoupon}
                onChange={(e) => setCustomCoupon(e.target.value)}
              />
              <button type="submit" className="btn-primary" style={{ padding: '8px 16px', fontSize: 13 }}>
                Apply
              </button>
            </form>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
              {activeCoupons.map((c) => {
                const chipLabel =
                  (language === 'ml' && c.translations?.ml?.title) || c.title || c.label;
                return (
                  <button
                    key={c.id || c.code}
                    type="button"
                    className="perm-badge"
                    style={{ border: 'none', cursor: 'pointer' }}
                    onClick={() => {
                      setCustomCoupon(c.code);
                      onApplyCoupon(c.code);
                    }}
                  >
                    {c.code} ({chipLabel})
                  </button>
                );
              })}
            </div>
            {bill.couponError && <p className="error-text" style={{ marginTop: 8, marginBottom: 0 }}>{bill.couponError}</p>}
          </div>
        )}

        {/* Tip / Instructions Switch Card */}
        <section className="panel-card" style={{ marginTop: 16, padding: 16 }}>
          <div className="y-pill-toggle">
            <button
              type="button"
              className={bottomTab === 'tip' ? 'active' : ''}
              onClick={() => setBottomTab('tip')}
            >
              Tip
            </button>
            <button
              type="button"
              className={bottomTab === 'instructions' ? 'active' : ''}
              onClick={() => setBottomTab('instructions')}
            >
              Instructions
            </button>
          </div>

          {bottomTab === 'tip' ? (
            <div style={{ marginTop: 14 }}>
              <p style={{ fontSize: 13, color: '#475569', marginBottom: 14 }}>
                You’ve made their day! 100% of the tip will go to your delivery partner for this and future orders.
              </p>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {[1, 2, 3, 5].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    className={`y-tip-btn ${tipAmount === amt && !customTipOpen ? 'active' : ''}`}
                    onClick={() => {
                      setCustomTipOpen(false);
                      onChangeTip(tipAmount === amt ? 0 : amt);
                    }}
                  >
                    €{amt}
                  </button>
                ))}
                <button
                  type="button"
                  className={`y-tip-btn ${customTipOpen ? 'active' : ''}`}
                  onClick={() => setCustomTipOpen(!customTipOpen)}
                >
                  Other
                </button>
              </div>

              {customTipOpen && (
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  className="form-input"
                  style={{ marginTop: 10, maxWidth: 160, padding: '8px 10px' }}
                  placeholder="Custom tip (€)"
                  value={tipAmount || ''}
                  onChange={(e) => onChangeTip(Number(e.target.value || 0))}
                />
              )}
            </div>
          ) : (
            <div style={{ marginTop: 14 }}>
              <label className="form-label">Delivery Partner Instructions</label>
              <textarea
                rows={3}
                className="form-input"
                placeholder="e.g. Ring the bell twice, leave at reception..."
                value={deliveryNote}
                onChange={(e) => onChangeDeliveryNote(e.target.value)}
              />
            </div>
          )}
        </section>

        {/* Quick GST & Fee Preview */}
        <section className="panel-card" style={{ marginTop: 14, padding: 14, fontSize: 13 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <span>Item Subtotal</span>
            <span>€{bill.itemSubtotal.toFixed(2)}</span>
          </div>
          {bill.couponDiscount > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#10b981', fontWeight: 700, marginBottom: 4 }}>
              <span>Offer Discount</span>
              <span>-€{bill.couponDiscount.toFixed(2)}</span>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <span>
              {bill.gstEnabled === false ? 'GST (Disabled)' : `GST (${bill.gstPercent}%)`} + Platform Fee (€{bill.platformFee.toFixed(2)})
            </span>
            <span>€{(bill.gst + bill.platformFee).toFixed(2)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <span>Delivery Charge</span>
            <span>{bill.deliveryFee === 0 ? 'FREE' : `€${bill.deliveryFee.toFixed(2)}`}</span>
          </div>
          {bill.tip > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Delivery Partner Tip</span>
              <span>€{bill.tip.toFixed(2)}</span>
            </div>
          )}
        </section>
      </main>

      {/* Sticky Bottom Pay Bar (Screenshot 3 style) */}
      <div className="y-sticky-paybar">
        <div>
          <div style={{ fontSize: 20, fontWeight: 800 }}>€{bill.grandTotal.toFixed(2)}</div>
          <div style={{ fontSize: 11, color: '#64748b' }}>Inclusive of GST & fees</div>
        </div>

        <button
          type="button"
          className="y-green-cta"
          disabled={bill.belowMinOrder}
          style={bill.belowMinOrder ? { opacity: 0.5, cursor: 'not-allowed' } : undefined}
          onClick={() => {
            if (!bill.belowMinOrder) navigate('/checkout');
          }}
        >
          {bill.belowMinOrder
            ? `Min €${bill.minOrderAmount.toFixed(2)} Required`
            : 'Proceed to Pay'}{' '}
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
}
