import { DEFAULT_COUPONS } from '../data/initialData';
import { findMatchingZoneForLocation } from './geo';

export function round2(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

export function sanitizeMoney(val) {
  if (typeof val === 'number') return Number.isFinite(val) && val > 0 ? round2(val) : 0;
  const trimmed = String(val ?? '').trim();
  if (!trimmed || trimmed.startsWith('-')) return 0;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed > 0 ? round2(parsed) : 0;
}

export function calculateMobileBill(
  cartItems = [],
  shops = [],
  zones = [],
  coupons = DEFAULT_COUPONS,
  locationLabel = '',
  appliedCouponCode = '',
  tipAmount = 0,
  walletApplied = 0,
  couponContext = {}
) {
  const rawSubtotal = cartItems.reduce((sum, item) => {
    const p = Math.max(0, Number(item.price || 0));
    const q = Math.max(0, Number(item.qty || 0));
    return sum + p * q;
  }, 0);
  const itemSubtotal = round2(rawSubtotal);

  const itemPriceSavings = round2(
    cartItems.reduce((sum, item) => {
      const price = Math.max(0, Number(item.price || 0));
      const orig = Math.max(price, Number(item.originalPrice || price));
      const q = Math.max(0, Number(item.qty || 0));
      return sum + (orig - price) * q;
    }, 0)
  );

  const primaryShopId = cartItems[0]?.shopId;
  const primaryShop = shops.find((s) => s.id === primaryShopId);
  const matchingZone = findMatchingZoneForLocation(
    zones,
    locationLabel,
    primaryShop && primaryShop.lat && primaryShop.lng
      ? { lat: primaryShop.lat, lng: primaryShop.lng }
      : null
  );

  const isTakeAway = couponContext.orderType === 'takeaway';
  const baseDeliveryFee =
    itemSubtotal <= 0 || isTakeAway || primaryShop?.freeDelivery
      ? 0
      : round2(Math.max(0, Number(matchingZone?.deliveryCharge ?? 2.5)));
  const freeDeliverySaving =
    itemSubtotal > 0 && !isTakeAway && primaryShop?.freeDelivery ? 2.5 : 0;

  const pool = Array.isArray(coupons) && coupons.length > 0 ? coupons : DEFAULT_COUPONS;
  const cleanCode = String(appliedCouponCode || '').trim().toUpperCase();
  const coupon = cleanCode
    ? pool.find((c) => String(c.code || '').trim().toUpperCase() === cleanCode)
    : null;

  let couponDiscount = 0;
  let deliveryFee = baseDeliveryFee;
  let couponError = '';
  const todayIso = new Date().toISOString().slice(0, 10);

  if (cleanCode && !coupon) {
    const sampleCodes = pool
      .filter((c) => c.isActive !== false)
      .slice(0, 3)
      .map((c) => c.code)
      .join(', ');
    couponError = sampleCodes
      ? `Invalid coupon code. Try ${sampleCodes}.`
      : 'Invalid coupon code.';
  } else if (coupon && itemSubtotal > 0) {
    const minOrder = Math.max(0, Number(coupon.minPurchase ?? coupon.minOrder ?? 0));
    const discTypeRaw = String(coupon.discountType || coupon.type || 'Amount').toLowerCase();
    const couponTypeRaw = String(coupon.couponType || coupon.type || 'Default').toLowerCase();
    const discValue = Math.max(0, Number(coupon.discount ?? coupon.value ?? 0));
    const maxDisc = Math.max(0, Number(coupon.maxDiscount ?? 0));
    const limitPerUser = Math.max(0, Number(coupon.limitForSameUser ?? 0));

    if (coupon.isActive === false) {
      couponError = `Coupon ${coupon.code} is currently inactive.`;
    } else if (coupon.startDate && todayIso < coupon.startDate) {
      couponError = `Coupon ${coupon.code} starts on ${coupon.startDate}.`;
    } else if (coupon.expireDate && todayIso > coupon.expireDate) {
      couponError = `Coupon ${coupon.code} expired on ${coupon.expireDate}.`;
    } else if (couponTypeRaw === 'first order' && Number(couponContext.userOrdersCount || 0) > 0) {
      couponError = `${coupon.code} is valid only on your first order.`;
    } else if (
      couponTypeRaw === 'store wise' &&
      coupon.shopId &&
      primaryShopId &&
      coupon.shopId !== primaryShopId
    ) {
      couponError = `${coupon.code} is valid only for selected store orders.`;
    } else if (
      couponTypeRaw === 'zone wise' &&
      coupon.zoneId &&
      matchingZone?.id &&
      coupon.zoneId !== matchingZone.id
    ) {
      couponError = `${coupon.code} is valid only for ${coupon.zoneName || 'selected'} zone.`;
    } else if (limitPerUser > 0 && Number(couponContext.couponUseCount || 0) >= limitPerUser) {
      couponError = `Usage limit (${limitPerUser}) reached for ${coupon.code}.`;
    } else if (itemSubtotal < minOrder) {
      couponError = `Minimum purchase €${minOrder.toFixed(2)} required for ${coupon.code}.`;
    } else if (couponTypeRaw === 'free delivery' || couponTypeRaw === 'free_delivery') {
      couponDiscount = round2(baseDeliveryFee);
      deliveryFee = 0;
    } else if (discTypeRaw.includes('percent')) {
      const pct = Math.min(100, discValue);
      const rawPct = (itemSubtotal * pct) / 100;
      const capped = maxDisc > 0 ? Math.min(rawPct, maxDisc) : rawPct;
      couponDiscount = round2(Math.min(capped, itemSubtotal));
    } else {
      const capped = maxDisc > 0 ? Math.min(discValue, maxDisc) : discValue;
      couponDiscount = round2(Math.min(capped, itemSubtotal));
    }
  }

  const isFreeDeliveryCoupon =
    !couponError &&
    coupon &&
    (String(coupon.couponType || '').toLowerCase() === 'free delivery' ||
      coupon.type === 'free_delivery');

  const discountedSubtotal = round2(
    Math.max(0, itemSubtotal - (isFreeDeliveryCoupon ? 0 : couponDiscount))
  );
  const gstEnabled = primaryShop?.gstEnabled !== false;
  const gstPercent = gstEnabled ? Math.max(0, Number(primaryShop?.gstPercent ?? 5)) : 0;
  const gstRate = gstPercent / 100;
  const gst = round2(discountedSubtotal * gstRate);
  const platformFee = itemSubtotal > 0 ? 0.5 : 0;
  const tip = itemSubtotal > 0 ? sanitizeMoney(tipAmount) : 0;

  const minOrderAmount = Math.max(0, Number(primaryShop?.minOrderAmount ?? 0));
  const belowMinOrder =
    itemSubtotal > 0 && minOrderAmount > 0 && itemSubtotal < minOrderAmount;

  const beforeWalletTotal = round2(
    discountedSubtotal + gst + deliveryFee + platformFee + tip
  );

  // Never allow wallet deduction to exceed either total payable OR customer's available wallet balance
  const hasWalletCap = couponContext.maxWalletBalance !== undefined;
  const maxWalletBalance = hasWalletCap
    ? Math.max(0, round2(Number(couponContext.maxWalletBalance || 0)))
    : beforeWalletTotal;

  const requestedWallet = sanitizeMoney(walletApplied);
  const walletUsed = round2(
    Math.min(requestedWallet, beforeWalletTotal, maxWalletBalance)
  );

  const grandTotal = round2(Math.max(0, beforeWalletTotal - walletUsed));
  const totalSaved = round2(itemPriceSavings + freeDeliverySaving + couponDiscount);

  return {
    primaryShop,
    itemSubtotal,
    discountedSubtotal,
    coupon: couponError ? null : coupon,
    couponError,
    couponDiscount,
    gst,
    gstPercent,
    gstEnabled,
    minOrderAmount,
    belowMinOrder,
    deliveryFee,
    platformFee,
    tip,
    walletUsed,
    beforeWalletTotal,
    grandTotal,
    totalSaved,
    unlockedFreeDelivery: deliveryFee === 0 && itemSubtotal > 0,
  };
}
