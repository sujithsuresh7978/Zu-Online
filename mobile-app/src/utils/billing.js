import { DEFAULT_COUPONS } from '../data/initialData';
import { findMatchingZoneForLocation } from './geo';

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
  const itemSubtotal = cartItems.reduce((sum, item) => sum + Number(item.price) * item.qty, 0);
  const itemPriceSavings = cartItems.reduce((sum, item) => {
    const orig = Number(item.originalPrice || item.price);
    const diff = Math.max(0, orig - Number(item.price));
    return sum + diff * item.qty;
  }, 0);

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
    isTakeAway || primaryShop?.freeDelivery
      ? 0
      : Number(matchingZone?.deliveryCharge ?? 2.5);
  const freeDeliverySaving = !isTakeAway && primaryShop?.freeDelivery ? 2.5 : 0;

  const pool = coupons?.length ? coupons : DEFAULT_COUPONS;
  const coupon = pool.find(
    (c) => (c.code || '').toUpperCase() === (appliedCouponCode || '').trim().toUpperCase()
  );

  let couponDiscount = 0;
  let deliveryFee = baseDeliveryFee;
  let couponError = '';
  const todayIso = new Date().toISOString().slice(0, 10);

  if (appliedCouponCode && !coupon) {
    const sampleCodes = pool
      .filter((c) => c.isActive !== false)
      .slice(0, 3)
      .map((c) => c.code)
      .join(', ');
    couponError = sampleCodes
      ? `Invalid coupon code. Try ${sampleCodes}.`
      : 'Invalid coupon code.';
  } else if (coupon) {
    const minOrder = Number(coupon.minPurchase ?? coupon.minOrder ?? 0);
    const discTypeRaw = String(coupon.discountType || coupon.type || 'Amount').toLowerCase();
    const couponTypeRaw = String(coupon.couponType || coupon.type || 'Default').toLowerCase();
    const discValue = Number(coupon.discount ?? coupon.value ?? 0);
    const maxDisc = Number(coupon.maxDiscount ?? 0);
    const limitPerUser = Number(coupon.limitForSameUser ?? 0);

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
      couponDiscount = baseDeliveryFee;
      deliveryFee = 0;
    } else if (discTypeRaw.includes('percent')) {
      const rawPct = (itemSubtotal * discValue) / 100;
      couponDiscount = maxDisc > 0 ? Math.min(rawPct, maxDisc) : Math.min(rawPct, itemSubtotal);
    } else {
      const capped = maxDisc > 0 ? Math.min(discValue, maxDisc) : discValue;
      couponDiscount = Math.min(capped, itemSubtotal);
    }
  }

  const isFreeDeliveryCoupon =
    coupon &&
    (String(coupon.couponType || '').toLowerCase() === 'free delivery' ||
      coupon.type === 'free_delivery');

  const discountedSubtotal = Math.max(
    0,
    itemSubtotal - (isFreeDeliveryCoupon ? 0 : couponDiscount)
  );
  const gstEnabled = primaryShop?.gstEnabled !== false;
  const gstPercent = gstEnabled ? Number(primaryShop?.gstPercent ?? 5) : 0;
  const gstRate = gstPercent / 100;
  const gst = +(discountedSubtotal * gstRate).toFixed(2);
  const platformFee = itemSubtotal > 0 ? 0.5 : 0;
  const tip = Math.max(0, Number(tipAmount || 0));
  const minOrderAmount = Number(primaryShop?.minOrderAmount ?? 0);
  const belowMinOrder =
    itemSubtotal > 0 && minOrderAmount > 0 && itemSubtotal < minOrderAmount;

  const beforeWalletTotal = +(discountedSubtotal + gst + deliveryFee + platformFee + tip).toFixed(2);
  const walletUsed = Math.min(Math.max(0, Number(walletApplied || 0)), beforeWalletTotal);
  const grandTotal = +(beforeWalletTotal - walletUsed).toFixed(2);
  const totalSaved = +(itemPriceSavings + freeDeliverySaving + couponDiscount).toFixed(2);

  return {
    primaryShop,
    itemSubtotal: +itemSubtotal.toFixed(2),
    coupon: couponError ? null : coupon,
    couponError,
    couponDiscount: +couponDiscount.toFixed(2),
    gst,
    gstPercent,
    gstEnabled,
    minOrderAmount,
    belowMinOrder,
    deliveryFee: +deliveryFee.toFixed(2),
    platformFee: +platformFee.toFixed(2),
    tip: +tip.toFixed(2),
    walletUsed: +walletUsed.toFixed(2),
    beforeWalletTotal,
    grandTotal,
    totalSaved,
    unlockedFreeDelivery: deliveryFee === 0 && itemSubtotal > 0,
  };
}
