import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Banknote,
  CreditCard,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
  Receipt,
  Wallet,
  Bike,
  PartyPopper,
} from 'lucide-react';
import { calculateBill, resolveCartItems } from '../../shared/services/billing';

export default function CheckoutPage({
  user,
  savedLocation,
  shops,
  foodItems,
  zones,
  coupons = [],
  orders = [],
  cart,
  appliedCoupon,
  tipAmount,
  walletApplied,
  onChangeWalletApplied,
  orderType = 'delivery',
  scheduledFor = '',
  needCutlery = false,
  onCompleteOrder,
}) {
  const navigate = useNavigate();
  const [paymentMethod, setPaymentMethod] = useState('COD'); // 'COD' | 'ONLINE'
  const [summaryExpanded, setSummaryExpanded] = useState(false);
  const [walletInput, setWalletInput] = useState(walletApplied ? String(walletApplied) : '');
  const [walletError, setWalletError] = useState('');

  // Online Payment Simulation Modal
  const [showGatewayModal, setShowGatewayModal] = useState(false);
  const [paymentError, setPaymentError] = useState('');

  // Order Placed Celebration + Savings Popup
  const [placedOrderInfo, setPlacedOrderInfo] = useState(null);

  const cartItemsList = resolveCartItems(cart, foodItems);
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
    walletApplied,
    coupons,
    { userOrdersCount: userOrdersList.length, couponUseCount, orderType: resolvedOrderType }
  );

  const userWalletBal = Number(user?.walletBalance || 0);

  const handleApplyWallet = (e) => {
    e.preventDefault();
    setWalletError('');
    const amt = Number(walletInput || 0);
    if (amt <= 0) {
      onChangeWalletApplied(0);
      return;
    }
    if (amt > userWalletBal) {
      setWalletError(`Insufficient balance. Available: €${userWalletBal.toFixed(2)}`);
      return;
    }
    onChangeWalletApplied(Math.min(amt, bill.beforeWalletTotal));
  };

  const finalizeOrder = (methodLabel, payStatus) => {
    const orderRecord = onCompleteOrder({
      items: cartItemsList,
      shopName: bill.primaryShop?.name || 'zu Kitchen',
      bill,
      paymentMethod: methodLabel,
      paymentStatus: payStatus,
    });
    setShowGatewayModal(false);
    setPaymentError('');
    setPlacedOrderInfo({
      orderId: orderRecord.id,
      total: bill.grandTotal,
      savedAmount: bill.totalSaved,
      paymentMethod: methodLabel,
    });
  };

  const handlePlaceOrderClick = () => {
    setPaymentError('');
    if (bill.belowMinOrder) {
      setPaymentError(
        `Minimum order amount for ${bill.primaryShop?.name || 'this store'} is €${bill.minOrderAmount.toFixed(2)}.`
      );
      return;
    }
    if (bill.grandTotal === 0 && bill.walletUsed > 0) {
      finalizeOrder('zu Wallet (Full Paid)', 'Paid');
      return;
    }
    if (paymentMethod === 'COD') {
      finalizeOrder('Cash On Delivery (COD)', 'Pending on Delivery');
    } else {
      setShowGatewayModal(true);
    }
  };

  if (placedOrderInfo) {
    return (
      <div className="center-screen">
        <div className="auth-card celebration-card" style={{ textAlign: 'center', maxWidth: 480 }}>
          <div className="celebration-burst">
            <PartyPopper size={38} color="#ffffff" />
          </div>

          <h1 style={{ fontSize: 26, fontWeight: 800, color: '#0f172a', marginTop: 14 }}>
            Order Confirmed!
          </h1>
          <p className="section-subtitle" style={{ marginTop: 6 }}>
            Order ID: <b>{placedOrderInfo.orderId}</b> • {placedOrderInfo.paymentMethod}
          </p>

          <div className="savings-popup-box">
            <div style={{ fontSize: 13, fontWeight: 700, color: '#065f46' }}>
              🎉 CONGRATULATIONS!
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#047857', marginTop: 4 }}>
              You Saved €{Number(placedOrderInfo.savedAmount).toFixed(2)} on this order!
            </div>
            <div style={{ fontSize: 12, color: '#065f46', marginTop: 2 }}>
              Amount Payable: €{Number(placedOrderInfo.total).toFixed(2)}
            </div>
          </div>

          <div style={{ display: 'grid', gap: 10 }}>
            <button type="button" className="btn-primary" onClick={() => navigate('/profile?tab=orders')}>
              Track in Order History
            </button>
            <button type="button" className="btn-secondary" onClick={() => navigate('/')}>
              Back to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (cartItemsList.length === 0) {
    return <Navigate to="/" replace />;
  }

  return (
    <div style={{ background: '#f8fafc', minHeight: '100vh', paddingBottom: 140 }}>
      {/* Top Bar (Screenshot 2 style) */}
      <div className="y-top-backbar">
        <div className="y-backbar-inner">
          <button type="button" className="y-icon-back" onClick={() => navigate('/cart')} aria-label="Back to cart">
            <ArrowLeft size={20} />
          </button>
          <div style={{ fontWeight: 800, fontSize: 17 }}>Payment Method</div>
        </div>
      </div>

      <main className="app-container" style={{ paddingTop: 16 }}>
        {/* Expandable Order Summary Card (Screenshot 2) */}
        <section className="panel-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div
            style={{ padding: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}
            onClick={() => setSummaryExpanded(!summaryExpanded)}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 38, height: 38, borderRadius: 10, background: '#dcfce7', color: '#15803d', display: 'grid', placeItems: 'center' }}>
                <Receipt size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15 }}>
                  Order Summary{' '}
                  {bill.originalTotalBeforeSavings > bill.grandTotal && (
                    <span style={{ color: '#94a3b8', textDecoration: 'line-through', fontWeight: 500, marginLeft: 4 }}>
                      €{bill.originalTotalBeforeSavings.toFixed(2)}
                    </span>
                  )}{' '}
                  <span style={{ fontWeight: 800 }}>€{bill.grandTotal.toFixed(2)}</span>
                </div>
                {bill.totalSaved > 0 && (
                  <div style={{ fontSize: 12, color: '#16a34a', fontWeight: 700 }}>
                    €{bill.totalSaved.toFixed(2)} saved on the total!
                  </div>
                )}
              </div>
            </div>
            {summaryExpanded ? <ChevronUp size={18} color="#64748b" /> : <ChevronDown size={18} color="#64748b" />}
          </div>

          {summaryExpanded && (
            <div style={{ padding: '0 16px 14px', fontSize: 13, borderTop: '1px solid #f1f5f9', paddingTop: 10, display: 'grid', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Item Subtotal</span>
                <span>€{bill.itemSubtotal.toFixed(2)}</span>
              </div>
              {bill.couponDiscount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#10b981' }}>
                  <span>Coupon Discount</span>
                  <span>-€{bill.couponDiscount.toFixed(2)}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>{bill.gstEnabled === false ? 'GST (0%)' : `GST (${bill.gstPercent}%)`}</span>
                <span>€{bill.gst.toFixed(2)}</span>
              </div>
              {resolvedOrderType === 'takeaway' && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#0e7490', fontWeight: 700 }}>
                  <span>Order Mode</span>
                  <span>Take Away Self-Pickup</span>
                </div>
              )}
              {scheduledFor && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#92400e', fontWeight: 700 }}>
                  <span>Scheduled For</span>
                  <span>{scheduledFor}</span>
                </div>
              )}
              {needCutlery && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#065f46', fontWeight: 700 }}>
                  <span>Cutlery</span>
                  <span>Requested ✓</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Delivery Fee</span>
                <span>{bill.deliveryFee === 0 ? 'FREE' : `€${bill.deliveryFee.toFixed(2)}`}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Platform Fee</span>
                <span>€{bill.platformFee.toFixed(2)}</span>
              </div>
              {bill.tip > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Delivery Tip</span>
                  <span>€{bill.tip.toFixed(2)}</span>
                </div>
              )}
              {bill.walletUsed > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#0284c7', fontWeight: 700 }}>
                  <span>Wallet Applied</span>
                  <span>-€{bill.walletUsed.toFixed(2)}</span>
                </div>
              )}
            </div>
          )}

          {bill.unlockedFreeDelivery && (
            <div className="y-free-del-strip">
              <Bike size={15} />
              <span>You Unlocked Free Delivery!</span>
            </div>
          )}
        </section>

        {/* Wallet Apply Card (Screenshot 2) */}
        <section className="panel-card" style={{ marginTop: 16, padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <div style={{ width: 34, height: 34, borderRadius: 10, background: '#e0f2fe', color: '#0284c7', display: 'grid', placeItems: 'center' }}>
              <Wallet size={18} />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 15 }}>Wallet</div>
              <div style={{ fontSize: 13, color: '#64748b' }}>
                Balance: €{userWalletBal.toFixed(2)}
              </div>
            </div>
          </div>

          <form onSubmit={handleApplyWallet} style={{ display: 'flex', gap: 10 }}>
            <input
              type="number"
              step="0.5"
              min="0"
              className="form-input"
              placeholder="Enter amount"
              value={walletInput}
              onChange={(e) => setWalletInput(e.target.value)}
            />
            <button type="submit" className="btn-primary" style={{ padding: '10px 22px' }}>
              Apply
            </button>
          </form>
          {walletError && <p className="error-text" style={{ marginTop: 8, marginBottom: 0 }}>{walletError}</p>}
          {bill.walletUsed > 0 && (
            <p style={{ fontSize: 12, color: '#0284c7', fontWeight: 700, marginTop: 8 }}>
              €{bill.walletUsed.toFixed(2)} applied from your zu Wallet!
            </p>
          )}
        </section>

        {/* Payment Method Radio Cards (Screenshot 2) */}
        <section className="panel-card" style={{ marginTop: 16, padding: 16 }}>
          <h2 style={{ fontSize: 16, fontWeight: 800, marginBottom: 12 }}>
            Payment Method
          </h2>

          <div style={{ display: 'grid', gap: 10 }}>
            <label
              className={`y-pay-radio-card ${paymentMethod === 'COD' ? 'selected' : ''}`}
              onClick={() => setPaymentMethod('COD')}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Banknote size={20} color={paymentMethod === 'COD' ? '#0284c7' : '#475569'} />
                <span style={{ fontWeight: 600 }}>Cash On Delivery</span>
              </div>
              <span className={`y-radio-dot ${paymentMethod === 'COD' ? 'checked' : ''}`} />
            </label>

            <label
              className={`y-pay-radio-card ${paymentMethod === 'ONLINE' ? 'selected' : ''}`}
              onClick={() => setPaymentMethod('ONLINE')}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <CreditCard size={20} color={paymentMethod === 'ONLINE' ? '#0284c7' : '#475569'} />
                <span style={{ fontWeight: 600 }}>Digital Payment</span>
              </div>
              <span className={`y-radio-dot ${paymentMethod === 'ONLINE' ? 'checked' : ''}`} />
            </label>
          </div>

          {paymentError && (
            <div className="error-text" style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
              <XCircle size={16} />
              {paymentError}
            </div>
          )}
        </section>
      </main>

      {/* Bottom Sticky Full-Width Green Place Order CTA (Screenshot 2) */}
      <div className="y-sticky-paybar" style={{ justifyContent: 'center' }}>
        <button
          type="button"
          className="y-green-cta"
          disabled={bill.belowMinOrder}
          style={{
            width: '100%',
            maxWidth: 640,
            justifyContent: 'center',
            padding: '14px 20px',
            fontSize: 16,
            ...(bill.belowMinOrder ? { opacity: 0.5, cursor: 'not-allowed' } : {}),
          }}
          onClick={handlePlaceOrderClick}
        >
          {bill.belowMinOrder
            ? `Min €${bill.minOrderAmount.toFixed(2)} Required`
            : `Place Order • €${bill.grandTotal.toFixed(2)}`}
        </button>
      </div>

      {/* Simulated Digital Payment Gateway Modal */}
      {showGatewayModal && (
        <div className="modal-backdrop">
          <div className="auth-card" style={{ maxWidth: 420 }}>
            <div className="auth-header" style={{ marginBottom: 16 }}>
              <div className="auth-logo-big">
                <CreditCard size={24} />
              </div>
              <h2 className="auth-title">Digital Payment Gateway</h2>
              <p className="auth-subtitle">
                Pay <b>€{bill.grandTotal.toFixed(2)}</b> safely (Free Test Mode)
              </p>
            </div>

            <div style={{ display: 'grid', gap: 10 }}>
              <button
                type="button"
                className="btn-primary"
                onClick={() => finalizeOrder('Digital Payment (Card/UPI)', 'Paid')}
              >
                <CheckCircle2 size={17} />
                Simulate Payment Success
              </button>

              <button
                type="button"
                className="danger-btn"
                style={{ padding: '11px', fontSize: 14 }}
                onClick={() => {
                  setShowGatewayModal(false);
                  setPaymentError('Digital payment failed! Order was NOT placed. Please try again or choose Cash On Delivery.');
                }}
              >
                <XCircle size={16} style={{ verticalAlign: '-3px', marginRight: 6 }} />
                Simulate Payment Failed
              </button>

              <button
                type="button"
                className="btn-secondary"
                onClick={() => setShowGatewayModal(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
